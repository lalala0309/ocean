import { useLocation, useNavigate } from "react-router-dom";

import {
    AlertCircle,
    ArrowLeft,
    Copy,
    Download,
    Image,
    MessageSquare,
    MoreVertical,
    Reply,
    Search,
    Send,
    Smile,
    TriangleAlert,
    Undo2,
    X,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
    revokeMessage,
    uploadChatImages,
} from "../../api/ChatApi";
import { resolveApiUrl } from "../../api/apiClient";
import ChatEmojiPicker from "../../components/chat/ChatEmojiPicker";
import ChatFilePreview from "../../components/chat/ChatFilePreview";
import ChatSafeAvatar from "../../components/chat/ChatSafeAvatar";
import ChatUnreadBadge from "../../components/chat/ChatUnreadBadge";
import { useAuth } from "../../context/AuthContext";
import useChatPaneVisible from "../../hooks/useChatPaneVisible";
import useChatRequests, { isChatCanceled, mergeChatMessages, sameChatId } from "../../hooks/useChatRequests";
import { createChatClient } from "../../websocket/chatSocket";

export default function MessagesIndividual() {
    const { user, token } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const [subFilter, setSubFilter] = useState("all");
    const [rooms, setRooms] = useState([]);
    const [selectedChat, setSelectedChat] = useState(null);
    const [messages, setMessages] = useState([]);
    const [messageInput, setMessageInput] = useState("");
    const [wsConnected, setWsConnected] = useState(false);

    const [moderationNotice, setModerationNotice] = useState(null);

    const [showEmoji, setShowEmoji] = useState(false);
    const pickerRef = useRef(null);
    const inputRef = useRef(null);

    const clientRef = useRef(null);
    const bottomRef = useRef(null);
    const messageListRef = useRef(null);
    const skipAutoScrollRef = useRef(false);
    const isNearBottomRef = useRef(true);
    const messageRefs = useRef({});

    const [hasMoreMessages, setHasMoreMessages] = useState(false);
    const [nextBeforeMessageId, setNextBeforeMessageId] = useState(null);
    const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);

    const [selectedImages, setSelectedImages] = useState([]);
    const [menuMessageId, setMenuMessageId] = useState(null);
    const [typingUser, setTypingUser] = useState(null);
    const incomingTypingTimeoutRef = useRef(null);
    const outgoingTypingTimeoutRef = useRef(null);
    const isTypingRef = useRef(false);

    const [lastReadByOtherAt, setLastReadByOtherAt] = useState(null);
    const [replyingTo, setReplyingTo] = useState(null);

    const [searchQuery, setSearchQuery] = useState("");
    const [showMessageSearch, setShowMessageSearch] = useState(false);
    const [messageSearchKeyword, setMessageSearchKeyword] = useState("");
    const [messageSearchResults, setMessageSearchResults] = useState([]);
    const [searchingMessages, setSearchingMessages] = useState(false);
    const [hasSearchedMessages, setHasSearchedMessages] = useState(false);
    const [highlightMessageId, setHighlightMessageId] = useState(null);

    // FE01/02/08/09: mọi GET và read của trang được điều phối theo phiên/phòng.
    const chat = useChatRequests(token, user?.authId, selectedChat?.roomId);
    const roomsRef = useRef(rooms);
    const activeRoomRef = useRef(selectedChat?.roomId);
    const roomLoadRef = useRef(null);
    const latestLoadRef = useRef(null);
    const olderLoadRef = useRef(null);
    const searchRunRef = useRef(null);
    const moderationTimerRef = useRef(null);
    const highlightTimerRef = useRef(null);
    const scrollAnchorRef = useRef(null);
    const pendingHighlightRef = useRef(null);
    const hasConnectedRef = useRef(false);
    const [roomLoadError, setRoomLoadError] = useState("");
    const [messageLoadError, setMessageLoadError] = useState("");
    const [mobileView, setMobileView] = useState("list");
    const sendRequestRef = useRef(null);

    const paneVisible = useChatPaneVisible(mobileView, 1024);
    const paneVisibleRef = useRef(paneVisible);
    const seenRealtimeRef = useRef(new Set());
    const initialMessagesLoadedRef = useRef(false);
    useLayoutEffect(() => { paneVisibleRef.current = paneVisible; }, [paneVisible]);

    useLayoutEffect(() => { roomsRef.current = rooms; }, [rooms]);
    useLayoutEffect(() => {
        activeRoomRef.current = selectedChat?.roomId;
        latestLoadRef.current = null;
        initialMessagesLoadedRef.current = false;
        seenRealtimeRef.current.clear();
        olderLoadRef.current = null;
        searchRunRef.current = null;
        scrollAnchorRef.current = null;
        pendingHighlightRef.current = null;
        skipAutoScrollRef.current = false;
        isNearBottomRef.current = true;
        // callback refs remove DOM nodes during commit; do not clear the whole map here.
        clearTimeout(incomingTypingTimeoutRef.current);
        clearTimeout(highlightTimerRef.current);
        clearTimeout(moderationTimerRef.current);
        setMessages([]);
        setTypingUser(null);
        setLastReadByOtherAt(null);
        setHasMoreMessages(false);
        setNextBeforeMessageId(null);
        setLoadingOlderMessages(false);
        setMessageSearchResults([]);
        setSearchingMessages(false);
        setHasSearchedMessages(false);
        setMessageSearchKeyword("");
        setShowMessageSearch(false);
        setHighlightMessageId(null);
        setMenuMessageId(null);
        setReplyingTo(null);
        setSelectedImages([]);
        setMessageLoadError("");
        setModerationNotice(null);
        clearTimeout(outgoingTypingTimeoutRef.current);
        isTypingRef.current = false;
        setMessageInput("");
        setShowEmoji(false);
        sendRequestRef.current = null;
        return () => {
            latestLoadRef.current = null;
            olderLoadRef.current = null;
            searchRunRef.current = null;
            clearTimeout(incomingTypingTimeoutRef.current);
            clearTimeout(highlightTimerRef.current);
            clearTimeout(moderationTimerRef.current);
            clearTimeout(outgoingTypingTimeoutRef.current);
            sendRequestRef.current = null;
        };
    }, [token, user?.authId, selectedChat?.roomId]);

    useEffect(() => {
        // Hủy tìm kiếm cũ ngay khi từ khóa thay đổi hoặc panel đóng.
        chat.cancelSearch();
        searchRunRef.current = null;
        setSearchingMessages(false);
        setMessageSearchResults([]);
        setHasSearchedMessages(false);
    }, [messageSearchKeyword, showMessageSearch, selectedChat?.roomId, chat.cancelSearch]);

    // Đọc deep-link của toast/booking kể cả khi vẫn đang ở cùng route.
    useEffect(() => {
        const target = location.state?.openedRoomId;
        if (target != null) {
            if (!roomsRef.current.some(r => sameChatId(r.roomId, target))) {
                void loadRooms({ force: true });
            }
        }
    }, [location.key, token, user?.authId]);

    useEffect(() => {
        const target = location.state?.openedRoomId;
        if (target == null) return;
        const found = rooms.find(r => sameChatId(r.roomId, target));
        if (!found) return;
        setSelectedChat(found);
        setMobileView("chat");
        navigate("/provider/messages-individual", { replace: true, state: null });
    }, [rooms, location.state?.openedRoomId]);

    function notifyRead(id, incoming = false) {
        // REST là nguồn duy nhất; không gửi thêm /app/chat.read cho cùng lần đọc.
        if (!paneVisibleRef.current) return;
        return chat.read(id, roomId => { if (paneVisibleRef.current) clearUnreadRoom(roomId); }, incoming);
    }

    function roomUpdate(list, event) {
        return list.map(item => {
            if (!sameChatId(item.roomId, event.roomId)) return item;
            const previousAt = Date.parse(item.lastMessageAt || "");
            const eventAt = Date.parse(event.lastMessageAt || "");
            if (Number.isFinite(previousAt) && Number.isFinite(eventAt) && eventAt < previousAt) return item;
            // Room-update DTO chưa có messageId; tránh tăng lại cùng preview.
            // Đồng bộ lại số unread từ server sau reconnect.
            const samePreview = item.lastMessageAt === event.lastMessageAt &&
                sameChatId(item.lastSenderId, event.senderId) && item.lastMessage === event.lastMessage;
            const own = sameChatId(event.senderId, user?.authId);
            return {
                ...item, lastMessage: event.lastMessage, lastMessageAt: event.lastMessageAt,
                lastSenderId: event.senderId,
                unreadCount: own ? 0 :
                    (item.unreadCount || 0) + (samePreview ? 0 : 1),
            };
        }).sort((a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0));
    }

    useEffect(() => {
        if (!token || !user?.authId) return;
        void loadRooms();
        return () => { roomLoadRef.current = null; };
    }, [token, user?.authId]);

    useEffect(() => {
        if (!token || !user?.authId) return;
        let active = true;
        setWsConnected(false);
        const client = createChatClient(user.authId);
        hasConnectedRef.current = false;
        clientRef.current = client;
        client.onConnect = () => { if (active) setWsConnected(true); };
        client.onDisconnect = client.onWebSocketClose = () => { if (active) setWsConnected(false); };
        client.onStompError = (frame) => { if (active) console.error("Chat STOMP error:", frame.headers?.message); };
        client.activate();
        return () => {
            active = false;
            if (clientRef.current === client) clientRef.current = null;
            void client.deactivate();
        };
    }, [token, user?.authId]);

    useEffect(() => {
        const handleClickOutsideMenu = () => setMenuMessageId(null);

        document.addEventListener("click", handleClickOutsideMenu);

        return () => {
            document.removeEventListener("click", handleClickOutsideMenu);
        };
    }, []);

    useEffect(() => {
        const client = clientRef.current;
        if (!wsConnected || !client?.connected || !user?.authId || !token) return;
        const sub = client.subscribe(`/topic/chat/users/${user.authId}/rooms`, (frame) => {
            let event;
            try { event = JSON.parse(frame.body); } catch { return; }
            if (!event?.roomId || !chat.isCurrentSession()) return;
            const request = roomLoadRef.current;
            if (request) request.events.push(event);
            const exists = roomsRef.current.some(item => sameChatId(item.roomId, event.roomId));
            chat.invalidateRooms();
            if (exists) {
                chat.updateCachedRooms(previous => roomUpdate(previous, event));
                setRooms(prev => roomUpdate(prev, event));
            } else if (request) {
                request.reload = true;
            } else {
                void loadRooms({ force: true, showLoading: false });
            }
            // NEW_MESSAGE room subscription handles read for the open conversation.
        });
        return () => { if (client.connected) sub.unsubscribe(); };
    }, [wsConnected, token, user?.authId]);

    useEffect(() => {
        const client = clientRef.current;
        if (!wsConnected || !client?.connected || !user?.authId || !token) return;

        const moderationSub = client.subscribe(
            `/topic/chat/users/${user.authId}/moderation-errors`,
            (frame) => {
                if (!chat.isCurrentSession()) return;
                let event;
                try { event = JSON.parse(frame.body); } catch { return; }

                setModerationNotice({
                    type: event.decision,
                    message:
                        event.decision === "BLOCKED"
                            ? "Tin nhắn vi phạm tiêu chuẩn cộng đồng."
                            : "Cảnh báo: Tin nhắn có thể vi phạm tiêu chuẩn cộng đồng.",
                });

                clearTimeout(moderationTimerRef.current);
                moderationTimerRef.current = setTimeout(() => {
                    setModerationNotice(null);
                }, 4000);
            }
        );

        return () => {
            if (client.connected) moderationSub.unsubscribe();
            clearTimeout(moderationTimerRef.current);
        };
    }, [wsConnected, token, user?.authId]);

    useEffect(() => {
        if (!selectedChat?.roomId || !token || !user?.authId) return;
        void loadMessages(selectedChat.roomId);
    }, [token, user?.authId, selectedChat?.roomId]);

    useEffect(() => {
        if (paneVisible && selectedChat?.roomId && token && user?.authId) void notifyRead(selectedChat.roomId);
    }, [paneVisible, token, user?.authId, selectedChat?.roomId]);

    useEffect(() => {
        if (!selectedChat?.roomId || !token || !user?.authId) return;
        const subscribedRoomId = selectedChat.roomId;
        const subscribedClient = clientRef.current;
        if (!wsConnected || !subscribedClient?.connected) return;

        const messageSubscription = subscribedClient.subscribe(
            `/topic/chat/rooms/${subscribedRoomId}`,
            (frame) => {
                if (!chat.isCurrentRoom(subscribedRoomId)) return;
                let event;
                try { event = JSON.parse(frame.body); } catch { return; }
                if (!event?.message?.messageId) return;
                const incoming = event.message;
                if (incoming.roomId != null && !sameChatId(incoming.roomId, subscribedRoomId)) return;
                if (event.eventType === "NEW_MESSAGE" || event.eventType === "REVOKED_MESSAGE") {
                    const eventKey = `${event.eventType}:${incoming.messageId}`;
                    const seen = seenRealtimeRef.current;
                    if (seen.has(eventKey)) return;
                    seen.add(eventKey);
                    if (seen.size > 512) seen.delete(seen.values().next().value);
                    if (latestLoadRef.current) latestLoadRef.current.events.push(event);
                    if (olderLoadRef.current) olderLoadRef.current.events.push(event);
                    setMessages(prev => event.eventType === "NEW_MESSAGE"
                        ? mergeChatMessages(prev, [incoming])
                        : prev.map(m => sameChatId(m.messageId, incoming.messageId) ? incoming : m));
                    if (event.eventType === "NEW_MESSAGE" && !sameChatId(incoming.senderId, user.authId)) {
                        void notifyRead(subscribedRoomId, true);
                    }
                    chat.invalidateRooms();
                }
            }
        );

        const typingSubscription = subscribedClient.subscribe(
            `/topic/chat/rooms/${selectedChat.roomId}/typing`,
            (frame) => {
                if (!chat.isCurrentRoom(subscribedRoomId)) return;
                let event;
                try { event = JSON.parse(frame.body); } catch { return; }

                if (sameChatId(event.userId, user.authId)) return;

                if (event.typing) {
                    setTypingUser(event.displayName);

                    clearTimeout(incomingTypingTimeoutRef.current);

                    incomingTypingTimeoutRef.current = setTimeout(() => {
                        setTypingUser(null);
                    }, 2000);
                } else {
                    setTypingUser(null);
                }
            }
        );

        const readSubscription = subscribedClient.subscribe(
            `/topic/chat/rooms/${selectedChat.roomId}/read`,
            (frame) => {
                if (!chat.isCurrentRoom(subscribedRoomId)) return;
                let event;
                try { event = JSON.parse(frame.body); } catch { return; }

                if (sameChatId(event.userId, user.authId)) return;

                setLastReadByOtherAt(event.readAt);
            }
        );

        return () => {
            if (subscribedClient.connected) {
                messageSubscription.unsubscribe();
                typingSubscription.unsubscribe();
                readSubscription.unsubscribe();
            }
            clearTimeout(incomingTypingTimeoutRef.current);
        };
    }, [selectedChat?.roomId, wsConnected, token, user?.authId]);

    useEffect(() => {
        if (!wsConnected) return;
        if (hasConnectedRef.current) {
            void loadRooms({ force: true, showLoading: false });
            if (activeRoomRef.current) {
                void loadMessages(activeRoomRef.current, true);
                void notifyRead(activeRoomRef.current);
            }
        } else if (activeRoomRef.current && initialMessagesLoadedRef.current) {
            // Lần đầu kết nối sau khi HTTP hoàn tất: lấy snapshot để lấp khoảng trống trước SUBSCRIBE.
            void loadMessages(activeRoomRef.current, true);
        }
        hasConnectedRef.current = true;
    }, [wsConnected, token, user?.authId]);

    // Giữ scroll anchor khi prepend; không cuộn document/outer layout.
    useLayoutEffect(() => {
        const container = messageListRef.current;
        if (!container) return;
        if (pendingHighlightRef.current != null) {
            const id = pendingHighlightRef.current;
            if (messageRefs.current[id]) {
                pendingHighlightRef.current = null;
                scrollAnchorRef.current = null;
                skipAutoScrollRef.current = false;
                scrollToMessage(id);
                return;
            }
        }
        const anchor = scrollAnchorRef.current;
        if (anchor) {
            scrollAnchorRef.current = null;
            skipAutoScrollRef.current = false;
            container.scrollTop = anchor.top + container.scrollHeight - anchor.height;
            return;
        }
        if (skipAutoScrollRef.current) { skipAutoScrollRef.current = false; return; }
        if (messages.length && isNearBottomRef.current) container.scrollTop = container.scrollHeight;
    }, [messages]);

    const getImageUrl = resolveApiUrl;

    const handleEmojiClick = (emojiData) => {
        setMessageInput((prev) => prev + emojiData.emoji);

        requestAnimationFrame(() => {
            inputRef.current?.focus();
        });
    };

    const hasRealMessage = (room) => {
        const lastMessage = (room.lastMessage || "").trim();

        return (
            room.lastMessageAt &&
            lastMessage &&
            lastMessage !== "Chưa có tin nhắn"
        );
    };

    const loadRooms = async ({ force = false, keepSelected = true } = {}) => {
        if (!chat.isCurrentSession()) return;
        if (roomLoadRef.current) {
            if (force) roomLoadRef.current.reload = true;
            return;
        }
        const request = { events: [], reload: false };
        roomLoadRef.current = request;
        setRoomLoadError("");
        try {
            const result = await chat.fetchRooms({ force });
            if (result == null || roomLoadRef.current !== request || !chat.isCurrentSession()) return;
            let data = result;
            for (const event of request.events) data = roomUpdate(data, event);
            if (request.events.length) chat.updateCachedRooms(() => data);
            data = data.filter(room => room.roomType === "STORE_CUSTOMER" || room.roomType === "BOOKING_STAFF_CUSTOMER").filter(hasRealMessage);
            setRooms(data);
            setSelectedChat(current => keepSelected && current ? data.find(r => sameChatId(r.roomId, current.roomId)) || current : null);
        } catch (error) {
            if (!isChatCanceled(error) && chat.isCurrentSession() && roomLoadRef.current === request) setRoomLoadError("Không thể tải danh sách phòng chat.");
        } finally {
            if (roomLoadRef.current === request) {
                roomLoadRef.current = null;
                if (request.reload && chat.isCurrentSession()) void loadRooms({ force: true, showLoading: false });
            }
        }
    };

    const loadMessages = async (roomId, refresh = false) => {
        if (!chat.isCurrentRoom(roomId)) return;
        if (latestLoadRef.current) {
            if (refresh) latestLoadRef.current.refresh = true;
            return;
        }
        // Reconnect invalidates older cursors; ignore their in-flight responses.
        if (refresh) {
            olderLoadRef.current = null;
            setLoadingOlderMessages(false);
            scrollAnchorRef.current = null;
            pendingHighlightRef.current = null;
            isNearBottomRef.current = true;
        }
        const request = { events: [], refresh: false };
        latestLoadRef.current = request;
        setMessageLoadError("");
        try {
            const page = await chat.fetchMessages(roomId, null, 15);
            if (!page || latestLoadRef.current !== request || !chat.isCurrentRoom(roomId)) return;
            const events = request.events.slice();
            setMessages(prev => {
                let next = refresh ? mergeChatMessages(page.messages || []) : mergeChatMessages(prev, page.messages || []);
                for (const event of events) {
                    if (event.eventType === "NEW_MESSAGE") next = mergeChatMessages(next, [event.message]);
                    else next = next.map(m => sameChatId(m.messageId, event.message.messageId) ? event.message : m);
                }
                return next;
            });
            // Snapshot mới giữ cursor liền mạch và loại dữ liệu đã thu hồi khi offline.
            initialMessagesLoadedRef.current = true;
            setHasMoreMessages(Boolean(page.hasMore));
            setNextBeforeMessageId(page.nextBeforeMessageId ?? null);
        } catch (error) {
            if (!isChatCanceled(error) && chat.isCurrentRoom(roomId) && latestLoadRef.current === request) setMessageLoadError("Không thể tải tin nhắn.");
        } finally {
            if (latestLoadRef.current === request) {
                latestLoadRef.current = null;
                if (request.refresh && chat.isCurrentRoom(roomId)) void loadMessages(roomId, true);
            }
        }
    };

    const loadOlderMessages = async () => {
        const roomId = selectedChat?.roomId;
        if (!roomId || !hasMoreMessages || nextBeforeMessageId == null || olderLoadRef.current || latestLoadRef.current) return;
        const container = messageListRef.current;
        if (!container || !chat.isCurrentRoom(roomId)) return;
        const request = { events: [] };
        olderLoadRef.current = request;
        setLoadingOlderMessages(true);
        setMessageLoadError("");
        try {
            const page = await chat.fetchMessages(roomId, nextBeforeMessageId, 15);
            if (!page || olderLoadRef.current !== request || !chat.isCurrentRoom(roomId)) return;
            // Đo ngay trước khi prepend, không dùng scrollTop từ lúc bắt đầu HTTP.
            scrollAnchorRef.current = { top: container.scrollTop, height: container.scrollHeight };
            const events = request.events.slice();
            setMessages(prev => {
                let next = mergeChatMessages(page.messages || [], prev);
                for (const event of events) if (event.eventType === "REVOKED_MESSAGE")
                    next = next.map(m => sameChatId(m.messageId, event.message.messageId) ? event.message : m);
                return next;
            });
            const nextCursor = page.nextBeforeMessageId ?? null;
            setHasMoreMessages(Boolean(page.hasMore) && !sameChatId(nextBeforeMessageId, nextCursor));
            setNextBeforeMessageId(nextCursor);
        } catch (error) {
            if (!isChatCanceled(error) && olderLoadRef.current === request && chat.isCurrentRoom(roomId)) setMessageLoadError("Không thể tải tin nhắn cũ.");
        } finally {
            if (olderLoadRef.current === request) { olderLoadRef.current = null; setLoadingOlderMessages(false); }
        }
    };

    const clearUnreadRoom = (roomId) => {
        setRooms(prev => prev.map(room => sameChatId(room.roomId, roomId) && room.unreadCount ? { ...room, unreadCount: 0 } : room));
    };

    const isMessageRevoked = (msg) => {
        return msg?.isDeleted === true || msg?.deleted === true;
    };

    const getRoomName = (room) => {
        if (!room) return "Đoạn chat";

        return (
            room.targetDisplayName ||
            room.roomName ||
            "Khách hàng"
        );
    };

    const getRoomPreview = (room) => {
        const text = room.lastMessage || "Chưa có tin nhắn";

        if (room.lastSenderId === user?.authId) {
            return `Bạn: ${text}`;
        }

        return text;
    };

    const getRoomTypeLabel = (room) => {
        if (room?.roomType === "BOOKING_STAFF_CUSTOMER") {
            return "Khách hàng theo đơn";
        }

        return "Khách hàng";
    };

    const getDisplaySenderName = (msg) => {
        if (!msg) return "Người dùng";

        if (msg.senderId === user?.authId) {
            return user?.fullName || "Bạn";
        }

        return msg.senderName || getRoomName(selectedChat);
    };

    const formatRoomTime = (dateValue) => {
        if (!dateValue) return "";

        const date = new Date(dateValue);
        const now = new Date();

        const sameDay =
            date.getFullYear() === now.getFullYear() &&
            date.getMonth() === now.getMonth() &&
            date.getDate() === now.getDate();

        if (sameDay) {
            return date.toLocaleTimeString("vi-VN", {
                hour: "2-digit",
                minute: "2-digit",
            });
        }

        return date.toLocaleDateString("vi-VN", {
            day: "2-digit",
            month: "2-digit",
        });
    };

    const formatMessageTime = (dateValue) => {
        if (!dateValue) return "";

        return new Date(dateValue).toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
        });
    };

    const isSameDay = (a, b) => {
        const dateA = new Date(a);
        const dateB = new Date(b);

        return (
            dateA.getFullYear() === dateB.getFullYear() &&
            dateA.getMonth() === dateB.getMonth() &&
            dateA.getDate() === dateB.getDate()
        );
    };

    const formatTimeSection = (dateValue) => {
        const date = new Date(dateValue);
        const now = new Date();

        const time = date.toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
        });

        if (isSameDay(date, now)) {
            return `${time} Hôm nay`;
        }

        const yesterday = new Date();
        yesterday.setDate(now.getDate() - 1);

        if (isSameDay(date, yesterday)) {
            return `${time} Hôm qua`;
        }

        return `${time} ${date.toLocaleDateString("vi-VN")}`;
    };

    const shouldShowTimeSection = (currentMsg, previousMsg) => {
        if (!currentMsg?.createdAt) return false;
        if (!previousMsg?.createdAt) return true;

        const currentTime = new Date(currentMsg.createdAt);
        const previousTime = new Date(previousMsg.createdAt);

        const isNewDay = !isSameDay(currentTime, previousTime);
        const diffMinutes =
            (currentTime - previousTime) / 1000 / 60;

        return isNewDay || diffMinutes >= 15;
    };

    const shouldShowInlineTime = (msg, index) => {
        const next = messages[index + 1];

        if (!next) return true;
        if (msg.senderId !== next.senderId) return true;

        const diff =
            (new Date(next.createdAt) - new Date(msg.createdAt)) /
            1000 /
            60;

        if (diff >= 10) return true;
        if (!isSameDay(msg.createdAt, next.createdAt)) return true;

        return false;
    };

    const isSameMessageGroup = (a, b) => {
        if (!a || !b) return false;
        if (a.senderId !== b.senderId) return false;
        if (!isSameDay(a.createdAt, b.createdAt)) return false;

        const diffMinutes =
            Math.abs(
                new Date(a.createdAt) - new Date(b.createdAt)
            ) /
            1000 /
            60;

        return diffMinutes < 10;
    };

    const getMessageGroupPosition = (msg, index) => {
        const previous = messages[index - 1];
        const next = messages[index + 1];

        const samePrev = isSameMessageGroup(previous, msg);
        const sameNext = isSameMessageGroup(msg, next);

        if (!samePrev && !sameNext) return "single";
        if (!samePrev && sameNext) return "first";
        if (samePrev && sameNext) return "middle";

        return "last";
    };

    const shouldShowAvatar = (msg, index) => {
        if (msg.senderId === user?.authId) return false;

        const next = messages[index + 1];

        if (!next) return true;

        return !isSameMessageGroup(msg, next);
    };

    const filteredChats = rooms.filter((room) => {
        const keyword = searchQuery.trim().toLowerCase();

        const roomName = getRoomName(room).toLowerCase();
        const lastMessage = (room.lastMessage || "").toLowerCase();

        const matchSearch =
            !keyword ||
            roomName.includes(keyword) ||
            lastMessage.includes(keyword);

        if (!matchSearch) return false;

        if (subFilter === "unread") {
            return room.unreadCount > 0;
        }

        if (subFilter === "read") {
            return !room.unreadCount || room.unreadCount === 0;
        }

        return true;
    });

    const handleSelectChat = (room) => {
        if (!room?.roomId) return;
        if (sameChatId(selectedChat?.roomId, room.roomId)) void notifyRead(room.roomId);
        setSelectedChat(room);
        setMobileView("chat");
    };

    const sendTypingStatus = (typing) => {
        if (!clientRef.current?.connected) return;
        if (!selectedChat) return;

        clientRef.current.publish({
            destination: "/app/chat.typing",
            body: JSON.stringify({
                roomId: selectedChat.roomId,
                userId: user.authId,
                displayName: user.fullName,
                typing,
            }),
        });
    };

    const handleCopyMessage = async (msg) => {
        if (!msg?.content || isMessageRevoked(msg)) return;

        await navigator.clipboard.writeText(msg.content);
        setMenuMessageId(null);
    };

    const handleDownloadImage = async (attachment) => {
        try {
            const imageUrl = getImageUrl(attachment.fileUrl);

            const response = await fetch(imageUrl, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = blobUrl;
            link.download =
                attachment.fileName || "chat-image.jpg";

            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            window.URL.revokeObjectURL(blobUrl);
            setMenuMessageId(null);
        } catch (error) {
            alert("Không thể tải ảnh xuống");
        }
    };

    const handleRevokeMessage = async (msg) => {
        const roomId = selectedChat?.roomId;
        if (!chat.isCurrentRoom(roomId)) return;
        try {
            const res = await revokeMessage(
                token,
                msg.messageId,
                user.authId
            );

            if (!chat.isCurrentRoom(roomId)) return;
            chat.invalidateRooms();
            const revokedMessage = res.data;
            if (latestLoadRef.current) latestLoadRef.current.events.push({ eventType: "REVOKED_MESSAGE", message: { ...msg, ...revokedMessage, isDeleted: true, content: null } });
            if (olderLoadRef.current) olderLoadRef.current.events.push({ eventType: "REVOKED_MESSAGE", message: { ...msg, ...revokedMessage, isDeleted: true, content: null } });

            setMessages((prev) =>
                prev.map((m) =>
                    sameChatId(m.messageId, msg.messageId)
                        ? {
                            ...m,
                            ...revokedMessage,
                            isDeleted: true,
                            content: null,
                        }
                        : m
                )
            );

            setMenuMessageId(null);
        } catch (error) {
            console.error(error);
            alert("Không thể thu hồi tin nhắn.");
            setMenuMessageId(null);
        }
    };

    const scrollToMessage = (messageId) => {
        const el = messageRefs.current[messageId];

        if (!el) {
            alert(
                "Tin nhắn này chưa có trong danh sách đang tải."
            );
            return;
        }

        const container = messageListRef.current;
        if (container) {
            const top = container.scrollTop + el.getBoundingClientRect().top - container.getBoundingClientRect().top;
            container.scrollTo({ top: Math.max(0, top - (container.clientHeight - el.clientHeight) / 2), behavior: "smooth" });
        }

        setHighlightMessageId(messageId);

        clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = setTimeout(() => {
            setHighlightMessageId(null);
        }, 2000);
    };

    const scrollToSearchResult = async (messageId) => {
        if (messageRefs.current[messageId]) { scrollToMessage(messageId); return; }
        const roomId = selectedChat?.roomId;
        if (!roomId || olderLoadRef.current || latestLoadRef.current) return;
        const request = { events: [] };
        olderLoadRef.current = request;
        setLoadingOlderMessages(true);
        let cursor = nextBeforeMessageId;
        let more = hasMoreMessages;
        try {
            // Đây là thao tác người dùng chủ động bấm kết quả, không tự tải tất cả
            // lịch sử khi mở phòng. Giữ giới hạn 10 trang như code cũ.
            for (let n = 0; more && cursor != null && n < 10; n++) {
                const page = await chat.fetchMessages(roomId, cursor, 15);
                if (!page || olderLoadRef.current !== request || !chat.isCurrentRoom(roomId)) return;
                const older = page.messages || [];
                const found = older.some(m => sameChatId(m.messageId, messageId));
                if (found) pendingHighlightRef.current = messageId;
                skipAutoScrollRef.current = true;
                const events = request.events.slice();
                setMessages(prev => {
                    let next = mergeChatMessages(older, prev);
                    for (const event of events) if (event.eventType === "REVOKED_MESSAGE")
                        next = next.map(m => sameChatId(m.messageId, event.message.messageId) ? event.message : m);
                    return next;
                });
                more = Boolean(page.hasMore);
                const nextCursor = page.nextBeforeMessageId ?? null;
                setHasMoreMessages(more);
                setNextBeforeMessageId(nextCursor);
                if (found) return;
                if (sameChatId(cursor, nextCursor)) break;
                cursor = nextCursor;
            }
            if (chat.isCurrentRoom(roomId)) alert("Tin nhắn này quá cũ, cần tải thêm lịch sử.");
        } catch (error) {
            if (!isChatCanceled(error) && chat.isCurrentRoom(roomId)) alert("Không thể tải tin nhắn cũ.");
        } finally {
            if (olderLoadRef.current === request) { olderLoadRef.current = null; setLoadingOlderMessages(false); }
        }
    };

    const handleSearchMessages = async () => {
        const roomId = selectedChat?.roomId;
        const keyword = messageSearchKeyword.trim();
        if (!roomId || !keyword) { chat.cancelSearch(); setMessageSearchResults([]); return; }
        const request = { roomId, keyword };
        searchRunRef.current = request;
        try {
            setSearchingMessages(true);
            setHasSearchedMessages(true);
            const result = await chat.fetchSearch(roomId, keyword);
            if (result != null && searchRunRef.current === request && chat.isCurrentRoom(roomId)) setMessageSearchResults(result);
        } catch (error) {
            if (!isChatCanceled(error) && searchRunRef.current === request && chat.isCurrentRoom(roomId)) alert("Không thể tìm kiếm tin nhắn");
        } finally {
            if (searchRunRef.current === request) { searchRunRef.current = null; setSearchingMessages(false); }
        }
    };

    const handleSendMessage = async () => {
        if (!selectedChat?.roomId) return;

        const hasText = messageInput.trim().length > 0;
        const hasImages = selectedImages.length > 0;

        if (!hasText && !hasImages) return;
        if (sendRequestRef.current) return;
        const roomId = selectedChat.roomId;
        if (hasText && !clientRef.current?.connected) {
            alert("WebSocket chưa kết nối, vui lòng thử lại.");
            return;
        }
        const request = {};
        sendRequestRef.current = request;

        try {
            if (hasImages) {
                const res = await uploadChatImages(
                    token,
                    selectedChat.roomId,
                    user.authId,
                    selectedImages,
                    replyingTo?.messageId || null
                );

                if (!(chat.isCurrentRoom(roomId)) || sendRequestRef.current !== request) return;
                chat.invalidateRooms();
                const imageMessage = res.data;
                if (imageMessage?.messageId && latestLoadRef.current) latestLoadRef.current.events.push({ eventType: "NEW_MESSAGE", message: imageMessage });
                if (imageMessage?.messageId && olderLoadRef.current) olderLoadRef.current.events.push({ eventType: "NEW_MESSAGE", message: imageMessage });

                setMessages(prev => mergeChatMessages(prev, [imageMessage]));

                setSelectedImages([]);
                setReplyingTo(null);
            }

            if (hasText) {
                if (!(chat.isCurrentRoom(roomId)) || sendRequestRef.current !== request) return;
                if (!clientRef.current?.connected) {
                    alert(
                        "WebSocket chưa kết nối, vui lòng thử lại."
                    );
                    return;
                }

                clientRef.current.publish({
                    destination: "/app/chat.send",
                    body: JSON.stringify({
                        roomId: selectedChat.roomId,
                        senderId: user.authId,
                        messageType: "TEXT",
                        content: messageInput.trim(),
                        replyToMessageId:
                            replyingTo?.messageId || null,
                    }),
                });

                setMessageInput("");
                setShowEmoji(false);
                setReplyingTo(null);
            }

            isTypingRef.current = false;
            clearTimeout(outgoingTypingTimeoutRef.current);
            sendTypingStatus(false);
        } catch (error) {
            if (!(chat.isCurrentRoom(roomId)) || sendRequestRef.current !== request) return;

            setModerationNotice({
                type: typeof error?.response?.data?.message === "string" && error.response.data.message.includes("vi phạm") ? "BLOCKED" : "REVIEW_REQUIRED",
                message: typeof error?.response?.data?.message === "string" ? error.response.data.message : "Không thể gửi tin nhắn. Vui lòng thử lại.",
            });

            clearTimeout(moderationTimerRef.current);
            moderationTimerRef.current = setTimeout(() => {
                setModerationNotice(null);
            }, 4000);
        } finally {
            if (sendRequestRef.current === request) sendRequestRef.current = null;
        }
    };

    return (
        <div className="h-full min-h-0 min-w-0 box-border flex flex-col pb-3">
            <div className="flex-1 min-h-0 min-w-0 flex bg-white shadow-sm border border-sky/30 rounded-xl overflow-hidden">
                {/* DANH SÁCH CUỘC TRÒ CHUYỆN */}
                <div className={`w-full lg:w-72 xl:w-85 min-h-0 shrink-0 flex-col border-r border-sky/40 bg-white ${mobileView === "list" ? "flex" : "hidden lg:flex"}`}>
                    <div className="shrink-0 px-4 py-3 border-b border-sky/20">
                        <div className="relative">
                            <Search
                                size={16}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-teal/60"
                            />

                            <input
                                type="text"
                                placeholder="Tìm kiếm khách hàng..."
                                value={searchQuery}
                                onChange={(e) =>
                                    setSearchQuery(e.target.value)
                                }
                                className="w-full pl-9 pr-4 py-2.5 bg-beige/40 border border-transparent rounded-full text-sm focus:outline-none focus:bg-white focus:border-sky transition-all text-navy placeholder:text-teal/50"
                            />
                        </div>
                    </div>

                    <div className="px-4 pb-2 pt-4 border-b border-sky/20 flex gap-4 text-xs font-semibold text-teal/80 bg-beige/20">
                        {["all", "unread", "read"].map((filter) => (
                            <button
                                key={filter}
                                onClick={() => setSubFilter(filter)}
                                className={`pb-1.5 border-b-2 transition-all cursor-pointer ${subFilter === filter
                                    ? "border-navy text-navy font-bold"
                                    : "border-transparent hover:text-navy"
                                    }`}
                            >
                                {filter === "all"
                                    ? "Tất cả"
                                    : filter === "unread"
                                        ? "Chưa đọc"
                                        : "Đã đọc"}
                            </button>
                        ))}
                    </div>

                    <div className="min-h-0 overscroll-contain flex-1 overflow-y-auto divide-y divide-sky/10">
                        {roomLoadError && <div className="p-3 text-xs text-red-600">{roomLoadError} <button type="button" className="underline" onClick={() => loadRooms({ force: true })}>Thử lại</button></div>}
                        {filteredChats.length > 0 ? (
                            filteredChats.map((chat) => (
                                <div
                                    key={chat.roomId}
                                    onClick={() =>
                                        handleSelectChat(chat)
                                    }
                                    className={`p-4 flex items-center gap-3 cursor-pointer transition-all ${selectedChat?.roomId ===
                                        chat.roomId
                                        ? "bg-sky/20 text-navy"
                                        : "hover:bg-beige/30"
                                        }`}
                                >
                                    {getImageUrl(
                                        chat.targetAvatarUrl ||
                                        chat.avatarUrl
                                    ) ? (
                                        <ChatSafeAvatar loading="lazy"
                                            src={getImageUrl(
                                                chat.targetAvatarUrl ||
                                                chat.avatarUrl
                                            )}
                                            alt={getRoomName(chat)}
                                            className="w-10 h-10 shrink-0 rounded-full object-cover border border-sky"
                                        />
                                    ) : (
                                        <div className="w-10 h-10 shrink-0 rounded-full bg-teal text-white flex items-center justify-center text-sm font-bold">
                                            {getRoomName(chat).charAt(0)}
                                        </div>
                                    )}

                                    <div className="min-w-0 flex-1">
                                        <div className="flex items-center justify-between gap-2">
                                            <h4
                                                className={`text-sm truncate ${chat.unreadCount > 0
                                                    ? "font-bold text-navy"
                                                    : "font-medium text-navy/80"
                                                    }`}
                                            >
                                                {getRoomName(chat)}
                                            </h4>

                                            <span className="text-xs shrink-0 ml-2 text-teal/60">
                                                {formatRoomTime(
                                                    chat.lastMessageAt
                                                )}
                                            </span>
                                        </div>

                                        <div className="mt-1 flex items-center gap-2">
                                            <p
                                                className={`min-w-0 flex-1 truncate text-xs ${chat.unreadCount > 0
                                                    ? "text-navy font-semibold"
                                                    : "text-teal/80"
                                                    }`}
                                            >
                                                {getRoomPreview(chat)}
                                            </p>
                                        </div>
                                    </div>

                                    <ChatUnreadBadge count={chat.unreadCount} />
                                </div>
                            ))
                        ) : (
                            <div className="p-6 text-center text-sm text-teal/50 flex flex-col items-center gap-2">
                                <MessageSquare
                                    size={24}
                                    className="text-sky"
                                />

                                <p className="text-sm text-teal/50">
                                    Chưa có cuộc trò chuyện với khách hàng.
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* KHU VỰC NHẮN TIN */}
                <div className={`min-h-0 min-w-0 flex-1 flex-col bg-beige/10 ${mobileView === "chat" ? "flex" : "hidden lg:flex"}`}>
                    {selectedChat ? (
                        <>
                            {/* HEADER CUỘC TRÒ CHUYỆN */}
                            <div className="shrink-0 p-4 border-b border-sky/30 bg-white flex items-center justify-between shadow-xs">
                                <div className="flex min-w-0 items-center gap-3">
                                    <button type="button" onClick={() => setMobileView("list")} className="lg:hidden shrink-0 rounded-lg p-2 text-teal hover:bg-beige" aria-label="Quay lại danh sách"><ArrowLeft size={18} /></button>
                                    {getImageUrl(
                                        selectedChat.targetAvatarUrl ||
                                        selectedChat.avatarUrl
                                    ) ? (
                                        <ChatSafeAvatar
                                            src={getImageUrl(
                                                selectedChat.targetAvatarUrl ||
                                                selectedChat.avatarUrl
                                            )}
                                            alt={getRoomName(selectedChat)}
                                            className="w-10 h-10 shrink-0 rounded-full object-cover border-2 border-sky shadow-sm"
                                        />
                                    ) : (
                                        <div className="w-10 h-10 shrink-0 rounded-full bg-navy text-white flex items-center justify-center font-bold shadow-inner">
                                            {getRoomName(selectedChat).charAt(0)}
                                        </div>
                                    )}

                                    <div className="min-w-0">
                                        <h3 className="text-sm md:text-base font-bold text-navy truncate">
                                            {getRoomName(selectedChat)}
                                        </h3>

                                        <p className="text-xs text-teal font-medium">
                                            {getRoomTypeLabel(selectedChat)}
                                        </p>
                                    </div>
                                </div>

                                <button
                                    type="button"
                                    title="Tìm trong cuộc trò chuyện"
                                    onClick={() => {
                                        setShowMessageSearch(!showMessageSearch);
                                        setMessageSearchKeyword("");
                                    }}
                                    className="p-2 text-teal hover:bg-beige rounded-full transition-colors"
                                >
                                    <Search size={20} />
                                </button>
                            </div>

                            {/* TÌM KIẾM TIN NHẮN */}
                            {showMessageSearch && (
                                <div className="shrink-0 space-y-3 border-b border-sky bg-white p-3">
                                    <div className="flex items-center gap-2">
                                        <div className="relative min-w-0 flex-1">
                                            <Search
                                                size={16}
                                                className="absolute left-3 top-1/2 -translate-y-1/2 text-teal/60"
                                            />

                                            <input
                                                type="text"
                                                value={messageSearchKeyword}
                                                onChange={(e) =>
                                                    setMessageSearchKeyword(
                                                        e.target.value
                                                    )
                                                }
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter" && !e.repeat && !e.nativeEvent.isComposing) {
                                                        handleSearchMessages();
                                                    }
                                                }}
                                                placeholder="Tìm tin nhắn..."
                                                className="w-full pl-9 pr-3 py-2 bg-beige/40 border border-sky rounded-xl text-sm focus:outline-none focus:border-teal text-navy"
                                            />
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleSearchMessages}
                                            className="px-3 py-2 bg-teal text-white rounded-xl text-sm hover:bg-navy"
                                        >
                                            Tìm
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() => {
                                                setShowMessageSearch(false);
                                                setMessageSearchKeyword("");
                                                setMessageSearchResults([]);
                                                setHasSearchedMessages(false);
                                            }}
                                            className="p-2 text-teal hover:text-red-500"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>

                                    {searchingMessages ? (
                                        <p className="text-xs text-teal">
                                            Đang tìm...
                                        </p>
                                    ) : hasSearchedMessages &&
                                        messageSearchResults.length === 0 ? (
                                        <p className="text-[10px] text-slate-500">
                                            Không có kết quả phù hợp.
                                        </p>
                                    ) : (
                                        messageSearchResults.length > 0 && (
                                            <div className="max-h-48 space-y-1 overflow-y-auto">
                                                {messageSearchResults.map(
                                                    (msg) => (
                                                        <button
                                                            key={msg.messageId}
                                                            type="button"
                                                            onClick={() => {
                                                                scrollToSearchResult(
                                                                    msg.messageId
                                                                );
                                                                setMessageSearchKeyword(
                                                                    ""
                                                                );
                                                                setMessageSearchResults(
                                                                    []
                                                                );
                                                                setShowMessageSearch(
                                                                    false
                                                                );
                                                            }}
                                                            className="w-full text-left p-2 rounded-xl hover:bg-beige/50 transition"
                                                        >
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-xs font-semibold text-teal truncate">
                                                                    {msg.senderName ||
                                                                        "Người dùng"}
                                                                </span>

                                                                <span className="text-[10px] text-slate-500 shrink-0">
                                                                    {formatTimeSection(
                                                                        msg.createdAt
                                                                    )}
                                                                </span>
                                                            </div>

                                                            <p className="text-sm text-navy truncate">
                                                                {msg.messageType ===
                                                                    "IMAGE"
                                                                    ? "Hình ảnh"
                                                                    : msg.content}
                                                            </p>
                                                        </button>
                                                    )
                                                )}
                                            </div>
                                        )
                                    )}
                                </div>
                            )}

                            {/* DANH SÁCH TIN NHẮN */}
                            <div
                                ref={messageListRef}
                                onScroll={(e) => {
                                    const el = e.currentTarget;

                                    const distanceFromBottom =
                                        el.scrollHeight -
                                        el.scrollTop -
                                        el.clientHeight;

                                    isNearBottomRef.current =
                                        distanceFromBottom < 120;

                                    if (el.scrollTop <= 80) {
                                        loadOlderMessages();
                                    }
                                }}
                                className="flex-1 min-h-0 min-w-0 overscroll-contain p-4 overflow-y-auto flex flex-col gap-1"
                            >
                                {messageLoadError && <div className="p-2 text-xs text-red-600">{messageLoadError} <button type="button" className="underline" onClick={() => loadMessages(selectedChat?.roomId, true)}>Thử lại</button></div>}
                                {loadingOlderMessages && (
                                    <div className="space-y-2 py-2">
                                        <div className="flex justify-start">
                                            <div className="h-8 w-40 animate-pulse rounded-xl bg-slate-200" />
                                        </div>

                                        <div className="flex justify-end">
                                            <div className="h-9 w-48 animate-pulse rounded-xl bg-slate-200" />
                                        </div>
                                    </div>
                                )}

                                {messages.length > 0 ? (
                                    messages.map((msg, index) => {
                                        const previousMsg =
                                            messages[index - 1];

                                        const showTimeSection =
                                            shouldShowTimeSection(
                                                msg,
                                                previousMsg
                                            );

                                        const showInlineTime =
                                            shouldShowInlineTime(msg, index);

                                        const isMine =
                                            msg.senderId === user?.authId;

                                        const isRevoked =
                                            isMessageRevoked(msg);

                                        const groupPosition =
                                            getMessageGroupPosition(
                                                msg,
                                                index
                                            );

                                        const showAvatar =
                                            shouldShowAvatar(msg, index);

                                        const senderAvatar =
                                            msg.senderAvatar ||
                                            selectedChat.targetAvatarUrl;

                                        const isLastMessage =
                                            index === messages.length - 1;

                                        const showSeen =
                                            isMine &&
                                            isLastMessage &&
                                            lastReadByOtherAt &&
                                            new Date(lastReadByOtherAt) >=
                                            new Date(msg.createdAt) &&
                                            !isRevoked;

                                        return (
                                            <div
                                                key={msg.messageId}
                                                ref={(el) => {
                                                    if (el) messageRefs.current[msg.messageId] = el;
                                                    else delete messageRefs.current[msg.messageId];
                                                }}
                                                className="w-full"
                                            >
                                                {showTimeSection && (
                                                    <div className="flex justify-center my-2">
                                                        <span className="px-3 py-1 rounded-full bg-slate-200 text-slate-600 text-[11px] font-medium">
                                                            {formatTimeSection(
                                                                msg.createdAt
                                                            )}
                                                        </span>
                                                    </div>
                                                )}

                                                <div
                                                    className={`group flex gap-2 max-w-[75%] ${isMine
                                                        ? "ml-auto justify-end"
                                                        : ""
                                                        }`}
                                                >
                                                    {!isMine &&
                                                        (showAvatar ? (
                                                            getImageUrl(
                                                                senderAvatar
                                                            ) ? (
                                                                <ChatSafeAvatar
                                                                    src={getImageUrl(
                                                                        senderAvatar
                                                                    )}
                                                                    alt={
                                                                        msg.senderName
                                                                    }
                                                                    className="w-8 h-8 rounded-full object-cover border border-sky shrink-0 self-end"
                                                                />
                                                            ) : (
                                                                <div className="w-8 h-8 rounded-full bg-sky text-navy flex items-center justify-center text-xs font-bold shrink-0 self-end">
                                                                    {(
                                                                        msg.senderName ||
                                                                        getRoomName(
                                                                            selectedChat
                                                                        )
                                                                    ).charAt(0)}
                                                                </div>
                                                            )
                                                        ) : (
                                                            <div className="w-8 h-8 shrink-0" />
                                                        ))}

                                                    {isMine && !isRevoked && (
                                                        <MessageMenu
                                                            msg={msg}
                                                            isMine={isMine}
                                                            menuMessageId={
                                                                menuMessageId
                                                            }
                                                            setMenuMessageId={
                                                                setMenuMessageId
                                                            }
                                                            handleCopyMessage={
                                                                handleCopyMessage
                                                            }
                                                            handleDownloadImage={
                                                                handleDownloadImage
                                                            }
                                                            handleRevokeMessage={
                                                                handleRevokeMessage
                                                            }
                                                            setReplyingTo={
                                                                setReplyingTo
                                                            }
                                                        />
                                                    )}

                                                    <MessageBubble
                                                        msg={msg}
                                                        isMine={isMine}
                                                        isRevoked={isRevoked}
                                                        highlightMessageId={
                                                            highlightMessageId
                                                        }
                                                        showInlineTime={
                                                            showInlineTime
                                                        }
                                                        showSeen={showSeen}
                                                        formatMessageTime={
                                                            formatMessageTime
                                                        }
                                                        getImageUrl={getImageUrl}
                                                        scrollToSearchResult={
                                                            scrollToSearchResult
                                                        }
                                                        groupPosition={
                                                            groupPosition
                                                        }
                                                    />

                                                    {!isMine && !isRevoked && (
                                                        <MessageMenu
                                                            msg={msg}
                                                            isMine={isMine}
                                                            menuMessageId={
                                                                menuMessageId
                                                            }
                                                            setMenuMessageId={
                                                                setMenuMessageId
                                                            }
                                                            handleCopyMessage={
                                                                handleCopyMessage
                                                            }
                                                            handleDownloadImage={
                                                                handleDownloadImage
                                                            }
                                                            handleRevokeMessage={
                                                                handleRevokeMessage
                                                            }
                                                            setReplyingTo={
                                                                setReplyingTo
                                                            }
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="flex-1 flex items-center justify-center text-sm text-teal/50">
                                        Chưa có tin nhắn trong đoạn chat này.
                                    </div>
                                )}

                                <div ref={bottomRef} />
                            </div>

                            {/* TRẠNG THÁI ĐANG NHẬP */}
                            {typingUser && (
                                <div className="px-4 py-1 text-xs text-slate-500 italic animate-pulse">
                                    {typingUser} đang nhập...
                                </div>
                            )}

                            {/* TRẢ LỜI TIN NHẮN */}
                            {replyingTo && (
                                <div className="shrink-0 px-3 pt-2 bg-white border-t border-sky">
                                    <div className="rounded-xl border border-sky bg-beige/30 px-3 py-2 flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-xs font-semibold text-teal">
                                                Đang trả lời{" "}
                                                {getDisplaySenderName(replyingTo)}
                                            </p>

                                            <p className="truncate text-sm text-navy/70">
                                                {isMessageRevoked(replyingTo)
                                                    ? "Tin nhắn đã được thu hồi"
                                                    : replyingTo.messageType ===
                                                        "IMAGE"
                                                        ? "Hình ảnh"
                                                        : replyingTo.content ||
                                                        "Tin nhắn"}
                                            </p>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setReplyingTo(null)
                                            }
                                            className="text-teal hover:text-red-500"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* XEM TRƯỚC ẢNH */}
                            {selectedImages.length > 0 && (
                                <div className="shrink-0 px-3 py-2 bg-white border-t border-sky flex gap-2 overflow-x-auto">
                                    {selectedImages.map((file, index) => (
                                        <div
                                            key={index}
                                            className="relative shrink-0"
                                        >
                                            <ChatFilePreview
                                                file={file}
                                                alt="preview"
                                                className="w-16 h-16 rounded-xl object-cover border border-sky"
                                            />

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setSelectedImages((prev) =>
                                                        prev.filter(
                                                            (_, i) => i !== index
                                                        )
                                                    )
                                                }
                                                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-navy text-white flex items-center justify-center"
                                            >
                                                <X size={11} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* THÔNG BÁO KIỂM DUYỆT */}
                            {moderationNotice && (
                                <div
                                    className={`mx-4 mb-2 rounded-xl border px-4 py-2 text-xs font-semibold ${moderationNotice.type === "BLOCKED"
                                        ? "border-red-200 bg-red-50 text-red-600"
                                        : "border-amber-200 bg-amber-50 text-amber-700"
                                        }`}
                                >
                                    {moderationNotice.message}
                                </div>
                            )}

                            {/* THANH NHẬP TIN NHẮN */}
                            <div className="shrink-0 p-4 bg-white border-t border-sky/30 flex gap-3 items-center">
                                <label
                                    htmlFor="message-image-upload"
                                    className="p-2 text-teal hover:text-navy hover:bg-beige rounded-xl cursor-pointer"
                                >
                                    <Image size={20} />
                                </label>

                                <div
                                    ref={pickerRef}
                                    className="relative"
                                >
                                    <button
                                        type="button"
                                        disabled={!selectedChat}
                                        onClick={() =>
                                            setShowEmoji((prev) => !prev)
                                        }
                                        className="p-2 text-teal hover:text-navy hover:bg-beige rounded-xl disabled:opacity-50"
                                    >
                                        <Smile size={20} />
                                    </button>

                                    {showEmoji && (
                                        <div className="absolute bottom-12 left-0 z-50 shadow-2xl">
                                            <ChatEmojiPicker
                                                onEmojiClick={handleEmojiClick}

                                                width={300}
                                                height={370}
                                                previewConfig={{
                                                    showPreview: false,
                                                }}
                                                skinTonesDisabled
                                                lazyLoadEmojis
                                            />
                                        </div>
                                    )}
                                </div>

                                <input
                                    id="message-image-upload"
                                    type="file"
                                    multiple
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                        const files = Array.from(
                                            e.target.files || []
                                        );

                                        setSelectedImages((prev) => [
                                            ...prev,
                                            ...files,
                                        ]);

                                        e.target.value = "";
                                    }}
                                />

                                <input
                                    ref={inputRef}
                                    type="text"
                                    placeholder="Nhập tin nhắn cho khách hàng..."
                                    value={messageInput}
                                    onChange={(e) => {
                                        setMessageInput(e.target.value);

                                        if (!isTypingRef.current) {
                                            isTypingRef.current = true;
                                            sendTypingStatus(true);
                                        }

                                        clearTimeout(
                                            outgoingTypingTimeoutRef.current
                                        );

                                        outgoingTypingTimeoutRef.current =
                                            setTimeout(() => {
                                                isTypingRef.current = false;
                                                sendTypingStatus(false);
                                            }, 1500);
                                    }}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter" && !e.repeat && !e.nativeEvent.isComposing) {
                                            handleSendMessage();
                                        }
                                    }}
                                    className="flex-1 min-w-0 px-4 py-3 bg-beige/30 border border-sky/30 rounded-xl text-sm text-navy placeholder:text-teal/40 focus:outline-none focus:border-teal focus:ring-1 focus:ring-teal transition-all"
                                />

                                <button
                                    type="button"
                                    onClick={handleSendMessage}
                                    className="shrink-0 p-3 bg-navy text-white rounded-xl hover:bg-navy/90 active:scale-95 transition-all shadow-md flex items-center justify-center cursor-pointer"
                                >
                                    <Send size={16} />
                                </button>
                            </div>
                        </>
                    ) : (
                        <div className="flex-1 flex flex-col items-center justify-center text-teal/50 gap-2">
                            <div>
                                <MessageSquare
                                    size={40}
                                    className="text-sky animate-pulse"
                                />
                            </div>

                            <p className="text-sm font-medium">
                                Chọn khách hàng để bắt đầu nhắn tin
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function MessageMenu({
    msg,
    isMine,
    menuMessageId,
    setMenuMessageId,
    handleCopyMessage,
    handleDownloadImage,
    handleRevokeMessage,
    setReplyingTo,
}) {
    return (
        <div
            className={`relative transition-opacity ${menuMessageId === msg.messageId
                ? "opacity-100"
                : "opacity-0 group-hover:opacity-100"
                }`}
        >
            <button
                onClick={(e) => {
                    e.stopPropagation();

                    setMenuMessageId(
                        menuMessageId === msg.messageId
                            ? null
                            : msg.messageId
                    );
                }}
                className="flex h-6 w-6 items-center justify-center rounded-full text-slate-400 hover:bg-slate-200"
            >
                <MoreVertical size={13} />
            </button>

            {menuMessageId === msg.messageId && (
                <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 top-7 z-50 min-w-[116px] overflow-hidden rounded-lg border border-slate-100 bg-white shadow-lg"
                >
                    {msg.messageType === "TEXT" && (
                        <button
                            onClick={() =>
                                handleCopyMessage(msg)
                            }
                            className="flex w-full items-center gap-2 px-3 py-2 text-[11px] text-navy hover:bg-slate-100"
                        >
                            <Copy size={13} />
                            <span>Copy</span>
                        </button>
                    )}

                    {msg.messageType === "IMAGE" && (
                        <button
                            onClick={() =>
                                msg.attachments?.forEach(
                                    handleDownloadImage
                                )
                            }
                            className="flex w-full items-center gap-2 px-3 py-2 text-[11px] text-navy hover:bg-slate-100"
                        >
                            <Download size={13} />
                            <span>Tải xuống</span>
                        </button>
                    )}

                    <button
                        onClick={() => {
                            setReplyingTo(msg);
                            setMenuMessageId(null);
                        }}
                        className="flex w-full items-center gap-2 px-3 py-2 text-[11px] text-navy hover:bg-slate-100"
                    >
                        <Reply size={13} />
                        <span>Trả lời</span>
                    </button>

                    {isMine && (
                        <button
                            onClick={() =>
                                handleRevokeMessage(msg)
                            }
                            className="flex w-full items-center gap-2 px-3 py-2 text-[11px] text-red-500 hover:bg-red-50"
                        >
                            <Undo2 size={13} />
                            <span>Thu hồi</span>
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

function MessageBubble({
    msg,
    isMine,
    isRevoked,
    highlightMessageId,
    showInlineTime,
    showSeen,
    formatMessageTime,
    getImageUrl,
    scrollToSearchResult,
    groupPosition,
}) {
    const getBubbleRadius = () => {
        if (isRevoked) return "rounded-xl";

        if (isMine) {
            if (groupPosition === "single")
                return "rounded-xl rounded-tr-md";

            if (groupPosition === "first")
                return "rounded-xl rounded-br-md";

            if (groupPosition === "middle")
                return "rounded-xl rounded-tr-md rounded-br-md";

            return "rounded-xl rounded-tr-md";
        }

        if (groupPosition === "single")
            return "rounded-xl rounded-tl-md";

        if (groupPosition === "first")
            return "rounded-xl rounded-bl-md";

        if (groupPosition === "middle")
            return "rounded-xl rounded-tl-md rounded-bl-md";

        return "rounded-xl rounded-tl-md";
    };

    return (
        <div
            className={`flex max-w-full flex-col ${isMine ? "items-end" : "items-start"
                }`}
        >
            <div
                className={
                    `w-fit max-w-[320px] ${highlightMessageId === msg.messageId
                        ? "ring-2 ring-amber-300"
                        : ""
                    } ` +
                    `${getBubbleRadius()} ` +
                    (isRevoked
                        ? "bg-slate-100 text-slate-500 px-3 py-2 border border-dashed border-slate-300 italic shadow-sm"
                        : isMine
                            ? "bg-teal text-white px-3 py-2 shadow-sm"
                            : "bg-white px-3 py-2 border border-sky/20 shadow-sm")
                }
            >
                {msg.replyToMessageId && !isRevoked && (
                    <div
                        onClick={(e) => {
                            e.stopPropagation();

                            scrollToSearchResult(
                                msg.replyToMessageId
                            );
                        }}
                        className={`mb-2 rounded-lg border-l-4 px-3 py-2 text-xs cursor-pointer hover:opacity-80 ${isMine
                            ? "border-white/70 bg-white/15 text-white"
                            : "border-teal bg-beige/40 text-navy"
                            }`}
                    >
                        <div className="truncate font-semibold">
                            {msg.replyToSenderName ||
                                "Người dùng"}
                        </div>

                        <div
                            className={`truncate ${isMine
                                ? "text-white/80"
                                : "text-teal/80"
                                }`}
                        >
                            {msg.replyToRevoked
                                ? "Tin nhắn đã được thu hồi"
                                : msg.replyToType === "IMAGE"
                                    ? "Hình ảnh"
                                    : msg.replyToContent ||
                                    "Tin nhắn"}
                        </div>
                    </div>
                )}

                {isRevoked ? (
                    <div className="flex items-center gap-2 text-sm">
                        <AlertCircle
                            size={14}
                            className="shrink-0"
                        />
                        <span>
                            Tin nhắn đã được thu hồi
                        </span>
                    </div>
                ) : msg.messageType === "IMAGE" ? (
                    <div
                        className={
                            msg.attachments?.length >= 2
                                ? "grid grid-cols-2 gap-1 max-w-64"
                                : "max-w-64"
                        }
                    >
                        {msg.attachments?.map((att) => (
                            <img
                                key={att.attachmentId}
                                src={getImageUrl(att.fileUrl)}
                                alt="chat" loading="lazy" decoding="async"
                                className={
                                    msg.attachments?.length >= 2
                                        ? "w-32 h-32 rounded-lg object-cover"
                                        : "max-w-64 max-h-80 rounded-xl object-cover"
                                }
                            />
                        ))}
                    </div>
                ) : (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
                        {msg.content}
                    </p>
                )}

                {(showInlineTime || showSeen) && (
                    <div
                        className={`text-[10px] mt-1 text-right ${isMine
                            ? "text-sky/70"
                            : "text-teal/50"
                            }`}
                    >
                        {showInlineTime &&
                            formatMessageTime(msg.createdAt)}

                        {showInlineTime &&
                            showSeen &&
                            " · "}

                        {showSeen && "Đã xem"}
                    </div>
                )}
            </div>

            {msg.moderationStatus === "FLAGGED" &&
                !isRevoked && (
                    <div
                        className={`mt-0.5 flex max-w-[320px] items-center gap-1 text-[11px] font-medium text-amber-600 ${isMine
                            ? "justify-end text-right"
                            : "justify-start text-left"
                            }`}
                    >
                        <TriangleAlert
                            size={13}
                            className="shrink-0"
                        />

                        <span>
                            Cảnh báo: Tin nhắn có thể vi phạm
                            tiêu chuẩn cộng đồng
                        </span>
                    </div>
                )}
        </div>
    );
}
