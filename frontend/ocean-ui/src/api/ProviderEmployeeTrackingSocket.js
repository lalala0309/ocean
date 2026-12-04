import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client/dist/sockjs";
import { API_BASE_URL } from "./apiClient";

let stompClient = null;
let subscription = null;

const WS_URL = `${API_BASE_URL.replace(/\/$/, "")}/ws-map`;


/**
 * Provider tập thể theo dõi vị trí
 * của tất cả nhân viên.
 *
 * Topic:
 * /topic/provider/{providerId}/employees
 */
export function connectProviderEmployeeTrackingSocket({
    token,
    providerId,
    onLocation,
    onConnected,
    onDisconnected,
    onError,
}) {
    if (!token) {
        const error = new Error(
            "Thiếu token khi kết nối WebSocket"
        );

        console.error(error);
        onError?.(error);

        return;
    }

    const normalizedProviderId =
        Number(providerId);

    if (
        !Number.isFinite(
            normalizedProviderId
        )
    ) {
        const error = new Error(
            "providerId không hợp lệ"
        );

        console.error(error);
        onError?.(error);

        return;
    }

    /*
     * Đóng connection cũ nếu có.
     */
    if (stompClient) {
        try {
            subscription?.unsubscribe?.();
            subscription = null;

            stompClient.deactivate();
        } catch (error) {
            console.warn(
                "Không thể đóng Provider Employee WebSocket cũ:",
                error
            );
        }

        stompClient = null;
    }

    stompClient = new Client({
        webSocketFactory: () =>
            new SockJS(WS_URL),

        connectHeaders: {
            Authorization:
                `Bearer ${token}`,
        },

        reconnectDelay: 3000,

        debug: () => {},

        onConnect: () => {
            if (
                !stompClient
                || !stompClient.connected
            ) {
                return;
            }

            subscription =
                stompClient.subscribe(
                    `/topic/provider/${normalizedProviderId}/employees`,
                    (message) => {
                        try {
                            const data =
                                JSON.parse(
                                    message.body
                                );

                            onLocation?.(data);
                        } catch (error) {
                            console.error(
                                "Không parse được GPS nhân viên:",
                                error
                            );

                            onError?.(error);
                        }
                    }
                );

            onConnected?.();
        },

        onStompError: (frame) => {
            onError?.(frame);
        },

        onWebSocketError: (error) => {
            console.error(
                "PROVIDER EMPLOYEE WEBSOCKET ERROR:",
                error
            );

            onError?.(error);
        },

        onWebSocketClose: () => {
            onDisconnected?.();
        },

        onDisconnect: () => {
            onDisconnected?.();
        },
    });

    stompClient.activate();
}


/**
 * Ngắt WebSocket khi Provider
 * rời khỏi trang theo dõi nhân viên.
 */
export function disconnectProviderEmployeeTrackingSocket() {
    if (!stompClient) {
        return;
    }

    try {
        subscription?.unsubscribe?.();
        subscription = null;

        stompClient.deactivate();
    } catch (error) {
        console.warn(
            "Lỗi khi ngắt Provider Employee WebSocket:",
            error
        );
    } finally {
        stompClient = null;
    }
}