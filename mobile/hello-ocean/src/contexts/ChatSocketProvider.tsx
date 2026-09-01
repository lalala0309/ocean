import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Client, IMessage, StompSubscription } from "@stomp/stompjs";
import { createChatClient } from "../socket/chatSocket";
import {
  emitChatModeration,
  emitChatPresence,
  emitChatRoomUpdate,
  emitChatToast,
} from "../events/chatEvents";
import { getMyChatRooms } from "../api/ChatApi";
import { AuthContext } from "./AuthContext";

type ChatSocketContextValue = {
  connected: boolean;
  client: Client | null;
  sendTextMessage: (roomId: number, content: string, replyToMessageId?: number | null) => boolean;
  sendTyping: (roomId: number, typing: boolean, displayName?: string) => void;
  markReadRealtime: (roomId: number) => void;
};

const ChatSocketContext = createContext<ChatSocketContextValue | undefined>(undefined);

export function ChatSocketProvider({ children }: { children: React.ReactNode }) {
  const auth = useContext(AuthContext);
  const user = auth?.user;
  const [connected, setConnected] = useState(false);
  const clientRef = useRef<Client | null>(null);
  const roomSubRef = useRef<StompSubscription | null>(null);
  const moderationSubRef = useRef<StompSubscription | null>(null);
  const presenceSubRef = useRef<StompSubscription | null>(null);

  useEffect(() => {
    const userId = Number(user?.authId);
    if (!userId) return;

    const client = createChatClient(userId);
    clientRef.current = client;

    client.onConnect = () => {
      setConnected(true);

      roomSubRef.current = client.subscribe(`/topic/chat/users/${userId}/rooms`, async (message: IMessage) => {
        try {
          const roomUpdate = JSON.parse(message.body);
          emitChatRoomUpdate(roomUpdate);

          if (Number(roomUpdate.senderId) === userId) return;

          const response = await getMyChatRooms(userId);
          const rooms = Array.isArray(response.data) ? response.data : [];
          const room = rooms.find((item: any) => Number(item.roomId) === Number(roomUpdate.roomId));

          emitChatToast(room ? {
            ...room,
            ...roomUpdate,
            roomId: Number(room.roomId),
            lastMessage: roomUpdate.lastMessage,
            messageType: roomUpdate.messageType,
          } : {
            ...roomUpdate,
            roomId: Number(roomUpdate.roomId),
            roomName: "Tin nhắn mới",
          });
        } catch (error) {
          console.error("CHAT ROOM UPDATE ERROR:", error);
        }
      });

      moderationSubRef.current = client.subscribe(`/topic/chat/users/${userId}/moderation-errors`, (message: IMessage) => {
        try { emitChatModeration(JSON.parse(message.body)); }
        catch (error) { console.error("MODERATION PARSE ERROR:", error); }
      });

      presenceSubRef.current = client.subscribe("/topic/chat/presence", (message: IMessage) => {
        try { emitChatPresence(JSON.parse(message.body)); }
        catch (error) { console.error("PRESENCE PARSE ERROR:", error); }
      });

      client.publish({ destination: "/app/chat.online", body: JSON.stringify({ userId }) });
    };

    client.onDisconnect = () => setConnected(false);
    client.onWebSocketClose = () => setConnected(false);
    client.onWebSocketError = (error) => console.error("CHAT SOCKET ERROR:", error);
    client.onStompError = (frame) => console.error("STOMP ERROR:", frame.headers.message, frame.body);

    client.activate();

    return () => {
      try {
        if (client.connected) {
          client.publish({ destination: "/app/chat.offline", body: JSON.stringify({ userId }) });
        }
      } catch {}

      roomSubRef.current?.unsubscribe();
      moderationSubRef.current?.unsubscribe();
      presenceSubRef.current?.unsubscribe();
      clientRef.current = null;
      setConnected(false);
      void client.deactivate();
    };
  }, [user?.authId]);

  const sendTextMessage = useCallback((roomId: number, content: string, replyToMessageId: number | null = null) => {
    const client = clientRef.current;
    const userId = Number(user?.authId);
    const text = content.trim();
    if (!client?.connected || !userId || !text) return false;

    client.publish({
      destination: "/app/chat.send",
      body: JSON.stringify({ roomId, senderId: userId, messageType: "TEXT", content: text, replyToMessageId }),
    });
    return true;
  }, [user?.authId]);

  const sendTyping = useCallback((roomId: number, typing: boolean, displayName = "") => {
    const client = clientRef.current;
    const userId = Number(user?.authId);
    if (!client?.connected || !userId) return;

    client.publish({
      destination: "/app/chat.typing",
      body: JSON.stringify({ roomId, userId, displayName, typing }),
    });
  }, [user?.authId]);

  const markReadRealtime = useCallback((roomId: number) => {
    const client = clientRef.current;
    const userId = Number(user?.authId);
    if (!client?.connected || !userId) return;
    client.publish({ destination: "/app/chat.read", body: JSON.stringify({ roomId, userId }) });
  }, [user?.authId]);

  const value = useMemo(() => ({ connected, client: clientRef.current, sendTextMessage, sendTyping, markReadRealtime }), [connected, sendTextMessage, sendTyping, markReadRealtime]);

  return <ChatSocketContext.Provider value={value}>{children}</ChatSocketContext.Provider>;
}

export const useChatSocket = () => {
  const context = useContext(ChatSocketContext);
  if (!context) throw new Error("useChatSocket phải nằm trong ChatSocketProvider");
  return context;
};
