import {
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../utils/dateTime";

import React, {
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    Keyboard,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useFocusEffect,
    useNavigation,
} from "@react-navigation/native";

import { Ionicons } from "@expo/vector-icons";

import * as ImagePicker from "expo-image-picker";

import type {
    Client,
    IMessage,
} from "@stomp/stompjs";

import { createChatClient } from "../../websocket/ChatSocket";

import {
    getMyChatRooms,
    getRoomMessagesPage,
    markRoomAsRead,
    revokeMessage,
    searchRoomMessages,
    uploadChatImages,
    type ChatMessage,
    type ChatRoom,
} from "../../api/ChatApi";

import { AuthContext } from "../../contexts/AuthContext";
import { useChatSocket } from "../../contexts/ChatSocketProvider";

// =====================================================
// KHUNG CHAT DÙNG CHUNG CHO PROVIDER VÀ NHÂN VIÊN
// Giống IndividualMessages.jsx / OrganizationMessages.jsx / StaffMessages.jsx:
// tải tin cũ, tìm tin nhắn, đang nhập, cảnh báo kiểm duyệt,
// khóa ô nhập khi đơn đã kết thúc, tên người gửi trong nhóm nội bộ.
// =====================================================

// Các trường backend có trả trong /api/chat/rooms/my nhưng ChatApi.ts chưa khai báo.
export type WorkChatRoomInfo = ChatRoom & {
    bookingId?: number | null;
    bookingCode?: string | null;
    serviceName?: string | null;
    packageName?: string | null;
    bookingChatClosed?: boolean | null;
    roomAvatar?: string | null;
};

type Props = {
    roomId: number;
    roomName: string;
    roomType: string;
    avatarUrl?: string | null;
    // "PROVIDER" hoặc "STAFF": chỉ đổi chữ hiển thị loại phòng.
    viewer: "PROVIDER" | "STAFF";
};

type Notice = {
    type: "BLOCKED" | "WARNING" | "INFO";
    message: string;
};

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.2:8080";

const PAGE_SIZE = 20;
const REVOKE_LIMIT_MS = 5 * 60 * 1000;

const AvatarImg = Image;

const getImageUrl = (url?: string | null) => {
    if (!url) return null;
    if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("file:")) {
        return url;
    }
    return `${API_BASE_URL}${url}`;
};

const formatTime = (value?: string | null) => {
    if (!value) return "";
    const date = apiDate(value);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleTimeString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
        hour: "2-digit",
        minute: "2-digit",
    });
};

const formatDayTime = (value?: string | null) => {
    if (!value) return "";
    const date = apiDate(value);
    if (Number.isNaN(date.getTime())) return "";
    return `${formatTime(value)} ${date.toLocaleDateString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
        day: "2-digit",
        month: "2-digit",
    })}`;
};

const isRevokedMessage = (message?: ChatMessage | null) =>
    message?.isDeleted === true || message?.deleted === true;

// Gộp và sắp xếp theo thời gian, bỏ trùng messageId (như mergeChatMessages của web).
const mergeMessages = (...lists: ChatMessage[][]) => {
    const map = new Map<number, ChatMessage>();
    lists.flat().forEach((message) => {
        if (message?.messageId == null) return;
        map.set(Number(message.messageId), message);
    });
    return [...map.values()].sort((a, b) => {
        const diff = apiDate(a.createdAt).getTime() - apiDate(b.createdAt).getTime();
        return diff !== 0 ? diff : Number(a.messageId) - Number(b.messageId);
    });
};

export const formatBookingCode = (room?: WorkChatRoomInfo | null) => {
    if (!room) return "";
    const raw = room.bookingCode || (room.bookingId ? `#${room.bookingId}` : "");
    return String(raw).replace(/#SO(?=\d)/gi, "#");
};

const getRoomTypeLabel = (roomType: string, viewer: Props["viewer"]) => {
    if (roomType === "INTERNAL_STORE") return viewer === "STAFF" ? "Kênh chat chung" : "Nhóm nội bộ";
    if (roomType === "OWNER_STAFF") return viewer === "STAFF" ? "Nhà cung cấp" : "Nhân viên";
    if (roomType === "BOOKING_STAFF_CUSTOMER") return "Khách hàng theo đơn";
    return "Khách hàng";
};

export default function WorkChatRoomView({
    roomId,
    roomName,
    roomType,
    avatarUrl,
    viewer,
}: Props) {
    const navigation = useNavigation();
    const user = useContext(AuthContext)?.user;
    const myId = Number(user?.authId) || 0;
    const { setActiveRoom, refreshUnread } = useChatSocket();

    const [roomInfo, setRoomInfo] = useState<WorkChatRoomInfo | null>(null);
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const [nextBeforeId, setNextBeforeId] = useState<number | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [loadingOlder, setLoadingOlder] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const [messageInput, setMessageInput] = useState("");
    const [replyingTo, setReplyingTo] = useState<ChatMessage | null>(null);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [wsConnected, setWsConnected] = useState(false);
    const [lastReadByOtherAt, setLastReadByOtherAt] = useState<string | null>(null);
    const [typingName, setTypingName] = useState<string | null>(null);
    const [notice, setNotice] = useState<Notice | null>(null);

    const [showSearch, setShowSearch] = useState(false);
    const [searchKeyword, setSearchKeyword] = useState("");
    const [searching, setSearching] = useState(false);
    const [searchResults, setSearchResults] = useState<ChatMessage[] | null>(null);
    const [highlightId, setHighlightId] = useState<number | null>(null);

    const clientRef = useRef<Client | null>(null);
    const flatListRef = useRef<FlatList<ChatMessage> | null>(null);
    const messagesRef = useRef<ChatMessage[]>([]);
    const pagingRef = useRef({ hasMore: false, nextBeforeId: null as number | null });
    const olderBusyRef = useRef(false);
    const stickBottomRef = useRef(true);
    const readTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const typingInTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const typingOutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const isTypingRef = useRef(false);
    const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(() => {
        messagesRef.current = messages;
    }, [messages]);

    useEffect(() => {
        pagingRef.current = { hasMore, nextBeforeId };
    }, [hasMore, nextBeforeId]);

    const bookingChatClosed =
        roomType === "BOOKING_STAFF_CUSTOMER" && roomInfo?.bookingChatClosed === true;

    const showNotice = useCallback((next: Notice) => {
        setNotice(next);
        if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = setTimeout(() => setNotice(null), 4000);
    }, []);

    // Đánh dấu đã đọc (gộp nhiều lần gọi liên tiếp), rồi cập nhật badge.
    const scheduleMarkRead = useCallback(() => {
        if (!myId) return;
        if (readTimerRef.current) clearTimeout(readTimerRef.current);
        readTimerRef.current = setTimeout(() => {
            markRoomAsRead(roomId, myId)
                .catch((error) => console.warn("MARK ROOM READ ERROR:", error))
                .finally(() => refreshUnread());
        }, 600);
    }, [roomId, myId, refreshUnread]);

    // Báo cho ChatSocketProvider biết đang mở phòng này: không hiện toast của chính phòng này.
    useFocusEffect(
        useCallback(() => {
            setActiveRoom(roomId);
            scheduleMarkRead();
            return () => setActiveRoom(null);
        }, [roomId, setActiveRoom, scheduleMarkRead]),
    );

    useEffect(() => () => {
        [readTimerRef, noticeTimerRef, typingInTimerRef, typingOutTimerRef, highlightTimerRef].forEach((ref) => {
            if (ref.current) clearTimeout(ref.current);
        });
    }, []);

    // ---------------------------------------------
    // THÔNG TIN PHÒNG (đơn đã kết thúc, dịch vụ, mã đơn)
    // ---------------------------------------------
    useEffect(() => {
        if (!myId) return;
        let cancelled = false;
        getMyChatRooms(myId)
            .then((response) => {
                if (cancelled || !Array.isArray(response.data)) return;
                const found = response.data.find((room) => Number(room.roomId) === Number(roomId));
                if (found) setRoomInfo(found as WorkChatRoomInfo);
            })
            .catch((error) => console.warn("LOAD ROOM INFO ERROR:", error));
        return () => {
            cancelled = true;
        };
    }, [roomId, myId]);

    // ---------------------------------------------
    // TIN NHẮN MỚI NHẤT
    // ---------------------------------------------
    const loadLatest = useCallback(async () => {
        if (!myId) {
            setErrorMessage("Không tìm thấy thông tin tài khoản.");
            setIsLoading(false);
            return;
        }
        try {
            setIsLoading(true);
            setErrorMessage(null);
            const response = await getRoomMessagesPage(roomId, myId, null, PAGE_SIZE);
            const page = response.data;
            stickBottomRef.current = true;
            setMessages((previous) => mergeMessages(previous, page?.messages || []));
            setHasMore(Boolean(page?.hasMore));
            setNextBeforeId(page?.nextBeforeMessageId ?? null);
            scheduleMarkRead();
        } catch (error) {
            console.error("LOAD CHAT MESSAGES ERROR:", error);
            setErrorMessage("Không thể tải tin nhắn.");
        } finally {
            setIsLoading(false);
        }
    }, [roomId, myId, scheduleMarkRead]);

    useEffect(() => {
        setMessages([]);
        void loadLatest();
    }, [loadLatest]);

    // ---------------------------------------------
    // TIN NHẮN CŨ HƠN (trả về danh sách mới để tìm kiếm dùng lại)
    // ---------------------------------------------
    const loadOlder = useCallback(async (): Promise<ChatMessage[] | null> => {
        const { hasMore: more, nextBeforeId: before } = pagingRef.current;
        if (!myId || !more || before == null || olderBusyRef.current) return null;
        olderBusyRef.current = true;
        setLoadingOlder(true);
        try {
            const response = await getRoomMessagesPage(roomId, myId, before, PAGE_SIZE);
            const page = response.data;
            const older = page?.messages || [];
            const merged = mergeMessages(older, messagesRef.current);
            stickBottomRef.current = false;
            messagesRef.current = merged;
            setMessages(merged);
            const nextCursor = page?.nextBeforeMessageId ?? null;
            const stillMore = Boolean(page?.hasMore) && nextCursor !== before && older.length > 0;
            pagingRef.current = { hasMore: stillMore, nextBeforeId: nextCursor };
            setHasMore(stillMore);
            setNextBeforeId(nextCursor);
            return merged;
        } catch (error) {
            console.error("LOAD OLDER MESSAGES ERROR:", error);
            Alert.alert("Lỗi", "Không thể tải tin nhắn cũ.");
            return null;
        } finally {
            olderBusyRef.current = false;
            setLoadingOlder(false);
        }
    }, [roomId, myId]);

    // ---------------------------------------------
    // WEBSOCKET CỦA PHÒNG
    // ---------------------------------------------
    useEffect(() => {
        if (!myId) return;
        const client = createChatClient(myId);

        client.onConnect = () => {
            setWsConnected(true);

            client.subscribe(`/topic/chat/rooms/${roomId}`, (frame: IMessage) => {
                let event: any;
                try {
                    event = JSON.parse(frame.body);
                } catch {
                    return;
                }
                const message = event?.message as ChatMessage | undefined;
                if (!message?.messageId) return;

                if (event.eventType === "NEW_MESSAGE") {
                    stickBottomRef.current = true;
                    setMessages((previous) => mergeMessages(previous, [message]));
                    if (Number(message.senderId) !== myId) {
                        setTypingName(null);
                        scheduleMarkRead();
                    }
                }

                if (event.eventType === "REVOKED_MESSAGE") {
                    setMessages((previous) =>
                        previous.map((item) =>
                            item.messageId === message.messageId
                                ? { ...item, ...message, isDeleted: true, content: null }
                                : item,
                        ),
                    );
                }
            });

            client.subscribe(`/topic/chat/rooms/${roomId}/read`, (frame: IMessage) => {
                try {
                    const event = JSON.parse(frame.body);
                    if (Number(event.userId) !== myId && event.readAt) {
                        setLastReadByOtherAt(event.readAt);
                    }
                } catch {}
            });

            client.subscribe(`/topic/chat/rooms/${roomId}/typing`, (frame: IMessage) => {
                try {
                    const event = JSON.parse(frame.body);
                    if (Number(event.userId) === myId) return;
                    if (typingInTimerRef.current) clearTimeout(typingInTimerRef.current);
                    if (event.typing) {
                        setTypingName(event.displayName || "Người kia");
                        typingInTimerRef.current = setTimeout(() => setTypingName(null), 3000);
                    } else {
                        setTypingName(null);
                    }
                } catch {}
            });

            // Lỗi khi gửi qua socket (vi phạm, đơn đã đóng...) backend báo về kênh này.
            client.subscribe(`/topic/chat/users/${myId}/moderation-errors`, (frame: IMessage) => {
                try {
                    const event = JSON.parse(frame.body);
                    if (event.roomId != null && Number(event.roomId) !== Number(roomId)) return;
                    showNotice({
                        type: event.decision === "BLOCKED" ? "BLOCKED" : "WARNING",
                        message:
                            event.message ||
                            (event.decision === "BLOCKED"
                                ? "Tin nhắn vi phạm tiêu chuẩn cộng đồng."
                                : "Cảnh báo: Tin nhắn có thể vi phạm tiêu chuẩn cộng đồng."),
                    });
                } catch {}
            });
        };

        client.onDisconnect = () => setWsConnected(false);
        client.onWebSocketClose = () => setWsConnected(false);
        client.onStompError = (frame) => {
            console.error("CHAT STOMP ERROR:", frame.headers["message"], frame.body);
        };

        client.activate();
        clientRef.current = client;

        return () => {
            clientRef.current = null;
            setWsConnected(false);
            void client.deactivate();
        };
    }, [roomId, myId, scheduleMarkRead, showNotice]);

    // ---------------------------------------------
    // ĐANG NHẬP
    // ---------------------------------------------
    const publishTyping = useCallback(
        (typing: boolean) => {
            const client = clientRef.current;
            if (!client?.connected || !myId) return;
            client.publish({
                destination: "/app/chat.typing",
                body: JSON.stringify({
                    roomId,
                    userId: myId,
                    displayName: user?.fullName || "",
                    typing,
                }),
            });
        },
        [roomId, myId, user?.fullName],
    );

    const handleChangeText = (text: string) => {
        setMessageInput(text);
        if (!text.trim()) return;
        if (!isTypingRef.current) {
            isTypingRef.current = true;
            publishTyping(true);
        }
        if (typingOutTimerRef.current) clearTimeout(typingOutTimerRef.current);
        typingOutTimerRef.current = setTimeout(() => {
            isTypingRef.current = false;
            publishTyping(false);
        }, 2000);
    };

    const stopTyping = () => {
        if (typingOutTimerRef.current) clearTimeout(typingOutTimerRef.current);
        if (isTypingRef.current) {
            isTypingRef.current = false;
            publishTyping(false);
        }
    };

    // ---------------------------------------------
    // GỬI / THU HỒI / ẢNH
    // ---------------------------------------------
    const handleSendMessage = () => {
        const content = messageInput.trim();
        if (!content || !myId || bookingChatClosed) return;
        const client = clientRef.current;
        if (!client?.connected) {
            showNotice({ type: "INFO", message: "Đang kết nối lại, vui lòng thử lại sau giây lát." });
            return;
        }
        client.publish({
            destination: "/app/chat.send",
            body: JSON.stringify({
                roomId,
                senderId: myId,
                messageType: "TEXT",
                content,
                replyToMessageId: replyingTo?.messageId ?? null,
            }),
        });
        setMessageInput("");
        setReplyingTo(null);
        stopTyping();
    };

    const handleRevokeMessage = async (message: ChatMessage) => {
        if (!myId) return;
        try {
            const response = await revokeMessage(message.messageId, myId);
            const revoked = response.data;
            setMessages((previous) =>
                previous.map((item) =>
                    item.messageId === message.messageId
                        ? { ...item, ...(revoked || {}), isDeleted: true, content: null }
                        : item,
                ),
            );
        } catch (error: any) {
            console.error("REVOKE MESSAGE ERROR:", error);
            Alert.alert(
                "Không thể thu hồi",
                error?.response?.data?.message || "Vui lòng thử lại.",
            );
        }
    };

    const handlePickImages = async () => {
        if (!myId || isUploadingImage || bookingChatClosed) return;
        try {
            const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!permission.granted) {
                Alert.alert("Cần quyền truy cập", "Vui lòng cho phép ứng dụng truy cập thư viện ảnh.");
                return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                allowsMultipleSelection: true,
                quality: 0.8,
            });
            if (result.canceled || !result.assets?.length) return;

            setIsUploadingImage(true);
            const images = result.assets.map((asset, index) => ({
                uri: asset.uri,
                name: asset.fileName ?? `chat-image-${Date.now()}-${index}.jpg`,
                type: asset.mimeType ?? "image/jpeg",
            }));
            const response = await uploadChatImages(
                roomId,
                myId,
                images,
                replyingTo?.messageId ?? null,
            );
            if (response.data?.messageId) {
                stickBottomRef.current = true;
                setMessages((previous) => mergeMessages(previous, [response.data]));
            }
            setReplyingTo(null);
        } catch (error: any) {
            console.error("UPLOAD CHAT IMAGES ERROR:", error);
            const message = error?.response?.data?.message;
            showNotice({
                type: typeof message === "string" && message.includes("vi phạm") ? "BLOCKED" : "WARNING",
                message: typeof message === "string" ? message : "Không thể gửi ảnh. Vui lòng thử lại.",
            });
        } finally {
            setIsUploadingImage(false);
        }
    };

    // ---------------------------------------------
    // TÌM TIN NHẮN TRONG PHÒNG
    // ---------------------------------------------
    const handleSearch = async () => {
        const keyword = searchKeyword.trim();
        if (!keyword || !myId) {
            setSearchResults(null);
            return;
        }
        try {
            setSearching(true);
            Keyboard.dismiss();
            const response = await searchRoomMessages(roomId, myId, keyword);
            setSearchResults(Array.isArray(response.data) ? response.data : []);
        } catch (error) {
            console.error("SEARCH MESSAGES ERROR:", error);
            Alert.alert("Lỗi", "Không thể tìm kiếm tin nhắn.");
        } finally {
            setSearching(false);
        }
    };

    const closeSearch = () => {
        setShowSearch(false);
        setSearchKeyword("");
        setSearchResults(null);
    };

    const scrollToMessage = (list: ChatMessage[], messageId: number) => {
        const index = list.findIndex((item) => Number(item.messageId) === Number(messageId));
        if (index < 0) return false;
        setHighlightId(messageId);
        if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = setTimeout(() => setHighlightId(null), 2500);
        setTimeout(() => {
            flatListRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.4 });
        }, 120);
        return true;
    };

    // Như web: nếu tin chưa có trong danh sách thì tải dần trang cũ hơn cho tới khi thấy.
    const jumpToSearchResult = async (messageId: number) => {
        closeSearch();
        let list = messagesRef.current;
        for (let i = 0; i < 30; i += 1) {
            if (scrollToMessage(list, messageId)) return;
            if (!pagingRef.current.hasMore) break;
            const next = await loadOlder();
            if (!next) break;
            list = next;
        }
        Alert.alert("Không tìm thấy", "Không thể mở tin nhắn này trong đoạn chat.");
    };

    // ---------------------------------------------
    // HIỂN THỊ
    // ---------------------------------------------
    const lastMessageId = messages[messages.length - 1]?.messageId;

    const headerTitle =
        roomType === "INTERNAL_STORE"
            ? roomName
            : roomInfo?.targetDisplayName || roomName;

    const headerLines = useMemo(() => {
        const lines: string[] = [getRoomTypeLabel(roomType, viewer)];
        if (roomType === "BOOKING_STAFF_CUSTOMER" && roomInfo) {
            const code = formatBookingCode(roomInfo);
            const service = [roomInfo.serviceName, roomInfo.packageName].filter(Boolean).join(" - ");
            const detail = [code ? `Đơn ${code}` : "", service].filter(Boolean).join(" · ");
            if (detail) lines.push(detail);
        }
        return lines;
    }, [roomType, roomInfo, viewer]);

    const resolvedAvatarUrl = getImageUrl(
        avatarUrl || roomInfo?.targetAvatarUrl || roomInfo?.avatarUrl || roomInfo?.roomAvatar,
    );

    const openMessageMenu = (item: ChatMessage, canRevoke: boolean) => {
        if (isRevokedMessage(item)) return;
        const options: { text: string; style?: "cancel" | "destructive"; onPress?: () => void }[] = [];
        if (!bookingChatClosed) {
            options.push({ text: "Trả lời", onPress: () => setReplyingTo(item) });
        }
        if (canRevoke) {
            options.push({
                text: "Thu hồi",
                style: "destructive",
                onPress: () => {
                    void handleRevokeMessage(item);
                },
            });
        }
        options.push({ text: "Hủy", style: "cancel" });
        Alert.alert("Tin nhắn", undefined, options);
    };

    const renderMessage = ({ item, index }: { item: ChatMessage; index: number }) => {
        const isMine = Number(item.senderId) === myId;
        const isRevoked = isRevokedMessage(item);
        const canRevoke =
            isMine && !isRevoked && Date.now() - apiDate(item.createdAt).getTime() <= REVOKE_LIMIT_MS;
        const isLast = item.messageId === lastMessageId;
        const showSeen =
            isMine &&
            isLast &&
            !isRevoked &&
            Boolean(lastReadByOtherAt) &&
            apiDate(lastReadByOtherAt!).getTime() >= apiDate(item.createdAt).getTime();
        const previous = messages[index - 1];
        const showSenderName =
            roomType === "INTERNAL_STORE" &&
            !isMine &&
            (!previous || Number(previous.senderId) !== Number(item.senderId));
        const highlighted = highlightId != null && Number(item.messageId) === Number(highlightId);

        // Avatar người gửi (chỉ tin của người kia, hiện ở tin cuối của một loạt tin liền nhau)
        const nextMessage = messages[index + 1];
        const showAvatar =
            !isMine &&
            (!nextMessage || Number(nextMessage.senderId) !== Number(item.senderId));
        const senderAvatar =
            roomType === "INTERNAL_STORE"
                ? getImageUrl((item as any).senderAvatarUrl || (item as any).senderAvatar)
                : resolvedAvatarUrl;
        const senderInitial = String(item.senderName || roomName || "?")
            .trim()
            .charAt(0)
            .toUpperCase();

        return (
            <View className={`mb-2 flex-row items-end ${isMine ? "justify-end" : "justify-start"}`}>
                {!isMine &&
                    (showAvatar ? (
                        senderAvatar ? (
                            <AvatarImg
                                source={{ uri: senderAvatar }}
                                className="mr-2 h-8 w-8 rounded-full bg-slate-100"
                            />
                        ) : (
                            <View className="mr-2 h-8 w-8 items-center justify-center rounded-full bg-[#DCECF1]">
                                <Text className="text-[12px] font-bold text-[#294C5A]">{senderInitial}</Text>
                            </View>
                        )
                    ) : (
                        <View className="mr-2 h-8 w-8" />
                    ))}

                <View className={`flex-1 ${isMine ? "items-end" : "items-start"}`}>
                {showSenderName && (
                    <Text className="mb-0.5 ml-1 text-[10px] font-semibold text-[#587C8D]">
                        {item.senderName || "Thành viên"}
                    </Text>
                )}

                <Pressable
                    onLongPress={() => openMessageMenu(item, canRevoke)}
                    delayLongPress={300}
                    className={`max-w-[78%] rounded-2xl px-3 py-2 ${
                        isMine ? "bg-[#3D7382]" : "border border-[#DCE8EC] bg-white"
                    } ${highlighted ? "border-2 border-amber-400" : ""}`}
                >
                    {item.replyToMessageId ? (
                        <View
                            className={`mb-2 rounded-xl border-l-4 px-3 py-2 ${
                                isMine ? "border-white/70 bg-white/15" : "border-[#315E6C] bg-[#F1F6F7]"
                            }`}
                        >
                            <Text className={`text-[10px] font-bold ${isMine ? "text-white" : "text-[#315E6C]"}`}>
                                {item.replyToSenderName || "Tin nhắn"}
                            </Text>
                            <Text
                                numberOfLines={2}
                                className={`mt-0.5 text-[11px] ${isMine ? "text-white/80" : "text-[#71878F]"}`}
                            >
                                {item.replyToRevoked
                                    ? "Tin nhắn đã được thu hồi"
                                    : item.replyToType === "IMAGE"
                                      ? "[Hình ảnh]"
                                      : item.replyToContent || "Tin nhắn"}
                            </Text>
                        </View>
                    ) : null}

                    {isRevoked ? (
                        <Text className={`text-[13px] italic leading-5 ${isMine ? "text-white/80" : "text-[#71878F]"}`}>
                            Tin nhắn đã được thu hồi
                        </Text>
                    ) : item.messageType === "IMAGE" ? (
                        <View className="gap-2">
                            {(item.attachments || []).map((attachment, imageIndex) => {
                                const imageUrl = getImageUrl(attachment.fileUrl);
                                if (!imageUrl) return null;
                                return (
                                    <Image
                                        key={attachment.attachmentId ?? imageIndex}
                                        source={{ uri: imageUrl }}
                                        resizeMode="cover"
                                        className="h-48 w-56 rounded-xl bg-slate-100"
                                    />
                                );
                            })}
                        </View>
                    ) : (
                        <Text className={`text-[13px] leading-5 ${isMine ? "text-white" : "text-[#203F4A]"}`}>
                            {item.content || ""}
                        </Text>
                    )}

                    <Text className={`mt-1 text-right text-[9px] ${isMine ? "text-white/70" : "text-[#8AA0A8]"}`}>
                        {formatTime(item.createdAt)}
                        {showSeen ? " · Đã xem" : ""}
                    </Text>
                </Pressable>

                {item.moderationStatus === "FLAGGED" && !isRevoked && (
                    <View className="mt-0.5 max-w-[78%] flex-row items-center">
                        <Ionicons name="warning-outline" size={12} color="#D97706" />
                        <Text className="ml-1 text-[10px] font-medium text-amber-600">
                            Cảnh báo: Tin nhắn có thể vi phạm tiêu chuẩn cộng đồng
                        </Text>
                    </View>
                )}
                </View>
            </View>
        );
    };

    const canSend = Boolean(messageInput.trim()) && wsConnected && !bookingChatClosed;

    return (
        <View className="flex-1 bg-[#F7F3F0]">
            {/* ĐẦU KHUNG CHAT */}
            <View className="flex-row items-center border-b border-[#DCE8EC] bg-white px-3 py-3">
                <Pressable
                    onPress={() => navigation.goBack()}
                    className="mr-1 h-10 w-9 items-center justify-center"
                    hitSlop={10}
                >
                    <Ionicons name="chevron-back" size={28} color="#294957" />
                </Pressable>

                {resolvedAvatarUrl ? (
                    <Image source={{ uri: resolvedAvatarUrl }} className="h-11 w-11 rounded-full bg-slate-100" />
                ) : (
                    <View className="h-11 w-11 items-center justify-center rounded-full bg-[#DCECF1]">
                        {roomType === "INTERNAL_STORE" ? (
                            <Ionicons name="people" size={20} color="#294C5A" />
                        ) : (
                            <Text className="text-[16px] font-bold text-[#294C5A]">
                                {(headerTitle || "?").charAt(0).toUpperCase()}
                            </Text>
                        )}
                    </View>
                )}

                <View className="ml-3 flex-1">
                    <Text numberOfLines={1} className="text-[15px] font-bold text-[#203F4A]">
                        {headerTitle}
                    </Text>
                    {headerLines.map((line, lineIndex) => (
                        <Text key={lineIndex} numberOfLines={1} className="mt-0.5 text-[11px] text-[#71878F]">
                            {line}
                        </Text>
                    ))}
                    <Text className={`mt-0.5 text-[10px] ${wsConnected ? "text-green-600" : "text-amber-600"}`}>
                        {typingName ? `${typingName} đang nhập...` : wsConnected ? "Đã kết nối" : "Đang kết nối..."}
                    </Text>
                </View>

                <Pressable
                    onPress={() => (showSearch ? closeSearch() : setShowSearch(true))}
                    className="h-10 w-10 items-center justify-center rounded-full"
                    hitSlop={8}
                    accessibilityLabel="Tìm tin nhắn"
                >
                    <Ionicons name={showSearch ? "close" : "search-outline"} size={22} color="#294957" />
                </Pressable>
            </View>

            {/* Ô TÌM TIN NHẮN */}
            {showSearch && (
                <View className="border-b border-[#DCE8EC] bg-white px-3 pb-3 pt-2">
                    <View className="flex-row items-center">
                        <View className="flex-1 flex-row items-center rounded-xl bg-[#F4F7F8] px-3">
                            <Ionicons name="search-outline" size={17} color="#78909A" />
                            <TextInput
                                value={searchKeyword}
                                onChangeText={(text) => {
                                    setSearchKeyword(text);
                                    if (!text.trim()) setSearchResults(null);
                                }}
                                onSubmitEditing={() => void handleSearch()}
                                returnKeyType="search"
                                autoFocus
                                placeholder="Tìm tin nhắn..."
                                placeholderTextColor="#9AAEB5"
                                className="ml-2 flex-1 py-2.5 text-[13px] text-[#203F4A]"
                            />
                        </View>
                        <Pressable
                            onPress={() => void handleSearch()}
                            disabled={searching || !searchKeyword.trim()}
                            className={`ml-2 rounded-xl px-4 py-2.5 ${
                                searchKeyword.trim() ? "bg-[#315E6C]" : "bg-[#C8D5D9]"
                            }`}
                        >
                            {searching ? (
                                <ActivityIndicator size="small" color="#FFFFFF" />
                            ) : (
                                <Text className="text-[12px] font-bold text-white">Tìm</Text>
                            )}
                        </Pressable>
                    </View>

                    {searchResults !== null && (
                        <View className="mt-2 max-h-64 rounded-xl border border-[#DCE8EC]">
                            {searchResults.length === 0 ? (
                                <Text className="px-3 py-3 text-center text-[12px] text-[#71878F]">
                                    Không có tin nhắn nào khớp.
                                </Text>
                            ) : (
                                <FlatList
                                    data={searchResults}
                                    keyboardShouldPersistTaps="handled"
                                    keyExtractor={(item) => `search-${item.messageId}`}
                                    renderItem={({ item }) => (
                                        <Pressable
                                            onPress={() => void jumpToSearchResult(item.messageId)}
                                            className="border-b border-[#EEF3F5] px-3 py-2"
                                        >
                                            <View className="flex-row items-center justify-between">
                                                <Text numberOfLines={1} className="mr-2 flex-1 text-[11px] font-bold text-[#315E6C]">
                                                    {Number(item.senderId) === myId ? "Bạn" : item.senderName || "Người gửi"}
                                                </Text>
                                                <Text className="text-[10px] text-[#8AA0A8]">
                                                    {formatDayTime(item.createdAt)}
                                                </Text>
                                            </View>
                                            <Text numberOfLines={2} className="mt-0.5 text-[12px] text-[#203F4A]">
                                                {item.messageType === "IMAGE" ? "[Hình ảnh]" : item.content || ""}
                                            </Text>
                                        </Pressable>
                                    )}
                                />
                            )}
                        </View>
                    )}
                </View>
            )}

            {bookingChatClosed && (
                <View className="border-b border-amber-200 bg-amber-50 px-4 py-2">
                    <Text className="text-center text-[11px] font-semibold text-amber-700">
                        Đơn dịch vụ đã kết thúc. Bạn chỉ có thể xem lại lịch sử trò chuyện.
                    </Text>
                </View>
            )}

            {/* DANH SÁCH TIN NHẮN */}
            {isLoading && messages.length === 0 ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator size="small" color="#315E6C" />
                    <Text className="mt-3 text-[13px] text-[#71878F]">Đang tải tin nhắn...</Text>
                </View>
            ) : errorMessage && messages.length === 0 ? (
                <View className="flex-1 items-center justify-center px-5">
                    <Text className="text-center text-[13px] text-red-500">{errorMessage}</Text>
                    <Pressable onPress={() => void loadLatest()} className="mt-4 rounded-xl bg-[#315E6C] px-5 py-2.5">
                        <Text className="text-[12px] font-bold text-white">Thử lại</Text>
                    </Pressable>
                </View>
            ) : (
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={(item) => String(item.messageId)}
                    renderItem={renderMessage}
                    keyboardShouldPersistTaps="handled"
                    maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
                    onContentSizeChange={() => {
                        // Chỉ kéo xuống cuối khi mở phòng hoặc có tin mới, không kéo khi vừa tải tin cũ.
                        if (stickBottomRef.current) {
                            flatListRef.current?.scrollToEnd({ animated: false });
                        }
                    }}
                    onScrollBeginDrag={() => {
                        stickBottomRef.current = false;
                    }}
                    onScrollToIndexFailed={(info) => {
                        flatListRef.current?.scrollToOffset({
                            offset: info.averageItemLength * info.index,
                            animated: false,
                        });
                        setTimeout(() => {
                            flatListRef.current?.scrollToIndex({
                                index: info.index,
                                animated: true,
                                viewPosition: 0.4,
                            });
                        }, 250);
                    }}
                    contentContainerStyle={{
                        paddingHorizontal: 14,
                        paddingTop: 10,
                        paddingBottom: 18,
                        flexGrow: messages.length === 0 ? 1 : undefined,
                    }}
                    ListHeaderComponent={
                        hasMore ? (
                            <Pressable
                                onPress={() => void loadOlder()}
                                disabled={loadingOlder}
                                className="mb-3 self-center rounded-full bg-white px-4 py-2"
                            >
                                {loadingOlder ? (
                                    <ActivityIndicator size="small" color="#315E6C" />
                                ) : (
                                    <Text className="text-[12px] font-semibold text-[#315E6C]">
                                        Xem tin nhắn cũ hơn
                                    </Text>
                                )}
                            </Pressable>
                        ) : undefined
                    }
                    ListEmptyComponent={
                        <View className="flex-1 items-center justify-center">
                            <Text className="text-[13px] text-[#71878F]">Chưa có tin nhắn trong đoạn chat này.</Text>
                        </View>
                    }
                />
            )}

            {notice && (
                <View
                    className={`mx-3 mb-2 rounded-xl border px-3 py-2 ${
                        notice.type === "BLOCKED"
                            ? "border-red-200 bg-red-50"
                            : notice.type === "WARNING"
                              ? "border-amber-200 bg-amber-50"
                              : "border-[#DCE8EC] bg-white"
                    }`}
                >
                    <Text
                        className={`text-[12px] font-semibold ${
                            notice.type === "BLOCKED"
                                ? "text-red-600"
                                : notice.type === "WARNING"
                                  ? "text-amber-700"
                                  : "text-[#315E6C]"
                        }`}
                    >
                        {notice.message}
                    </Text>
                </View>
            )}

            {replyingTo && !bookingChatClosed && (
                <View className="border-t border-[#DCE8EC] bg-white px-4 pt-3">
                    <View className="flex-row items-start rounded-xl bg-[#F4F7F8] px-3 py-2">
                        <View className="mr-3 w-1 self-stretch rounded-full bg-[#315E6C]" />
                        <View className="flex-1">
                            <Text className="text-[11px] font-bold text-[#315E6C]">
                                Trả lời {replyingTo.senderName || "tin nhắn"}
                            </Text>
                            <Text numberOfLines={1} className="mt-1 text-[12px] text-[#71878F]">
                                {isRevokedMessage(replyingTo)
                                    ? "Tin nhắn đã được thu hồi"
                                    : replyingTo.messageType === "IMAGE"
                                      ? "[Hình ảnh]"
                                      : replyingTo.content || ""}
                            </Text>
                        </View>
                        <Pressable onPress={() => setReplyingTo(null)} hitSlop={8}>
                            <Ionicons name="close" size={20} color="#78909A" />
                        </Pressable>
                    </View>
                </View>
            )}

            {/* Ô NHẬP */}
            <View className="flex-row items-end border-t border-[#DCE8EC] bg-white px-3 py-3">
                <Pressable
                    onPress={() => void handlePickImages()}
                    disabled={isUploadingImage || bookingChatClosed}
                    className={`mr-2 h-12 w-12 items-center justify-center rounded-full bg-[#EEF4F6] ${
                        bookingChatClosed ? "opacity-40" : ""
                    }`}
                >
                    {isUploadingImage ? (
                        <ActivityIndicator size="small" color="#315E6C" />
                    ) : (
                        <Ionicons name="image-outline" size={23} color="#315E6C" />
                    )}
                </Pressable>

                <TextInput
                    value={messageInput}
                    onChangeText={handleChangeText}
                    onBlur={stopTyping}
                    editable={!bookingChatClosed}
                    placeholder={bookingChatClosed ? "Cuộc trò chuyện đã đóng" : "Nhập tin nhắn..."}
                    placeholderTextColor="#9AAEB5"
                    multiline
                    maxLength={2000}
                    className="mr-2 max-h-28 min-h-[48px] flex-1 rounded-2xl bg-[#F4F7F8] px-4 py-3 text-[14px] text-[#203F4A]"
                />

                <Pressable
                    onPress={handleSendMessage}
                    disabled={!canSend}
                    className={`h-12 w-12 items-center justify-center rounded-full ${
                        canSend ? "bg-[#315E6C]" : "bg-[#C8D5D9]"
                    }`}
                >
                    <Ionicons name="send" size={19} color="#FFFFFF" />
                </Pressable>
            </View>
        </View>
    );
}
