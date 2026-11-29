import { Client } from "@stomp/stompjs";

import { API_BASE_URL } from "./apiClient";

/*
 * =========================================================
 * QUẢN LÝ KẾT NỐI
 * =========================================================
 */

let stompClient = null;

let socketSessionId = null;

let connectionPromise = null;

let resolveConnection = null;

let rejectConnection = null;

let connectionTimer = null;

let sessionRetry = null;

let subscriptions = [];

const eventListeners = new Set();

const signalListeners = new Set();

const errorListeners = new Set();

const connectionListeners = new Set();

/*
 * =========================================================
 * WEBSOCKET URL
 * =========================================================
 */

const getWebSocketUrl = () => {
    const customUrl =
        import.meta.env.VITE_CALL_WS_URL;

    if (customUrl) {
        return customUrl;
    }

    return (
        API_BASE_URL
            .replace(/^http:/, "ws:")
            .replace(/^https:/, "wss:")
            .replace(/\/$/, "")
        + "/ws-call"
    );
};

/*
 * =========================================================
 * MESSAGE HELPERS
 * =========================================================
 */

const notify = (
    listeners,
    payload
) => {
    listeners.forEach((listener) => {
        try {
            Promise.resolve(
                listener(payload)
            ).catch(console.error);

        } catch (error) {

            console.error(
                "[CALL] Listener error",
                error
            );
        }
    });
};

const parse = (message) => {
    try {
        return JSON.parse(
            message.body
        );

    } catch {

        return null;
    }
};

/*
 * =========================================================
 * TIMER MANAGEMENT
 * =========================================================
 */

const clearTimers = () => {
    clearTimeout(connectionTimer);

    clearInterval(sessionRetry);

    connectionTimer = null;

    sessionRetry = null;
};

/*
 * =========================================================
 * CONNECTION PROMISE
 * =========================================================
 */

const settleConnection = (
    error,
    client
) => {
    clearTimeout(connectionTimer);

    connectionTimer = null;

    const resolve =
        resolveConnection;

    const reject =
        rejectConnection;

    connectionPromise = null;

    resolveConnection = null;

    rejectConnection = null;

    if (error) {

        reject?.(error);

    } else {

        resolve?.(client);
    }
};

const waitForConnection = () => {
    if (!connectionPromise) {

        connectionPromise =
            new Promise(
                (resolve, reject) => {

                    resolveConnection =
                        resolve;

                    rejectConnection =
                        reject;
                }
            );

        connectionTimer =
            setTimeout(() => {

                settleConnection(
                    new Error(
                        "Hết thời gian chờ Call Socket"
                    )
                );

            }, 15000);
    }

    return connectionPromise;
};

/*
 * =========================================================
 * DISCONNECTED
 * =========================================================
 */

const markDisconnected = (
    client,
    message
) => {
    if (stompClient !== client) {
        return;
    }

    socketSessionId = null;

    clearTimers();

    subscriptions = [];

    settleConnection(
        new Error(message)
    );

    notify(
        connectionListeners,
        false
    );

    notify(
        errorListeners,
        { message }
    );
};

/*
 * =========================================================
 * SUBSCRIBE CHANNELS
 * =========================================================
 */

const subscribeChannels = (client) => {

    subscriptions = [

        /*
         * Sự kiện cuộc gọi.
         */
        client.subscribe(
            "/user/queue/call-events",
            (message) => {

                const data =
                    parse(message);

                if (data) {

                    notify(
                        eventListeners,
                        data
                    );
                }
            }
        ),

        /*
         * WebRTC signals.
         */
        client.subscribe(
            "/user/queue/call-signals",
            (message) => {

                const data =
                    parse(message);

                if (data) {

                    notify(
                        signalListeners,
                        data
                    );
                }
            }
        ),

        /*
         * Lỗi từ Call Service.
         */
        client.subscribe(
            "/user/queue/call-errors",
            (message) => {

                const data =
                    parse(message);

                if (data) {

                    notify(
                        errorListeners,
                        data
                    );
                }
            }
        ),

        /*
         * Nhận sessionId thực tế từ backend.
         */
        client.subscribe(
            "/user/queue/call-session",
            (message) => {

                const data =
                    parse(message);

                if (
                    stompClient !== client
                    || !client.connected
                    || socketSessionId
                    || !data?.socketSessionId
                ) {

                    return;
                }

                socketSessionId =
                    data.socketSessionId;

                clearInterval(
                    sessionRetry
                );

                sessionRetry = null;

                settleConnection(
                    null,
                    client
                );

                notify(
                    connectionListeners,
                    true
                );

                console.log(
                    "[CALL] Socket session ready"
                );
            }
        ),
    ];

    /*
     * Yêu cầu sessionId sau khi subscribe.
     *
     * Retry để tránh subscription chưa được
     * backend xử lý xong.
     */

    let attempts = 0;

    const requestSession = () => {

        if (
            stompClient !== client
            || !client.connected
            || socketSessionId
        ) {

            clearInterval(
                sessionRetry
            );

            sessionRetry = null;

            return;
        }

        attempts += 1;

        if (attempts > 20) {

            markDisconnected(
                client,
                "Không nhận được phiên Call Socket"
            );

            client.forceDisconnect();

            return;
        }

        try {

            client.publish({

                destination:
                    "/app/calls/session",

                body: "{}",
            });

        } catch {

            /*
             * Tiếp tục thử lại cho đến khi
             * kết nối đóng hoặc nhận được session.
             */
        }
    };

    sessionRetry =
        setInterval(
            requestSession,
            500
        );

    requestSession();
};

/*
 * =========================================================
 * CONNECT CALL SOCKET
 * =========================================================
 */

export const connectCallSocket = () => {

    /*
     * Chỉ xem kết nối đã sẵn sàng khi có sessionId.
     */
    if (
        stompClient?.connected
        && socketSessionId
    ) {

        return Promise.resolve(
            stompClient
        );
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

    const promise =
        waitForConnection();

    /*
     * Không tạo thêm STOMP Client nếu
     * client hiện tại đang kết nối hoặc reconnect.
     */
    if (stompClient?.active) {

        return promise;
    }

    const client =
        new Client({

            brokerURL:
                getWebSocketUrl(),

            reconnectDelay: 5000,

            heartbeatIncoming: 10000,

            heartbeatOutgoing: 10000,

            connectionTimeout: 10000,

            /*
             * Không bật debug STOMP để tránh
             * in JWT ra console.
             */
            debug: () => {},
        });

    stompClient = client;

    /*
     * Luôn lấy JWT mới nhất trước mỗi lần kết nối.
     */
    client.beforeConnect = () => {

        const currentToken =
            localStorage.getItem("token");

        if (!currentToken) {

            void disconnectCallSocket();

            return;
        }

        client.connectHeaders = {

            Authorization:
                `Bearer ${currentToken}`,
        };
    };

    /*
     * Kết nối STOMP thành công.
     */
    client.onConnect = () => {

        if (stompClient !== client) {

            return;
        }

        socketSessionId = null;

        console.log(
            "[CALL] WebSocket connected"
        );

        subscribeChannels(
            client
        );
    };

    /*
     * Lỗi STOMP từ backend.
     */
    client.onStompError = (frame) => {

        const message =
            frame?.headers?.message
            || "Kết nối STOMP thất bại";

        console.error(
            "[CALL] STOMP ERROR:",
            message
        );

        markDisconnected(
            client,
            message
        );
    };

    /*
     * WebSocket đã đóng.
     */
    client.onWebSocketClose = () => {

        markDisconnected(
            client,
            "Kết nối cuộc gọi đã đóng"
        );
    };

    /*
     * Lỗi kết nối WebSocket.
     */
    client.onWebSocketError = () => {

        if (stompClient === client) {

            notify(
                errorListeners,
                {
                    message:
                        "Lỗi kết nối WebSocket cuộc gọi",
                }
            );
        }
    };

    client.activate();

    return promise;
};

/*
 * =========================================================
 * GET SOCKET SESSION ID
 * =========================================================
 */

export const getCallSocketSessionId =
    async () => {

        await connectCallSocket();

        if (
            !socketSessionId
            || !stompClient?.connected
        ) {

            throw new Error(
                "Chưa xác định được phiên kết nối cuộc gọi"
            );
        }

        return socketSessionId;
    };

/*
 * =========================================================
 * LISTENER MANAGEMENT
 * =========================================================
 */

const addListener = (
    listeners,
    listener
) => {

    listeners.add(listener);

    return () => {

        listeners.delete(
            listener
        );
    };
};

/*
 * Lắng nghe sự kiện cuộc gọi.
 */
export const addCallEventListener =
    (listener) => {

        return addListener(
            eventListeners,
            listener
        );
    };

/*
 * Lắng nghe WebRTC signal.
 */
export const addCallSignalListener =
    (listener) => {

        return addListener(
            signalListeners,
            listener
        );
    };

/*
 * Lắng nghe lỗi cuộc gọi.
 */
export const addCallErrorListener =
    (listener) => {

        return addListener(
            errorListeners,
            listener
        );
    };

/*
 * Lắng nghe trạng thái kết nối.
 */
export const addCallConnectionListener =
    (listener) => {

        return addListener(
            connectionListeners,
            listener
        );
    };

/*
 * =========================================================
 * PUBLISH MESSAGE
 * =========================================================
 */

const publish = (
    destination,
    body
) => {

    if (
        !stompClient?.connected
        || !socketSessionId
    ) {

        throw new Error(
            "WebSocket cuộc gọi chưa sẵn sàng"
        );
    }

    stompClient.publish({

        destination,

        body:
            JSON.stringify(body),
    });
};

/*
 * =========================================================
 * ACCEPT CALL
 * =========================================================
 */

export const acceptCallSocket =
    (callSessionId) => {

        publish(
            "/app/calls/accept",
            {
                callSessionId,
            }
        );
    };

/*
 * =========================================================
 * REJECT CALL
 * =========================================================
 */

export const rejectCallSocket =
    (callSessionId) => {

        publish(
            "/app/calls/reject",
            {
                callSessionId,
            }
        );
    };

/*
 * =========================================================
 * CANCEL CALL
 * =========================================================
 *
 * Người gọi hủy khi cuộc gọi còn RINGING.
 */

export const cancelCallSocket =
    (callSessionId) => {

        publish(
            "/app/calls/cancel",
            {
                callSessionId,
            }
        );
    };

/*
 * =========================================================
 * END CALL
 * =========================================================
 *
 * Kết thúc cuộc gọi đã ACCEPTED.
 */

export const endCallSocket =
    (callSessionId) => {

        publish(
            "/app/calls/end",
            {
                callSessionId,
            }
        );
    };

/*
 * =========================================================
 * SEND WEBRTC SIGNAL
 * =========================================================
 */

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

/*
 * =========================================================
 * DISCONNECT CALL SOCKET
 * =========================================================
 *
 * Chỉ gọi khi đăng xuất hoặc cần đóng
 * hoàn toàn kết nối cuộc gọi.
 *
 * Không gọi trong cleanup thông thường
 * của CallProvider khi sử dụng StrictMode.
 */

export const disconnectCallSocket =
    async () => {

        const client =
            stompClient;

        stompClient = null;

        socketSessionId = null;

        clearTimers();

        settleConnection(
            new Error(
                "Đã đóng Call Socket"
            )
        );

        for (
            const subscription
            of subscriptions
        ) {

            try {

                subscription.unsubscribe();

            } catch {

                /*
                 * Socket có thể đã đóng.
                 */
            }
        }

        subscriptions = [];

        notify(
            connectionListeners,
            false
        );

        if (client) {

            await client.deactivate();
        }
    };

/*
 * =========================================================
 * CONNECTION STATUS
 * =========================================================
 */

export const isCallSocketConnected =
    () => {

        return Boolean(
            stompClient?.connected
            && socketSessionId
        );
    };