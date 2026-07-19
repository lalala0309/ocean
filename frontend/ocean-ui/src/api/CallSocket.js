import { Client } from "@stomp/stompjs";

let stompClient = null;
let connectionPromise = null;

let eventSubscription = null;
let signalSubscription = null;
let errorSubscription = null;

const eventListeners = new Set();
const signalListeners = new Set();
const errorListeners = new Set();

const getWebSocketUrl = () => {
    const customUrl =
        import.meta.env.VITE_CALL_WS_URL;

    if (customUrl) {
        return customUrl;
    }

    const apiBaseUrl =
        import.meta.env.VITE_API_BASE_URL
        || "http://localhost:8080";

    return (
        apiBaseUrl
            .replace(/^http:/, "ws:")
            .replace(/^https:/, "wss:")
            .replace(/\/$/, "")
        + "/ws-call"
    );
};

const parseMessage = (message) => {
    try {
        return JSON.parse(message.body);
    } catch (error) {
        console.error(
            "[CALL] Không parse được WebSocket message:",
            message?.body,
            error
        );

        return null;
    }
};

const notifyListeners = (
    listeners,
    payload
) => {
    listeners.forEach((listener) => {
        try {
            listener(payload);
        } catch (error) {
            console.error(
                "[CALL] Listener gặp lỗi:",
                error
            );
        }
    });
};

const clearSubscriptions = () => {
    try {
        eventSubscription?.unsubscribe();
    } catch {
        // Bỏ qua subscription cũ.
    }

    try {
        signalSubscription?.unsubscribe();
    } catch {
        // Bỏ qua subscription cũ.
    }

    try {
        errorSubscription?.unsubscribe();
    } catch {
        // Bỏ qua subscription cũ.
    }

    eventSubscription = null;
    signalSubscription = null;
    errorSubscription = null;
};

const subscribeChannels = () => {
    clearSubscriptions();

    eventSubscription =
        stompClient.subscribe(
            "/user/queue/call-events",
            (message) => {
                const event =
                    parseMessage(message);

                if (!event) {
                    return;
                }

                console.log(
                    "[CALL] EVENT:",
                    event
                );

                notifyListeners(
                    eventListeners,
                    event
                );
            }
        );

    signalSubscription =
        stompClient.subscribe(
            "/user/queue/call-signals",
            (message) => {
                const signal =
                    parseMessage(message);

                if (!signal) {
                    return;
                }

                console.log(
                    "[CALL] SIGNAL:",
                    signal
                );

                notifyListeners(
                    signalListeners,
                    signal
                );
            }
        );

    errorSubscription =
        stompClient.subscribe(
            "/user/queue/call-errors",
            (message) => {
                const error =
                    parseMessage(message);

                if (!error) {
                    return;
                }

                console.error(
                    "[CALL] SERVER ERROR:",
                    error
                );

                notifyListeners(
                    errorListeners,
                    error
                );
            }
        );
};

export const connectCallSocket = () => {
    if (stompClient?.connected) {
        return Promise.resolve(
            stompClient
        );
    }

    if (connectionPromise) {
        return connectionPromise;
    }

    const token =
        localStorage.getItem("token");

    if (!token) {
        return Promise.reject(
            new Error(
                "Người dùng chưa đăng nhập"
            )
        );
    }

    stompClient =
        new Client({
            brokerURL:
                getWebSocketUrl(),

            connectHeaders: {
                Authorization:
                    `Bearer ${token}`,
            },

            reconnectDelay: 5000,

            heartbeatIncoming: 10000,
            heartbeatOutgoing: 10000,

            debug: (message) => {
                console.log(
                    "[CALL-STOMP]",
                    message
                );
            },
        });

    connectionPromise =
        new Promise(
            (resolve, reject) => {
                let settled = false;

                stompClient.onConnect =
                    () => {
                        console.log(
                            "[CALL] WebSocket connected"
                        );

                        connectionPromise = null;

                        subscribeChannels();

                        if (!settled) {
                            settled = true;

                            resolve(
                                stompClient
                            );
                        }
                    };

                stompClient.onStompError =
                    (frame) => {
                        const message =
                            frame
                                ?.headers
                                ?.message
                            || "Kết nối STOMP thất bại";

                        console.error(
                            "[CALL] STOMP ERROR:",
                            message,
                            frame.body
                        );

                        connectionPromise = null;

                        notifyListeners(
                            errorListeners,
                            { message }
                        );

                        if (!settled) {
                            settled = true;

                            reject(
                                new Error(message)
                            );
                        }
                    };

                stompClient.onWebSocketError =
                    (error) => {
                        const message =
                            "Không thể kết nối WebSocket cuộc gọi";

                        console.error(
                            "[CALL] WEBSOCKET ERROR:",
                            error
                        );

                        connectionPromise = null;

                        notifyListeners(
                            errorListeners,
                            { message }
                        );

                        if (!settled) {
                            settled = true;

                            reject(
                                new Error(message)
                            );
                        }
                    };

                stompClient.activate();
            }
        );

    return connectionPromise;
};

export const addCallEventListener =
    (listener) => {
        eventListeners.add(listener);

        return () => {
            eventListeners.delete(
                listener
            );
        };
    };

export const addCallSignalListener =
    (listener) => {
        signalListeners.add(listener);

        return () => {
            signalListeners.delete(
                listener
            );
        };
    };

export const addCallErrorListener =
    (listener) => {
        errorListeners.add(listener);

        return () => {
            errorListeners.delete(
                listener
            );
        };
    };

const publish = (
    destination,
    body
) => {
    if (!stompClient?.connected) {
        throw new Error(
            "WebSocket cuộc gọi chưa kết nối"
        );
    }

    stompClient.publish({
        destination,
        body: JSON.stringify(body),
    });
};

export const acceptCallSocket =
    (callSessionId) => {
        publish(
            "/app/calls/accept",
            { callSessionId }
        );
    };

export const rejectCallSocket =
    (callSessionId) => {
        publish(
            "/app/calls/reject",
            { callSessionId }
        );
    };

/**
 * Người gọi hủy khi cuộc gọi còn RINGING.
 */
export const cancelCallSocket =
    (callSessionId) => {
        publish(
            "/app/calls/cancel",
            { callSessionId }
        );
    };

/**
 * Một trong hai bên kết thúc khi đã ACCEPTED.
 */
export const endCallSocket =
    (callSessionId) => {
        publish(
            "/app/calls/end",
            { callSessionId }
        );
    };

export const sendCallSignal = ({
    callSessionId,
    signalType,
    payload,
}) => {
    publish(
        "/app/calls/signal",
        {
            callSessionId,
            signalType,
            payload,
        }
    );
};

/**
 * Chỉ gọi hàm này khi đăng xuất hoặc đóng hoàn toàn ứng dụng.
 * Không gọi trong cleanup của CallProvider khi đang chạy StrictMode.
 */
export const disconnectCallSocket =
    async () => {
        clearSubscriptions();

        if (stompClient) {
            await stompClient.deactivate();
        }

        stompClient = null;
        connectionPromise = null;
};

export const isCallSocketConnected =
    () => Boolean(
        stompClient?.connected
    );