import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

export const createChatClient = (userId) => {
    return new Client({
        webSocketFactory: () => new SockJS("http://localhost:8090/ws-chat"),
        connectHeaders: {
            userId: String(userId),
        },
        reconnectDelay: 5000,
        debug: () => { },
    });
};
