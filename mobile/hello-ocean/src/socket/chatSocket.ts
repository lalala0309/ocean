import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";

const CHAT_SOCKET_URL =
  process.env.EXPO_PUBLIC_CHAT_SOCKET_URL ?? "http:// 192.168.1.227:8090/ws-chat";

export const createChatClient = (userId: number) =>
  new Client({
    webSocketFactory: () => new SockJS(CHAT_SOCKET_URL) as any,
    connectHeaders: { userId: String(userId) },
    reconnectDelay: 5000,
    heartbeatIncoming: 10000,
    heartbeatOutgoing: 10000,
    debug: __DEV__ ? (message) => console.log("[CHAT STOMP]", message) : () => {},
  });
