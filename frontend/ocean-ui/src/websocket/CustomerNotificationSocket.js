import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

import { API_BASE_URL } from "../api/apiClient";

/*
 * =========================================================
 * CUSTOMER NOTIFICATION SOCKET
 * =========================================================
 *
 * Backend:
 * NOTIFICATION-SERVICE
 *
 * API Gateway:
 * Sử dụng API_BASE_URL cấu hình chung của frontend.
 *
 * SockJS:
 * /ws-notifications
 *
 * STOMP subscribe:
 * /user/queue/notifications
 *
 * Authentication:
 * Authorization: Bearer JWT
 * trong STOMP CONNECT headers.
 */

const NOTIFICATION_SOCKET_URL =
    `${API_BASE_URL}/ws-notifications`;

/*
 * =========================================================
 * CONNECT CUSTOMER NOTIFICATION
 * =========================================================
 */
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

    const client = new Client({
        /*
         * SockJS tự tạo kết nối WebSocket
         * hoặc sử dụng fallback transport.
         */
        webSocketFactory: () =>
            new SockJS(NOTIFICATION_SOCKET_URL),

        /*
         * NotificationJwtStompChannelInterceptor
         * xác thực JWT tại STOMP CONNECT.
         */
        connectHeaders: {
            Authorization: `Bearer ${cleanToken}`,
        },

        /*
         * Tự kết nối lại sau 5 giây.
         */
        reconnectDelay: 5000,

        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,

        /*
         * Không log STOMP frame,
         * tránh lộ Authorization header.
         */
        debug: () => { },

        /*
         * =====================================================
         * CONNECTED
         * =====================================================
         */
        onConnect: () => {
            if (stopped) return;

            /*
             * Nếu kết nối lại,
             * tránh giữ subscription cũ.
             */
            if (subscription) {
                try {
                    subscription.unsubscribe();
                } catch {
                    // Subscription cũ đã không còn hiệu lực.
                }
            }

            subscription = client.subscribe(
                "/user/queue/notifications",
                (message) => {
                    try {
                        const payload = JSON.parse(
                            message.body
                        );

                        /*
                         * Backend hiện gửi trực tiếp
                         * NotificationResponseDTO.
                         *
                         * Đoạn này vẫn hỗ trợ payload
                         * có dạng { notification: ... }.
                         */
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

        /*
         * =====================================================
         * STOMP ERROR
         * =====================================================
         */
        onStompError: (frame) => {
            if (stopped) return;

            onError?.(
                new Error(
                    frame.headers?.message ||
                    "STOMP Notification gặp lỗi."
                )
            );
        },

        /*
         * =====================================================
         * TRANSPORT ERROR
         * =====================================================
         */
        onWebSocketError: () => {
            if (stopped) return;

            onError?.(
                new Error(
                    "Không thể kết nối WebSocket Notification."
                )
            );
        },

        /*
         * =====================================================
         * DISCONNECTED
         * =====================================================
         */
        onWebSocketClose: () => {
            subscription = null;

            if (stopped) return;

            onDisconnect?.();

            if (client.active) {
                onReconnecting?.();
            }
        },
    });

    /*
     * Kích hoạt kết nối.
     */
    client.activate();

    /*
     * =========================================================
     * CLEANUP
     * =========================================================
     *
     * Hàm trả về dùng để:
     * - Ngắt kết nối khi logout.
     * - Cleanup khi component unmount.
     * - Tránh tạo nhiều socket trùng nhau.
     */
    return () => {
        stopped = true;

        if (subscription) {
            try {
                subscription.unsubscribe();
            } catch {
                // Socket có thể đã ngắt.
            }

            subscription = null;
        }

        void client.deactivate();
    };
}
