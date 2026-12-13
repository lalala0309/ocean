import {
    parseApiTimestamp,
} from "../utils/dateTime";

import React, {
    createContext, useCallback, useContext, useEffect, useMemo, useRef, useState,
} from "react";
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

type RoomSnapshot = {
    rooms: ChatRoom[];
    loading: boolean;
    refreshing: boolean;
    error: string;
};
type ChatSocketContextValue = RoomSnapshot & {
    connected: boolean;
    client: Client | null;
    unreadCount: number;
    toast: ChatToast | null;
    dismissToast: () => void;
    refreshUnread: () => void;
    refreshRooms: () => void;
    setActiveRoom: (roomId: number | null) => void;
    sendTextMessage: (roomId: number, content: string, replyToMessageId?: number | null) => boolean;
    sendTyping: (roomId: number, typing: boolean, displayName?: string) => void;
    markReadRealtime: (roomId: number) => void;
};
const ChatSocketContext = createContext<ChatSocketContextValue | undefined>(undefined);
const validId = (id: unknown) => Number.isSafeInteger(Number(id)) && Number(id) > 0;
const count = (value: unknown) => Math.max(0, Math.floor(Number(value) || 0));
const stamp = (value?: string | null) => parseApiTimestamp(value || "") || 0;
const empty = (): RoomSnapshot => ({ rooms: [], loading: true, refreshing: false, error: "" });

export function ChatSocketProvider({ children }: { children: React.ReactNode }) {
    const auth = useContext(AuthContext);
    const userId = Number(auth?.user?.authId);
    const accessToken = auth?.accessToken;
    const [connected, setConnected] = useState(false);
    const [snapshot, setSnapshot] = useState<RoomSnapshot>(empty);
    const snapshotOwner = useRef<{ userId: number; token: typeof accessToken } | null>(null);
    const currentSnapshot = snapshotOwner.current?.userId === userId && snapshotOwner.current?.token === accessToken
        ? snapshot
        : { ...empty(), loading: validId(userId) && Boolean(accessToken) };
    const [toast, setToast] = useState<ChatToast | null>(null);
    const clientRef = useRef<Client | null>(null);
    const activeRoom = useRef<number | null>(null);
    const refreshRef = useRef<(manual?: boolean) => void>(() => {});
    const dismissToast = useCallback(() => setToast(null), []);
    const refreshUnread = useCallback(() => refreshRef.current(), []);
    const refreshRooms = useCallback(() => refreshRef.current(true), []);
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
        snapshotOwner.current = { userId, token: accessToken };
        setSnapshot(empty());
        setConnected(false);
        setToast(null);
        activeRoom.current = null;
        if (!validId(userId) || !accessToken) {
            setSnapshot({ ...empty(), loading: false });
            return;
        }

        let disposed = false;
        let running = false;
        let pending = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let controller: AbortController | undefined;
        let latestEvent: any = null;
        let subscriptions: StompSubscription[] = [];
        const seen = new Set<string>();
        let client: Client | null = null;

        // REST response is the source of truth for room previews and unread counts.
        // Do not increment unread counters again in individual screens.
        const flush = async () => {
            if (disposed || running) return;
            running = true;
            pending = false;
            const event = latestEvent;
            latestEvent = null;
            const request = new AbortController();
            controller = request;
            try {
                const response = await getMyChatRooms(userId, request.signal);
                if (disposed || request.signal.aborted) return;
                if (!Array.isArray(response.data)) throw new Error("Dữ liệu phòng chat không hợp lệ.");
                const unique = new Map<number, ChatRoom>();
                for (const room of response.data) {
                    if (validId(room.roomId)) unique.set(Number(room.roomId), room);
                }
                const rooms = Array.from(unique.values()).sort(
                    (a, b) => stamp(b.lastMessageAt) - stamp(a.lastMessageAt),
                );
                setSnapshot({ rooms, loading: false, refreshing: false, error: "" });
                if (event && AppState.currentState === "active" && activeRoom.current !== Number(event.roomId)) {
                    const room = unique.get(Number(event.roomId));
                    if (room && count(room.unreadCount) > 0) {
                        const next: ChatToast = {
                            ...room,
                            ...event,
                            roomId: Number(room.roomId),
                            lastMessage: event.lastMessage ?? room.lastMessage,
                        };
                        setToast(next);
                        emitChatToast(next);
                    }
                }
            } catch {
                if (!disposed && !request.signal.aborted) {
                    setSnapshot(previous => ({
                        ...previous,
                        loading: false,
                        refreshing: false,
                        error: "Không thể tải danh sách đoạn chat. Vui lòng thử lại.",
                    }));
                }
            } finally {
                running = false;
                if (pending && !disposed) schedule();
            }
        };
        const schedule = (manual = false) => {
            if (disposed) return;
            if (manual) setSnapshot(previous => ({ ...previous, refreshing: !previous.loading, error: "" }));
            pending = true;
            if (timer || running) return;
            timer = setTimeout(() => {
                timer = undefined;
                void flush();
            }, 250);
        };
        refreshRef.current = schedule;

        try {
            client = createChatClient(userId);
            clientRef.current = client;
            const socket = client;
            socket.onConnect = () => {
                if (disposed) return;
                setConnected(true);
                subscriptions = [
                    socket.subscribe(`/topic/chat/users/${userId}/rooms`, (message: IMessage) => {
                        try {
                            const event = JSON.parse(message.body);
                            if (disposed || !validId(event?.roomId)) return;
                            const sender = Number(event.senderId ?? event.lastSenderId);
                            const roomId = Number(event.roomId);
                            const kind = String(event.eventType ?? "").toUpperCase();
                            const isMessage = !kind || ["NEW_MESSAGE", "MESSAGE_SENT", "ROOM_UPDATE", "ROOM_UPDATED"].includes(kind);
                            const key = event.messageId != null
                                ? `${roomId}:${event.messageId}`
                                : event.lastMessageAt
                                    ? `${roomId}:${sender}:${event.lastMessageAt}:${event.lastMessage}`
                                    : null;
                            const duplicate = key != null && seen.has(key);
                            if (key && !duplicate) {
                                seen.add(key);
                                if (seen.size > 200) seen.delete(seen.values().next().value!);
                            }
                            // Even duplicate previews can carry a changed read state.
                            emitChatRoomUpdate(event);
                            if (!duplicate && isMessage && validId(sender) && sender !== userId && activeRoom.current !== roomId && AppState.currentState === "active" && (event.lastMessage != null || event.messageType === "IMAGE")) {
                                latestEvent = event;
                            }
                            schedule();
                        } catch { /* Ignore invalid frames. */ }
                    }),
                    socket.subscribe(`/topic/chat/users/${userId}/moderation-errors`, message => {
                        try { if (!disposed) emitChatModeration(JSON.parse(message.body)); } catch {}
                    }),
                    socket.subscribe("/topic/chat/presence", message => {
                        try { if (!disposed) emitChatPresence(JSON.parse(message.body)); } catch {}
                    }),
                ];
                socket.publish({ destination: "/app/chat.online", body: JSON.stringify({ userId }) });
                schedule();
            };
            socket.onDisconnect = socket.onWebSocketClose = () => {
                if (!disposed) setConnected(false);
            };
            socket.onWebSocketError = () => { if (!disposed) setConnected(false); };
            socket.onStompError = () => { if (!disposed) setConnected(false); };
            socket.activate();
        } catch {
            // REST list remains usable even if socket configuration is invalid.
            clientRef.current = null;
        }
        schedule();
        // Preserve existing reconciliation cadence; no second polling loop in screen.
        const poll = setInterval(() => {
            if (AppState.currentState === "active") schedule();
        }, 15000);
        const app = AppState.addEventListener("change", state => {
            if (state === "active") schedule();
            else {
                latestEvent = null;
                setToast(null);
            }
        });
        return () => {
            disposed = true;
            refreshRef.current = () => {};
            controller?.abort();
            clearInterval(poll);
            if (timer) clearTimeout(timer);
            app.remove();
            try {
                if (client?.connected) {
                    client.publish({ destination: "/app/chat.offline", body: JSON.stringify({ userId }) });
                    subscriptions.forEach(sub => sub.unsubscribe());
                }
            } catch {}
            clientRef.current = null;
            if (client) void client.deactivate();
        };
    }, [userId, accessToken]);

    const sendTextMessage = useCallback((roomId: number, content: string, replyToMessageId: number | null = null) => {
        const client = clientRef.current;
        const text = content.trim();
        if (!client?.connected || !validId(userId) || !validId(roomId) || !text) return false;
        try {
            client.publish({
                destination: "/app/chat.send",
                body: JSON.stringify({ roomId, senderId: userId, messageType: "TEXT", content: text, replyToMessageId }),
            });
            return true;
        } catch { return false; }
    }, [userId]);
    const sendTyping = useCallback((roomId: number, typing: boolean, displayName = "") => {
        const client = clientRef.current;
        if (!client?.connected || !validId(userId) || !validId(roomId)) return;
        try {
            client.publish({ destination: "/app/chat.typing", body: JSON.stringify({ roomId, userId, displayName, typing }) });
        } catch {}
    }, [userId]);
    // Preserve this public method for the existing conversation screen.
    const markReadRealtime = useCallback((roomId: number) => {
        const client = clientRef.current;
        if (client?.connected && validId(userId) && validId(roomId)) {
            try {
                client.publish({ destination: "/app/chat.read", body: JSON.stringify({ roomId, userId }) });
            } catch {}
        }
        refreshUnread();
    }, [userId, refreshUnread]);
    const unreadCount = useMemo(() => currentSnapshot.rooms.reduce((sum, room) => sum + count(room.unreadCount), 0), [currentSnapshot.rooms]);
    const value = useMemo(() => ({
        ...currentSnapshot,
        connected,
        client: clientRef.current,
        unreadCount,
        toast,
        dismissToast,
        refreshUnread,
        refreshRooms,
        setActiveRoom,
        sendTextMessage,
        sendTyping,
        markReadRealtime,
    }), [currentSnapshot, connected, unreadCount, toast, dismissToast, refreshUnread, refreshRooms, setActiveRoom, sendTextMessage, sendTyping, markReadRealtime]);

    return <ChatSocketContext.Provider value={value}>{children}</ChatSocketContext.Provider>;
}

export const useChatSocket = () => {
    const context = useContext(ChatSocketContext);
    if (!context) throw new Error("useChatSocket phải nằm trong ChatSocketProvider");
    return context;
};
