import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";
import type { Client, IMessage, StompSubscription } from "@stomp/stompjs";
import { createChatClient } from "../socket/chatSocket";
import { emitChatModeration, emitChatPresence, emitChatRoomUpdate, emitChatToast } from "../events/chatEvents";
import { getMyChatRooms, type ChatRoom } from "../api/ChatApi";
import { AuthContext } from "./AuthContext";

export type ChatToast = ChatRoom & {
    senderId?: number;
    senderName?: string;
    senderAvatar?: string;
    messageType?: string;
    providerAvatarUrl?: string;
};

type ChatSocketContextValue = {
    connected: boolean;
    client: Client | null;
    unreadCount: number;
    toast: ChatToast | null;
    dismissToast: () => void;
    refreshUnread: () => void;
    setActiveRoom: (roomId: number | null) => void;
    sendTextMessage: (roomId: number, content: string, replyToMessageId?: number | null) => boolean;
    sendTyping: (roomId: number, typing: boolean, displayName?: string) => void;
    markReadRealtime: (roomId: number) => void;
};

const ChatSocketContext = createContext<ChatSocketContextValue | undefined>(undefined);

export function ChatSocketProvider({ children }: { children: React.ReactNode }) {
    const user = useContext(AuthContext)?.user;
    const userId = Number(user?.authId);
    const [connected, setConnected] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);
    const [toast, setToast] = useState<ChatToast | null>(null);
    const clientRef = useRef<Client | null>(null);
    const activeRoom = useRef<number | null>(null);
    const refreshRef = useRef<() => void>(() => {});
    const dismissToast = useCallback(() => setToast(null), []);
    const refreshUnread = useCallback(() => refreshRef.current(), []);
    const setActiveRoom = useCallback((roomId: number | null) => {
        activeRoom.current = roomId;
        setToast(previous => previous?.roomId === roomId ? null : previous);
    }, []);

    useEffect(() => {
        if (!toast) return;
        const timer = setTimeout(dismissToast, 4000);
        return () => clearTimeout(timer);
    }, [toast, dismissToast]);

    useEffect(() => {
        setUnreadCount(0);
        setToast(null);
        activeRoom.current = null;
        if (!userId) return;

        let disposed = false;
        let running = false;
        let pending = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let latestEvent: any = null;
        let subscriptions: StompSubscription[] = [];
        const seen = new Set<string>();
        const client = createChatClient(userId);
        clientRef.current = client;

        const flush = async () => {
            if (disposed || running) return;
            running = true;
            pending = false;
            const event = latestEvent;
            latestEvent = null;
            try {
                const response = await getMyChatRooms(userId);
                if (disposed) return;
                if (!Array.isArray(response.data)) return;
                const rooms = response.data;
                setUnreadCount(rooms.reduce((sum, room) => sum + Math.max(0, Math.floor(Number(room.unreadCount) || 0)), 0));
                if (event && AppState.currentState === "active" && activeRoom.current !== Number(event.roomId)) {
                    const room = rooms.find(item => Number(item.roomId) === Number(event.roomId));
                    // Only open a room confirmed by the authenticated rooms API.
                    if (room) {
                        const next: ChatToast = { ...room, ...event, roomId: Number(room.roomId), lastMessage: event.lastMessage ?? room.lastMessage };
                        setToast(next);
                        emitChatToast(next);
                    }
                }
            } catch (error) {
                if (!disposed) console.warn("CHAT UNREAD SYNC ERROR:", error);
            } finally {
                running = false;
                if (pending && !disposed) schedule();
            }
        };
        const schedule = () => {
            if (disposed) return;
            pending = true;
            if (timer || running) return;
            timer = setTimeout(() => {
                timer = undefined;
                void flush();
            }, 250);
        };
        refreshRef.current = schedule;
        client.onConnect = () => {
            if (disposed) return;
            setConnected(true);
            subscriptions = [
                client.subscribe(`/topic/chat/users/${userId}/rooms`, (message: IMessage) => {
                    try {
                        const event = JSON.parse(message.body);
                        emitChatRoomUpdate(event);
                        const sender = Number(event.senderId ?? event.lastSenderId);
                        const roomId = Number(event.roomId);
                        const kind = String(event.eventType ?? "").toUpperCase();
                        const isMessage = !kind || ["NEW_MESSAGE", "MESSAGE_SENT", "ROOM_UPDATE", "ROOM_UPDATED"].includes(kind);
                        if (isMessage && sender > 0 && sender !== userId && roomId > 0 && activeRoom.current !== roomId && AppState.currentState === "active" && (event.lastMessage != null || event.messageType === "IMAGE")) {
                            const key = event.messageId != null ? `${roomId}:${event.messageId}` : event.lastMessageAt ? `${roomId}:${sender}:${event.lastMessageAt}:${event.lastMessage}` : null;
                            if (!key || !seen.has(key)) {
                                if (key) { seen.add(key); if (seen.size > 200) seen.delete(seen.values().next().value!); }
                                latestEvent = event;
                            }
                        }
                        schedule();
                    } catch (error) { console.error("CHAT ROOM UPDATE ERROR:", error); }
                }),
                client.subscribe(`/topic/chat/users/${userId}/moderation-errors`, message => {
                    try { emitChatModeration(JSON.parse(message.body)); }
                    catch (error) { console.error("MODERATION PARSE ERROR:", error); }
                }),
                client.subscribe("/topic/chat/presence", message => {
                    try { emitChatPresence(JSON.parse(message.body)); }
                    catch (error) { console.error("PRESENCE PARSE ERROR:", error); }
                }),
            ];
            client.publish({ destination: "/app/chat.online", body: JSON.stringify({ userId }) });
            schedule();
        };
        client.onDisconnect = () => { if (!disposed) setConnected(false); };
        client.onWebSocketClose = () => { if (!disposed) setConnected(false); };
        client.onWebSocketError = error => console.error("CHAT SOCKET ERROR:", error);
        client.onStompError = frame => console.error("STOMP ERROR:", frame.headers.message, frame.body);
        client.activate();
        schedule();
        const poll = setInterval(() => { if (AppState.currentState === "active") schedule(); }, 15000);
        const app = AppState.addEventListener("change", state => {
            if (state === "active") schedule();
            else { latestEvent = null; setToast(null); }
        });
        return () => {
            disposed = true;
            refreshRef.current = () => {};
            clearInterval(poll);
            if (timer) clearTimeout(timer);
            app.remove();
            try {
                if (client.connected) {
                    client.publish({ destination: "/app/chat.offline", body: JSON.stringify({ userId }) });
                    subscriptions.forEach(sub => sub.unsubscribe());
                }
            } catch {}
            clientRef.current = null;
            setConnected(false);
            void client.deactivate();
        };
    }, [userId]);

    const sendTextMessage = useCallback((roomId: number, content: string, replyToMessageId: number | null = null) => {
        const client = clientRef.current;
        const text = content.trim();
        if (!client?.connected || !userId || !text) return false;
        client.publish({ destination: "/app/chat.send", body: JSON.stringify({ roomId, senderId: userId, messageType: "TEXT", content: text, replyToMessageId }) });
        return true;
    }, [userId]);
    const sendTyping = useCallback((roomId: number, typing: boolean, displayName = "") => {
        const client = clientRef.current;
        if (!client?.connected || !userId) return;
        client.publish({ destination: "/app/chat.typing", body: JSON.stringify({ roomId, userId, displayName, typing }) });
    }, [userId]);
    const markReadRealtime = useCallback((roomId: number) => {
        const client = clientRef.current;
        if (client?.connected && userId) client.publish({ destination: "/app/chat.read", body: JSON.stringify({ roomId, userId }) });
        refreshUnread();
    }, [userId, refreshUnread]);
    const value = useMemo(() => ({ connected, client: clientRef.current, unreadCount, toast, dismissToast, refreshUnread, setActiveRoom, sendTextMessage, sendTyping, markReadRealtime }), [connected, unreadCount, toast, dismissToast, refreshUnread, setActiveRoom, sendTextMessage, sendTyping, markReadRealtime]);
    return <ChatSocketContext.Provider value={value}>{children}</ChatSocketContext.Provider>;
}

export const useChatSocket = () => {
    const context = useContext(ChatSocketContext);
    if (!context) throw new Error("useChatSocket phải nằm trong ChatSocketProvider");
    return context;
};
