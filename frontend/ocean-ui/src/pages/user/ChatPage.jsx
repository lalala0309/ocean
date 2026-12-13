import {
    AlertCircle,
    ArrowLeft,
    ChevronLeft,
    ChevronRight,
    Copy,
    Download,
    Image,
    MessageCircleMore,
    MoreVertical,
    Reply,
    Search,
    Send,
    Smile,
    TriangleAlert,
    Undo2,
    X,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useAuth } from "../../context/AuthContext";
import { createChatClient } from "../../websocket/chatSocket";

import { revokeMessage, uploadChatImages } from "../../api/ChatApi";
import ChatEmojiPicker from "../../components/chat/ChatEmojiPicker";
import ChatSafeAvatar from "../../components/chat/ChatSafeAvatar";
import ChatUnreadBadge from "../../components/chat/ChatUnreadBadge";
import useChatPaneVisible from "../../hooks/useChatPaneVisible";
import useChatRequests, { isChatCanceled, mergeChatMessages, sameChatId } from "../../hooks/useChatRequests";
import { resolveApiUrl } from "../../utils/apiUrl";
import { getPublicProviderProfile } from "../../api/ProviderApi";
import { createPortal } from "react-dom";
import ChatProviderPanel from "./ChatProviderPanel";
export default function ChatPage() {
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const [wsConnected, setWsConnected] = useState(false);
    const [rooms, setRooms] = useState([]);
    const [selectedRoom, setSelectedRoom] = useState(null);
    const [messages, setMessages] = useState([]);
    const [selectedImages, setSelectedImages] = useState([]);
    const [menuMessageId, setMenuMessageId] = useState(null);
    const [visibleTimeMessageId, setVisibleTimeMessageId] = useState(null);
    const [loadingRooms, setLoadingRooms] = useState(true);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [typingUser, setTypingUser] = useState(null);
    const typingTimeoutRef = useRef(null);
    const clientRef = useRef(null);
    const [lastReadByOtherAt, setLastReadByOtherAt] = useState(null);
    const bottomRef = useRef(null);
    const [presenceMap, setPresenceMap] = useState({});
    const targetPresence = presenceMap[selectedRoom?.targetUserId];

    // Cập nhật thời gian hiển thị trạng thái hoạt động.
    const [presenceNow, setPresenceNow] = useState(Date.now);

    // Tự động cập nhật thời gian mà không gọi thêm API.
    useEffect(() => {
        const timer = window.setInterval(() => {
            setPresenceNow(Date.now());
        }, 15000);

        return () => window.clearInterval(timer);
    }, []);
    const [replyingTo, setReplyingTo] = useState(null);
    const [showMessageSearch, setShowMessageSearch] = useState(false);
    const [messageSearchKeyword, setMessageSearchKeyword] = useState("");
    const [messageSearchResults, setMessageSearchResults] = useState([]);
    const [searchingMessages, setSearchingMessages] = useState(false);
    const [resultIndex, setResultIndex] = useState(-1);
    const [matchedKeyword, setMatchedKeyword] = useState("");
    const clearSearch = () => {
        setShowMessageSearch(false);
        setMessageSearchResults([]);
        setMessageSearchKeyword("");
        setHasSearchedMessages(false);
        setResultIndex(-1);
        setMatchedKeyword("");
    };
    const selectResult = (index) => {
        const message = messageSearchResults[index];
        if (!message) return;
        setResultIndex(index);
        void scrollToSearchResult(message.messageId);
    };
    const messageRefs = useRef({});
    const [highlightMessageId, setHighlightMessageId] = useState(null);
    const messageListRef = useRef(null);
    const [hasMoreMessages, setHasMoreMessages] = useState(false);
    const [nextBeforeMessageId, setNextBeforeMessageId] = useState(null);
    const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
    const skipAutoScrollRef = useRef(false);
    const isNearBottomRef = useRef(true);
    const [hasSearchedMessages, setHasSearchedMessages] = useState(false);
    const location = useLocation();
    // Ưu tiên phòng được mở từ thông báo/cửa hàng, sau đó khôi phục từ URL.
    const openedRoomId = location.state?.openedRoomId ||
        new URLSearchParams(location.search).get("roomId");

    const persistRoomInUrl = (roomId) => {
        const params = new URLSearchParams(location.search);
        if (roomId) params.set("roomId", String(roomId));
        else params.delete("roomId");
        const query = params.toString();
        const search = query ? `?${query}` : "";
        if (search === location.search && !location.state?.openedRoomId) return;
        navigate({ pathname: location.pathname, search }, {
            replace: true,
            state: null,
        });
    };
    const [moderationNotice, setModerationNotice] = useState(null);
    const isBookingChatClosed =
        selectedRoom?.roomType === "BOOKING_STAFF_CUSTOMER" &&
        selectedRoom?.bookingChatClosed === true;
    const formatProviderType = (type) => {
        if (type === "ORGANIZATION") return "Nhà cung cấp tổ chức";
        if (type === "INDIVIDUAL") return "Nhà cung cấp cá nhân";
        return "Nhà cung cấp dịch vụ";
    };

    // ========================================================
    // LOAD THÔNG TIN NHÀ CUNG CẤP
    // ========================================================

    const providerId =
        selectedRoom?.providerProfileId ??
        selectedRoom?.providerId;

    const [providerProfile, setProviderProfile] = useState(null);

    useEffect(() => {
        let active = true;

        setProviderProfile(null);

        console.log("CHAT ROOM PROVIDER:", {
            providerId: selectedRoom?.providerId,
            providerProfileId: selectedRoom?.providerProfileId,
            targetUserId: selectedRoom?.targetUserId,
        });

        if (!providerId) return;

        const loadProviderProfile = async () => {
            try {
                const response =
                    await getPublicProviderProfile(providerId);

                const profile = response?.data ?? response;

                console.log("CHAT PROVIDER PROFILE:", {
                    providerId,
                    profileId: profile?.profileId,
                    shopName: profile?.shopName,
                    ratingAvg: profile?.ratingAvg,
                    ratingCount: profile?.ratingCount,
                    bookingCount: profile?.bookingCount,
                });

                if (!active) return;

                setProviderProfile({
                    providerId,
                    data: profile,
                });

            } catch (error) {
                if (!active) return;

                console.error(
                    "LOAD CHAT PROVIDER PROFILE ERROR:",
                    error
                );
            }
        };

        void loadProviderProfile();

        return () => {
            active = false;
        };

    }, [providerId]);

    const currentProviderProfile =
        providerProfile?.providerId === providerId
            ? providerProfile?.data
            : null;

    const providerInfo = {
        name:
            currentProviderProfile?.shopName ||
            selectedRoom?.providerName ||
            selectedRoom?.roomName ||
            "Đối tác",

        avatar: resolveApiUrl(
            currentProviderProfile?.avatarUrl ||
            selectedRoom?.providerAvatarUrl ||
            selectedRoom?.roomAvatar
        ),

        businessType:
            formatProviderType(
                currentProviderProfile?.providerType ??
                selectedRoom?.providerType
            ),

        serviceCategory:
            selectedRoom?.providerServiceCategoryName || "",

        description:
            currentProviderProfile?.description ||
            selectedRoom?.providerDescription ||
            "",

        address:
            selectedRoom?.providerAddress ||
            "Chưa cập nhật",

        // Điểm đánh giá thực tế của nhà cung cấp.
        rating:
            currentProviderProfile?.ratingAvg ??
            selectedRoom?.providerRatingAvg ??
            null,

        // Tổng số lượt đánh giá.
        reviews:
            currentProviderProfile?.ratingCount ??
            selectedRoom?.providerRatingCount ??
            null,

        // Tổng số lượt đặt.
        bookingCount:
            currentProviderProfile?.bookingCount ??
            null,
    };

    const getImageUrl = (url) => {
        if (!url) {
            return null;
        }

        return resolveApiUrl(url);
    };
    // State phục vụ bộ lọc tìm kiếm và bộ lọc trạng thái đọc tin nhắn
    const [searchQuery, setSearchQuery] = useState("");
    const [filterTab, setFilterTab] = useState("all"); // "all" | "unread" | "read"

    // State đóng/mở thông báo quy tắc cộng đồng khi click vào nút chấm than
    const [showWarning, setShowWarning] = useState(false);

    // STATE MỚI: Quản lý view hiển thị trên Mobile ("list" hiển thị danh sách, "chat" hiển thị nội dung chat)
    const [mobileView, setMobileView] = useState("list");

    // STATE MỚI: Quản lý ẩn/hiện thông tin chi tiết shop trên Mobile
    const [showMobileProviderInfo, setShowMobileProviderInfo] = useState(false);
    const [showDesktopProviderInfo, setShowDesktopProviderInfo] = useState(true);
    const [mediaRevision, setMediaRevision] = useState(0);
    const [viewerKey, setViewerKey] = useState(null);

    // Chỉ sử dụng ảnh đã tải trong phòng hiện tại; không lấy ảnh đã thu hồi.
    const chatImages = messages.flatMap((message) =>
        message.messageType === "IMAGE" && !message.isDeleted && !message.deleted
            ? (message.attachments || []).flatMap((attachment, index) =>
                attachment.fileUrl ? [{
                    key: `${message.messageId}-${index}`,
                    attachment,
                    message,
                }] : []
            ) : []
    );
    const viewerIndex = chatImages.findIndex((item) => item.key === viewerKey);
    const viewerImage = chatImages[viewerIndex];

    useEffect(() => {
        setViewerKey(null);
    }, [selectedRoom?.roomId]);

    useEffect(() => {
        if (viewerKey !== null && !viewerImage) setViewerKey(null);
    }, [viewerKey, viewerIndex]);


    // FE01/02/08/09: mọi GET và read của trang được điều phối theo phiên/phòng.
    const chat = useChatRequests(token, user?.authId, selectedRoom?.roomId);
    const roomsRef = useRef(rooms);
    const activeRoomRef = useRef(selectedRoom?.roomId);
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

    const paneVisible = useChatPaneVisible(mobileView, 768);
    const paneVisibleRef = useRef(paneVisible);
    const seenRealtimeRef = useRef(new Set());
    const initialMessagesLoadedRef = useRef(false);
    useLayoutEffect(() => { paneVisibleRef.current = paneVisible; }, [paneVisible]);

    useLayoutEffect(() => { roomsRef.current = rooms; }, [rooms]);
    useLayoutEffect(() => {
        activeRoomRef.current = selectedRoom?.roomId;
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
        clearTimeout(typingTimeoutRef.current);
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
        setVisibleTimeMessageId(null);
        return () => {
            latestLoadRef.current = null;
            olderLoadRef.current = null;
            searchRunRef.current = null;
            clearTimeout(typingTimeoutRef.current);
            clearTimeout(highlightTimerRef.current);
            clearTimeout(moderationTimerRef.current);
        };
    }, [token, user?.authId, selectedRoom?.roomId]);

    useEffect(() => {
        // Hủy tìm kiếm cũ ngay khi từ khóa thay đổi hoặc panel đóng.
        chat.cancelSearch();
        searchRunRef.current = null;
        setSearchingMessages(false);
        setMessageSearchResults([]);
        setHasSearchedMessages(false);
        setResultIndex(-1);
        setMatchedKeyword("");
    }, [messageSearchKeyword, showMessageSearch, selectedRoom?.roomId, chat.cancelSearch]);

    // Reload if a deep link targets a room not yet in the current list.
    useEffect(() => {
        const target = location.state?.openedRoomId;
        if (target != null && !roomsRef.current.some(r => sameChatId(r.roomId, target))) {
            void loadRooms({ force: true });
        }
    }, [location.key, token, user?.authId]);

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
        const handleClickOutsideMenu = () => {
            setMenuMessageId(null);
        };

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
                setSelectedRoom(prev => sameChatId(prev?.roomId, event.roomId) ? roomUpdate([prev], event)[0] : prev);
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
                            : "Tin nhắn cần kiểm duyệt lại.",
                });

                clearTimeout(moderationTimerRef.current);
                moderationTimerRef.current = setTimeout(() => {
                    setModerationNotice(null);
                }, 3500);
            }
        );

        return () => {
            if (client.connected) moderationSub.unsubscribe();
            clearTimeout(moderationTimerRef.current);
        };
    }, [wsConnected, token, user?.authId]);

    const hasRealMessage = (room) => {
        const lastMessage = (room.lastMessage || "").trim();

        return (
            room.lastMessageAt &&
            lastMessage &&
            lastMessage !== "Chưa có tin nhắn"
        );
    };

    const loadRooms = async ({ force = false, showLoading = true } = {}) => {
        if (!chat.isCurrentSession()) return;
        if (roomLoadRef.current) {
            if (force) roomLoadRef.current.reload = true;
            return;
        }
        const request = { events: [], reload: false };
        roomLoadRef.current = request;
        setRoomLoadError("");
        if (showLoading) setLoadingRooms(true);
        try {
            const result = await chat.fetchRooms({ force });
            if (result == null || roomLoadRef.current !== request || !chat.isCurrentSession()) return;
            let data = result;
            for (const event of request.events) data = roomUpdate(data, event);
            if (request.events.length) chat.updateCachedRooms(() => data);
            setRooms(data);
            const initialPresence = {};
            data.forEach(room => {
                if (room.targetUserId) initialPresence[room.targetUserId] = { status: room.targetStatus, lastActiveAt: room.targetLastActiveAt };
            });
            for (const event of request.presenceEvents || []) {
                if (data.some(room => sameChatId(room.targetUserId, event.userId))) {
                    const current = initialPresence[event.userId];
                    if (!current?.lastActiveAt || !event.lastActiveAt || Date.parse(event.lastActiveAt) >= Date.parse(current.lastActiveAt))
                        initialPresence[event.userId] = { status: event.status, lastActiveAt: event.lastActiveAt };
                }
            }
            setPresenceMap(initialPresence);
            setSelectedRoom(current => {
                if (current) return data.find(r => sameChatId(r.roomId, current.roomId)) || current;
                if (location.state?.openedRoomId != null) return null;
                return null;
            });
        } catch (error) {
            if (!isChatCanceled(error) && chat.isCurrentSession() && roomLoadRef.current === request) setRoomLoadError("Không thể tải danh sách phòng chat.");
        } finally {
            if (roomLoadRef.current === request) {
                roomLoadRef.current = null;
                setLoadingRooms(false);
                if (request.reload && chat.isCurrentSession()) void loadRooms({ force: true, showLoading: false });
            }
        }
    };
    // Chỉ mở phòng đã được xác nhận trong danh sách phòng của tài khoản.
    useEffect(() => {
        if (loadingRooms || !token || !user?.authId) return;
        if (!openedRoomId) {
            setSelectedRoom(null);
            setMobileView("list");
            return;
        }

        const room = rooms.find(
            (item) => String(item.roomId) === String(openedRoomId)
        );
        if (!room) {
            if (roomLoadRef.current || roomLoadError) return;
            setSelectedRoom(null);
            setMobileView("list");
            persistRoomInUrl(null);
            return;
        }

        if (String(selectedRoom?.roomId) !== String(room.roomId)) {
            handleSelectRoom(room);
        } else if (location.state?.openedRoomId) {
            persistRoomInUrl(room.roomId);
        }
    }, [openedRoomId, loadingRooms, token, user?.authId, location.state?.openedRoomId, rooms]);

    useEffect(() => {
        if (!selectedRoom?.roomId || !token || !user?.authId) return;
        void loadMessages(selectedRoom.roomId);
    }, [token, user?.authId, selectedRoom?.roomId]);

    useEffect(() => {
        if (paneVisible && selectedRoom?.roomId && token && user?.authId) void notifyRead(selectedRoom.roomId);
    }, [paneVisible, token, user?.authId, selectedRoom?.roomId]);

    useEffect(() => {
        if (!selectedRoom?.roomId || !token || !user?.authId) return;
        const subscribedRoomId = selectedRoom.roomId;
        const subscribedClient = clientRef.current;
        if (!wsConnected || !subscribedClient?.connected) return;

        const subscription = subscribedClient.subscribe(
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
                    if (incoming.messageType === "IMAGE" || event.eventType === "REVOKED_MESSAGE") setMediaRevision(v => v + 1);
                    chat.invalidateRooms();
                }
            }
        );

        const typingSubscription = subscribedClient.subscribe(
            `/topic/chat/rooms/${selectedRoom.roomId}/typing`,
            (frame) => {

                if (!chat.isCurrentRoom(subscribedRoomId)) return;
                let event;
                try { event = JSON.parse(frame.body); } catch { return; }

                // bỏ qua chính mình
                if (sameChatId(event.userId, user.authId)) {
                    return;
                }

                if (event.typing) {

                    setTypingUser(event.displayName);

                    clearTimeout(typingTimeoutRef.current);

                    typingTimeoutRef.current = setTimeout(() => {
                        setTypingUser(null);
                    }, 2000);

                } else {

                    setTypingUser(null);

                }

            }
        );

        const readSubscription = subscribedClient.subscribe(
            `/topic/chat/rooms/${selectedRoom.roomId}/read`,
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
                subscription.unsubscribe();
                typingSubscription.unsubscribe();
                readSubscription.unsubscribe();
            }
            clearTimeout(typingTimeoutRef.current);
        };

    }, [selectedRoom?.roomId, wsConnected, token, user?.authId]);
    useEffect(() => {
        const client = clientRef.current;
        if (!wsConnected || !client?.connected || !user?.authId || !token) return;
        const presenceSub = client.subscribe("/topic/chat/presence", frame => {
            let event;
            try { event = JSON.parse(frame.body); } catch { return; }
            if (!chat.isCurrentSession() || event?.userId == null ||
                !roomsRef.current.some(room => sameChatId(room.targetUserId, event.userId))) return;
            const next = { status: event.status, lastActiveAt: event.lastActiveAt };
            if (roomLoadRef.current) (roomLoadRef.current.presenceEvents ||= []).push(event);
            setPresenceMap(prev => ({ ...prev, [event.userId]: next }));
        });
        return () => { if (client.connected) presenceSub.unsubscribe(); };
    }, [wsConnected, token, user?.authId]);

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
        setLoadingMessages(true);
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
                setLoadingMessages(false);
                if (request.refresh && chat.isCurrentRoom(roomId)) void loadMessages(roomId, true);
            }
        }
    };
    const loadOlderMessages = async () => {
        const roomId = selectedRoom?.roomId;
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

    const handleSelectRoom = (room) => {
        if (!room?.roomId) return;
        if (sameChatId(selectedRoom?.roomId, room.roomId)) void notifyRead(room.roomId);
        persistRoomInUrl(room.roomId);
        setSelectedRoom(room);
        setMobileView("chat");
    };



    const visibleRooms = rooms
        .filter((room) => {
            if (sameChatId(room.roomId, openedRoomId)) return true;
            return hasRealMessage(room);
        })
        .sort((a, b) => {
            if (sameChatId(a.roomId, openedRoomId)) return -1;
            if (sameChatId(b.roomId, openedRoomId)) return 1;

            return new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0);
        });
    const filteredRooms = visibleRooms.filter((room) => {
        const name =
            room.targetDisplayName ||
            room.roomName ||
            room.providerName ||
            room.displayName ||
            "Đoạn chat";

        const matchesSearch = name.toLowerCase().includes(searchQuery.toLowerCase());

        if (!matchesSearch) return false;
        if (filterTab === "unread") return room.unreadCount > 0;
        if (filterTab === "read") return !room.unreadCount || room.unreadCount === 0;

        return true;
    });

    // Hàm xử lý nút Back trên Mobile / Desktop
    const handleBackClick = () => {
        if (mobileView === "chat") {
            setMobileView("list");

            if (selectedRoom && !hasRealMessage(selectedRoom)) {
                setSelectedRoom(null);
                persistRoomInUrl(null);
            }

            return;
        }

        navigate(-1);
    };

    const handleSearchMessages = async () => {
        const roomId = selectedRoom?.roomId;
        const keyword = messageSearchKeyword.trim();
        if (!roomId || !keyword) { chat.cancelSearch(); setMessageSearchResults([]); return; }
        const request = { roomId, keyword };
        searchRunRef.current = request;
        try {
            setSearchingMessages(true);
            setResultIndex(-1);
            setMatchedKeyword(messageSearchKeyword.trim());
            setHasSearchedMessages(true);
            const result = await chat.fetchSearch(roomId, keyword);
            if (result != null && searchRunRef.current === request && chat.isCurrentRoom(roomId)) setMessageSearchResults(result);
        } catch (error) {
            if (!isChatCanceled(error) && searchRunRef.current === request && chat.isCurrentRoom(roomId)) alert("Không thể tìm kiếm tin nhắn");
        } finally {
            if (searchRunRef.current === request) { searchRunRef.current = null; setSearchingMessages(false); }
        }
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

        // Tin cuối cùng
        if (!next) return true;

        // Người gửi đổi
        if (msg.senderId !== next.senderId) return true;

        const diff =
            (new Date(next.createdAt) - new Date(msg.createdAt)) /
            1000 /
            60;

        // Cách nhau >=10 phút
        if (diff >= 10) return true;

        // Sang ngày khác
        if (!isSameDay(msg.createdAt, next.createdAt)) return true;

        return false;
    };

    const formatMessageTime = (dateValue) => {
        return new Date(dateValue).toLocaleTimeString("vi-VN", {
            hour: "2-digit",
            minute: "2-digit",
        });
    };


    const SkeletonLine = ({ className = "" }) => (
        <div className={`animate-pulse rounded-full bg-slate-200 ${className}`} />
    );

    const RoomSkeleton = () => (
        <div className="flex items-center gap-3 p-4">
            <SkeletonLine className="w-10 h-10 rounded-full shrink-0" />
            <div className="flex-1 space-y-2">
                <SkeletonLine className="w-32 h-3" />
                <SkeletonLine className="w-44 h-2.5" />
            </div>
        </div>
    );

    const MessageSkeleton = () => (
        <div className="space-y-3">
            <div className="flex justify-start">
                <SkeletonLine className="w-48 h-10 rounded-2xl" />
            </div>
            <div className="flex justify-end">
                <SkeletonLine className="w-56 h-11 rounded-2xl" />
            </div>
            <div className="flex justify-end">
                <SkeletonLine className="w-36 h-10 rounded-2xl" />
            </div>
            <div className="flex justify-start">
                <SkeletonLine className="w-60 h-24 rounded-2xl" />
            </div>
        </div>
    );


    const clearUnreadRoom = (roomId) => {
        setRooms(prev => prev.map(room => sameChatId(room.roomId, roomId) && room.unreadCount ? { ...room, unreadCount: 0 } : room));
    };

    const handleCopyMessage = async (msg) => {
        if (!msg?.content || msg.isDeleted) return;

        try {
            await navigator.clipboard.writeText(msg.content);
            setMenuMessageId(null);
        } catch (error) {
            console.error("Copy failed:", error);
            alert("Không thể copy tin nhắn");
        }
    };

    const handleDownloadImage = async (attachment) => {
        try {
            const imageUrl = resolveApiUrl(attachment.fileUrl);

            const response = await fetch(imageUrl, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (!response.ok) {
                throw new Error("Download failed");
            }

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
            console.error(error);
            alert("Không thể tải ảnh xuống");
        }
    };

    const formatRoomTime = (dateValue) => {
        if (!dateValue) return "";

        const date = new Date(dateValue);
        const now = new Date();

        if (isSameDay(date, now)) {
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

    const getRoomPreview = (room) => {
        const text = room.lastMessage || "Chưa có tin nhắn";

        if (room.lastSenderId === user?.authId || room.senderId === user?.authId) {
            return `Bạn: ${text}`;
        }

        return text;
    };

    const sendTypingStatus = (typing) => {
        if (!clientRef.current?.connected) return;
        if (!selectedRoom) return;

        clientRef.current.publish({
            destination: "/app/chat.typing",
            body: JSON.stringify({
                roomId: selectedRoom.roomId,
                userId: user.authId,
                displayName: user.fullName,
                typing,
            }),
        });
    };

    // Định dạng thời điểm hoạt động gần nhất.
    const formatLastActive = (time) => {
        if (!time) {
            return "";
        }

        const lastActiveTime = new Date(time).getTime();

        if (!Number.isFinite(lastActiveTime)) {
            return "";
        }

        const diff = Math.max(
            0,
            Math.floor((presenceNow - lastActiveTime) / 1000)
        );

        if (diff < 60) {
            return "Vừa hoạt động";
        }

        if (diff < 3600) {
            return `Hoạt động ${Math.floor(diff / 60)} phút trước`;
        }

        if (diff < 86400) {
            return `Hoạt động ${Math.floor(diff / 3600)} giờ trước`;
        }

        return `Hoạt động ${Math.floor(diff / 86400)} ngày trước`;
    };

    // Nội dung trạng thái của đối tác trò chuyện.
    const isTargetOnline = targetPresence?.status === "ONLINE";

    const presenceLabel = !wsConnected || !targetPresence?.status
        ? ""
        : isTargetOnline
            ? "Đang hoạt động"
            : formatLastActive(targetPresence.lastActiveAt);

    const scrollToSearchResult = async (messageId) => {
        if (messageRefs.current[messageId]) { scrollToMessage(messageId); return; }
        const roomId = selectedRoom?.roomId;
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

    const scrollToMessage = (messageId) => {
        const el = messageRefs.current[messageId];

        if (!el) {
            alert("Tin nhắn này chưa có trong danh sách đang tải.");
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

    const getDisplaySenderName = (msg) => {
        if (!msg) return "Người dùng";

        // Tin nhắn của mình
        if (msg.senderId === user?.authId) {
            return "Bạn";
        }

        // Tất cả tin nhắn bên kia đều hiện tên nhà cung cấp
        return (
            selectedRoom?.providerName ||
            selectedRoom?.roomName ||
            "Nhà cung cấp"
        );
    };

    const getRoomDisplayName = (room) => {
        if (!room) return "Đoạn chat";

        if (room.roomType === "BOOKING_STAFF_CUSTOMER") {
            return room.bookingCode || room.roomName || `#SO${room.bookingId}`;
        }

        return (
            room.providerName ||
            room.roomName ||
            room.shopName ||
            "Đoạn chat"
        );
    };

    return (
        <div className="h-[calc(100dvh-5rem)] min-h-0 min-w-0 w-full box-border bg-white text-navy font-sans">
            <div className="h-full min-h-0 min-w-0 w-full flex bg-white overflow-hidden relative">

                {/* CỘT TRÁI: DANH SÁCH CHAT */}
                <div className={`w-full md:w-72 xl:w-85 bg-white border-r border-sky/40 min-h-0 flex-col h-full shrink-0
            ${mobileView === "list" ? "flex" : "hidden md:flex"}`}
                >
                    {/* Header list chuẩn Messenger */}
                    <div className="px-4 py-3 flex flex-col gap-3 bg-white relative border-b border-sky/20">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => navigate(-1)}
                                    className="p-2 hover:bg-beige rounded-full text-teal"
                                >
                                    <ArrowLeft size={18} />
                                </button>
                                <h2 className="text-lg font-bold tracking-tight text-navy">Đoạn chat</h2>
                            </div>

                            {/* NÚT CHẤM THAN THÔNG BÁO QUY TẮC AN TOÀN */}
                            <div className="relative">
                                <button
                                    onClick={() => setShowWarning(!showWarning)}
                                    onMouseEnter={() => setShowWarning(true)}
                                    onMouseLeave={() => setShowWarning(false)}
                                    className="p-2 hover:bg-beige rounded-full text-teal hover:text-amber-600 transition-colors"
                                    title="Lưu ý an toàn"
                                >
                                    <AlertCircle size={20} />
                                </button>

                                {/* Khung nội dung thông báo popover */}
                                {showWarning && (
                                    <div className="absolute right-0 top-10 w-72 bg-white border border-beige shadow-xl rounded-2xl p-4 z-50 text-xs text-navy space-y-2 pointer-events-none md:pointer-events-auto">
                                        <div className="flex items-center gap-1.5 font-bold text-teal text-sm border-b border-beige pb-1.5">
                                            <AlertCircle size={16} />
                                            <span>Khuyến cáo an toàn</span>
                                        </div>
                                        <p className="leading-relaxed">
                                            • <span className="font-semibold text-red-500">Tuyệt đối không</span> cung cấp thông tin cá nhân bảo mật, thông tin tài chính hoặc tự ý chuyển khoản ngoài hệ thống để tránh rủi ro lừa đảo.
                                        </p>
                                        <p className="leading-relaxed">
                                            • Tôn trọng đối tác, <span className="font-semibold">không sử dụng từ ngữ kém văn minh</span>, thô tục, xúc phạm hoặc có hành vi gây thù địch.
                                        </p>
                                        <p className="leading-relaxed">
                                            • Nghiêm cấm chia sẻ, <span className="font-semibold">không gửi hình ảnh phản cảm</span>, đồi trụy, rùng rợn, <span className="font-semibold">máu me hoặc bạo lực</span>.
                                        </p>
                                        <p className="leading-relaxed">
                                            • Tuân thủ quy định chung, <span className="font-semibold">không thực hiện các hành vi vi phạm pháp luật</span> dưới mọi hình thức.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Thanh tìm kiếm bo tròn dạng Messenger */}
                        <div className="relative flex items-center">
                            <Search className="absolute left-3 text-teal/60" size={16} />
                            <input
                                type="text"
                                placeholder="Tìm kiếm trên đoạn chat"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full pl-9 pr-4 py-2.5 bg-beige/40 border border-transparent rounded-full text-sm focus:outline-none focus:bg-white focus:border-sky transition-all text-navy placeholder:text-teal/50"
                            />
                        </div>
                    </div>

                    {/* Bộ lọc tin nhắn: Tất cả / Chưa đọc / Đã đọc */}
                    <div className="px-4 pb-2 pt-4 border-b border-sky/20 flex gap-4 text-xs font-semibold text-teal/80 bg-beige/20">
                        <button
                            onClick={() => setFilterTab("all")}
                            className={`pb-1.5 border-b-2 transition-all ${filterTab === "all" ? "border-navy text-navy font-bold" : "border-transparent hover:text-navy"}`}
                        >
                            Tất cả
                        </button>
                        <button
                            onClick={() => setFilterTab("unread")}
                            className={`pb-1.5 border-b-2 transition-all ${filterTab === "unread" ? "border-navy text-navy font-bold" : "border-transparent hover:text-navy"}`}
                        >
                            Chưa đọc
                        </button>
                        <button
                            onClick={() => setFilterTab("read")}
                            className={`pb-1.5 border-b-2 transition-all ${filterTab === "read" ? "border-navy text-navy font-bold" : "border-transparent hover:text-navy"}`}
                        >
                            Đã đọc
                        </button>
                    </div>

                    {/* Danh sách cuộn chuẩn Messenger */}
                    <div className="min-h-0 overscroll-contain flex-1 overflow-y-auto divide-y divide-sky/10">
                        {roomLoadError && <div className="p-3 text-xs text-red-600">{roomLoadError} <button type="button" className="underline" onClick={() => loadRooms({ force: true })}>Thử lại</button></div>}
                        {loadingRooms ? (
                            <>
                                {Array.from({ length: 8 }).map((_, index) => (
                                    <RoomSkeleton key={index} />
                                ))}
                            </>
                        ) : filteredRooms.length > 0 ? (
                            filteredRooms.map((room) => (
                                <div
                                    key={room.roomId}
                                    onClick={() => {
                                        handleSelectRoom(room);
                                        setMobileView("chat");
                                    }}
                                    className={`flex items-center gap-3 p-4 cursor-pointer transition-all ${selectedRoom?.roomId === room.roomId ? "bg-sky/20 text-navy" : "hover:bg-beige/30"
                                        }`}
                                >
                                    <div className="relative shrink-0">
                                        {resolveApiUrl(room.roomAvatar || room.providerAvatarUrl) ? (
                                            <ChatSafeAvatar loading="lazy"
                                                src={resolveApiUrl(room.roomAvatar || room.providerAvatarUrl)}
                                                alt={room.roomName}
                                                className="w-10 h-10 rounded-full object-cover border border-sky"
                                            />
                                        ) : (
                                            <div className="w-10 h-10 rounded-full bg-teal text-white flex items-center justify-center font-bold text-sm">
                                                {getRoomDisplayName(room).charAt(0)}
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                            <h4 className={`text-sm truncate ${room.roomId !== selectedRoom?.roomId && room.unreadCount > 0
                                                ? "font-bold text-navy"
                                                : "font-medium text-navy/80"
                                                }`}>
                                                {getRoomDisplayName(room)}
                                            </h4>

                                            <span className="text-xs text-teal/60 shrink-0">
                                                {formatRoomTime(room.lastMessageAt)}
                                            </span>
                                        </div>
                                        <p className={`truncate text-xs mt-0.5 ${room.roomId !== selectedRoom?.roomId && room.unreadCount > 0
                                            ? "text-navy font-semibold"
                                            : "text-teal/80"}`}>
                                            {getRoomPreview(room)}
                                        </p>
                                    </div>

                                    {room.roomId !== selectedRoom?.roomId && room.unreadCount > 0 && (
                                        <ChatUnreadBadge count={room.unreadCount} />
                                    )}
                                </div>
                            ))
                        ) : (
                            <div className="text-center text-xs text-teal/60 py-8">
                                Không có đoạn chat nào phù hợp.
                            </div>
                        )}
                    </div>
                </div>

                {/* CỘT GIỮA: NỘI DUNG CHÍNH ĐOẠN CHAT */}
                <div className={`flex-1 min-w-0 min-h-0 flex-col bg-beige/25 h-full relative
            ${mobileView === "chat" ? "flex" : "hidden md:flex"}`}
                >
                    {!selectedRoom ? (
                        <div className="
                    flex flex-1 flex-col
                    items-center justify-center
                    gap-3 bg-white px-6
                    text-center
                ">
                            <div className="
                        flex h-20 w-20
                        items-center justify-center
                        rounded-full bg-sky/20
                    ">
                                <MessageCircleMore
                                    size={36}
                                    strokeWidth={1.5}
                                    className="text-teal"
                                />
                            </div>

                            <h3 className="
                        text-lg font-semibold
                        text-navy
                    ">
                                Tin nhắn Ocean
                            </h3>

                            <p className="
                        max-w-sm text-sm
                        leading-relaxed text-teal/70
                    ">
                                Chọn một đoạn chat từ danh sách
                                bên trái để bắt đầu trò chuyện.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Header thanh Chat */}
                            <div className="p-4 border-b border-sky flex justify-between items-center bg-white shadow-xs z-10">
                                <div className="flex items-center gap-3 min-w-0">
                                    {/* NÚT BACK CHO MOBILE */}
                                    <button
                                        onClick={handleBackClick}
                                        className="p-2 hover:bg-beige rounded-full text-teal transition-colors md:hidden"
                                        title="Quay lại danh sách"
                                    >
                                        <ArrowLeft size={18} />
                                    </button>

                                    {getImageUrl(selectedRoom?.providerAvatarUrl || selectedRoom?.roomAvatar) ? (
                                        <ChatSafeAvatar
                                            src={getImageUrl(selectedRoom?.providerAvatarUrl || selectedRoom?.roomAvatar)}
                                            alt={selectedRoom?.providerName}
                                            className="w-10 h-10 rounded-full object-cover border border-sky"
                                        />
                                    ) : (
                                        <div className="w-10 h-10 rounded-full bg-teal text-white flex items-center justify-center font-bold">
                                            {getRoomDisplayName(selectedRoom).charAt(0)}
                                        </div>
                                    )}
                                    <div className="min-w-0">
                                        <h3 className="font-bold text-navy leading-tight">
                                            {getRoomDisplayName(selectedRoom)}
                                        </h3>

                                        {selectedRoom?.roomType === "BOOKING_STAFF_CUSTOMER" ? (
                                            <div className="text-xs text-teal/80 leading-snug">
                                                <div>
                                                    Nhân viên: {selectedRoom.targetDisplayName || "Nhân viên"}
                                                </div>
                                                <div className="text-navy/70">
                                                    {selectedRoom.serviceName}
                                                    {selectedRoom.packageName ? ` - ${selectedRoom.packageName}` : ""}
                                                </div>
                                            </div>
                                        ) : (
                                            presenceLabel ? (
                                                <p
                                                    className={`flex items-center gap-1.5 text-xs ${
                                                        isTargetOnline
                                                            ? "text-emerald-600"
                                                            : "text-slate-500"
                                                    }`}
                                                >
                                                    {isTargetOnline && (
                                                        <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                                                    )}

                                                    <span>{presenceLabel}</span>
                                                </p>
                                            ) : null
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">

                                    {/* Search */}
                                    <button
                                        onClick={() => {
                                            if (showMessageSearch) clearSearch();
                                            else setShowMessageSearch(true);
                                        }}
                                        className="p-2 text-teal hover:bg-beige rounded-full transition-colors"
                                        title="Tìm trong cuộc trò chuyện"
                                    >
                                        <Search size={20} />
                                    </button>

                                    {/* Đóng / mở thông tin nhà cung cấp trên Desktop */}
                                    <button
                                        type="button"
                                        onClick={() => setShowDesktopProviderInfo((previous) => !previous)}
                                        aria-expanded={showDesktopProviderInfo}
                                        aria-label={showDesktopProviderInfo ? "Ẩn thông tin nhà cung cấp" : "Hiện thông tin nhà cung cấp"}
                                        title={showDesktopProviderInfo ? "Ẩn thông tin nhà cung cấp" : "Hiện thông tin nhà cung cấp"}
                                        className={`hidden lg:flex shrink-0 items-center justify-center rounded-full p-2 transition-colors text-teal ${showDesktopProviderInfo ? "bg-sky/30" : "hover:bg-beige"}`}
                                    >
                                        {showDesktopProviderInfo ? (
                                            <ChevronRight size={22} strokeWidth={2} />
                                        ) : (
                                            <ChevronLeft size={22} strokeWidth={2} />
                                        )}
                                    </button>

                                    {/* Info */}
                                    <button
                                        onClick={() => setShowMobileProviderInfo(true)}
                                        className="p-2 text-teal hover:bg-beige rounded-full transition-colors lg:hidden shrink-0"
                                        title="Xem chi tiết shop"
                                    >
                                        <ChevronLeft size={22} strokeWidth={2} />
                                    </button>

                                </div>
                            </div>
                            {isBookingChatClosed && (
                                <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-700 text-xs font-semibold text-center">
                                    Đơn dịch vụ đã kết thúc. Bạn chỉ có thể xem lại tin nhắn trong cuộc trò chuyện này.
                                </div>
                            )}
                            {showMessageSearch && (
                                <div className="border-b border-sky bg-white p-3 space-y-3">
                                    <div className="flex items-center gap-2">
                                        <div className="relative flex-1">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-teal/60" size={16} />
                                            <input
                                                type="text"
                                                value={messageSearchKeyword}
                                                onChange={(e) => setMessageSearchKeyword(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === "Enter") handleSearchMessages();
                                                }}
                                                placeholder="Tìm tin nhắn trong cuộc trò chuyện..."
                                                className="w-full pl-9 pr-3 py-2 bg-beige/40 border border-sky rounded-xl text-sm focus:outline-none focus:border-teal text-navy"
                                            />
                                        </div>

                                        <button
                                            onClick={handleSearchMessages}
                                            className="px-3 py-2 bg-teal text-white rounded-xl text-sm hover:bg-navy"
                                        >
                                            Tìm
                                        </button>

                                        <button
                                            onClick={() => {
                                                clearSearch();
                                            }}
                                            className="p-2 text-teal hover:text-red-500"
                                        >
                                            <X size={18} />
                                        </button>
                                    </div>

                                    {messageSearchResults.length > 0 && (
                                        <div className="flex items-center gap-2 text-xs text-teal">
                                            <span className="flex-1 font-medium">{resultIndex < 0 ? `${messageSearchResults.length} kết quả` : `${resultIndex + 1} / ${messageSearchResults.length}`}</span>
                                            <button type="button" aria-label="Kết quả trước" disabled={resultIndex <= 0} onClick={() => selectResult(resultIndex - 1)} className="p-2 rounded hover:bg-beige disabled:opacity-30"><ChevronLeft size={18} /></button>
                                            <button type="button" aria-label="Kết quả tiếp theo" disabled={resultIndex >= messageSearchResults.length - 1} onClick={() => selectResult(resultIndex + 1)} className="p-2 rounded hover:bg-beige disabled:opacity-30"><ChevronRight size={18} /></button>
                                        </div>
                                    )}
                                    {searchingMessages ? (
                                        <div className="text-xs text-teal">Đang tìm...</div>
                                    ) : hasSearchedMessages && messageSearchResults.length === 0 ? (
                                        <div className="text-xs text-slate-500">Không có kết quả phù hợp.</div>
                                    ) : null}
                                </div>
                            )}
                            {/* Khu vực tin nhắn cuộn */}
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
                                className="flex-1 px-4 pt-4 md:px-6 md:pt-6 pb-3 md:pb-4 bg-beige/10 overflow-y-auto space-y-[2px]"
                            >
                                {loadingOlderMessages && (
                                    <div className="space-y-2 py-2">
                                        <div className="flex justify-start">
                                            <div className="w-44 h-9 bg-slate-200 rounded-2xl animate-pulse" />
                                        </div>
                                        <div className="flex justify-end">
                                            <div className="w-56 h-10 bg-slate-200 rounded-2xl animate-pulse" />
                                        </div>
                                        <div className="flex justify-start">
                                            <div className="w-36 h-9 bg-slate-200 rounded-2xl animate-pulse" />
                                        </div>
                                    </div>
                                )}
                                {loadingMessages ? (
                                    <MessageSkeleton />
                                ) : (messages.map((msg, index) => {
                                    const previousMsg = messages[index - 1];
                                    const showTimeSection = shouldShowTimeSection(msg, previousMsg);

                                    const isMine = msg.senderId === user?.authId;
                                    const isRevoked = msg.isDeleted === true;
                                    const nextMsg = messages[index + 1];

                                    const isLastMessage = index === messages.length - 1;
                                    const showSeen =
                                        isMine &&
                                        isLastMessage &&
                                        lastReadByOtherAt &&
                                        new Date(lastReadByOtherAt) >= new Date(msg.createdAt) &&
                                        !isRevoked;
                                    const isLastInSection =
                                        nextMsg && shouldShowTimeSection(nextMsg, msg);


                                    const showInlineTime =
                                        visibleTimeMessageId === msg.messageId ||
                                        isLastMessage ||
                                        isLastInSection;

                                    const messageMenu = !isRevoked && (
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
                                                        menuMessageId === msg.messageId ? null : msg.messageId
                                                    );
                                                }}
                                                className="w-5 h-5 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-200"
                                            >
                                                <MoreVertical size={13} />
                                            </button>


                                            {menuMessageId === msg.messageId && (
                                                <div
                                                    onClick={(e) => e.stopPropagation()}
                                                    className={`absolute right-0 bg-white shadow-xl rounded-xl border border-slate-100 z-50 min-w-32 overflow-hidden ${isLastMessage ? "bottom-8" : "top-8"
                                                        }`}
                                                >                                     {msg.messageType === "TEXT" && (
                                                    <button
                                                        onClick={() => handleCopyMessage(msg)}
                                                        className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-100 text-sm"
                                                    >
                                                        <Copy size={16} />
                                                        <span>Copy</span>
                                                    </button>
                                                )}

                                                    {msg.messageType === "IMAGE" && (
                                                        <button
                                                            onClick={() => {
                                                                msg.attachments?.forEach(handleDownloadImage);
                                                            }}
                                                            className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-100 text-sm"
                                                        >
                                                            <Download size={16} />
                                                            <span>Tải xuống</span>
                                                        </button>
                                                    )}

                                                    <button
                                                        onClick={() => {
                                                            setReplyingTo(msg);
                                                            setMenuMessageId(null);
                                                        }}
                                                        className="w-full flex items-center gap-2 px-4 py-2 hover:bg-slate-100 text-sm"
                                                    >
                                                        <Reply size={16} />
                                                        <span>Trả lời</span>
                                                    </button>

                                                    {isMine && (
                                                        <button
                                                            onClick={async () => {
                                                                try {
                                                                    await revokeMessage(token, msg.messageId, user.authId);
                                                                    setMenuMessageId(null);
                                                                } catch (error) {
                                                                    console.error(error);

                                                                    const message =
                                                                        error.response?.data?.message ||
                                                                        error.response?.data ||
                                                                        "Không thể thu hồi tin nhắn.";

                                                                    alert(message);
                                                                    setMenuMessageId(null);
                                                                }
                                                            }}
                                                            className="w-full flex items-center gap-2 px-4 py-2 hover:bg-red-50 text-sm text-red-500"
                                                        >
                                                            <Undo2 size={16} />
                                                            <span>Thu hồi</span>
                                                        </button>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    );
                                    return (
                                        <div
                                            key={msg.messageId}
                                            ref={(el) => {
                                                if (el) messageRefs.current[msg.messageId] = el;
                                                else delete messageRefs.current[msg.messageId];
                                            }}
                                            className="mb-1"
                                        >
                                            {showTimeSection && (
                                                <div className="flex justify-center my-2">
                                                    <span className="px-3 py-1 rounded-full bg-slate-200 text-slate-600 text-[11px] font-medium">
                                                        {formatTimeSection(msg.createdAt)}
                                                    </span>
                                                </div>
                                            )}

                                            <div
                                                className={`flex items-end gap-2 max-w-[85%] md:max-w-[70%] ${isMine ? "ml-auto justify-end" : ""
                                                    }`}
                                            >
                                                <div className="group flex flex-col">
                                                    <div className={`flex items-center gap-1 ${isMine ? "justify-end" : "justify-start"}`}>

                                                        {isMine && messageMenu}

                                                        <div
                                                            onClick={() =>
                                                                setVisibleTimeMessageId((prev) =>
                                                                    prev === msg.messageId ? null : msg.messageId
                                                                )
                                                            }
                                                            style={highlightMessageId === String(msg.messageId) ? { backgroundColor: "#FEF3C7", color: "#2F416D" } : undefined}
                                                            className={`px-3 py-2 rounded-xl text-[14px] shadow-xs leading-relaxed cursor-pointer transition-all ${highlightMessageId === String(msg.messageId) ? "ring-4 ring-amber-300" : ""
                                                                } ${isRevoked
                                                                    ? "bg-slate-100 text-slate-500 italic border border-dashed border-slate-300"
                                                                    : isMine
                                                                        ? "bg-teal text-white rounded-br-none"
                                                                        : "bg-sky/30 text-navy rounded-bl-none"
                                                                }`}
                                                        >
                                                            {msg.replyToMessageId && !isRevoked && (
                                                                <div
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        scrollToSearchResult(msg.replyToMessageId);
                                                                    }}
                                                                    className={`mb-2 rounded-lg border-l-4 px-3 py-2 text-xs cursor-pointer hover:opacity-80 ${isMine
                                                                        ? "border-white/70 bg-white/15 text-white"
                                                                        : "border-teal bg-white/70 text-navy"
                                                                        }`}
                                                                >
                                                                    <div className="font-semibold truncate">
                                                                        {getDisplaySenderName({
                                                                            senderId: msg.replyToSenderId,
                                                                            senderName: msg.replyToSenderName,
                                                                        })}
                                                                    </div>
                                                                    <div className={`truncate ${isMine ? "text-white/80" : "text-teal/80"}`}>
                                                                        {msg.replyToRevoked
                                                                            ? "Tin nhắn đã được thu hồi"
                                                                            : msg.replyToType === "IMAGE"
                                                                                ? "Hình ảnh"
                                                                                : msg.replyToContent || "Tin nhắn"}
                                                                    </div>
                                                                </div>
                                                            )}
                                                            {isRevoked ? (
                                                                <div className="flex items-center gap-2">
                                                                    <AlertCircle size={14} />
                                                                    <span>Tin nhắn đã được thu hồi</span>
                                                                </div>
                                                            ) : msg.messageType === "IMAGE" ? (
                                                                <div
                                                                    className={
                                                                        msg.attachments?.length >= 2
                                                                            ? "grid grid-cols-2 gap-1 max-w-64"
                                                                            : "max-w-64"
                                                                    }
                                                                >
                                                                    {msg.attachments?.map((att, imageIndex) => (
                                                                        <button
                                                                            key={att.attachmentId ?? imageIndex}
                                                                            type="button"
                                                                            aria-label={`Xem ảnh ${imageIndex + 1}`}
                                                                            title="Xem ảnh"
                                                                            className="block min-w-0 cursor-zoom-in rounded-lg focus-visible:ring-2 focus-visible:ring-teal"
                                                                            onClick={(event) => {
                                                                                event.stopPropagation();
                                                                                setMenuMessageId(null);
                                                                                setViewerKey(`${msg.messageId}-${imageIndex}`);
                                                                            }}
                                                                        >
                                                                            <img
                                                                                src={resolveApiUrl(att.fileUrl)}
                                                                                alt={`Ảnh tin nhắn ${imageIndex + 1}`}
                                                                                className={
                                                                                    msg.attachments?.length >= 2
                                                                                        ? "w-32 h-32 rounded-lg object-cover"
                                                                                        : "max-w-64 max-h-80 rounded-xl object-cover"
                                                                                }
                                                                            />
                                                                        </button>
                                                                    ))}
                                                                </div>
                                                            ) : (
                                                                showMessageSearch && resultIndex >= 0 && String(messageSearchResults[resultIndex]?.messageId) === String(msg.messageId) ? highlightKeyword(msg.content, matchedKeyword) : msg.content
                                                            )}
                                                        </div>
                                                        {!isMine && messageMenu}

                                                    </div>

                                                    {(showInlineTime || showSeen) && (
                                                        <span
                                                            className={`mt-0.5 text-[11px] text-slate-500 ${isMine ? "text-right" : "text-left"
                                                                }`}
                                                        >
                                                            {showInlineTime && formatMessageTime(msg.createdAt)}
                                                            {showInlineTime && showSeen && " · "}
                                                            {showSeen && "Đã xem"}
                                                        </span>
                                                    )}
                                                    {msg.moderationStatus === "FLAGGED" && !isRevoked && (
                                                        <div
                                                            className={`mt-0.5 flex items-center gap-1 text-[11px] font-medium ${isMine
                                                                ? "justify-end text-amber-500"
                                                                : "justify-start text-amber-600"
                                                                }`}
                                                        >
                                                            <TriangleAlert size={13} className="shrink-0" />
                                                            <span>Cảnh báo: Tin nhắn có thể vi phạm tiêu chuẩn cộng đồng</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                }))}


                                <div ref={bottomRef} />
                            </div>

                            {/* Khung nhập liệu chân trang */}
                            {
                                selectedImages.length > 0 && (
                                    <div className="px-3 md:px-4 py-2 bg-white border-t border-sky flex gap-2 overflow-x-auto">
                                        {selectedImages.map((file, index) => (
                                            <div key={index} className="relative shrink-0">
                                                <img
                                                    src={URL.createObjectURL(file)}
                                                    alt="preview"
                                                    className="w-16 h-16 rounded-xl object-cover border border-sky"
                                                />

                                                <button
                                                    onClick={() =>
                                                        setSelectedImages((prev) =>
                                                            prev.filter((_, i) => i !== index)
                                                        )
                                                    }
                                                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-navy text-white flex items-center justify-center"
                                                >
                                                    <X size={12} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )
                            }
                            {typingUser && (

                                <div className="px-4 py-1 text-xs text-slate-500 italic animate-pulse">

                                    {typingUser} đang nhập...

                                </div>

                            )}

                            {moderationNotice && (
                                <div
                                    className={`mx-4 mb-2 px-4 py-2 rounded-xl text-xs font-semibold border ${moderationNotice.type === "BLOCKED"
                                        ? "bg-red-50 text-red-600 border-red-200"
                                        : "bg-amber-50 text-amber-700 border-amber-200"
                                        }`}
                                >
                                    {moderationNotice.message}
                                </div>
                            )}
                            <ChatInput
                                selectedRoom={selectedRoom}
                                disabled={isBookingChatClosed}
                                user={user}
                                token={token}
                                clientRef={clientRef}
                                selectedImages={selectedImages}
                                setSelectedImages={setSelectedImages}
                                sendTypingStatus={sendTypingStatus}
                                replyingTo={replyingTo}
                                setReplyingTo={setReplyingTo}
                                getDisplaySenderName={getDisplaySenderName}
                                setModerationNotice={setModerationNotice}
                                isCurrentRoom={chat.isCurrentRoom}
                            />
                        </>
                    )}
                </div>

                {/* CỘT PHẢI: THÔNG TIN CUỘC TRÒ CHUYỆN */}
                {selectedRoom && showDesktopProviderInfo && (
                    <aside className="hidden h-full w-80 shrink-0 flex-col overflow-y-auto border-l border-sky bg-white lg:flex xl:w-96">
                        <ChatProviderPanel
                            key={String(selectedRoom.roomId)}
                            room={selectedRoom}
                            provider={providerInfo}
                            token={token}
                            userId={user?.authId}
                            revision={mediaRevision}
                            onDownload={handleDownloadImage}
                            onGoToMessage={scrollToSearchResult}
                            onClose={() => setShowDesktopProviderInfo(false)}
                        />
                    </aside>
                )}

                {selectedRoom && showMobileProviderInfo && (
                    <div className="fixed inset-0 z-[2200] flex justify-end lg:hidden">
                        <button type="button" aria-label="Đóng thông tin" className="absolute inset-0 bg-black/40" onClick={() => setShowMobileProviderInfo(false)} />
                        <aside className="relative h-full w-[85%] max-w-sm overflow-y-auto bg-white shadow-2xl">
                            <ChatProviderPanel
                                key={String(selectedRoom.roomId)}
                                room={selectedRoom}
                                provider={providerInfo}
                                token={token}
                                userId={user?.authId}
                                revision={mediaRevision}
                                onDownload={handleDownloadImage}
                                onGoToMessage={scrollToSearchResult}
                                onClose={() => setShowMobileProviderInfo(false)}
                            />
                        </aside>
                    </div>
                )}

                {viewerImage && (
                    <ChatImageViewer
                        items={chatImages}
                        index={viewerIndex}
                        onChange={(index) => setViewerKey(chatImages[index]?.key ?? null)}
                        onClose={() => setViewerKey(null)}
                        onDownload={handleDownloadImage}
                        senderName={viewerImage.message.senderName || getDisplaySenderName(viewerImage.message)}
                        timeLabel={formatTimeSection(viewerImage.message.createdAt)}
                    />
                )}
            </div >
        </div>
    );

}

// =====================================================
// XEM ẢNH TRONG KHUNG CHAT
// =====================================================
function ChatImageViewer({ items, index, onChange, onClose, onDownload, senderName, timeLabel }) {
    const item = items[index];
    const closeRef = useRef(null);
    const controlsRef = useRef({ index, count: items.length, onChange, onClose });
    controlsRef.current = { index, count: items.length, onChange, onClose };
    const [downloading, setDownloading] = useState(false);
    const downloadLock = useRef(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => { setFailed(false); }, [item?.key]);

    useEffect(() => {
        const previousFocus = document.activeElement;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        closeRef.current?.focus();
        const handleKey = (event) => {
            const current = controlsRef.current;
            if (["Escape", "ArrowLeft", "ArrowRight"].includes(event.key)) {
                event.preventDefault();
                event.stopPropagation();
            }
            if (event.key === "Escape") current.onClose();
            if (event.key === "ArrowLeft" && current.index > 0) current.onChange(current.index - 1);
            if (event.key === "ArrowRight" && current.index < current.count - 1) current.onChange(current.index + 1);
            if (event.key === "Tab") {
                const buttons = Array.from(closeRef.current?.closest('[role="dialog"]')?.querySelectorAll('button:not([disabled])') || []);
                if (!buttons.length) return;
                const first = buttons[0];
                const last = buttons[buttons.length - 1];
                if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
                else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
            }
        };
        window.addEventListener("keydown", handleKey, true);
        return () => {
            window.removeEventListener("keydown", handleKey, true);
            document.body.style.overflow = previousOverflow;
            if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
        };
    }, []);

    if (!item) return null;

    const download = async () => {
        if (downloadLock.current) return;
        downloadLock.current = true;
        setDownloading(true);
        try { await onDownload(item.attachment); }
        finally { downloadLock.current = false; setDownloading(false); }
    };

    const controlClass = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-25";

    return createPortal(
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Xem ảnh tin nhắn"
            className="fixed inset-0 flex flex-col overflow-hidden bg-black/95 text-white"
            style={{ zIndex: 99999, paddingTop: "env(safe-area-inset-top, 0px)", paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
            onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
        >
            <header className="flex shrink-0 items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm font-medium tabular-nums">{index + 1} / {items.length}</span>
                <div className="flex items-center gap-2">
                    <button type="button" className={controlClass} onClick={download} disabled={downloading || failed} aria-label="Tải ảnh" title="Tải ảnh">
                        <Download size={21} className={downloading ? "animate-pulse" : ""} />
                    </button>
                    <button ref={closeRef} type="button" className={controlClass} onClick={onClose} aria-label="Đóng ảnh" title="Đóng ảnh (Esc)">
                        <X size={24} />
                    </button>
                </div>
            </header>
            <div className="relative flex min-h-0 flex-1 items-center justify-center px-3 sm:px-16" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
                {failed ? (
                    <p className="text-sm text-white/70">Không thể hiển thị ảnh.</p>
                ) : (
                    <img key={item.key} src={resolveApiUrl(item.attachment.fileUrl)} alt="Ảnh tin nhắn" draggable={false} onError={() => setFailed(true)} className="max-h-full max-w-full object-contain" />
                )}
                <button type="button" className={`${controlClass} absolute left-2 top-1/2 -translate-y-1/2 sm:left-4`} disabled={index === 0} onClick={() => onChange(index - 1)} aria-label="Ảnh trước" title="Ảnh trước">
                    <ChevronLeft size={25} />
                </button>
                <button type="button" className={`${controlClass} absolute right-2 top-1/2 -translate-y-1/2 sm:right-4`} disabled={index >= items.length - 1} onClick={() => onChange(index + 1)} aria-label="Ảnh tiếp theo" title="Ảnh tiếp theo">
                    <ChevronRight size={25} />
                </button>
            </div>
            <footer className="shrink-0 px-4 py-4 text-center">
                <p className="truncate text-sm font-semibold">{senderName}</p>
                <p className="mt-1 text-xs text-white/60">{timeLabel}</p>
            </footer>
        </div>,
        document.body
    );
}

function ChatInput({
    selectedRoom,
    disabled,
    user,
    token,
    clientRef,
    selectedImages,
    setSelectedImages,
    sendTypingStatus,
    replyingTo,
    setReplyingTo,
    getDisplaySenderName,
    setModerationNotice,
    isCurrentRoom,
    onImageSent,
}) {
    const sendRequestRef = useRef(null);
    const moderationTimerRef = useRef(null);
    const mountedRef = useRef(true);
    useEffect(() => {
        mountedRef.current = true;
        return () => { mountedRef.current = false; clearTimeout(typingSendTimeoutRef.current); clearTimeout(moderationTimerRef.current); };
    }, []);
    const [message, setMessage] = useState("");
    const isTypingRef = useRef(false);
    const typingSendTimeoutRef = useRef(null);
    const [showEmoji, setShowEmoji] = useState(false);
    const pickerRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                pickerRef.current &&
                !pickerRef.current.contains(event.target)
            ) {
                setShowEmoji(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () =>
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
    }, []);
    const handleMessageChange = (e) => {
        setMessage(e.target.value);

        if (!isTypingRef.current) {
            isTypingRef.current = true;
            sendTypingStatus(true);
        }

        clearTimeout(typingSendTimeoutRef.current);

        typingSendTimeoutRef.current = setTimeout(() => {
            isTypingRef.current = false;
            sendTypingStatus(false);
        }, 1500);
    };

    const handleEmojiClick = (emojiData) => {
        setMessage((prev) => prev + emojiData.emoji);

        requestAnimationFrame(() => {
            inputRef.current?.focus();
        });
    };

    const handleSendMessage = async () => {
        if (disabled) {
            alert("Đơn đã kết thúc, không thể gửi tin nhắn mới.");
            return;
        }

        if (!selectedRoom) return;

        const hasText = message.trim().length > 0;
        const hasImages = selectedImages.length > 0;

        if (!hasText && !hasImages) return;
        if (sendRequestRef.current) return;
        const roomId = selectedRoom.roomId;
        if (hasText && !clientRef.current?.connected) {
            alert("WebSocket chưa kết nối, vui lòng thử lại.");
            return;
        }
        const request = {};
        sendRequestRef.current = request;

        try {
            if (hasImages) {
                const response = await uploadChatImages(
                    token,
                    selectedRoom.roomId,
                    user.authId,
                    selectedImages,
                    replyingTo?.messageId || null
                );

                if (!(mountedRef.current && isCurrentRoom(roomId)) || sendRequestRef.current !== request) return;
                onImageSent?.(response.data);
                setSelectedImages([]);
                setReplyingTo(null);
            }

            if (hasText) {
                if (!(mountedRef.current && isCurrentRoom(roomId)) || sendRequestRef.current !== request) return;
                if (!clientRef.current?.connected) { alert("WebSocket chưa kết nối, vui lòng thử lại."); return; }
                clientRef.current.publish({
                    destination: "/app/chat.send",
                    body: JSON.stringify({
                        roomId: selectedRoom.roomId,
                        senderId: user.authId,
                        messageType: "TEXT",
                        content: message.trim(),
                        replyToMessageId: replyingTo?.messageId || null,
                    }),
                });

                setReplyingTo(null);
                setMessage("");
                setShowEmoji(false);
            }

            isTypingRef.current = false;
            clearTimeout(typingSendTimeoutRef.current);
            sendTypingStatus(false);

        } catch (error) {
            if (!(mountedRef.current && isCurrentRoom(roomId)) || sendRequestRef.current !== request) return;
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
        <div className="bg-white border-t border-sky">
            {replyingTo && (
                <div className="px-3 md:px-4 pt-3">
                    <div className="rounded-xl border border-sky bg-beige/30 px-3 py-2 flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <div className="text-xs font-bold text-teal">
                                Đang trả lời {getDisplaySenderName(replyingTo)}
                            </div>
                            <div className="text-sm text-navy/70 truncate">
                                {replyingTo.isDeleted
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
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}

            <div className="p-3 md:p-4 flex items-center gap-2 md:gap-3">
                <label
                    htmlFor="chat-image-upload"
                    className={`p-2 rounded-xl ${disabled
                        ? "text-slate-300 cursor-not-allowed"
                        : "text-teal hover:text-navy hover:bg-beige cursor-pointer"
                        }`}
                >
                    <Image size={20} />
                </label>

                <input
                    id="chat-image-upload"
                    type="file"
                    multiple
                    accept="image/*"
                    disabled={disabled}
                    className="hidden"
                    onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        setSelectedImages((prev) => [...prev, ...files]);
                        e.target.value = "";
                    }}
                />

                <div ref={pickerRef} className="relative">
                    <button
                        disabled={!selectedRoom || disabled}
                        onClick={() => setShowEmoji((prev) => !prev)}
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
                                previewConfig={{ showPreview: false }}
                                skinTonesDisabled
                                lazyLoadEmojis
                            />
                        </div>
                    )}
                </div>

                <input
                    ref={inputRef}
                    type="text"
                    value={message}
                    onChange={handleMessageChange}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.repeat && !e.nativeEvent.isComposing) handleSendMessage();
                    }}
                    onFocus={() => setShowEmoji(false)}
                    placeholder={
                        disabled
                            ? "Đơn đã kết thúc. Không thể gửi thêm tin nhắn."
                            : replyingTo
                                ? "Nhập tin nhắn trả lời..."
                                : "Nhập tin nhắn..."
                    }
                    disabled={!selectedRoom || disabled}
                    className="flex-1 px-3 md:px-4 py-2.5 bg-beige/40 border border-sky rounded-xl text-sm focus:outline-none focus:border-teal focus:bg-white text-navy min-w-0 disabled:opacity-50 disabled:cursor-not-allowed"
                />

                <button
                    disabled={!selectedRoom || disabled}
                    onClick={handleSendMessage}
                    className="disabled:opacity-50 disabled:cursor-not-allowed px-3 md:px-4 py-2.5 bg-teal hover:bg-navy text-white font-medium rounded-xl flex items-center gap-2 disabled:opacity-50"
                >
                    <span className="hidden sm:inline">Gửi</span>
                    <Send size={14} />
                </button>
            </div>
        </div>
    );
}

function highlightKeyword(content, keyword) {
    const value = String(content ?? "");
    if (!keyword) return value;
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return value.split(new RegExp(`(${escaped})`, "gi")).map((part, index) =>
        index % 2 ? <mark key={index} className="rounded-sm bg-amber-200 text-slate-900">{part}</mark> : part
    );
}
