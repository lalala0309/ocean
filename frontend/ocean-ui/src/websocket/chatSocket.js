import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { API_BASE_URL } from "../api/apiClient";

const CHAT_WS_URL =
    `${API_BASE_URL.replace(/\/+$/, "")}/ws-chat`;

export const createChatClient = (userId) => {
    return new Client({
        webSocketFactory: () =>
            new SockJS(CHAT_WS_URL),

        connectHeaders: {
            userId: String(userId),
        },

        reconnectDelay: 5000,

        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,

        debug: () => { },
    });
};
