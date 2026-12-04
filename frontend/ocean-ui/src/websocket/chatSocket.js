import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

import { resolveApiUrl } from "../api/apiClient";


// =====================================================
// WEBSOCKET CONFIGURATION
// =====================================================

/**
 * Endpoint kết nối Chat WebSocket.
 *
 * Local:
 * http://localhost:8080/ws-chat
 *
 * Kubernetes:
 * /ws-chat
 *
 * Khi API_BASE_URL rỗng, browser sẽ sử dụng cùng
 * origin với frontend để Nginx proxy sang API Gateway.
 *
 * SockJS sử dụng HTTP/HTTPS URL.
 */
const CHAT_WS_URL = resolveApiUrl("/ws-chat");

/**
 * Thời gian tự động kết nối lại khi mất kết nối.
 */
const RECONNECT_DELAY_MS = 5000;

/**
 * Chu kỳ heartbeat nhận từ server.
 */
const HEARTBEAT_INCOMING_MS = 10000;

/**
 * Chu kỳ heartbeat gửi đến server.
 */
const HEARTBEAT_OUTGOING_MS = 10000;


// =====================================================
// CHAT STOMP CLIENT
// =====================================================

/**
 * Khởi tạo STOMP Client dành cho Chat Service.
 *
 * Giữ nguyên:
 * - Cơ chế SockJS.
 * - Header userId.
 * - Tự động reconnect.
 * - Heartbeat.
 * - Cách các component quản lý connection.
 *
 * Chưa sử dụng singleton để tránh ảnh hưởng cơ chế
 * subscribe/unsubscribe và vòng đời component hiện tại.
 */
export const createChatClient = (userId) => {
    return new Client({

        /*
         * Tạo kết nối SockJS khi STOMP Client được activate.
         *
         * Factory tạo kết nối mới khi cần reconnect.
         */
        webSocketFactory: () => {
            return new SockJS(CHAT_WS_URL);
        },

        /*
         * Giữ nguyên connect headers hiện tại
         * để tương thích với WebSocketConfig backend.
         */
        connectHeaders: {
            userId: String(userId),
        },

        /*
         * Tự động kết nối lại khi WebSocket bị gián đoạn.
         */
        reconnectDelay: RECONNECT_DELAY_MS,

        /*
         * Theo dõi trạng thái kết nối giữa client và server.
         */
        heartbeatIncoming: HEARTBEAT_INCOMING_MS,

        heartbeatOutgoing: HEARTBEAT_OUTGOING_MS,

        /*
         * Tắt STOMP debug logging để tránh log dư thừa.
         */
        debug: () => { },
    });
};
