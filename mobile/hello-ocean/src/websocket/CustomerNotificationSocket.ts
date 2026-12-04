import { Client } from "@stomp/stompjs";

import { API_BASE_URL } from "../api/apiClient";

// =========================================================
// CUSTOMER NOTIFICATION SOCKET - MOBILE
// =========================================================
//
// Backend:
// NOTIFICATION-SERVICE
//
// Native WebSocket:
// /ws-notifications-native
//
// STOMP subscribe:
// /user/queue/notifications
//
// Authentication:
// Authorization: Bearer JWT
// =========================================================


// =========================================================
// SOCKET URL
// =========================================================

const getNotificationSocketUrl = () => {
    const baseUrl = String(API_BASE_URL || "")
        .trim()
        .replace(/\/+$/, "");

    if (!baseUrl) {
        throw new Error(
            "Chưa cấu hình API_BASE_URL."
        );
    }

    const socketBaseUrl = baseUrl
        .replace(/^https:\/\//i, "wss://")
        .replace(/^http:\/\//i, "ws://");

    if (!/^wss?:\/\//i.test(socketBaseUrl)) {
        throw new Error(
            "Địa chỉ WebSocket Notification không hợp lệ."
        );
    }

    return `${socketBaseUrl}/ws-notifications-native`;
};


// =========================================================
// CONNECT CUSTOMER NOTIFICATION
// =========================================================

export function connectCustomerNotificationSocket({
    token,
    onConnect,
    onNotification,
    onError,
    onDisconnect,
    onReconnecting,
} = {}) {
    const cleanToken = String(token || "")
        .trim()
        .replace(/^Bearer\s+/i, "");

    if (!cleanToken) {
        throw new Error(
            "Không tìm thấy JWT Customer. Vui lòng đăng nhập."
        );
    }

    let stopped = false;
    let subscription = null;

    const socketUrl = getNotificationSocketUrl();

    const client = new Client({
        // =================================================
        // NATIVE WEBSOCKET
        // =================================================

        webSocketFactory: () =>
            new WebSocket(socketUrl),

        // =================================================
        // AUTHENTICATION
        // =================================================

        connectHeaders: {
            Authorization: `Bearer ${cleanToken}`,
        },

        // =================================================
        // CONNECTION CONFIGURATION
        // =================================================

        reconnectDelay: 5000,

        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,

        // Tương thích WebSocket trên React Native.
        forceBinaryWSFrames: true,
        appendMissingNULLonIncoming: true,

        // Không ghi STOMP frame chứa JWT.
        debug: () => {},

        // =================================================
        // CONNECTED
        // =================================================

        onConnect: () => {
            if (stopped) return;

            if (subscription) {
                try {
                    subscription.unsubscribe();
                } catch {
                    // Subscription cũ đã mất hiệu lực.
                }

                subscription = null;
            }

            subscription = client.subscribe(
                "/user/queue/notifications",
                (message) => {
                    if (stopped) return;

                    try {
                        const payload = JSON.parse(
                            message.body
                        );

                        const notification =
                            payload?.notification ??
                            payload;

                        if (
                            !notification ||
                            notification.notificationId == null
                        ) {
                            onError?.(
                                new Error(
                                    "Notification realtime thiếu notificationId."
                                )
                            );

                            return;
                        }

                        onNotification?.(
                            notification
                        );
                    } catch (error) {
                        onError?.(error);
                    }
                }
            );

            onConnect?.();
        },

        // =================================================
        // STOMP ERROR
        // =================================================

        onStompError: (frame) => {
            if (stopped) return;

            onError?.(
                new Error(
                    frame.headers?.message ||
                    "STOMP Notification gặp lỗi."
                )
            );
        },

        // =================================================
        // TRANSPORT ERROR
        // =================================================

        onWebSocketError: () => {
            if (stopped) return;

            onError?.(
                new Error(
                    "Không thể kết nối WebSocket Notification."
                )
            );
        },

        // =================================================
        // DISCONNECTED
        // =================================================

        onWebSocketClose: () => {
            subscription = null;

            if (stopped) return;

            onDisconnect?.();

            if (client.active) {
                onReconnecting?.();
            }
        },
    });

    // =====================================================
    // ACTIVATE CONNECTION
    // =====================================================

    client.activate();

    // =====================================================
    // CLEANUP
    // =====================================================

    return () => {
        if (stopped) return;

        stopped = true;

        if (subscription) {
            try {
                subscription.unsubscribe();
            } catch {
                // Socket có thể đã ngắt trước đó.
            }

            subscription = null;
        }

        void client.deactivate();
    };
}