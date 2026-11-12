import EmojiPicker, { EmojiStyle } from "emoji-picker-react";
import {
    AlertCircle,
    Copy,
    Download,
    Image,
    MessageSquare,
    MessagesSquare,
    MoreVertical,
    Pin,
    Reply,
    Search,
    Send,
    Smile,
    Sparkles,
    TriangleAlert,
    Undo2,
    User,
    Users,
    X
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    createInternalStoreRoom,
    getMyChatRooms,
    getRoomMessagesPage,
    markRoomAsRead,
    revokeMessage,
    searchRoomMessages,
    uploadChatImages
} from "../../api/ChatApi";
import { API_BASE_URL } from "../../api/apiClient";
import { getProviderProfile } from "../../api/ProviderApi";
import { useAuth } from "../../context/AuthContext";
import { createChatClient } from "../../websocket/chatSocket";

export default function Messages() {
    const { user, token } = useAuth();

    const [activeTab, setActiveTab] = useState("customer");
    const [subFilter, setSubFilter] = useState("all");
    const [rooms, setRooms] = useState([]);
    const [selectedChat, setSelectedChat] = useState(null);
    const [messages, setMessages] = useState([]);
    const [messageInput, setMessageInput] = useState("");
    const [wsConnected, setWsConnected] = useState(false);
    const [showEmoji, setShowEmoji] = useState(false);
    const pickerRef = useRef(null);
    const inputRef = useRef(null);

    const [moderationNotice, setModerationNotice] = useState(null);

    const clientRef = useRef(null);
    const bottomRef = useRef(null);
    const roomListSubscriptionRef = useRef(null);

    const messageListRef = useRef(null);
    const skipAutoScrollRef = useRef(false);
    const isNearBottomRef = useRef(true);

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

    const messageRefs = useRef({});

    useEffect(() => {
        if (!token || !user?.authId) return;
        loadRooms();
    }, [token, user?.authId]);

    const getImageUrl = (url) => {
        if (!url) return null;
        if (url.startsWith("http")) return url;
        return `${API_BASE_URL}${url}`;
    };

    useEffect(() => {
        if (!user?.authId) return;

        const client = createChatClient(user.authId);

        client.onConnect = () => setWsConnected(true);
        client.onDisconnect = () => setWsConnected(false);
        client.onStompError = (frame) => console.error("STOMP error:", frame);

        client.activate();
        clientRef.current = client;

        return () => client.deactivate();
    }, [user?.authId]);


    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                pickerRef.current &&
                !pickerRef.current.contains(event.target)
            ) {
                setShowEmoji(false);
            }
        };

        return () =>
            document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    useEffect(() => {
        if (!wsConnected || !clientRef.current || !user?.authId) return;

        const moderationSub = clientRef.current.subscribe(
            `/topic/chat/users/${user.authId}/moderation-errors`,
            (frame) => {
                const event = JSON.parse(frame.body);

                setModerationNotice({
                    type: event.decision,
                    message:
                        event.decision === "BLOCKED"
                            ? "Tin nhắn vi phạm tiêu chuẩn cộng đồng."
                            : "Cảnh báo: Tin nhắn có thể vi phạm tiêu chuẩn cộng đồng.",
                });

                setTimeout(() => {
                    setModerationNotice(null);
                }, 4000);
            }
        );

        return () => moderationSub.unsubscribe();
    }, [wsConnected, user?.authId]);


    useEffect(() => {
        if (!wsConnected || !clientRef.current || !user?.authId) return;

        roomListSubscriptionRef.current?.unsubscribe();

        roomListSubscriptionRef.current = clientRef.current.subscribe(
            `/topic/chat/users/${user.authId}/rooms`,
            (frame) => {
                const event = JSON.parse(frame.body);

                setRooms((prev) => {
                    const exists = prev.some((room) => room.roomId === event.roomId);

                    if (!exists) {
                        loadRooms({ keepSelected: true });
                        return prev;
                    }

                    return prev
                        .map((room) =>
                            room.roomId === event.roomId
                                ? {
                                    ...room,
                                    lastMessage: event.lastMessage,
                                    lastMessageAt: event.lastMessageAt,
                                    lastSenderId: event.senderId,
                                    unreadCount:
                                        selectedChat?.roomId === event.roomId ||
                                            event.senderId === user.authId
                                            ? 0
                                            : (room.unreadCount || 0) + 1,
                                }
                                : room
                        )
                        .sort(
                            (a, b) =>
                                new Date(b.lastMessageAt || 0) -
                                new Date(a.lastMessageAt || 0)
                        );
                });
            }
        );

        return () => roomListSubscriptionRef.current?.unsubscribe();
    }, [wsConnected, user?.authId, selectedChat?.roomId]);

    useEffect(() => {
        if (!selectedChat?.roomId || !token || !user?.authId) return;

        loadMessages(selectedChat.roomId);
        markRoomAsRead(token, selectedChat.roomId, user.authId);
        clearUnreadRoom(selectedChat.roomId);

        if (!wsConnected || !clientRef.current) return;

        const subscription = clientRef.current.subscribe(
            `/topic/chat/rooms/${selectedChat.roomId}`,
            (frame) => {
                const event = JSON.parse(frame.body);

                if (event.eventType === "NEW_MESSAGE") {
                    setMessages((prev) => {
                        const exists = prev.some(
                            (m) => m.messageId === event.message.messageId
                        );
                        if (exists) return prev;
                        return [...prev, event.message];
                    });
                }

                if (event.eventType === "REVOKED_MESSAGE") {
                    setMessages((prev) =>
                        prev.map((m) =>
                            m.messageId === event.message.messageId
                                ? event.message
                                : m
                        )
                    );
                }
            }
        );

        const typingSubscription = clientRef.current.subscribe(
            `/topic/chat/rooms/${selectedChat.roomId}/typing`,
            (frame) => {
                const event = JSON.parse(frame.body);
                if (event.userId === user.authId) return;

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

        const readSubscription = clientRef.current.subscribe(
            `/topic/chat/rooms/${selectedChat.roomId}/read`,
            (frame) => {
                const event = JSON.parse(frame.body);
                if (event.userId === user.authId) return;
                setLastReadByOtherAt(event.readAt);
            }
        );

        return () => {
            subscription.unsubscribe();
            typingSubscription.unsubscribe();
            readSubscription.unsubscribe();
        }
    }, [selectedChat?.roomId, wsConnected]);

    useEffect(() => {
        if (!messages.length) return;

        if (skipAutoScrollRef.current) {
            skipAutoScrollRef.current = false;
            return;
        }

        if (!isNearBottomRef.current) return;

        requestAnimationFrame(() => {
            bottomRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "end",
            });
        });
    }, [messages]);


    const hasRealMessage = (room) => {
        const lastMessage = (room.lastMessage || "").trim();

        return (
            room.lastMessageAt &&
            lastMessage &&
            lastMessage !== "Chưa có tin nhắn"
        );
    };

    const isCustomerRoom = (room) => {
        return (
            room.roomType === "STORE_CUSTOMER" ||
            room.roomType === "BOOKING_STAFF_CUSTOMER"
        );
    };

    const sortRoomsByLatest = (list) => {
        return [...list].sort(
            (a, b) =>
                new Date(b.lastMessageAt || 0) -
                new Date(a.lastMessageAt || 0)
        );
    };

    const loadRooms = async ({ keepSelected = true } = {}) => {
        let providerId =
            user?.providerId ||
            user?.profileId ||
            localStorage.getItem("providerId") ||
            localStorage.getItem("profileId");

        if (!providerId) {
            const profile = await getProviderProfile(user.authId);
            providerId = profile?.profileId;

            if (providerId) {
                localStorage.setItem("providerId", providerId);
                localStorage.setItem("profileId", providerId);
            }
        }

        console.log("CREATE INTERNAL providerId =", providerId);

        if (providerId) {
            await createInternalStoreRoom(token, {
                providerId: Number(providerId),
            });
        }

        const res = await getMyChatRooms(token, user.authId);
        const data = sortRoomsByLatest(res.data || []);

        setRooms(data);

        setSelectedChat((current) =>
            keepSelected && current
                ? data.find((room) => room.roomId === current.roomId) || current
                : null
        );
    };
    const loadMessages = async (roomId) => {
        const res = await getRoomMessagesPage(token, roomId, user.authId, null, 15);

        setMessages(res.data?.messages || []);
        setHasMoreMessages(res.data?.hasMore || false);
        setNextBeforeMessageId(res.data?.nextBeforeMessageId || null);
    };

    const loadOlderMessages = async () => {
        if (!selectedChat?.roomId) return;
        if (!hasMoreMessages) return;
        if (!nextBeforeMessageId) return;
        if (loadingOlderMessages) return;

        const container = messageListRef.current;
        if (!container) return;

        const previousScrollHeight = container.scrollHeight;

        try {
            setLoadingOlderMessages(true);

            await new Promise((resolve) => setTimeout(resolve, 350));

            const res = await getRoomMessagesPage(
                token,
                selectedChat.roomId,
                user.authId,
                nextBeforeMessageId,
                15
            );

            const olderMessages = res.data?.messages || [];

            skipAutoScrollRef.current = true;

            setMessages((prev) => {
                const existingIds = new Set(prev.map((m) => m.messageId));
                const uniqueOlder = olderMessages.filter(
                    (m) => !existingIds.has(m.messageId)
                );

                return [...uniqueOlder, ...prev];
            });

            setHasMoreMessages(res.data?.hasMore || false);
            setNextBeforeMessageId(res.data?.nextBeforeMessageId || null);

            requestAnimationFrame(() => {
                const newScrollHeight = container.scrollHeight;
                container.scrollTop = newScrollHeight - previousScrollHeight;
            });
        } finally {
            setLoadingOlderMessages(false);
        }
    };

    const clearUnreadRoom = (roomId) => {
        setRooms((prev) =>
            prev.map((room) =>
                room.roomId === roomId ? { ...room, unreadCount: 0 } : room
            )
        );
    };


    const isMessageRevoked = (msg) => {
        return msg?.isDeleted === true || msg?.deleted === true;
    };

    const getDisplaySenderName = (msg) => {
        if (!msg) return "Người dùng";
        if (msg.senderId === user?.authId) return user?.fullName || "Bạn";
        return msg.senderName || getRoomName(selectedChat);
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
            link.download = attachment.fileName || "chat-image.jpg";

            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            window.URL.revokeObjectURL(blobUrl);
            setMenuMessageId(null);
        } catch (error) {
            alert("Không thể tải ảnh xuống");
        }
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
        const diffMinutes = (currentTime - previousTime) / 1000 / 60;

        return isNewDay || diffMinutes >= 15;
    };

    const shouldShowInlineTime = (msg, index) => {
        const next = messages[index + 1];

        if (!next) return true;
        if (msg.senderId !== next.senderId) return true;

        const diff =
            (new Date(next.createdAt) - new Date(msg.createdAt)) / 1000 / 60;

        if (diff >= 10) return true;
        if (!isSameDay(msg.createdAt, next.createdAt)) return true;

        return false;
    };

    const isSameMessageGroup = (a, b) => {
        if (!a || !b) return false;
        if (a.senderId !== b.senderId) return false;
        if (!isSameDay(a.createdAt, b.createdAt)) return false;

        const diffMinutes =
            Math.abs(new Date(a.createdAt) - new Date(b.createdAt)) / 1000 / 60;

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

    const shouldShowSenderName = (msg, index) => {
        if (msg.senderId === user?.authId) return false;
        if (selectedChat?.roomType !== "INTERNAL_STORE") return false;

        const previous = messages[index - 1];
        return !isSameMessageGroup(previous, msg);
    };

    const shouldShowAvatar = (msg, index) => {
        if (msg.senderId === user?.authId) return false;

        const next = messages[index + 1];

        if (!next) return true;
        if (next.senderId !== msg.senderId) return true;
        if (!isSameDay(msg.createdAt, next.createdAt)) return true;

        const diffMinutes =
            (new Date(next.createdAt) - new Date(msg.createdAt)) / 1000 / 60;

        return diffMinutes >= 10;
    };

    const getRoomName = (room) => {
        if (!room) return "Đoạn chat";

        if (room.roomType === "INTERNAL_STORE") {
            return `${room.providerName || room.roomName} - Nội bộ`;
        }

        return (
            room.targetDisplayName ||
            room.roomName ||
            "Đoạn chat"
        );
    };

    const getRoomPreview = (room) => {
        const text = room.lastMessage || "Chưa có tin nhắn";
        if (room.lastSenderId === user?.authId) return `Bạn: ${text}`;
        return text;
    };

    const getRoomTypeLabel = (room) => {
        if (room?.roomType === "INTERNAL_STORE") return "Nhóm nội bộ";
        if (room?.roomType === "OWNER_STAFF") return "Nhân viên";
        if (room?.roomType === "BOOKING_STAFF_CUSTOMER") return "Khách hàng theo đơn";
        return "Khách hàng";
    };


    const internalChats = sortRoomsByLatest(
        rooms.filter((room) => room.roomType === "INTERNAL_STORE")
    );
    const tabRooms = sortRoomsByLatest(
        rooms.filter((room) => {
            if (room.roomType === "INTERNAL_STORE") return false;

            if (activeTab === "customer") {
                return isCustomerRoom(room) && hasRealMessage(room);
            }

            if (activeTab === "staff") {
                return room.roomType === "OWNER_STAFF";
            }

            return false;
        })
    );

    const filteredChats = tabRooms.filter((room) => {
        const keyword = searchQuery.trim().toLowerCase();

        const roomName = getRoomName(room).toLowerCase();
        const lastMessage = (room.lastMessage || "").toLowerCase();

        const matchSearch =
            !keyword ||
            roomName.includes(keyword) ||
            lastMessage.includes(keyword);

        if (!matchSearch) return false;

        if (subFilter === "unread") return room.unreadCount > 0;
        if (subFilter === "read") return !room.unreadCount || room.unreadCount === 0;

        return true;
    });

    const scrollToMessage = (messageId) => {
        const el = messageRefs.current[messageId];

        if (!el) {
            alert("Tin nhắn này chưa có trong danh sách đang tải.");
            return;
        }

        el.scrollIntoView({
            behavior: "smooth",
            block: "center",
        });

        setHighlightMessageId(messageId);

        setTimeout(() => {
            setHighlightMessageId(null);
        }, 2000);
    };

    const scrollToSearchResult = async (messageId) => {
        if (messageRefs.current[messageId]) {
            scrollToMessage(messageId);
            return;
        }

        let currentBeforeId = nextBeforeMessageId;
        let currentHasMore = hasMoreMessages;
        let safetyCount = 0;

        while (currentHasMore && currentBeforeId && safetyCount < 10) {
            const res = await getRoomMessagesPage(
                token,
                selectedChat.roomId,
                user.authId,
                currentBeforeId,
                20
            );

            const olderMessages = res.data?.messages || [];

            skipAutoScrollRef.current = true;

            setMessages((prev) => {
                const existingIds = new Set(prev.map((m) => m.messageId));
                const uniqueOlder = olderMessages.filter(
                    (m) => !existingIds.has(m.messageId)
                );

                return [...uniqueOlder, ...prev];
            });

            currentHasMore = res.data?.hasMore || false;
            currentBeforeId = res.data?.nextBeforeMessageId || null;

            setHasMoreMessages(currentHasMore);
            setNextBeforeMessageId(currentBeforeId);

            await new Promise((resolve) => setTimeout(resolve, 80));

            if (olderMessages.some((m) => m.messageId === messageId)) {
                setTimeout(() => scrollToMessage(messageId), 100);
                return;
            }

            safetyCount++;
        }

        alert("Tin nhắn này quá cũ, cần tải thêm lịch sử.");
    };

    const handleEmojiClick = (emojiData) => {
        setMessageInput((prev) => prev + emojiData.emoji);

        requestAnimationFrame(() => {
            inputRef.current?.focus();
        });
    };

    const handleSelectChat = (room) => {
        setSelectedChat(room);
        clearUnreadRoom(room.roomId);

        markRoomAsRead(token, room.roomId, user.authId).then(() => {
            window.dispatchEvent(new CustomEvent("ocean-chat-read"));
        });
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
        if (!msg?.content || msg.isDeleted) return;
        await navigator.clipboard.writeText(msg.content);
        setMenuMessageId(null);
    };

    const handleRevokeMessage = async (msg) => {
        try {
            const res = await revokeMessage(token, msg.messageId, user.authId);
            const revokedMessage = res.data;

            setMessages((prev) =>
                prev.map((m) =>
                    m.messageId === msg.messageId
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

    const handleSearchMessages = async () => {
        if (!selectedChat?.roomId || !messageSearchKeyword.trim()) {
            setMessageSearchResults([]);
            return;
        }

        try {
            setSearchingMessages(true);
            setHasSearchedMessages(true);

            const res = await searchRoomMessages(
                token,
                selectedChat.roomId,
                user.authId,
                messageSearchKeyword.trim()
            );

            setMessageSearchResults(res.data || []);
        } catch (error) {
            console.error(error);
            alert("Không thể tìm kiếm tin nhắn");
        } finally {
            setSearchingMessages(false);
        }
    };


    const handleSendMessage = async () => {
        if (!selectedChat?.roomId) return;

        const hasText = messageInput.trim().length > 0;
        const hasImages = selectedImages.length > 0;

        if (!hasText && !hasImages) return;

        try {
            if (hasImages) {
                const res = await uploadChatImages(
                    token,
                    selectedChat.roomId,
                    user.authId,
                    selectedImages,
                    replyingTo?.messageId || null
                );

                const imageMessage = res.data;

                setMessages((prev) => {
                    const exists = prev.some((m) => m.messageId === imageMessage.messageId);
                    if (exists) return prev;
                    return [...prev, imageMessage];
                });

                setSelectedImages([]);
                setReplyingTo(null);
            }

            if (hasText) {
                if (!clientRef.current?.connected) {
                    alert("WebSocket chưa kết nối, vui lòng thử lại.");
                    return;
                }

                clientRef.current.publish({
                    destination: "/app/chat.send",
                    body: JSON.stringify({
                        roomId: selectedChat.roomId,
                        senderId: user.authId,
                        messageType: "TEXT",
                        content: messageInput.trim(),
                        replyToMessageId: replyingTo?.messageId || null,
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
            console.error(error);
            setModerationNotice({
                type: "BLOCKED",
                message: "Hình ảnh vi phạm tiêu chuẩn cộng đồng.",
            });

            setTimeout(() => {
                setModerationNotice(null);
            }, 4000);
        }
    };

    
    return (
        
        
        
        <div className="flex h-[calc(100dvh-170px)] min-h-[480px] min-w-0 flex-col mx-6 pt-3">
            {/* PAGE HEADER - ĐỒNG BỘ QUẢN LÝ NHÂN VIÊN */}
            <div className="mb-4 shrink-0 border-b border-[#CBD9E6] pb-3">
                <div className="flex items-center gap-2">
                    <MessagesSquare
                        size={17}
                        className="text-[#587C8D]"
                    />

                    <h1 className="text-[18px] font-bold leading-tight text-[#2F416D]">
                        Tin nhắn
                    </h1>
                </div>

                <p className="mt-1 text-[10px] leading-relaxed text-[#587C8D]">
                    Quản lý và trao đổi tin nhắn với khách hàng, nhân viên.
                </p>
            </div>

            {/* KHUNG CHAT - GIỮ NGUYÊN THIẾT KẾ */}
            <div className="flex min-h-0 flex-1 overflow-hidden rounded-[14px] border border-sky/30 bg-white shadow-sm">

                <div className="w-[290px] xl:w-[310px] flex flex-col border-r border-sky/40 bg-white shrink-0">

            <div className="p-3 border-b border-sky/20 flex gap-2">
                <button
                    onClick={() => {
                        setActiveTab("customer");
                        setSubFilter("all");
                    }}
                    className={`flex-1 py-2 px-3 text-[11px] font-semibold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${activeTab === "customer"
                        ? "bg-teal text-white shadow-sm"
                        : "bg-beige text-teal hover:bg-sky/40"
                        }`}
                >
                    <User className="w-[14px] h-[14px]" />
                    Khách hàng
                </button>

                <button
                    onClick={() => {
                        setActiveTab("staff");
                        setSubFilter("all");
                    }}
                    className={`flex-1 py-2 px-3 text-[11px] font-semibold rounded-lg flex items-center justify-center gap-2 transition-all cursor-pointer ${activeTab === "staff"
                        ? "bg-teal text-white shadow-sm"
                        : "bg-beige text-teal hover:bg-sky/40"
                        }`}
                >
                    <Users className="w-[14px] h-[14px]" />
                    Nhân viên
                </button>
            </div>

            <div className="px-3 py-2.5 border-b border-sky/20 bg-white">
                <div className="relative flex items-center">
                    <Search className="absolute left-3 text-teal/60" size={13} />
                    <input
                        type="text"
                        placeholder="Tìm kiếm đoạn chat..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-3 h-8 bg-beige/40 border border-transparent rounded-lg text-[11px] focus:outline-none focus:bg-white focus:border-sky transition-all text-navy placeholder:text-teal/50"
                    />
                </div>
            </div>

            <div className="px-4 py-2 border-b border-sky/20 flex gap-4 text-[11px] font-semibold text-teal/80 bg-beige/20">

                <button
                    onClick={() => setSubFilter("all")}
                    className={`pb-1.5 border-b-2 transition-all cursor-pointer ${subFilter === "all"
                        ? "border-navy text-navy font-bold"
                        : "border-transparent hover:text-navy"
                        }`}
                >
                    Tất cả
                </button>
                <button
                    onClick={() => setSubFilter("unread")}
                    className={`pb-1.5 border-b-2 transition-all cursor-pointer ${subFilter === "unread"
                        ? "border-navy text-navy font-bold"
                        : "border-transparent hover:text-navy"
                        }`}
                >
                    Chưa đọc
                </button>
                <button
                    onClick={() => setSubFilter("read")}
                    className={`pb-1.5 border-b-2 transition-all cursor-pointer ${subFilter === "read"
                        ? "border-navy text-navy font-bold"
                        : "border-transparent hover:text-navy"
                        }`}
                >
                    Đã đọc
                </button>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-sky/10">
                {internalChats.length > 0 && (
                    <div className="bg-beige/40 border-b border-sky/20">
                        <div className="px-4 pt-2.5 pb-1 flex items-center gap-1.5 text-[11px] font-bold text-black/70 uppercase">
                            <Pin className="w-3 h-3 text-teal rotate-45" />
                            Nhóm nội bộ
                        </div>

                        {internalChats.map((chat) => (
                            <div
                                key={chat.roomId}
                                onClick={() => handleSelectChat(chat)}
                                className={`px-3 py-2.5 flex items-center gap-2.5 cursor-pointer transition-all ${selectedChat?.roomId === chat.roomId
                                    ? "bg-sky/40 text-navy"
                                    : "hover:bg-sky/20"
                                    }`}
                            >
                                <div className="w-8 h-8 rounded-xl bg-navy text-white flex items-center justify-center">
                                    <Users size={13} />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="flex justify-between items-baseline">
                                        <h4 className="text-[11px] font-semibold text-navy truncate">
                                            {getRoomName(chat)}
                                        </h4>
                                        <span className="text-[9px] text-teal/70 font-medium">
                                            {formatRoomTime(chat.lastMessageAt)}
                                        </span>
                                    </div>
                                    <p className="text-[10px] text-teal truncate mt-0.5 font-medium">
                                        {getRoomPreview(chat)}
                                    </p>
                                </div>

                                {chat.unreadCount > 0 && (
                                    <div className="w-2.5 h-2.5 bg-red-500 rounded-full shrink-0 shadow-sm"></div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                <div className="px-4 pt-3 pb-1 text-[11px] font-bold text-teal/80 uppercase">
                    Sổ tin nhắn gần đây
                </div>

                {filteredChats.length > 0 ? (
                    filteredChats.map((chat) => (
                        <div
                            key={chat.roomId}
                            onClick={() => handleSelectChat(chat)}
                            className={`px-3 py-2.5 flex items-center gap-2.5 cursor-pointer transition-all ${selectedChat?.roomId === chat.roomId
                                ? "bg-sky/20 text-navy"
                                : "hover:bg-beige/30"
                                }`}
                        >
                            {getImageUrl(chat.targetAvatarUrl || chat.avatarUrl) ? (
                                <img
                                    src={getImageUrl(chat.targetAvatarUrl || chat.avatarUrl)}
                                    alt={getRoomName(chat)}
                                    className="w-7 h-7 rounded-full object-cover border border-sky shrink-0"
                                />
                            ) : (
                                <div className="w-7 h-7 rounded-full bg-sky text-navy font-bold text-sm flex items-center justify-center uppercase shrink-0">
                                    {getRoomName(chat).charAt(0)}
                                </div>
                            )}

                            <div className="flex-1 min-w-0">
                                <div className="flex justify-between items-baseline">
                                    <h4
                                        className={`text-[11px] truncate ${chat.unreadCount > 0
                                            ? "font-bold text-navy"
                                            : "font-medium text-navy/80"
                                            }`}
                                    >
                                        {getRoomName(chat)}
                                    </h4>
                                    <span className="text-[9px] text-teal/60">
                                        {formatRoomTime(chat.lastMessageAt)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between gap-1.5 mt-1">
                                    <p
                                        className={`text-[10px] truncate flex-1 ${chat.unreadCount > 0
                                            ? "text-navy font-semibold"
                                            : "text-teal/80"
                                            }`}
                                    >
                                        {getRoomPreview(chat)}
                                    </p>
                                </div>
                            </div>

                            {chat.unreadCount > 0 && (
                                <div className="w-2.5 h-2.5 bg-red-500 rounded-full shrink-0 shadow-sm"></div>
                            )}
                        </div>
                    ))
                ) : (
                    <div className="p-6 text-center text-[11px] text-teal/50 flex flex-col items-center gap-2">
                        <MessageSquare className="w-6 h-6 text-sky" />
                        Yên bình quá, không có ai gửi thư bồ câu cả.
                    </div>
                )}
            </div>
        </div>

            <div className="flex-1 min-h-0 flex flex-col bg-beige/10">
                {selectedChat ? (
                    <>
                        <div className="px-4 py-2.5 border-b border-sky/30 bg-white flex items-center justify-between shadow-xs">
                            <div className="flex items-center gap-3">
                                {selectedChat.roomType === "INTERNAL_STORE" ? (
                                    <div className="w-8 h-8 rounded-xl bg-navy text-white flex items-center justify-center font-bold shadow-inner">
                                        <Sparkles className="w-4 h-4" />
                                    </div>
                                ) : getImageUrl(selectedChat.targetAvatarUrl || selectedChat.avatarUrl) ? (
                                    <img
                                        src={getImageUrl(selectedChat.targetAvatarUrl || selectedChat.avatarUrl)}
                                        alt={getRoomName(selectedChat)}
                                        className="w-7 h-7 rounded-full object-cover border-2 border-sky shadow-sm"
                                    />
                                ) : (
                                    <div className="w-7 h-7 rounded-full bg-navy text-white flex items-center justify-center font-bold shadow-inner">
                                        {getRoomName(selectedChat).charAt(0)}
                                    </div>
                                )}
                                <div>
                                    <h3 className="text-[12px] font-semibold text-navy">
                                        {getRoomName(selectedChat)}
                                    </h3>
                                    <div className="flex items-center text-[10px] text-teal font-medium gap-1">
                                        <span>{getRoomTypeLabel(selectedChat)}</span>
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={() => {
                                    setShowMessageSearch((prev) => {
                                        const next = !prev;

                                        if (next) {
                                            setHasSearchedMessages(false);
                                            setMessageSearchKeyword("");
                                            setMessageSearchResults([]);
                                        }

                                        return next;
                                    });
                                }}
                                className="p-2 text-teal hover:bg-beige rounded-full transition-colors"
                                title="Tìm trong cuộc trò chuyện"
                            >
                                <Search size={13} />
                            </button>
                        </div>

                        {showMessageSearch && (
                            <div className="border-b border-sky bg-white p-3 space-y-2">
                                <div className="flex items-center gap-2">
                                    <div className="relative flex-1">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-teal/60" size={13} />
                                        <input
                                            type="text"
                                            value={messageSearchKeyword}
                                            onChange={(e) => setMessageSearchKeyword(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter") handleSearchMessages();
                                            }}
                                            placeholder="Tìm tin nhắn trong cuộc trò chuyện..."
                                            className="w-full pl-9 pr-3 h-8 bg-beige/40 border border-sky rounded-lg text-[11px] focus:outline-none focus:border-teal text-navy"
                                        />
                                    </div>

                                    <button
                                        onClick={handleSearchMessages}
                                        className="px-3 h-8 bg-teal text-white rounded-lg text-[10px] hover:bg-navy"
                                    >
                                        Tìm
                                    </button>

                                    <button
                                        onClick={() => {
                                            setShowMessageSearch(false);
                                            setMessageSearchKeyword("");
                                            setMessageSearchResults([]);
                                            setHasSearchedMessages(false);
                                        }}
                                        className="p-2 text-teal hover:text-red-500"
                                    >
                                        <X size={13} />
                                    </button>
                                </div>

                                {searchingMessages ? (
                                    <div className="text-[10px] text-teal">Đang tìm...</div>
                                ) : hasSearchedMessages && messageSearchResults.length === 0 ? (
                                    <div className="text-[10px] text-slate-500">Không có kết quả phù hợp.</div>
                                ) : messageSearchResults.length > 0 && (
                                    <div className="max-h-52 overflow-y-auto space-y-1">
                                        {messageSearchResults.map((msg) => (
                                            <button
                                                key={msg.messageId}
                                                onClick={() => {
                                                    scrollToSearchResult(msg.messageId);
                                                    setMessageSearchKeyword("");
                                                    setMessageSearchResults([]);
                                                    setShowMessageSearch(false);
                                                }}
                                                className="w-full text-left p-2 rounded-xl hover:bg-beige/50 transition"
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-[10px] font-semibold text-teal truncate">
                                                        {msg.senderName || "Người dùng"}
                                                    </span>
                                                    <span className="text-[10px] text-slate-500 shrink-0">
                                                        {formatTimeSection(msg.createdAt)}
                                                    </span>
                                                </div>

                                                <div className="text-[11px] text-navy truncate">
                                                    {msg.messageType === "IMAGE" ? "Hình ảnh" : msg.content}
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        <div
                            ref={messageListRef}
                            onScroll={(e) => {
                                const el = e.currentTarget;

                                const distanceFromBottom =
                                    el.scrollHeight - el.scrollTop - el.clientHeight;

                                isNearBottomRef.current = distanceFromBottom < 120;

                                if (el.scrollTop <= 80) {
                                    loadOlderMessages();
                                }
                            }}
                            className="flex-1 min-h-0 p-3 overflow-y-auto flex flex-col gap-1"
                        >
                            {loadingOlderMessages && (
                                <div className="space-y-2 py-2">
                                    <div className="flex justify-start">
                                        <div className="w-40 h-8 bg-slate-200 rounded-xl animate-pulse" />
                                    </div>

                                    <div className="flex justify-end">
                                        <div className="w-48 h-9 bg-slate-200 rounded-xl animate-pulse" />
                                    </div>

                                    <div className="flex justify-start">
                                        <div className="flex gap-2">
                                            <div className="w-7 h-7 rounded-full bg-slate-200 animate-pulse shrink-0" />
                                            <div className="w-36 h-8 bg-slate-200 rounded-xl animate-pulse" />
                                        </div>
                                    </div>
                                </div>
                            )}

                            {messages.length > 0 ? (

                                messages.map((msg, index) => {
                                    const previousMsg = messages[index - 1];
                                    const showTimeSection = shouldShowTimeSection(msg, previousMsg);
                                    const showInlineTime = shouldShowInlineTime(msg, index);
                                    const isMine = msg.senderId === user?.authId;
                                    const isRevoked = isMessageRevoked(msg);
                                    const groupPosition = getMessageGroupPosition(msg, index);
                                    const showSenderName = shouldShowSenderName(msg, index);
                                    const showAvatar = shouldShowAvatar(msg, index);
                                    const isLastMessage = index === messages.length - 1;
                                    const showSeen =
                                        isMine &&
                                        isLastMessage &&
                                        lastReadByOtherAt &&
                                        new Date(lastReadByOtherAt) >= new Date(msg.createdAt) &&
                                        !msg.isDeleted;

                                    return (
                                        <div
                                            key={msg.messageId}
                                            ref={(el) => {
                                                if (el) messageRefs.current[msg.messageId] = el;
                                            }}
                                            className="w-full"
                                        >
                                            {showTimeSection && (
                                                <div className="flex justify-center my-2">
                                                    <span className="px-2.5 py-1 rounded-full bg-slate-200 text-slate-600 text-[9px] font-medium">
                                                        {formatTimeSection(msg.createdAt)}
                                                    </span>
                                                </div>
                                            )}

                                            <div className={`group flex gap-1.5 max-w-[80%] ${isMine ? "ml-auto justify-end" : ""}`}>
                                                {!isMine &&
                                                    (showAvatar ? (
                                                        getImageUrl(msg.senderAvatar || selectedChat.targetAvatarUrl) ? (
                                                            <img
                                                                src={getImageUrl(msg.senderAvatar || selectedChat.targetAvatarUrl)}
                                                                alt={msg.senderName}
                                                                className="w-7 h-7 rounded-full object-cover border border-sky shrink-0 self-end"
                                                            />
                                                        ) : (
                                                            <div className="w-7 h-7 rounded-full bg-sky text-navy flex items-center justify-center text-[10px] font-bold shrink-0 self-end">
                                                                {(msg.senderName || getRoomName(selectedChat)).charAt(0)}
                                                            </div>
                                                        )
                                                    ) : (
                                                        <div className="w-7 h-7 shrink-0" />
                                                    ))
                                                }

                                                {isMine && !isRevoked && (
                                                    <MessageMenu
                                                        msg={msg}
                                                        isMine={isMine}
                                                        menuMessageId={menuMessageId}
                                                        setMenuMessageId={setMenuMessageId}
                                                        handleCopyMessage={handleCopyMessage}
                                                        handleDownloadImage={handleDownloadImage}
                                                        handleRevokeMessage={handleRevokeMessage}
                                                        setReplyingTo={setReplyingTo}
                                                    />
                                                )}

                                                <MessageBubble
                                                    msg={msg}
                                                    isMine={isMine}
                                                    isRevoked={isRevoked}
                                                    highlightMessageId={highlightMessageId}
                                                    showInlineTime={showInlineTime}
                                                    showSeen={showSeen}
                                                    formatMessageTime={formatMessageTime}
                                                    getImageUrl={getImageUrl}
                                                    scrollToSearchResult={scrollToSearchResult}
                                                    groupPosition={groupPosition}
                                                    showSenderName={showSenderName}
                                                />

                                                {!isMine && !isRevoked && (
                                                    <MessageMenu
                                                        msg={msg}
                                                        isMine={isMine}
                                                        menuMessageId={menuMessageId}
                                                        setMenuMessageId={setMenuMessageId}
                                                        handleCopyMessage={handleCopyMessage}
                                                        handleDownloadImage={handleDownloadImage}
                                                        handleRevokeMessage={handleRevokeMessage}
                                                        setReplyingTo={setReplyingTo}
                                                    />
                                                )}
                                            </div>
                                        </div>
                                    );
                                })
                            ) : (
                                <div className="flex-1 flex items-center justify-center text-[11px] text-teal/50">
                                    Chưa có tin nhắn trong đoạn chat này.
                                </div>
                            )}

                            <div ref={bottomRef} />
                        </div>
                        {typingUser && (
                            <div className="px-4 py-1 text-[10px] text-slate-500 italic animate-pulse">
                                {typingUser} đang nhập...
                            </div>
                        )}



                        {replyingTo && (
                            <div className="px-3 pt-2 bg-white border-t border-sky">
                                <div className="rounded-lg border border-sky bg-beige/30 px-2.5 py-1.5 flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <div className="text-[10px] font-semibold text-teal">
                                            Đang trả lời {getDisplaySenderName(replyingTo)}
                                        </div>
                                        <div className="text-[10px] text-navy/70 truncate">
                                            {isMessageRevoked(replyingTo)
                                                ? "Tin nhắn đã được thu hồi"
                                                : replyingTo.messageType === "IMAGE"
                                                    ? "Hình ảnh"
                                                    : replyingTo.content || "Tin nhắn"}
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => setReplyingTo(null)}
                                        className="text-teal hover:text-red-500"
                                    >
                                        <X size={13} />
                                    </button>
                                </div>
                            </div>
                        )}
                        {selectedImages.length > 0 && (
                            <div className="px-3 py-2 bg-white border-t border-sky flex gap-2 overflow-x-auto">
                                {selectedImages.map((file, index) => (
                                    <div key={index} className="relative shrink-0">
                                        <img
                                            src={URL.createObjectURL(file)}
                                            alt="preview"
                                            className="w-12 h-12 rounded-lg object-cover border border-sky"
                                        />
                                        <button
                                            onClick={() =>
                                                setSelectedImages((prev) => prev.filter((_, i) => i !== index))
                                            }
                                            className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-navy text-white flex items-center justify-center"
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        )}

                        {moderationNotice && (
                            <div
                                className={`mx-3 mb-2 px-3 py-2 rounded-lg text-[10px] font-semibold border ${moderationNotice.type === "BLOCKED"
                                    ? "bg-red-50 text-red-600 border-red-200"
                                    : "bg-amber-50 text-amber-700 border-amber-200"
                                    }`}
                            >
                                {moderationNotice.message}
                            </div>
                        )}
                        <div className="px-3 py-2 bg-white border-t border-sky/30 flex gap-2 items-center">
                            <label
                                htmlFor="message-image-upload"
                                className="p-1.5 text-teal hover:text-navy hover:bg-beige rounded-lg cursor-pointer"
                            >
                                <Image size={13} />
                            </label>

                            <div ref={pickerRef} className="relative">
                                <button
                                    type="button"
                                    disabled={!selectedChat}
                                    onClick={() => setShowEmoji((prev) => !prev)}
                                    className="p-1.5 text-teal hover:text-navy hover:bg-beige rounded-lg disabled:opacity-50"
                                >
                                    <Smile size={13} />
                                </button>

                                {showEmoji && (
                                    <div className="absolute bottom-10 left-0 z-50 shadow-2xl">
                                        <EmojiPicker
                                            onEmojiClick={handleEmojiClick}
                                            emojiStyle={EmojiStyle.NATIVE}
                                            width={300}
                                            height={370}
                                            previewConfig={{ showPreview: false }}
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
                                    const files = Array.from(e.target.files || []);
                                    setSelectedImages((prev) => [...prev, ...files]);
                                    e.target.value = "";
                                }}
                            />
                            <input
                                ref={inputRef}
                                type="text"
                                placeholder="Nhập tin nhắn trao đổi với khách hàng..."
                                value={messageInput}
                                onChange={(e) => {
                                    setMessageInput(e.target.value);

                                    if (!isTypingRef.current) {
                                        isTypingRef.current = true;
                                        sendTypingStatus(true);
                                    }

                                    clearTimeout(outgoingTypingTimeoutRef.current);

                                    outgoingTypingTimeoutRef.current = setTimeout(() => {
                                        isTypingRef.current = false;
                                        sendTypingStatus(false);
                                    }, 1500);
                                }}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") handleSendMessage();
                                }}
                                className="flex-1 min-w-0 h-8 px-3 bg-beige/30 border border-sky/30 rounded-lg text-[11px] text-navy placeholder:text-teal/40 focus:outline-none focus:border-teal focus:ring-1 focus:ring-teal transition-all"
                            />

                            <button
                                onClick={handleSendMessage}
                                className="h-8 w-8 bg-navy text-white rounded-lg hover:bg-navy/90 active:scale-95 transition-all shadow-md flex items-center justify-center cursor-pointer"
                            >
                                <Send className="w-[14px] h-[14px]" />
                            </button>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-teal/50 gap-2">
                        <MessageSquare className="w-6 h-6 text-sky animate-pulse" />
                        <p className="text-[11px] font-medium">
                            Chọn một khách hàng để bắt đầu trò chuyện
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
                    setMenuMessageId(menuMessageId === msg.messageId ? null : msg.messageId);
                }}
                className="w-6 h-6 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-200"
            >
                <MoreVertical size={13} />
            </button>

            {menuMessageId === msg.messageId && (
                <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-0 top-7 bg-white shadow-lg rounded-lg border border-slate-100 z-50 min-w-[116px] overflow-hidden"
                >
                    {msg.messageType === "TEXT" && (
                        <button
                            onClick={() => handleCopyMessage(msg)}
                            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-100 text-[11px] text-navy"
                        >
                            <Copy size={13} />
                            <span>Copy</span>
                        </button>
                    )}

                    {msg.messageType === "IMAGE" && (
                        <button
                            onClick={() => msg.attachments?.forEach(handleDownloadImage)}
                            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-100 text-[11px] text-navy"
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
                        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-100 text-[11px] text-navy"
                    >
                        <Reply size={13} />
                        <span>Trả lời</span>
                    </button>

                    {isMine && (
                        <button
                            onClick={() => handleRevokeMessage(msg)}
                            className="w-full flex items-center gap-2 px-3 py-2 hover:bg-red-50 text-[11px] text-red-500"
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
    showSenderName,
}) {
    const getBubbleRadius = () => {
        if (isRevoked) return "rounded-xl";

        if (isMine) {
            if (groupPosition === "single") return "rounded-xl rounded-tr-md";
            if (groupPosition === "first") return "rounded-xl rounded-br-md";
            if (groupPosition === "middle") return "rounded-xl rounded-tr-md rounded-br-md";
            return "rounded-xl rounded-tr-md";
        }

        if (groupPosition === "single") return "rounded-xl rounded-tl-md";
        if (groupPosition === "first") return "rounded-xl rounded-bl-md";
        if (groupPosition === "middle") return "rounded-xl rounded-tl-md rounded-bl-md";
        return "rounded-xl rounded-tl-md";
    };

    return (
        <div className={`flex flex-col max-w-full ${isMine ? "items-end" : "items-start"}`}>
            {showSenderName && (
                <div className="mb-1 ml-1 max-w-fit">
                    <span className="text-[10px] font-semibold text-teal whitespace-nowrap">
                        {msg.senderName || "Người dùng"}
                    </span>
                </div>
            )}
            <div
                className={
                    `w-fit max-w-[280px] ${highlightMessageId === msg.messageId ? "ring-2 ring-amber-300" : ""} ` +
                    `${getBubbleRadius()} ` +
                    (isRevoked
                        ? "bg-slate-100 text-slate-500 px-2.5 py-1.5 border border-dashed border-slate-300 italic shadow-sm"
                        : isMine
                            ? "bg-teal text-white px-2.5 py-1.5 shadow-sm"
                            : "bg-white px-2.5 py-1.5 border border-sky/20 shadow-sm")
                }
            >
                {msg.replyToMessageId && !isRevoked && (
                    <div
                        onClick={(e) => {
                            e.stopPropagation();
                            scrollToSearchResult(msg.replyToMessageId);
                        }}
                        className={`mb-1.5 rounded-md border-l-[3px] px-2 py-1.5 text-[10px] cursor-pointer hover:opacity-80 ${isMine
                            ? "border-white/70 bg-white/15 text-white"
                            : "border-teal bg-beige/40 text-navy"
                            }`}
                    >
                        <div className="font-semibold truncate">
                            {msg.replyToSenderName || "Người dùng"}
                        </div>
                        <div className={isMine ? "text-white/80 truncate" : "text-teal/80 truncate"}>
                            {msg.replyToRevoked
                                ? "Tin nhắn đã được thu hồi"
                                : msg.replyToType === "IMAGE"
                                    ? "Hình ảnh"
                                    : msg.replyToContent || "Tin nhắn"}
                        </div>
                    </div>
                )}

                {isRevoked ? (
                    <div className="flex items-center gap-1.5 text-[10.5px]">
                        <AlertCircle size={13} />
                        <span>Tin nhắn đã được thu hồi</span>
                    </div>
                ) : msg.messageType === "IMAGE" ? (
                    <div className={msg.attachments?.length >= 2 ? "grid grid-cols-2 gap-1 max-w-[220px]" : "max-w-[220px]"}>
                        {msg.attachments?.map((att) => (
                            <img
                                key={att.attachmentId}
                                src={getImageUrl(att.fileUrl)}
                                alt="chat"
                                className={
                                    msg.attachments?.length >= 2
                                        ? "w-[105px] h-[105px] rounded-lg object-cover"
                                        : "max-w-[220px] max-h-[260px] rounded-xl object-cover"
                                }
                            />
                        ))}
                    </div>
                ) : (
                    <p className="text-[11px] leading-[17px] whitespace-pre-wrap break-words">
                        {msg.content}
                    </p>
                )}

                {(showInlineTime || showSeen) && (
                    <div className={`text-[9px] mt-1 text-right ${isMine ? "text-sky/70" : "text-teal/50"}`}>
                        {showInlineTime && formatMessageTime(msg.createdAt)}
                        {showInlineTime && showSeen && " · "}
                        {showSeen && "Đã xem"}
                    </div>
                )}


            </div>
            {msg.moderationStatus === "FLAGGED" && !isRevoked && (
                <div
                    className={`mt-0.5 flex max-w-[280px] items-center gap-1 text-[9.5px] font-medium text-amber-600 ${isMine ? "justify-end text-right" : "justify-start text-left"
                        }`}
                >
                    <TriangleAlert size={13} className="shrink-0" />
                    <span>Cảnh báo: Tin nhắn có thể vi phạm tiêu chuẩn cộng đồng</span>
                </div>
            )}
        </div>
    );
}
