import { Client } from "@stomp/stompjs";

import { API_BASE_URL } from "../api/apiClient";

export type CallSignal = {
    callSessionId: number;
    senderId?: number;
    signalType:
        | "OFFER"
        | "ANSWER"
        | "ICE_CANDIDATE";
    payload: any;
};

type CallSocketCallbacks = {
    onEvent: (event: any) => void;
    onSignal: (signal: CallSignal) => void;
    onError: (message: string) => void;
    onConnected: () => void;
    onDisconnected: () => void;
};

/*
 * Lưu sessionId tương ứng với mỗi STOMP Client.
 */
const socketSessions =
    new WeakMap<Client, string>();

export function getCallSocketSessionId(
    client: Client | null
): string | null {
    if (!client?.connected) {
        return null;
    }

    return socketSessions.get(client) ?? null;
}

export function createCallSocket(
    token: string,
    callbacks: CallSocketCallbacks
) {
    const custom =
        process.env.EXPO_PUBLIC_CALL_WS_URL?.trim();

    const base =
        process.env.EXPO_PUBLIC_API_URL?.trim()
        || API_BASE_URL;

    const brokerURL =
        custom ||
        base
            .replace(/^https:/i, "wss:")
            .replace(/^http:/i, "ws:")
            .replace(/\/+$/, "")
        + "/ws-call-native";

    if (!/^wss?:\/\//i.test(brokerURL)) {
        throw new Error(
            "URL WebSocket cuộc gọi không hợp lệ."
        );
    }

    let sessionRetry:
        ReturnType<typeof setInterval> | null = null;

    let sessionTimeout:
        ReturnType<typeof setTimeout> | null = null;

    function clearSessionTimers() {
        if (sessionRetry) {
            clearInterval(sessionRetry);
            sessionRetry = null;
        }

        if (sessionTimeout) {
            clearTimeout(sessionTimeout);
            sessionTimeout = null;
        }
    }

    const parse = (
        body: string,
        handler: (data: any) => void
    ) => {
        let data: any;

        try {
            data = JSON.parse(body);

        } catch {
            callbacks.onError(
                "Dữ liệu cuộc gọi không hợp lệ."
            );

            return;
        }

        handler(data);
    };

    const client = new Client({

        brokerURL,

        connectHeaders: {
            Authorization:
                `Bearer ${token.replace(/^Bearer\s+/i, "")}`,
        },

        reconnectDelay: 5000,

        connectionTimeout: 10000,

        heartbeatIncoming: 10000,

        heartbeatOutgoing: 10000,

        /*
         * Tương thích React Native.
         */
        forceBinaryWSFrames: true,

        appendMissingNULLonIncoming: true,

        splitLargeFrames: false,

        logRawCommunication: false,

        debug: () => {},

        onConnect: () => {

            clearSessionTimers();

            socketSessions.delete(client);

            /*
             * Sự kiện cuộc gọi.
             */
            client.subscribe(
                "/user/queue/call-events",
                (message) => {

                    parse(
                        message.body,
                        (event) => {

                            console.log(
                                "[CALL EVENT]",
                                event?.eventType,
                                event?.call?.callSessionId
                            );

                            callbacks.onEvent(event);
                        }
                    );
                }
            );

            /*
             * WebRTC signaling.
             */
            client.subscribe(
                "/user/queue/call-signals",
                (message) => {

                    parse(
                        message.body,
                        (signal) => {

                            callbacks.onSignal(signal);
                        }
                    );
                }
            );

            /*
             * Lỗi từ backend.
             */
            client.subscribe(
                "/user/queue/call-errors",
                (message) => {

                    parse(
                        message.body,
                        (data) => {

                            callbacks.onError(
                                data?.message
                                || "Call Service báo lỗi."
                            );
                        }
                    );
                }
            );

            /*
             * Nhận sessionId do Spring cấp.
             */
            client.subscribe(
                "/user/queue/call-session",
                (message) => {

                    parse(
                        message.body,
                        (data) => {

                            if (
                                !client.connected
                                || !data?.socketSessionId
                                || socketSessions.has(client)
                            ) {
                                return;
                            }

                            socketSessions.set(
                                client,
                                String(data.socketSessionId)
                            );

                            clearSessionTimers();

                            console.log(
                                "[CALL WS] Socket session ready"
                            );

                            /*
                             * Chỉ báo connected sau khi
                             * đã có session ID.
                             */
                            callbacks.onConnected();
                        }
                    );
                }
            );

            /*
             * Yêu cầu sessionId.
             */
            const requestSession = () => {

                if (
                    !client.connected
                    || socketSessions.has(client)
                ) {
                    clearSessionTimers();
                    return;
                }

                try {
                    client.publish({
                        destination:
                            "/app/calls/session",

                        headers: {
                            "content-type":
                                "application/json",
                        },

                        body: "{}",
                    });

                } catch (error) {

                    console.warn(
                        "[CALL WS] Session request failed",
                        error
                    );
                }
            };

            sessionRetry = setInterval(
                requestSession,
                500
            );

            sessionTimeout = setTimeout(() => {

                clearSessionTimers();

                if (!socketSessions.has(client)) {

                    callbacks.onError(
                        "Không lấy được phiên kết nối cuộc gọi."
                    );

                    client.forceDisconnect();
                }

            }, 10000);

            requestSession();
        },

        onStompError: (frame) => {

            clearSessionTimers();

            socketSessions.delete(client);

            callbacks.onDisconnected();

            callbacks.onError(
                frame.headers.message
                || "Kết nối cuộc gọi thất bại."
            );
        },

        onWebSocketError: () => {

            callbacks.onError(
                "Không thể kết nối cuộc gọi."
            );
        },

        onWebSocketClose: () => {

            clearSessionTimers();

            socketSessions.delete(client);

            console.log(
                "[CALL WS] Disconnected"
            );

            callbacks.onDisconnected();
        },
    });

    return client;
}

/*
 * =====================================================
 * PUBLISH CALL ACTION
 * =====================================================
 */

export function publishCall(
    client: Client | null,

    action:
        | "accept"
        | "reject"
        | "cancel"
        | "end"
        | "signal",

    body: object
) {
    if (
        !client?.connected
        || !getCallSocketSessionId(client)
    ) {
        throw new Error(
            "WebSocket cuộc gọi chưa sẵn sàng."
        );
    }

    client.publish({
        destination:
            `/app/calls/${action}`,

        headers: {
            "content-type":
                "application/json",
        },

        body: JSON.stringify(body),
    });

    console.log(
        "[CALL PUBLISH SENT]",
        action
    );
}