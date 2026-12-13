import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

// SockJS requires HTTP(S), not ws://.
const CHAT_SOCKET_URL = (
    process.env.EXPO_PUBLIC_CHAT_SOCKET_URL ?? ""
).trim().replace(/\/+$/, "");

export const createChatClient = (userId: number) => {
    if (!/^https?:\/\/[^/\s]+(?:\/[^\s]*)?$/i.test(CHAT_SOCKET_URL)) {
        throw new Error("EXPO_PUBLIC_CHAT_SOCKET_URL không hợp lệ.");
    }

    return new Client({
        webSocketFactory: () => new SockJS(CHAT_SOCKET_URL) as any,
        connectHeaders: {
            userId: String(userId),
        },
        reconnectDelay: 5000,
        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        debug: () => {},
    });
};
