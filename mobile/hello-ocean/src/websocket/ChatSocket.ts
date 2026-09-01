import { Client } from "@stomp/stompjs";

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.2:8080";

const getChatWebSocketUrl = () => {
    const wsBaseUrl = API_BASE_URL
        .replace(/^http:\/\//, "ws://")
        .replace(/^https:\/\//, "wss://");

    return `${wsBaseUrl}/ws-chat-native`;
};

export const createChatClient = (
    userId: number,
) => {
    const brokerURL =
        getChatWebSocketUrl();

    console.log(
        "CHAT WEBSOCKET URL:",
        brokerURL,
    );

    const client = new Client({
        brokerURL,

        connectHeaders: {
            userId: String(userId),
        },

        reconnectDelay: 5000,

        connectionTimeout: 10000,

        heartbeatIncoming: 10000,
        heartbeatOutgoing: 10000,
        
        forceBinaryWSFrames: true,

        debug: (message) => {
            console.log(
                "[CHAT STOMP]",
                message,
            );
        },

        onWebSocketError: (event) => {
            console.error(
                "[CHAT WEBSOCKET ERROR]",
                event,
            );
        },

        onWebSocketClose: (event) => {
            console.log(
                "[CHAT WEBSOCKET CLOSED]",
                {
                    code: event.code,
                    reason: event.reason,
                    wasClean:
                        event.wasClean,
                },
            );
        },
    });

    return client;
};