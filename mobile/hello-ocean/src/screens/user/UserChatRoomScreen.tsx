import { getBookingDetail, getProviderServiceAreas } from "../../api/BookingApi";
import { getProviderProfile, getPublicProviderProfile } from "../../api/ProviderApi";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { AppState } from "react-native";
import {
    AlertCircle,
    ArrowLeft,
    CheckCheck,
    Copy,
    Download,
    CornerUpLeft,
    Image as ImageIcon,
    Images,
    MapPin,
    Building2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Search,
    Send,
    Smile,
    Star,
    TriangleAlert,
    Undo2,
    X,
} from "lucide-react-native";

import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system/legacy";
import * as MediaLibrary from "expo-media-library";

import {
    ActivityIndicator,
    Animated,
    PanResponder,
    Alert,
    DeviceEventEmitter,
    FlatList,
    Image,
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    SafeAreaProvider,
    SafeAreaView,
} from "react-native-safe-area-context";

import ChatAvatar, {
    getChatImageUrl,
} from "../../components/chat/ChatAvatar";

import {
    getMyChatRooms,
    getRoomMessagesPage,
    markRoomAsRead,
    revokeMessage,
    searchRoomMessages,
    uploadChatImages,
    type MobileFile,
} from "../../api/ChatApi";

import {
    CHAT_MODERATION_EVENT,
    CHAT_PRESENCE_EVENT,
} from "../../events/chatEvents";

import {
    useAuth,
} from "../../hooks/useAuth";

import {
    useChatSocket,
} from "../../contexts/ChatSocketProvider";

// =====================================================
// TYPES
// =====================================================

type ChatMessage = {
    messageId: number;

    roomId: number;

    senderId: number;

    senderRole?: string;

    senderName?: string;

    senderAvatar?: string | null;

    messageType: string;

    content?: string | null;

    isDeleted?: boolean;

    createdAt: string;

    moderationStatus?: string | null;

    replyToMessageId?: number | null;

    replyToSenderId?: number | null;

    replyToSenderName?: string | null;

    replyToContent?: string | null;

    replyToType?: string | null;

    replyToRevoked?: boolean | null;

    attachments?: {
        attachmentId: number;

        fileUrl: string;

        fileType?: string;

        fileName?: string;
    }[];
};

type ModerationNotice =
    | {
            type: string;
            message: string;
        }
    | null;

// =====================================================
// TIME HELPERS
// =====================================================

const isSameDay = (
    a: string,
    b: string,
) => {
    const x =
        new Date(a);

    const y =
        new Date(b);

    return (
        x.getFullYear() ===
            y.getFullYear() &&
        x.getMonth() ===
            y.getMonth() &&
        x.getDate() ===
            y.getDate()
    );
};

const formatMessageTime = (
    value: string,
) => {
    return new Date(
        value,
    ).toLocaleTimeString(
        "vi-VN",
        {
            hour: "2-digit",
            minute: "2-digit",
        },
    );
};

const formatTimeSection = (
    value: string,
) => {
    const date =
        new Date(value);

    const now =
        new Date();

    const time =
        formatMessageTime(
            value,
        );

    if (
        isSameDay(
            value,
            now.toISOString(),
        )
    ) {
        return `${time} Hôm nay`;
    }

    const yesterday =
        new Date();

    yesterday.setDate(
        now.getDate() - 1,
    );

    if (
        isSameDay(
            value,
            yesterday.toISOString(),
        )
    ) {
        return `${time} Hôm qua`;
    }

    return `${time} ${date.toLocaleDateString(
        "vi-VN",
    )}`;
};

// =====================================================
// LAST ACTIVE
// =====================================================

const formatLastActive = (value?: string | null, now = Date.now()): string => {
    if (!value) return "";
    const time = Date.parse(value);
    if (!Number.isFinite(time)) return "";
    const diff = Math.max(0, Math.floor((now - time) / 1000));
    if (diff < 60) return "Vừa hoạt động";
    if (diff < 3600) return `Hoạt động ${Math.floor(diff / 60)} phút trước`;
    if (diff < 86400) return `Hoạt động ${Math.floor(diff / 3600)} giờ trước`;
    return `Hoạt động ${Math.floor(diff / 86400)} ngày trước`;
};

// Chuẩn hóa khu vực đang hoạt động theo mã tỉnh và xã/phường.
const SERVICE_AREA_PREVIEW_LIMIT = 3;
type ServiceArea = { key: string; provinceName: string; communeName: string };

function normalizeServiceAreas(areas: any[]): ServiceArea[] {
    const uniqueAreas = new Map<string, ServiceArea>();
    for (const area of areas) {
        if (area?.isActive !== true || !area.provinceCode || !area.communeCode) continue;
        const key = `${area.provinceCode}-${area.communeCode}`;
        if (!uniqueAreas.has(key)) {
            uniqueAreas.set(key, {
                key,
                provinceName: area.provinceName || "Tỉnh/thành chưa xác định",
                communeName: area.communeName || "Phường/xã chưa xác định",
            });
        }
    }
    return Array.from(uniqueAreas.values()).sort((a, b) =>
        a.provinceName.localeCompare(b.provinceName, "vi") ||
        a.communeName.localeCompare(b.communeName, "vi"),
    );
}

// =====================================================
// SCREEN
// =====================================================

// =====================================================
// IMAGE VIEWER - SWIPE DOWN TO DISMISS
// =====================================================

function SwipeDismissImage({
    uri,
    onClose,
}: {
    uri: string;
    onClose: () => void;
}) {
    const translateY = useRef(new Animated.Value(0)).current;
    const closeRef = useRef(onClose);
    const touchStart = useRef({ x: 0, y: 0 });
    const closing = useRef(false);
    closeRef.current = onClose;

    const resetPosition = useCallback(() => {
        Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
            speed: 24,
            bounciness: 0,
        }).start();
    }, [translateY]);

    const responder = useMemo(() => PanResponder.create({
        // Vùng ảnh chỉ dùng để xem và vuốt, không chứa nút thao tác.
        // Nhận responder ngay từ lúc chạm, không chờ Image nhường gesture.
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderGrant: (event) => {
            closing.current = false;
            touchStart.current = {
                x: event.nativeEvent.pageX,
                y: event.nativeEvent.pageY,
            };
            translateY.stopAnimation();
            translateY.setValue(0);
        },
        onPanResponderMove: (event, gesture) => {
            const dy = Math.max(gesture.dy, event.nativeEvent.pageY - touchStart.current.y);
            const dx = Math.abs(event.nativeEvent.pageX - touchStart.current.x);
            translateY.setValue(dy > dx ? Math.max(0, dy) : 0);
        },
        onPanResponderRelease: (event, gesture) => {
            const dy = Math.max(gesture.dy, event.nativeEvent.pageY - touchStart.current.y);
            const dx = Math.abs(gesture.dx);
            const shouldClose = dy > dx && (
                dy >= 65 || (dy >= 25 && gesture.vy > 0.55)
            );

            if (shouldClose && !closing.current) {
                closing.current = true;
                translateY.setValue(0);
                closeRef.current();
                return;
            }
            resetPosition();
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderTerminate: resetPosition,
        onShouldBlockNativeResponder: () => true,
    }), [translateY, resetPosition]);

    useEffect(() => () => translateY.stopAnimation(), [translateY]);

    return (
        <View
            collapsable={false}
            style={{ flex: 1, minHeight: 0, width: "100%", overflow: "hidden", backgroundColor: "#000000" }}
            {...responder.panHandlers}
        >
            <Animated.View
                pointerEvents="none"
                style={{
                    flex: 1,
                    transform: [{ translateY }],
                    opacity: translateY.interpolate({
                        inputRange: [0, 350],
                        outputRange: [1, 0.4],
                        extrapolate: "clamp",
                    }),
                }}
            >
                <Image
                    source={{ uri }}
                    resizeMode="contain"
                    style={{ width: "100%", height: "100%" }}
                />
            </Animated.View>
        </View>
    );
}

export default function UserChatRoomScreen(props: any) {
    const { user, accessToken } = useAuth();
    return <ChatRoomContent key={`${user?.authId}:${accessToken}:${props.route?.params?.roomId}`} {...props} />;
}

const MESSAGE_PAGE_SIZE = 15;
const mergeMessages = (older: ChatMessage[], newer: ChatMessage[]) => {
    const rows = new Map<number, ChatMessage>();
    for (const message of [...older, ...newer]) {
        const id = Number(message?.messageId);
        if (!Number.isSafeInteger(id) || id <= 0) continue;
        const previous = rows.get(id);
        const deleted = message.isDeleted === true || (message as ChatMessage & { deleted?: boolean }).deleted === true;
        if (previous?.isDeleted && !deleted) continue;
        rows.set(id, { ...previous, ...message, messageId: id, isDeleted: deleted });
    }
    const deletedIds = new Set([...rows.values()].filter(message => message.isDeleted).map(message => message.messageId));
    return [...rows.values()]
        .map(message => deletedIds.has(Number(message.replyToMessageId)) ? { ...message, replyToRevoked: true } : message)
        .sort((a, b) => (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0) || a.messageId - b.messageId);
};

function ChatRoomContent({
    navigation,
    route,
}: any) {
    const params = route.params ?? {};
    const focused = useIsFocused();

    const roomId =
        Number(
            params.roomId,
        );

    const {
        user,
    } =
        useAuth();

    const {
        client,
        connected,
        sendTextMessage,
        sendTyping,
        refreshUnread,
        rooms,
        setActiveRoom,
    } =
        useChatSocket();

    const userId =
        Number(
            user?.authId,
        );

    // =====================================================
    // DISPLAY INFO
    // =====================================================

    const [resolvedRoom, setResolvedRoom] = useState<{
        roomId: number;
        userId: number;
        data: any;
    } | null>(null);
    const currentRoom = rooms.find(room => Number(room.roomId) === roomId) as any;
    const resolvedRoomData = resolvedRoom?.roomId === roomId && resolvedRoom?.userId === userId
        ? resolvedRoom.data : null;
    const roomInfo: any = {
        ...resolvedRoomData,
        ...currentRoom,
    };
    const displayName =
        (roomInfo?.roomType ?? params.roomType) === "STORE_CUSTOMER"
            ? roomInfo?.providerName ??
            params.providerName ??
            roomInfo?.roomName ??
            params.roomName ??
            "Nhà cung cấp"
            : String(
                roomInfo?.bookingCode ??
                params.bookingCode ??
                roomInfo?.roomName ??
                params.roomName ??
                params.providerName ??
                "Cuộc trò chuyện"
            ).replace(/^#?SO/i, "#");
    const displayAvatar = roomInfo?.roomAvatar ?? roomInfo?.providerAvatarUrl ?? roomInfo?.targetAvatarUrl ?? params.avatarUrl ?? params.providerAvatarUrl ?? null;
    const roomType = roomInfo?.roomType ?? params.roomType;
    const targetName = roomInfo?.targetDisplayName ?? params.targetDisplayName;
    const serviceName = roomInfo?.serviceName ?? params.serviceName;
    const packageName = roomInfo?.packageName ?? params.packageName;
    const validProviderId = (...values: unknown[]): number => {
        for (const value of values) {
            if (typeof value !== "number" && typeof value !== "string") continue;
            const id = Number(value);
            if (Number.isSafeInteger(id) && id > 0) return id;
        }
        return 0;
    };
    // Không để dữ liệu phòng chat thiếu ID ghi đè profileId đã xác định.
    const directProviderId = validProviderId(
        currentRoom?.providerProfileId, currentRoom?.providerId,
        params.providerProfileId, params.providerId,
        resolvedRoomData?.providerProfileId, resolvedRoomData?.providerId,
    );
    const providerId = directProviderId;
    const providerUserId = validProviderId(
        roomInfo?.providerUserId, roomInfo?.providerAuthId,
        params.providerUserId, params.providerAuthId,
        resolvedRoomData?.providerUserId, resolvedRoomData?.providerAuthId,
    );
    const targetUserId = validProviderId(roomInfo?.targetUserId, params.targetUserId);
    const bookingId = validProviderId(roomInfo?.bookingId, params.bookingId);
    const [roomInfoLoading, setRoomInfoLoading] = useState(false);
    const [openingProvider, setOpeningProvider] = useState(false);
    const [providerLinkError, setProviderLinkError] = useState("");
    const openingRef = useRef(false);
    const roomKey = `${userId}:${roomId}`;
    const activeRoomKey = useRef(roomKey);
    activeRoomKey.current = roomKey;
    const resolvingRef = useRef<{ key: string; promise: Promise<number> } | null>(null);
    const canOpenProvider = providerId > 0;
    const [providerProfile, setProviderProfile] = useState<{
        id: number;
        data: any;
    } | null>(null);
    const [providerLoading, setProviderLoading] = useState(false);
    const [providerRetry, setProviderRetry] = useState(0);
    const profile = providerProfile?.id === providerId
        ? providerProfile.data
        : null;

    const providerType = profile?.providerType ?? roomInfo?.providerType ?? params.providerType;
    const providerInfo = {
        name: profile?.shopName || roomInfo?.providerName || params.providerName || params.roomName || "Đối tác",
        avatar: profile?.avatarUrl || roomInfo?.providerAvatarUrl || params.providerAvatarUrl || params.avatarUrl,
        businessType: providerType === "ORGANIZATION"
            ? "Nhà cung cấp tổ chức"
            : providerType === "INDIVIDUAL"
                ? "Nhà cung cấp cá nhân"
                : "Nhà cung cấp dịch vụ",
        category: profile?.serviceCategoryName || roomInfo?.providerServiceCategoryName || params.providerServiceCategoryName || "",
        description: profile?.description ?? roomInfo?.providerDescription ?? params.providerDescription ?? "",
        address: [profile?.fullAddress, profile?.businessAddress, profile?.address,
            profile?.providerAddress?.fullAddress].find(
                value => typeof value === "string" && value.trim(),
            ) || [profile?.addressDetail ?? profile?.providerAddress?.addressDetail,
                profile?.communeName ?? profile?.wardName ?? profile?.providerAddress?.communeName,
                profile?.provinceName ?? profile?.cityName ?? profile?.providerAddress?.provinceName,
            ].filter(value => typeof value === "string" && value.trim()).join(", ")
            || roomInfo?.providerAddress || params.providerAddress || "Chưa cập nhật",
    };
    const rating = profile?.ratingAvg ?? roomInfo?.providerRatingAvg ?? params.providerRatingAvg;
    const count = profile?.ratingCount ?? roomInfo?.providerRatingCount ?? params.providerRatingCount;
    const ratingValid = rating != null && rating !== "" && Number.isFinite(Number(rating))
        && Number(rating) >= 1 && Number(rating) <= 5;
    const countValid = count != null && count !== "" && Number.isSafeInteger(Number(count))
        && Number(count) >= 0;

    // =====================================================
    // REFS
    // =====================================================

    const listRef =
        useRef<
            FlatList<ChatMessage>
        >(null);

    const typingTimer =
        useRef<
            ReturnType<
                typeof setTimeout
            > | null
        >(null);

    const moderationTimer =
        useRef<
            ReturnType<
                typeof setTimeout
            > | null
        >(null);

    // =====================================================
    // STATE
    // =====================================================

    const [
        messages,
        setMessages,
    ] =
        useState<
            ChatMessage[]
        >([]);

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        loadingMore,
        setLoadingMore,
    ] =
        useState(false);

    const [
        hasMore,
        setHasMore,
    ] =
        useState(false);

    const [
        nextBeforeMessageId,
        setNextBeforeMessageId,
    ] =
        useState<
            number | null
        >(null);

    const [
        text,
        setText,
    ] =
        useState("");

    const [
        replyMessage,
        setReplyMessage,
    ] =
        useState<
            ChatMessage | null
        >(null);

    const [
        typingName,
        setTypingName,
    ] =
        useState<
            string | null
        >(null);

    const [
        selectedImages,
        setSelectedImages,
    ] =
        useState<
            MobileFile[]
        >([]);

    const [
        lastReadByOtherAt,
        setLastReadByOtherAt,
    ] =
        useState<
            string | null
        >(null);

    const [
        targetStatus,
        setTargetStatus,
    ] =
        useState(
            roomInfo?.targetStatus ?? params.targetStatus ?? "",
        );

    // =====================================================
    // LAST ACTIVE STATE
    // =====================================================

    const [
        targetLastActiveAt,
        setTargetLastActiveAt,
    ] =
        useState<
            string | null
        >(
            roomInfo?.targetLastActiveAt ?? params.targetLastActiveAt ?? null,
        );

    // Cập nhật thời gian hiển thị, không gọi thêm API.
    const [presenceNow, setPresenceNow] = useState(Date.now);
    useEffect(() => {
        if (!focused) return;
        setPresenceNow(Date.now());
        const timer = setInterval(() => setPresenceNow(Date.now()), 15000);
        const subscription = AppState.addEventListener("change", state => {
            if (state === "active") setPresenceNow(Date.now());
        });
        return () => {
            clearInterval(timer);
            subscription.remove();
        };
    }, [focused]);

    const isTargetOnline = connected && targetStatus === "ONLINE";
    const presenceLabel = !connected || !targetStatus
        ? ""
        : isTargetOnline
            ? "Đang hoạt động"
            : formatLastActive(targetLastActiveAt, presenceNow);

    const [
        moderationNotice,
        setModerationNotice,
    ] =
        useState<
            ModerationNotice
        >(null);

    const [
        showInfo,
        setShowInfo,
    ] =
        useState(false);

    // Tải khu vực thực tế khi mở thông tin cuộc trò chuyện.
    const [serviceAreaData, setServiceAreaData] = useState<{
        providerId: number;
        loading: boolean;
        areas: ServiceArea[];
        error: string;
    } | null>(null);
    const [showAllServiceAreas, setShowAllServiceAreas] = useState(false);
    const [serviceAreaRetry, setServiceAreaRetry] = useState(0);

    useEffect(() => {
        setShowAllServiceAreas(false);
    }, [showInfo, roomId, providerId]);

    useEffect(() => {
        if (!showInfo || !canOpenProvider) {
            setServiceAreaData(null);
            return;
        }
        const controller = new AbortController();
        setServiceAreaData({ providerId, loading: true, areas: [], error: "" });
        void (async () => {
            try {
                const areas = await getProviderServiceAreas(providerId, controller.signal);
                if (controller.signal.aborted) return;
                setServiceAreaData({ providerId, loading: false, areas: normalizeServiceAreas(areas), error: "" });
            } catch (error) {
                if (controller.signal.aborted) return;
                console.warn("Không thể tải khu vực hoạt động:", error);
                setServiceAreaData({ providerId, loading: false, areas: [], error: "Không thể tải khu vực hoạt động." });
            }
        })();
        return () => controller.abort();
    }, [showInfo, canOpenProvider, providerId, serviceAreaRetry]);

    const currentServiceAreaData = serviceAreaData?.providerId === providerId ? serviceAreaData : null;
    const serviceAreas = currentServiceAreaData?.areas ?? [];
    const serviceAreasLoading = roomInfoLoading || (canOpenProvider && (!currentServiceAreaData || currentServiceAreaData.loading));
    const serviceAreasError = currentServiceAreaData?.error ?? "";
    const visibleServiceAreas = showAllServiceAreas ? serviceAreas : serviceAreas.slice(0, SERVICE_AREA_PREVIEW_LIMIT);
    const remainingServiceAreas = Math.max(0, serviceAreas.length - SERVICE_AREA_PREVIEW_LIMIT);

    // Cùng thứ tự xác định profileId như ChatProviderPanel bên Web.
    // Mobile ChatApi nhận userId, không nhận token ở tham số đầu.
    const resolveProvider = useCallback(async (): Promise<number> => {
        if (directProviderId) return directProviderId;
        const key = `${userId}:${roomId}`;
        if (resolvingRef.current?.key === key) return resolvingRef.current.promise;
        const promise = (async () => {
            let freshRoom: any = null;
            let orderId = bookingId;
            if (roomId && userId) {
                try {
                    const response = await getMyChatRooms(userId);
                    const payload = response?.data ?? response;
                    const list = Array.isArray(payload) ? payload : (payload as any)?.rooms;
                    freshRoom = Array.isArray(list)
                        ? list.find(item => Number(item.roomId) === roomId) : null;
                    orderId = validProviderId(freshRoom?.bookingId, orderId);
                } catch (error) {
                    /* Request failed; preserve existing information. */
                }
            }
            let id = validProviderId(freshRoom?.providerProfileId, freshRoom?.providerId);
            if (!id && orderId) {
                try {
                    const response = await getBookingDetail(orderId) as any;
                    const booking = response?.data ?? response;
                    id = validProviderId(booking?.providerId);
                } catch (error) {
                    console.warn("Không thể lấy nhà cung cấp từ đơn dịch vụ:", error);
                }
            }

            // Tương tự Web: tra hồ sơ từ tài khoản chủ cửa hàng.
            // Không dùng ID nhân viên hoặc authId trực tiếp làm profileId.
            if (!id) {
                const type = freshRoom?.roomType || roomType;
                const ownerId = validProviderId(
                    freshRoom?.providerUserId,
                    freshRoom?.providerAuthId,
                    providerUserId,
                    type === "STORE_CUSTOMER" ? freshRoom?.targetUserId : null,
                    type === "STORE_CUSTOMER" ? targetUserId : null,
                );
                if (ownerId && ownerId !== userId) {
                    try {
                        const response = await getProviderProfile(ownerId) as any;
                        const profile = response?.data ?? response;
                        id = validProviderId(profile?.profileId);
                    } catch (error) {
                        console.warn("Không thể lấy hồ sơ nhà cung cấp:", error);
                    }
                }
            }
            if (activeRoomKey.current === key && id) {
                setResolvedRoom({ roomId, userId, data: { ...freshRoom, providerProfileId: id } });
            }
            return id;
        })();
        resolvingRef.current = { key, promise };
        try {
            return await promise;
        } finally {
            if (resolvingRef.current?.promise === promise) resolvingRef.current = null;
        }
    }, [directProviderId, roomId, userId, bookingId, roomType, providerUserId, targetUserId]);

    useEffect(() => {
        if (!showInfo) return;
        let active = true;
        setProviderLinkError("");
        setRoomInfoLoading(!directProviderId);
        void resolveProvider().catch(error => {
            /* Request failed; preserve existing information. */
        }).finally(() => {
            if (active) setRoomInfoLoading(false);
        });
        return () => { active = false; };
    }, [showInfo, directProviderId, resolveProvider, providerRetry]);

    // Refresh public profile whenever the conversation information is opened.
    useEffect(() => {
        if (!showInfo || !canOpenProvider) return;
        let active = true;
        setProviderLoading(true);

        void (async () => {
            try {
                const result = await getPublicProviderProfile(providerId);
                const response = result as any;
                const data = response?.ratingAvg != null || response?.ratingCount != null
                    ? response : (response?.data ?? response);
                if (!data || typeof data !== "object" ||
                    (data.profileId != null && Number(data.profileId) !== providerId)) {
                    throw new Error("Thông tin nhà cung cấp không hợp lệ.");
                }
                if (active) setProviderProfile({ id: providerId, data });
            } catch (error) {
                /* Request failed; preserve existing information. */
            } finally {
                if (active) setProviderLoading(false);
            }
        })();
        return () => { active = false; };
    }, [showInfo, canOpenProvider, providerId, providerRetry]);

    const [
        showSearch,
        setShowSearch,
    ] =
        useState(false);

    const [
        searchKeyword,
        setSearchKeyword,
    ] =
        useState("");

    const [
        searchResults,
        setSearchResults,
    ] =
        useState<
            ChatMessage[]
        >([]);

    const [
        searching,
        setSearching,
    ] =
        useState(false);

    const [resultIndex, setResultIndex] = useState(-1);
    const [matchedKeyword, setMatchedKeyword] = useState("");
    const clearSearch = () => {
        searchRef.current?.abort();
        jumpRequest.current?.abort();
        ++jumpVersionRef.current;
        jumpingRef.current = false;
        jumpTargetRef.current = null;
        setSearchJumpId(null);
        setHighlightMessageId(null);
        setSearching(false);
        setSearchDone(false);
        if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
        if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        setShowSearch(false);
        setSearchResults([]);
        setSearchKeyword("");
        setResultIndex(-1);
        setMatchedKeyword("");
    };
    const selectResult = (index: number) => {
        const message = searchResults[index];
        if (!message) return;
        Keyboard.dismiss();
        setResultIndex(index);
        void openSearchResult(message.messageId);
    };
    const bookingChatClosed = (roomInfo?.bookingChatClosed ?? params.bookingChatClosed) === true;
    const closedRef = useRef(bookingChatClosed);
    closedRef.current = bookingChatClosed;
    const [sending, setSending] = useState(false);
    const sendLock = useRef(false);
    const alive = useRef(true);
    const requestRef = useRef<AbortController | null>(null);
    const olderRef = useRef<AbortController | null>(null);
    const searchRef = useRef<AbortController | null>(null);
    const jumpRequest = useRef<AbortController | null>(null);
    const galleryRequest = useRef<AbortController | null>(null);
    const [loadError, setLoadError] = useState("");
    const receivedRef = useRef(new Map<number, ChatMessage>());
    const loadedOnce = useRef(false);
    const [showEmoji, setShowEmoji] = useState(false);
    const [searchDone, setSearchDone] = useState(false);
    const typingExpiry = useRef<ReturnType<typeof setTimeout> | null>(null);
    const typingSent = useRef(false);
    const readBusy = useRef(false);
    const readPending = useRef(false);
    const nearBottom = useRef(true);
    useEffect(() => {
        alive.current = true;
        return () => {
            alive.current = false;
            [requestRef, olderRef, searchRef, jumpRequest, galleryRequest].forEach(ref => ref.current?.abort());
            if (typingTimer.current) clearTimeout(typingTimer.current);
            if (typingExpiry.current) clearTimeout(typingExpiry.current);
        };
    }, []);
    const notifyRead = useCallback(async () => {
        if (!alive.current || !navigation.isFocused() || AppState.currentState !== "active" || !roomId || !userId) return;
        if (readBusy.current) { readPending.current = true; return; }
        readBusy.current = true;
        try {
            do {
                readPending.current = false;
                await markRoomAsRead(roomId, userId);
                if (alive.current) refreshUnread();
            } while (readPending.current && alive.current && navigation.isFocused() && AppState.currentState === "active");
        } catch { /* Read status will be synchronized on the next refresh. */ }
        finally { readBusy.current = false; }
    }, [roomId, userId, navigation, refreshUnread]);

    // Lưu ảnh gốc vào thư viện thiết bị, không thay đổi dữ liệu chat.
    const [highlightMessageId, setHighlightMessageId] = useState<number | null>(null);
    const [searchJumpId, setSearchJumpId] = useState<number | null>(null);
    const jumpVersionRef = useRef(0);
    const jumpingRef = useRef(false);
    const jumpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const jumpAttemptsRef = useRef(0);
    const jumpTargetRef = useRef<number | null>(null);
    const latestMessagesRef = useRef(messages);
    latestMessagesRef.current = messages;

    useEffect(() => {
        jumpVersionRef.current++;
        jumpingRef.current = false;
        jumpTargetRef.current = null;
        setSearchJumpId(null);
        setHighlightMessageId(null);
        clearSearch();
        return () => {
            jumpVersionRef.current++;
            jumpingRef.current = false;
            jumpTargetRef.current = null;
            if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
            if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        };
    }, [roomId, userId]);

    const attemptSearchJump = useCallback(() => {
        const target = jumpTargetRef.current;
        const index = latestMessagesRef.current.findIndex(item => Number(item.messageId) === target);
        if (target == null || index < 0 || !listRef.current) return;
        listRef.current.scrollToIndex({ index, animated: true, viewPosition: 0.5 });
    }, []);

    useEffect(() => {
        if (searchJumpId == null || loading) return;
        jumpTargetRef.current = searchJumpId;
        jumpAttemptsRef.current = 0;
        const frame = requestAnimationFrame(() => attemptSearchJump());
        return () => cancelAnimationFrame(frame);
    }, [searchJumpId, loading, attemptSearchJump]);

    const onSearchScrollFailed = useCallback(({ index, averageItemLength }: { index: number; averageItemLength: number }) => {
        if (jumpTargetRef.current == null) return;
        if (++jumpAttemptsRef.current > 12) {
            jumpingRef.current = false;
            jumpTargetRef.current = null;
            setSearchJumpId(null);
            Alert.alert("Thông báo", "Chưa thể cuộn đến tin nhắn. Vui lòng thử lại.");
            return;
        }
        listRef.current?.scrollToOffset({ offset: Math.max(0, index * Math.max(averageItemLength, 1)), animated: false });
        if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
        jumpTimerRef.current = setTimeout(attemptSearchJump, 180);
    }, [attemptSearchJump]);

    // Only start the highlight timer once the target actually enters the viewport.
    const onSearchViewableRef = useRef(({ viewableItems }: { viewableItems: Array<{ item: ChatMessage }> }) => {
        const id = jumpTargetRef.current;
        if (id == null || !viewableItems.some(entry => Number(entry.item.messageId) === id)) return;
        jumpTargetRef.current = null;
        if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
        setSearchJumpId(null);
        setHighlightMessageId(id);
        if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        highlightTimerRef.current = setTimeout(() => {
            setHighlightMessageId(null);
            jumpingRef.current = false;
        }, 3000);
    });
    const searchViewabilityConfig = useRef({ itemVisiblePercentThreshold: 10 }).current;

    const [downloadingUri, setDownloadingUri] = useState<string | null>(null);
    const downloadBusy = useRef(false);
    const [imageActions, setImageActions] = useState<{
        text: string;
        style?: string;
        onPress?: () => void | Promise<void>;
    }[] | null>(null);

    const downloadChatImage = useCallback(async (uri: string) => {
        if (!uri || downloadBusy.current) return;
        downloadBusy.current = true;
        setDownloadingUri(uri);
        let temporaryFile: string | null = null;

        try {
            if (!FileSystem.cacheDirectory) {
                throw new Error("Không thể truy cập bộ nhớ tạm.");
            }

            const extension = uri.split(/[?#]/)[0].match(/\.(jpe?g|png|webp|gif|heic|heif|bmp)$/i)?.[1] || "jpg";
            temporaryFile = `${FileSystem.cacheDirectory}ocean-chat-${Date.now()}.${extension}`;
            const result = await FileSystem.downloadAsync(uri, temporaryFile);
            if (result.status < 200 || result.status >= 300) {
                throw new Error(`Không thể tải ảnh (HTTP ${result.status}).`);
            }
            const contentType = Object.entries(result.headers || {}).find(
                ([key]) => key.toLowerCase() === "content-type"
            )?.[1];
            if (contentType && /^(text\/|application\/json)/i.test(contentType)) {
                throw new Error("Máy chủ không trả về tệp ảnh.");
            }
            const actualExtension = ({
                "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
                "image/gif": "gif", "image/heic": "heic", "image/heif": "heif", "image/bmp": "bmp",
            } as Record<string, string>)[String(contentType || "").split(";")[0].trim().toLowerCase()];
            if (actualExtension && actualExtension !== extension.toLowerCase()) {
                const correctedPath = temporaryFile.replace(/\.[^.]+$/, `.${actualExtension}`);
                await FileSystem.moveAsync({ from: temporaryFile, to: correctedPath });
                temporaryFile = correctedPath;
            }

            // SDK mới dùng Asset.create; SDK cũ dùng saveToLibraryAsync.
            const media = MediaLibrary as unknown as {
                Asset?: { create?: (path: string) => Promise<unknown> };
                saveToLibraryAsync?: (path: string) => Promise<void>;
                requestPermissionsAsync?: (writeOnly: boolean, granularPermissions?: "photo"[]) => Promise<{ granted: boolean }>;
            };
            if (Platform.OS === "ios" && media.requestPermissionsAsync) {
                const permission = await media.requestPermissionsAsync(true);
                if (!permission.granted) throw new Error("Vui lòng cấp quyền lưu ảnh trong Cài đặt điện thoại.");
            } else if (Platform.OS === "android" && Number(Platform.Version) < 29 && media.requestPermissionsAsync) {
                const permission = await media.requestPermissionsAsync(true);
                if (!permission.granted) throw new Error("Vui lòng cấp quyền lưu ảnh trong Cài đặt điện thoại.");
            }
            if (typeof media.Asset?.create === "function") {
                await media.Asset.create(temporaryFile);
            } else if (typeof media.saveToLibraryAsync === "function") {
                await media.saveToLibraryAsync(temporaryFile);
            } else {
                throw new Error("Phiên bản thư viện ảnh không hỗ trợ lưu ảnh.");
            }
            Alert.alert("Thông báo", "Đã lưu ảnh vào thư viện điện thoại.");
        } catch (error: any) {
            Alert.alert("Không thể lưu ảnh", error?.message || "Vui lòng kiểm tra kết nối và quyền lưu ảnh rồi thử lại.");
        } finally {
            if (temporaryFile) {
                await FileSystem.deleteAsync(temporaryFile, { idempotent: true }).catch(() => undefined);
            }
            downloadBusy.current = false;
            setDownloadingUri(null);
        }
    }, []);

    const [galleryOpen, setGalleryOpen] = useState(false);
    const [galleryHistory, setGalleryHistory] = useState<ChatMessage[]>([]);
    const [galleryCursor, setGalleryCursor] = useState<number | null>(null);
    const [galleryMore, setGalleryMore] = useState(false);
    const [galleryLoading, setGalleryLoading] = useState(false);
    const [galleryError, setGalleryError] = useState("");
    const [viewerKey, setViewerKey] = useState<string | null>(null);
    const [galleryRetry, setGalleryRetry] = useState(0);
    const galleryGeneration = useRef(0);
    const galleryBusy = useRef(false);
    const galleryScrollRef = useRef<ScrollView>(null);

    const extractPhotos = useCallback((rows: ChatMessage[]) =>
        [...rows]
            .filter(item => item.messageType === "IMAGE" && !item.isDeleted && !(item as unknown as ChatMessage & { deleted?: boolean }).deleted)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.messageId - a.messageId)
            .flatMap(item => (item.attachments || []).filter(a => a.fileUrl).map((a, index) => ({
                key: `${item.messageId}-${a.attachmentId ?? index}`,
                messageId: Number(item.messageId),
                uri: getChatImageUrl(a.fileUrl),
                sender: Number(item.senderId) === userId ? "Bạn" : item.senderName || displayName,
                createdAt: item.createdAt,
            }))).filter(photo => Boolean(photo.uri)), [userId, displayName]);

    const galleryPhotos = useMemo(() => extractPhotos(galleryHistory), [extractPhotos, galleryHistory]);
    const viewerIndex = galleryPhotos.findIndex(photo => photo.key === viewerKey);
    const viewerPhoto = galleryPhotos[viewerIndex];

    // Xem ảnh trực tiếp từ khung chat, độc lập với thư viện ảnh.
    const [chatViewerKey, setChatViewerKey] = useState<string | null>(null);
    const chatPhotos = useMemo(() => extractPhotos(messages), [extractPhotos, messages]);
    const chatViewerIndex = chatPhotos.findIndex(photo => photo.key === chatViewerKey);
    const chatViewerPhoto = chatPhotos[chatViewerIndex];

    useEffect(() => {
        setChatViewerKey(null);
    }, [roomId]);

    useEffect(() => {
        if (chatViewerKey && !chatViewerPhoto) setChatViewerKey(null);
    }, [chatViewerKey, chatViewerPhoto]);

    // Only image changes trigger refresh, not typing or text messages.
    const imageRevision = useMemo(() => messages.filter(m => m.messageType === "IMAGE" || m.isDeleted)
        .map(m => `${m.messageId}:${Boolean(m.isDeleted)}:${(m.attachments || []).map(a => a.fileUrl).join(",")}`).join("|"), [messages]);

    const loadGallery = useCallback(async (before: number | null, preview: boolean, generation: number) => {
        if (!roomId || !userId || galleryBusy.current) return;
        galleryBusy.current = true;
        const controller = new AbortController();
        galleryRequest.current = controller;
        setGalleryLoading(true);
        setGalleryError("");
        let cursor = before;
        let more = false;
        let rows: ChatMessage[] = [];
        const seen = new Set<string>();
        try {
            do {
                seen.add(String(cursor));
                const response = await getRoomMessagesPage(roomId, userId, cursor, MESSAGE_PAGE_SIZE, controller.signal);
                if (controller.signal.aborted || generation !== galleryGeneration.current) return;
                const page = response.data;
                if (!Array.isArray(page?.messages)) throw new Error("Dữ liệu ảnh không hợp lệ.");
                rows = [...new Map([...rows, ...page.messages].map(m => [String(m.messageId), m as unknown as ChatMessage])).values()];
                cursor = page.nextBeforeMessageId ?? null;
                more = Boolean(page.hasMore && cursor != null && Number(cursor) > 0 && !seen.has(String(cursor)));
                // Stop after seven images; in full gallery load one page per action.
                if (!preview || extractPhotos(rows).length >= 7) break;
            } while (more && generation === galleryGeneration.current);
            if (controller.signal.aborted || generation !== galleryGeneration.current) return;
            setGalleryHistory(previous => [...new Map([...(before == null ? [] : previous), ...rows].map(m => [String(m.messageId), m])).values()]);
            setGalleryCursor(cursor);
            setGalleryMore(more);
        } catch (error) {
            if (generation === galleryGeneration.current) setGalleryError("Không thể tải hình ảnh. Vui lòng thử lại.");
        } finally {
            if (generation === galleryGeneration.current) {
                galleryBusy.current = false;
                setGalleryLoading(false);
            }
        }
    }, [roomId, userId, extractPhotos]);

    useEffect(() => {
        galleryRequest.current?.abort();
        const generation = ++galleryGeneration.current;
        galleryBusy.current = false;
        if (!showInfo) {
            setGalleryOpen(false);
            setViewerKey(null);
            return;
        }
        setGalleryHistory([]);
        setGalleryCursor(null);
        setGalleryMore(false);
        setViewerKey(null);
        void loadGallery(null, true, generation);
        return () => { ++galleryGeneration.current; galleryBusy.current = false; galleryRequest.current?.abort(); };
    }, [showInfo, loadGallery, imageRevision, galleryRetry]);

    const closeProviderInfo = () => {
        if (viewerKey) { setViewerKey(null); return; }
        if (galleryOpen) { setGalleryOpen(false); return; }
        setShowInfo(false);
    };

    const openProviderStore = async () => {
        if (openingRef.current) return;
        const key = roomKey;
        openingRef.current = true;
        setOpeningProvider(true);
        setProviderLinkError("");
        try {
            const profileId = providerId || await resolveProvider();
            if (activeRoomKey.current !== key || !navigation.isFocused()) return;
            if (!profileId) {
                setProviderLinkError("Phòng chat chưa có ID nhà cung cấp. Vui lòng thử lại.");
                return;
            }
            setShowInfo(false);
            navigation.navigate("UserProviderStore", { profileId });
        } catch (error) {
            if (activeRoomKey.current === key) {
                setProviderLinkError("Không thể mở cửa hàng. Vui lòng thử lại.");
            }
        } finally {
            openingRef.current = false;
            setOpeningProvider(false);
        }
    };

    // =====================================================
    // SYNC PARAMS
    // =====================================================

    useEffect(() => {
        setTargetStatus(
            roomInfo?.targetStatus ?? params.targetStatus ?? "",
        );

        setTargetLastActiveAt(
            roomInfo?.targetLastActiveAt ?? params.targetLastActiveAt ?? null,
        );
    }, [
        params.targetStatus,
        params.targetLastActiveAt, roomInfo?.targetStatus, roomInfo?.targetLastActiveAt,
    ]);

    // =====================================================
    // LOAD INITIAL
    // =====================================================

    const loadInitial = useCallback(async () => {
        if (!roomId || !userId) { setLoading(false); return; }
        if (requestRef.current) return;
        olderRef.current?.abort();
        olderRef.current = null;
        setLoadingMore(false);
        const controller = new AbortController();
        requestRef.current = controller;
        const initial = !loadedOnce.current;
        jumpRequest.current?.abort();
        ++jumpVersionRef.current;
        jumpingRef.current = false;
        jumpTargetRef.current = null;
        setSearchJumpId(null);
        nearBottom.current = true;
        setLoading(initial);
        setLoadError("");
        const events = new Map<number, ChatMessage>();
        receivedRef.current = events;
        try {
            const { data } = await getRoomMessagesPage(roomId, userId, null, MESSAGE_PAGE_SIZE, controller.signal);
            if (!alive.current || controller.signal.aborted) return;
            if (!Array.isArray(data?.messages)) throw new Error("Dữ liệu tin nhắn không hợp lệ.");
            const rows = data.messages as unknown as ChatMessage[];
            // Latest REST page and realtime events received during the request take priority.
            setMessages(() => {
                const next = mergeMessages(rows, [...events.values()].filter(m => !m.isDeleted || rows.some(row => Number(row.messageId) === Number(m.messageId))));
                return next;
            });
            loadedOnce.current = true;
            setHasMore(Boolean(data.hasMore && Number.isSafeInteger(Number(data.nextBeforeMessageId)) && Number(data.nextBeforeMessageId) > 0));
            setNextBeforeMessageId(data.nextBeforeMessageId ?? null);
            void notifyRead();
            if (initial || nearBottom.current) requestAnimationFrame(() => {
                if (alive.current && !jumpingRef.current) listRef.current?.scrollToEnd({ animated: false });
            });
        } catch {
            if (alive.current && !controller.signal.aborted) setLoadError("Không thể tải tin nhắn. Vui lòng thử lại.");
        } finally {
            if (requestRef.current === controller) {
                requestRef.current = null;
                if (alive.current) setLoading(false);
            }
        }
    }, [roomId, userId, notifyRead]);

    useFocusEffect(useCallback(() => {
        setActiveRoom(roomId);
        void loadInitial();
        const app = AppState.addEventListener("change", state => {
            if (state === "active" && navigation.isFocused()) {
                setActiveRoom(roomId);
                void loadInitial();
            } else setActiveRoom(null);
        });
        return () => {
            app.remove();
            setActiveRoom(null);
            requestRef.current?.abort();
            requestRef.current = null;
            olderRef.current?.abort();
            olderRef.current = null;
            searchRef.current?.abort();
            jumpRequest.current?.abort();
            ++jumpVersionRef.current;
            jumpingRef.current = false;
            jumpTargetRef.current = null;
            setSearchJumpId(null);
            setSearching(false);
            if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
            if (typingTimer.current) clearTimeout(typingTimer.current);
            typingSent.current = false;
            sendTyping(roomId, false);
        };
    }, [roomId, loadInitial, setActiveRoom, navigation, sendTyping]));

    useEffect(() => {
        if (focused && connected) void loadInitial();
    }, [focused, connected, loadInitial]);

    const loadOlder = async () => {
        if (jumpingRef.current || requestRef.current || olderRef.current || !hasMore || !nextBeforeMessageId) return;
        const controller = new AbortController();
        olderRef.current = controller;
        setLoadingMore(true);
        setLoadError("");
        const cursor = nextBeforeMessageId;
        try {
            const { data } = await getRoomMessagesPage(roomId, userId, cursor, MESSAGE_PAGE_SIZE, controller.signal);
            if (!alive.current || controller.signal.aborted) return;
            if (!Array.isArray(data?.messages)) throw new Error("Dữ liệu tin nhắn không hợp lệ.");
            setMessages(current => {
                const rows = mergeMessages(data.messages as unknown as ChatMessage[], current);
                const ids = new Set(rows.map(message => message.messageId));
                return mergeMessages(rows, [...receivedRef.current.values()].filter(message => message.isDeleted && ids.has(Number(message.messageId))));
            });
            const next = data.nextBeforeMessageId ?? null;
            setHasMore(Boolean(data.hasMore && next != null && Number(next) < Number(cursor)));
            setNextBeforeMessageId(next);
        } catch {
            if (alive.current && !controller.signal.aborted) setLoadError("Không thể tải tin nhắn cũ. Hãy thử lại.");
        } finally {
            if (olderRef.current === controller) {
                olderRef.current = null;
                if (alive.current) setLoadingMore(false);
            }
        }
    };

    // =====================================================
    // REALTIME MESSAGE
    // =====================================================

    useEffect(() => {
        if (!client?.connected || !connected || !focused || !roomId) return;
        const seen = new Set<string>();
        const messageSub = client.subscribe(`/topic/chat/rooms/${roomId}`, frame => {
            try {
                if (!alive.current) return;
                const event = JSON.parse(frame.body);
                const incoming = event?.message as ChatMessage;
                const id = Number(incoming?.messageId);
                if (!Number.isSafeInteger(id) || id <= 0 || (incoming.roomId != null && Number(incoming.roomId) !== roomId)) return;
                if (!["NEW_MESSAGE", "REVOKED_MESSAGE"].includes(event.eventType)) return;
                const key = `${event.eventType}:${id}`;
                if (seen.has(key)) return;
                seen.add(key);
                if (seen.size > 512) seen.delete(seen.values().next().value!);
                const next = { ...incoming, messageId: id, isDeleted: event.eventType === "REVOKED_MESSAGE" || incoming.isDeleted === true };
                receivedRef.current.set(id, next);
                if (receivedRef.current.size > 1024) receivedRef.current.delete(receivedRef.current.keys().next().value!);
                setMessages(current => {
                    if (event.eventType === "REVOKED_MESSAGE") {
                        return current.map(item => Number(item.messageId) === id ? { ...item, ...next } : Number(item.replyToMessageId) === id ? { ...item, replyToRevoked: true } : item);
                    }
                    return mergeMessages(current, [next]);
                });
                if (event.eventType === "REVOKED_MESSAGE") setReplyMessage(old => Number(old?.messageId) === id ? null : old);
                if (event.eventType === "NEW_MESSAGE" && Number(incoming.senderId) !== userId) void notifyRead();
                refreshUnread();
                if (event.eventType === "NEW_MESSAGE" && (nearBottom.current || Number(incoming.senderId) === userId)) {
                    requestAnimationFrame(() => {
                        if (alive.current && !jumpingRef.current) listRef.current?.scrollToEnd({ animated: true });
                    });
                }
            } catch { /* Ignore malformed events. */ }
        });
        const typingSub = client.subscribe(`/topic/chat/rooms/${roomId}/typing`, frame => {
            try {
                const event = JSON.parse(frame.body);
                if (Number(event.userId) === userId) return;
                if (typingExpiry.current) clearTimeout(typingExpiry.current);
                setTypingName(event.typing ? event.displayName || "Đối phương" : null);
                if (event.typing) typingExpiry.current = setTimeout(() => setTypingName(null), 2000);
            } catch {}
        });
        const readSub = client.subscribe(`/topic/chat/rooms/${roomId}/read`, frame => {
            try {
                const event = JSON.parse(frame.body);
                if (Number(event.userId) === userId || !Number.isFinite(Date.parse(event.readAt))) return;
                setLastReadByOtherAt(old => !old || Date.parse(event.readAt) > Date.parse(old) ? event.readAt : old);
            } catch {}
        });
        return () => {
            if (client.connected) {
                [messageSub, typingSub, readSub].forEach(sub => { try { sub.unsubscribe(); } catch {} });
            }
            if (typingExpiry.current) clearTimeout(typingExpiry.current);
            setTypingName(null);
        };
    }, [client, connected, focused, roomId, userId, notifyRead, refreshUnread]);

    // =====================================================
    // MODERATION + PRESENCE
    // =====================================================

    useEffect(() => {
        const moderationSub =
            DeviceEventEmitter.addListener(
                CHAT_MODERATION_EVENT,

                (
                    event,
                ) => {
                    if (!navigation.isFocused() || (event.roomId != null && Number(event.roomId) !== roomId)) return;
                    setModerationNotice({
                        type:
                            event.decision,

                        message:
                            event.decision ===
                            "BLOCKED"
                                ? "Tin nhắn vi phạm tiêu chuẩn cộng đồng."
                                : "Tin nhắn cần kiểm duyệt lại.",
                    });

                    if (
                        moderationTimer.current
                    ) {
                        clearTimeout(
                            moderationTimer.current,
                        );
                    }

                    moderationTimer.current =
                        setTimeout(
                            () =>
                                setModerationNotice(
                                    null,
                                ),
                            3500,
                        );
                },
            );

        const presenceSub =
            DeviceEventEmitter.addListener(
                CHAT_PRESENCE_EVENT,

                (
                    event,
                ) => {
                    if (
                        String(
                            event.userId,
                        ) !==
                        String(
                            roomInfo?.targetUserId ?? params.targetUserId,
                        )
                    ) {
                        return;
                    }

                    setTargetStatus(event.status || "");
                    setTargetLastActiveAt(event.lastActiveAt ?? null);
                    setPresenceNow(Date.now());
                },
            );

        return () => {
            moderationSub.remove();

            presenceSub.remove();

            if (
                moderationTimer.current
            ) {
                clearTimeout(
                    moderationTimer.current,
                );
            }
        };
    }, [
        params.targetUserId, roomInfo?.targetUserId, roomId, navigation,
    ]);

    // =====================================================
    // TYPING
    // =====================================================

    const handleChangeText = (value: string) => {
        if (closedRef.current || sendLock.current) return;
        setText(value);
        if (!typingSent.current && value.trim()) {
            typingSent.current = true;
            sendTyping(roomId, true, user?.fullName ?? "");
        }
        if (typingTimer.current) clearTimeout(typingTimer.current);
        typingTimer.current = setTimeout(() => {
            typingSent.current = false;
            sendTyping(roomId, false, user?.fullName ?? "");
        }, 1500);
    };

    // =====================================================
    // IMAGE PICKER
    // =====================================================

    const chooseImages =
        async () => {
            if (
                bookingChatClosed || sending
            ) {
                return;
            }

            const result =
                await ImagePicker.launchImageLibraryAsync(
                    {
                        mediaTypes:
                            ImagePicker.MediaTypeOptions
                                .Images,

                        allowsMultipleSelection:
                            true,

                        quality:
                            0.85,

                        selectionLimit:
                            6,
                    },
                );

            if (
                result.canceled || !alive.current || closedRef.current || sendLock.current
            ) {
                return;
            }

            const files =
                result.assets.map(
                    (
                        asset,
                        index,
                    ) => ({
                        uri:
                            asset.uri,

                        name:
                            asset.fileName ||
                            `chat-${Date.now()}-${index}.jpg`,

                        type:
                            asset.mimeType ||
                            "image/jpeg",
                    }),
                );

            setSelectedImages(
                (
                    current,
                ) =>
                    [
                        ...current,
                        ...files,
                    ].slice(
                        0,
                        6,
                    ),
            );
        };

    // =====================================================
    // SEND
    // =====================================================

    const handleSend = async () => {
        if (sendLock.current || bookingChatClosed || !roomId || !userId || !alive.current || !navigation.isFocused()) return;
        const content = text.trim();
        const files = [...selectedImages];
        const replyId = replyMessage?.messageId ?? null;
        if (!content && !files.length) return;
        if (content && !connected) {
            Alert.alert("Đang kết nối", "Hệ thống chat chưa sẵn sàng.");
            return;
        }
        sendLock.current = true;
        setSending(true);
        try {
            if (files.length) {
                const response = await uploadChatImages(roomId, userId, files, replyId);
                if (!alive.current) return;
                const message = response.data as unknown as ChatMessage;
                if (message?.messageId) {
                    receivedRef.current.set(Number(message.messageId), message);
                    setMessages(previous => mergeMessages(previous, [message]));
                }
                setSelectedImages([]);
                setReplyMessage(null);
                refreshUnread();
            }
            if (content && !closedRef.current && navigation.isFocused()) {
                const sent = sendTextMessage(roomId, content, files.length ? null : replyId);
                if (!sent) throw new Error("WebSocket chưa kết nối. Vui lòng thử lại.");
                setText("");
                setShowEmoji(false);
                setReplyMessage(null);
            }
            if (typingTimer.current) clearTimeout(typingTimer.current);
            typingSent.current = false;
            sendTyping(roomId, false, user?.fullName ?? "");
        } catch (error: any) {
            if (!alive.current) return;
            const message = typeof error?.response?.data?.message === "string" ? error.response.data.message : "Không thể gửi tin nhắn. Vui lòng thử lại.";
            setModerationNotice({ type: /vi phạm/i.test(message) ? "BLOCKED" : "REVIEW_REQUIRED", message });
            if (moderationTimer.current) clearTimeout(moderationTimer.current);
            moderationTimer.current = setTimeout(() => setModerationNotice(null), 4000);
        } finally {
            sendLock.current = false;
            if (alive.current) setSending(false);
        }
    };

    // =====================================================
    // MESSAGE MENU
    // =====================================================

    const handleMessageMenu = (
        message: ChatMessage,
        selectedImageUri?: string,
    ) => {
        if (
            message.isDeleted || sendLock.current
        ) {
            return;
        }

        const mine =
            Number(
                message.senderId,
            ) ===
            userId;

        const buttons:
            any[] = [
                {
                    text:
                        "Trả lời",

                    onPress:
                        () =>
                            setReplyMessage(
                                message,
                            ),
                },
            ];

        if (
            message.messageType ===
                "TEXT" &&
            message.content
        ) {
            buttons.push({
                text:
                    "Copy",

                onPress:
                    () =>
                        void Clipboard.setStringAsync(
                            message.content ||
                                "",
                        ),
            });
        }

        if (message.messageType === "IMAGE") {
            const firstImageUrl = message.attachments?.[0]?.fileUrl;
            const uri = selectedImageUri || (firstImageUrl ? getChatImageUrl(firstImageUrl) : null);
            if (uri) {
                buttons.push({
                    text: "Tải ảnh",
                    onPress: () => void downloadChatImage(uri),
                });
            }
        }

        if (
            mine
        ) {
            buttons.push({
                text:
                    "Thu hồi",

                style:
                    "destructive",

                onPress:
                    async () => {
                        try {
                            const response = await revokeMessage(message.messageId, userId);
                            if (alive.current) {
                                const updated = response.data as unknown as ChatMessage;
                                const next = { ...message, ...updated, isDeleted: true };
                                receivedRef.current.set(Number(message.messageId), next);
                                setMessages(current => current.map(item => Number(item.messageId) === Number(message.messageId) ? next : Number(item.replyToMessageId) === Number(message.messageId) ? { ...item, replyToRevoked: true } : item));
                                refreshUnread();
                            }
                        } catch (
                            error: any
                        ) {
                            Alert.alert(
                                "Không thể thu hồi",

                                error
                                    ?.response
                                    ?.data
                                    ?.message ??
                                    error?.message ??
                                    "Đã xảy ra lỗi",
                            );
                        }
                    },
            });
        }

        buttons.push({
            text:
                "Hủy",

            style:
                "cancel",
        });

        setImageActions(buttons);
    };

    // =====================================================
    // SEARCH
    // =====================================================

    const searchMessages =
        async () => {
            const keyword =
                searchKeyword.trim();

            if (
                !keyword
            ) {
                searchRef.current?.abort();
                setSearchDone(false);
                setSearchResults(
                    [],
                );

                return;
            }

            searchRef.current?.abort();
            jumpRequest.current?.abort();
            ++jumpVersionRef.current;
            const controller = new AbortController();
            searchRef.current = controller;
            try {
                setSearching(true);
                setResultIndex(-1);
                setMatchedKeyword(keyword);

                const response =
                    await searchRoomMessages(
                        roomId,
                        userId,
                        keyword,
                        controller.signal,
                    );
                if (!alive.current || controller.signal.aborted) return;

                const results = Array.isArray(response.data)
                    ? response.data as unknown as ChatMessage[]
                    : [];
                setSearchDone(true);
                setSearchResults(results);
                if (results.length > 0) Keyboard.dismiss();
            } catch (
                error
            ) {
                if (!controller.signal.aborted && alive.current) Alert.alert("Lỗi", "Không thể tìm kiếm tin nhắn.");
            } finally {
                if (searchRef.current === controller) { searchRef.current = null; setSearching(false); }
            }
        };

    // =====================================================
    // OPEN SEARCH RESULT
    // =====================================================

    const openSearchResult = async (messageId: number) => {
        if (requestRef.current) {
            Alert.alert("Thông báo", "Đang tải cuộc trò chuyện. Vui lòng thử lại.");
            return;
        }
        jumpRequest.current?.abort();
        olderRef.current?.abort();
        olderRef.current = null;
        setLoadingMore(false);
        const controller = new AbortController();
        jumpRequest.current = controller;
        const version = ++jumpVersionRef.current;
        jumpingRef.current = true;
        jumpTargetRef.current = null;
        if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
        if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
        setHighlightMessageId(null);
        setSearchJumpId(null);
        let found = latestMessagesRef.current.some(item => Number(item.messageId) === Number(messageId));
        let cursor = nextBeforeMessageId;
        let more = hasMore;
        let pages = 0;
        try {
            while (!found && more && cursor && pages < 10) {
                const response = await getRoomMessagesPage(roomId, userId, cursor, MESSAGE_PAGE_SIZE, controller.signal);
                if (!alive.current || controller.signal.aborted || version !== jumpVersionRef.current) return;
                const data = response.data;
                if (!Array.isArray(data?.messages)) throw new Error("Dữ liệu tin nhắn không hợp lệ.");
                const older = data.messages as unknown as ChatMessage[];
                setMessages(current => mergeMessages(mergeMessages(older, current), [...receivedRef.current.values()].filter(m => m.isDeleted && older.some(row => Number(row.messageId) === Number(m.messageId)))));
                found = older.some(item => Number(item.messageId) === Number(messageId));
                const next = data?.nextBeforeMessageId ?? null;
                more = Boolean(data?.hasMore) && next != null && Number(next) < Number(cursor);
                cursor = next;
                setHasMore(more);
                setNextBeforeMessageId(cursor);
                pages++;
            }
            if (!alive.current || controller.signal.aborted || version !== jumpVersionRef.current) return;
            if (!found) {
                jumpingRef.current = false;
                Alert.alert("Thông báo", "Chưa tìm thấy tin nhắn trong lịch sử đã tải. Vui lòng thử lại.");
                return;
            }
            setSearchJumpId(Number(messageId));
        } catch (error) {
            if (!alive.current || controller.signal.aborted || version !== jumpVersionRef.current) return;
            jumpingRef.current = false;
            Alert.alert("Lỗi", "Không thể mở kết quả tìm kiếm.");
        }
    };

    // =====================================================
    // TIME SECTION
    // =====================================================

    const shouldShowTimeSection = (
        current: ChatMessage,
        previous?: ChatMessage,
    ) => {
        if (
            !previous
        ) {
            return true;
        }

        const diff =
            (
                new Date(
                    current.createdAt,
                ).getTime() -
                new Date(
                    previous.createdAt,
                ).getTime()
            ) /
            60000;

        return (
            !isSameDay(
                current.createdAt,
                previous.createdAt,
            ) ||
            diff >=
                15
        );
    };

    // =====================================================
    // UI
    // =====================================================

    return (
        <SafeAreaView
            edges={[
                "top",
                "bottom",
            ]}
            className="flex-1 bg-white"
        >
            <KeyboardAvoidingView
                behavior={
                    Platform.OS ===
                    "ios"
                        ? "padding"
                        : undefined
                }
                className="flex-1"
            >
                {/* ================================================= */}
                {/* HEADER */}
                {/* ================================================= */}

                <View className="border-b border-[#E2E8F0] bg-white">
                    <View className="h-[66px] flex-row items-center px-3">
                        <Pressable
                            onPress={() =>
                                navigation.goBack()
                            }
                            className="mr-2 h-11 w-11 items-center justify-center rounded-full active:bg-[#F1F5F9]"
                        >
                            <ArrowLeft
                                size={
                                    24
                                }
                                color="#2F416D"
                            />
                        </Pressable>

                        <View className="relative">
                            <ChatAvatar
                                src={
                                    displayAvatar
                                }
                                name={
                                    displayName
                                }
                                roomType={roomType}
                                providerType={providerType}
                                size="lg"
                            />

                        </View>

                        <View className="ml-3 flex-1">
                            <Text
                                numberOfLines={
                                    1
                                }
                                className="text-[15px] font-semibold text-[#172033]"
                            >
                                {
                                    displayName
                                }
                            </Text>

                            {roomType === "BOOKING_STAFF_CUSTOMER" ? (
                                <View className="mt-0.5">
                                    <Text numberOfLines={1} className="text-[10px] text-[#64748B]">
                                        Nhân viên: {targetName || "Nhân viên"}
                                    </Text>
                                    {!!serviceName && (
                                        <Text numberOfLines={1} className="text-[10px] text-[#64748B]">
                                            {serviceName}{packageName ? ` - ${packageName}` : ""}
                                        </Text>
                                    )}
                                </View>
                            ) : presenceLabel ? (
                                <View className="mt-0.5 flex-row items-center gap-1.5">
                                    {isTargetOnline && <View className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" />}
                                    <Text numberOfLines={1} className={`shrink text-[11px] ${isTargetOnline ? "text-emerald-600" : "text-[#64748B]"}`}>
                                        {presenceLabel}
                                    </Text>
                                </View>
                            ) : null}
                        </View>

                        <Pressable
                            onPress={() => {
                                if (showSearch) clearSearch();
                                else setShowSearch(true);
                            }}
                            className="h-10 w-10 items-center justify-center rounded-full active:bg-[#F1F5F9]"
                        >
                            <Search
                                size={
                                    20
                                }
                                color="#587C8D"
                            />
                        </Pressable>

                        <Pressable
                            accessibilityLabel="Mở thông tin cuộc trò chuyện"
                            onPress={() =>
                                setShowInfo(
                                    true,
                                )
                            }
                            className="h-10 w-10 items-center justify-center rounded-full active:bg-[#F1F5F9]"
                        >
                            <ChevronLeft
                                size={
                                    20
                                }
                                color="#587C8D"
                            />
                        </Pressable>
                    </View>
                </View>

                {/* ================================================= */}
                {/* CLOSED NOTICE */}
                {/* ================================================= */}

                {bookingChatClosed && (
                    <View className="border-b border-amber-200 bg-amber-50 px-4 py-2.5">
                        <Text className="text-center text-[10px] font-medium text-amber-700">
                            Đơn dịch vụ đã kết thúc · Chỉ có thể xem lại tin nhắn
                        </Text>
                    </View>
                )}

                {/* ================================================= */}
                {/* SEARCH */}
                {/* ================================================= */}

                {showSearch && (
                    <View className="border-b border-[#E2E8F0] bg-white px-3 py-3">
                        <View className="flex-row items-center">
                            <View className="mr-2 flex-1 flex-row items-center rounded-xl bg-[#F5F7FA] px-3">
                                <Search
                                    size={
                                        16
                                    }
                                    color="#64748B"
                                />

                                <TextInput
                                    value={
                                        searchKeyword
                                    }
                                    onChangeText={
                                        value => {
                                            searchRef.current?.abort();
                                            jumpRequest.current?.abort();
                                            ++jumpVersionRef.current;
                                            jumpingRef.current = false;
                                            jumpTargetRef.current = null;
                                            if (jumpTimerRef.current) clearTimeout(jumpTimerRef.current);
                                            if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
                                            setSearchJumpId(null);
                                            setHighlightMessageId(null);
                                            setSearching(false);
                                            setSearchDone(false);
                                            setSearchResults([]);
                                            setResultIndex(-1);
                                            setSearchKeyword(value);
                                        }
                                    }
                                    onSubmitEditing={() =>
                                        void searchMessages()
                                    }
                                    placeholder="Tìm trong cuộc trò chuyện..."
                                    placeholderTextColor="#94A3B8"
                                    className="ml-2 h-10 flex-1 text-[12px] text-[#172033]"
                                />
                            </View>

                            <Pressable
                                onPress={() =>
                                    void searchMessages()
                                }
                                className="rounded-xl bg-[#587C8D] px-3 py-2.5"
                            >
                                <Text className="text-[11px] font-semibold text-white">
                                    Tìm
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={() => {
                                    clearSearch();
                                }}
                                className="ml-1 h-9 w-9 items-center justify-center"
                            >
                                <X
                                    size={
                                        18
                                    }
                                    color="#64748B"
                                />
                            </Pressable>
                        </View>

                        {searchResults.length > 0 && (
                            <View className="mt-2 flex-row items-center gap-2">
                                <Text className="flex-1 text-[11px] font-medium text-[#587C8D]">{resultIndex < 0 ? `${searchResults.length} kết quả` : `${resultIndex + 1} / ${searchResults.length}`}</Text>
                                <Pressable accessibilityLabel="Kết quả trước" disabled={resultIndex <= 0 || searching} onPress={() => selectResult(resultIndex - 1)} className="p-2" style={{ opacity: resultIndex <= 0 ? 0.3 : 1 }}><ChevronLeft size={20} color="#587C8D" /></Pressable>
                                <Pressable accessibilityLabel="Kết quả tiếp theo" disabled={resultIndex >= searchResults.length - 1 || searching} onPress={() => selectResult(resultIndex + 1)} className="p-2" style={{ opacity: resultIndex >= searchResults.length - 1 ? 0.3 : 1 }}><ChevronRight size={20} color="#587C8D" /></Pressable>
                            </View>
                        )}
                        {searchDone && !searching && searchResults.length === 0 && <Text className="mt-2 text-[11px] text-[#64748B]">Không có kết quả phù hợp.</Text>}
                        {searching ? (
                            <ActivityIndicator className="mt-3" />
                        ) : null}
                    </View>
                )}

                {/* ================================================= */}
                {/* MESSAGES */}
                {/* ================================================= */}

                <View className="flex-1 bg-[#F6F8FB]">
                    {!!loadError && <Pressable onPress={() => { if (loadError.includes("cũ")) void loadOlder(); else void loadInitial(); }} className="bg-red-50 px-3 py-2"><Text className="text-xs text-red-600">{loadError} · Thử lại</Text></Pressable>}
                    {loading ? (
                        <View className="flex-1 items-center justify-center">
                            <ActivityIndicator
                                size="large"
                                color="#2F416D"
                            />

                            <Text className="mt-3 text-[11px] text-[#64748B]">
                                Đang tải cuộc trò chuyện...
                            </Text>
                        </View>
                    ) : (
                        <FlatList
                            ref={
                                listRef
                            }
                            data={
                                messages
                            }
                            keyExtractor={(
                                item,
                            ) =>
                                String(
                                    item.messageId,
                                )
                            }
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={
                                false
                            }
                            maintainVisibleContentPosition={{ minIndexForVisible: 1 }}
                            onContentSizeChange={() => {
                                if (nearBottom.current && !jumpingRef.current && !loadingMore) listRef.current?.scrollToEnd({ animated: false });
                            }}
                            scrollEventThrottle={32}
                            onScroll={event => {
                                const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
                                nearBottom.current = contentSize.height - contentOffset.y - layoutMeasurement.height < 120;
                                if (contentOffset.y <= 80 && !nearBottom.current) void loadOlder();
                            }}
                            onScrollToIndexFailed={onSearchScrollFailed}
                            onViewableItemsChanged={onSearchViewableRef.current}
                            viewabilityConfig={searchViewabilityConfig}
                            extraData={`${highlightMessageId}:${resultIndex}:${matchedKeyword}:${showSearch}`}
                            contentContainerStyle={{
                                paddingHorizontal:
                                    14,

                                paddingTop:
                                    12,

                                paddingBottom:
                                    16,

                                flexGrow:
                                    messages.length
                                        ? undefined
                                        : 1,
                            }}
                            ListHeaderComponent={
                                hasMore ? (
                                    <Pressable
                                        disabled={
                                            loadingMore
                                        }
                                        onPress={() =>
                                            void loadOlder()
                                        }
                                        className="mb-3 items-center"
                                    >
                                        <View className="rounded-full bg-white px-4 py-2">
                                            {loadingMore ? (
                                                <ActivityIndicator
                                                    size="small"
                                                    color="#587C8D"
                                                />
                                            ) : (
                                                <Text className="text-[10px] font-medium text-[#587C8D]">
                                                    Xem tin nhắn cũ hơn
                                                </Text>
                                            )}
                                        </View>
                                    </Pressable>
                                ) : null
                            }
                            ListEmptyComponent={
                                <View className="flex-1 items-center justify-center px-8">
                                    <ChatAvatar
                                        src={
                                            displayAvatar
                                        }
                                        name={
                                            displayName
                                        }
                                        roomType={
                                            params.roomType
                                        }
                                        providerType={
                                            params.providerType
                                        }
                                        size="xl"
                                    />

                                    <Text className="mt-3 text-[14px] font-semibold text-[#172033]">
                                        {
                                            displayName
                                        }
                                    </Text>

                                    <Text className="mt-1.5 text-center text-[11px] leading-5 text-[#64748B]">
                                        Chưa có tin nhắn. Hãy bắt đầu cuộc trò chuyện.
                                    </Text>
                                </View>
                            }
                            renderItem={({
                                item,
                                index,
                            }) => {
                                const mine =
                                    Number(
                                        item.senderId,
                                    ) ===
                                    userId;

                                const revoked =
                                    Boolean(
                                        item.isDeleted || (item as ChatMessage & { deleted?: boolean }).deleted,
                                    );

                                const previous =
                                    messages[
                                        index - 1
                                    ];

                                const showSection =
                                    shouldShowTimeSection(
                                        item,
                                        previous,
                                    );

                                const isLast =
                                    index ===
                                    messages.length -
                                        1;

                                const showSeen =
                                    mine &&
                                    isLast &&
                                    lastReadByOtherAt &&
                                    new Date(
                                        lastReadByOtherAt,
                                    ).getTime() >=
                                        new Date(
                                            item.createdAt,
                                        ).getTime() &&
                                    !revoked;

                                return (
                                    <View className="mb-1">
                                        {showSection && (
                                            <View className="my-2 items-center">
                                                <Text className="rounded-full bg-[#E2E8F0] px-3 py-1 text-[9px] font-medium text-[#64748B]">
                                                    {formatTimeSection(
                                                        item.createdAt,
                                                    )}
                                                </Text>
                                            </View>
                                        )}

                                        <View
                                            style={highlightMessageId === Number(item.messageId) ? { backgroundColor: "#FEF3C7", borderRadius: 12 } : undefined}
                                            className={`mb-1 flex-row items-end ${
                                                mine
                                                    ? "justify-end"
                                                    : "justify-start"
                                            }`}
                                        >
                                            {!mine && (
                                                <View className="mb-1 mr-2">
                                                    <ChatAvatar
                                                        src={
                                                            item.senderAvatar
                                                        }
                                                        name={
                                                            item.senderName
                                                        }
                                                        size="sm"
                                                    />
                                                </View>
                                            )}

                                            <Pressable
                                                delayLongPress={
                                                    350
                                                }
                                                onLongPress={() =>
                                                    handleMessageMenu(
                                                        item,
                                                    )
                                                }
                                                className={`max-w-[78%] overflow-hidden ${
                                                    mine
                                                        ? "rounded-[18px] rounded-br-[5px] bg-[#587C8D]"
                                                        : "rounded-[18px] rounded-bl-[5px] border border-[#E2E8F0] bg-white"
                                                }`}
                                            >
                                                <View className="px-3.5 py-2.5">
                                                    {!!item.replyToMessageId &&
                                                        !revoked && (
                                                            <Pressable
                                                                accessibilityRole="button"
                                                                accessibilityLabel="Xem tin nhắn gốc"
                                                                onPress={() => void openSearchResult(Number(item.replyToMessageId))}
                                                                className={`mb-2 rounded-xl border-l-[3px] px-2.5 py-2 ${
                                                                    mine
                                                                        ? "border-[#CBD9E6] bg-white/10"
                                                                        : "border-[#587C8D] bg-[#F8FAFC]"
                                                                }`}
                                                            >
                                                                <Text
                                                                    numberOfLines={
                                                                        1
                                                                    }
                                                                    className={`text-[9px] font-semibold ${
                                                                        mine
                                                                            ? "text-[#CBD9E6]"
                                                                            : "text-[#587C8D]"
                                                                    }`}
                                                                >
                                                                    {item.replyToSenderName ||
                                                                        "Tin nhắn"}
                                                                </Text>

                                                                <Text
                                                                    numberOfLines={
                                                                        1
                                                                    }
                                                                    className={`mt-0.5 text-[10px] ${
                                                                        mine
                                                                            ? "text-white/70"
                                                                            : "text-[#64748B]"
                                                                    }`}
                                                                >
                                                                    {item.replyToRevoked
                                                                        ? "Tin nhắn đã được thu hồi"
                                                                        : item.replyToType ===
                                                                                "IMAGE"
                                                                            ? "Hình ảnh"
                                                                            : item.replyToContent ||
                                                                                "Tin nhắn"}
                                                                </Text>
                                                            </Pressable>
                                                        )}

                                                    {revoked ? (
                                                        <View className="flex-row items-center">
                                                            <AlertCircle
                                                                size={
                                                                    13
                                                                }
                                                                color={
                                                                    mine
                                                                        ? "#DDE7EF"
                                                                        : "#94A3B8"
                                                                }
                                                            />

                                                            <Text
                                                                className={`ml-1.5 text-[12px] italic ${
                                                                    mine
                                                                        ? "text-white/65"
                                                                        : "text-[#94A3B8]"
                                                                }`}
                                                            >
                                                                Tin nhắn đã được thu hồi
                                                            </Text>
                                                        </View>
                                                    ) : item.messageType ===
                                                        "IMAGE" ? (
                                                        <View
                                                            className={
                                                                item.attachments &&
                                                                item.attachments
                                                                    .length >
                                                                    1
                                                                    ? "flex-row flex-wrap gap-1"
                                                                    : ""
                                                            }
                                                        >
                                                            {item.attachments?.map(
                                                                (
                                                                    attachment, index,
                                                                ) => {
                                                                    const uri =
                                                                        getChatImageUrl(
                                                                            attachment.fileUrl,
                                                                        );

                                                                    return uri ? (
                                                                        <View key={`${item.messageId}-${attachment.attachmentId ?? index}`} className="relative">
                                                                        <Pressable
                                                                            accessibilityRole="button"
                                                                            accessibilityLabel="Xem ảnh tin nhắn"
                                                                            onPress={() => setChatViewerKey(`${item.messageId}-${attachment.attachmentId ?? index}`)}
                                                                            delayLongPress={350}
                                                                            onLongPress={() => handleMessageMenu(item, uri)}
                                                                        >
                                                                            <Image
                                                                            source={{
                                                                                uri,
                                                                            }}
                                                                            resizeMode="cover"
                                                                            className={
                                                                                item.attachments &&
                                                                                item
                                                                                    .attachments
                                                                                    .length >
                                                                                    1
                                                                                    ? "h-28 w-28 rounded-xl"
                                                                                    : "h-56 w-56 rounded-xl"
                                                                            }
                                                                            />
                                                                        </Pressable>
                                                                        </View>
                                                                    ) : null;
                                                                },
                                                            )}
                                                        </View>
                                                    ) : (
                                                        <Text
                                                            selectable
                                                            className={`text-[13px] leading-[19px] ${
                                                                mine
                                                                    ? "text-white"
                                                                    : "text-[#172033]"
                                                            }`}
                                                        >
                                                            {
                                                                showSearch && resultIndex >= 0 && Number(searchResults[resultIndex]?.messageId) === Number(item.messageId) ? highlightKeyword(item.content, matchedKeyword) : item.content
                                                            }
                                                        </Text>
                                                    )}

                                                    <View className="mt-1.5 flex-row items-center justify-end">
                                                        <Text
                                                            className={`text-[8px] ${
                                                                mine
                                                                    ? "text-white/55"
                                                                    : "text-[#94A3B8]"
                                                            }`}
                                                        >
                                                            {formatMessageTime(
                                                                item.createdAt,
                                                            )}
                                                        </Text>

                                                        {mine && (
                                                            <CheckCheck
                                                                size={
                                                                    11
                                                                }
                                                                color={
                                                                    showSeen
                                                                        ? "#D9F99D"
                                                                        : "#CBD9E6"
                                                                }
                                                                style={{
                                                                    marginLeft:
                                                                        4,
                                                                }}
                                                            />
                                                        )}
                                                    </View>
                                                </View>
                                            </Pressable>
                                        </View>

                                        {item.moderationStatus ===
                                            "FLAGGED" &&
                                            !revoked && (
                                                <View
                                                    className={`mt-0.5 flex-row items-center ${
                                                        mine
                                                            ? "justify-end"
                                                            : "ml-10 justify-start"
                                                    }`}
                                                >
                                                    <TriangleAlert
                                                        size={
                                                            12
                                                        }
                                                        color="#D97706"
                                                    />

                                                    <Text className="ml-1 text-[9px] font-medium text-amber-600">
                                                        Tin nhắn có thể vi phạm tiêu chuẩn cộng đồng
                                                    </Text>
                                                </View>
                                            )}

                                        {showSeen && (
                                            <Text className="mr-1 mt-0.5 text-right text-[9px] text-[#64748B]">
                                                Đã xem
                                            </Text>
                                        )}
                                    </View>
                                );
                            }}
                        />
                    )}
                </View>

                {/* ================================================= */}
                {/* IMAGE PREVIEW */}
                {/* ================================================= */}

                {selectedImages.length >
                    0 && (
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={
                            false
                        }
                        className="max-h-24 border-t border-[#E2E8F0] bg-white px-3 py-2"
                    >
                        {selectedImages.map(
                            (
                                file,
                                index,
                            ) => (
                                <View
                                    key={`${file.uri}-${index}`}
                                    className="mr-2"
                                >
                                    <Image
                                        source={{
                                            uri:
                                                file.uri,
                                        }}
                                        className="h-16 w-16 rounded-xl"
                                    />

                                    <Pressable
                                        onPress={() =>
                                            setSelectedImages(
                                                (
                                                    items,
                                                ) =>
                                                    items.filter(
                                                        (
                                                            _,
                                                            currentIndex,
                                                        ) =>
                                                            currentIndex !==
                                                            index,
                                                    ),
                                            )
                                        }
                                        className="absolute -right-1 -top-1 h-5 w-5 items-center justify-center rounded-full bg-[#2F416D]"
                                    >
                                        <X
                                            size={
                                                11
                                            }
                                            color="#FFFFFF"
                                        />
                                    </Pressable>
                                </View>
                            ),
                        )}
                    </ScrollView>
                )}

                {/* ================================================= */}
                {/* REPLY */}
                {/* ================================================= */}

                {replyMessage && (
                    <View className="flex-row items-center border-t border-[#E2E8F0] bg-white px-4 py-2.5">
                        <View className="h-9 w-1 rounded-full bg-[#587C8D]" />

                        <CornerUpLeft
                            size={
                                15
                            }
                            color="#587C8D"
                            style={{
                                marginLeft:
                                    10,
                            }}
                        />

                        <View className="ml-2 flex-1">
                            <Text className="text-[10px] font-semibold text-[#2F416D]">
                                Trả lời{" "}
                                {replyMessage.senderName ??
                                    "tin nhắn"}
                            </Text>

                            <Text
                                numberOfLines={
                                    1
                                }
                                className="mt-0.5 text-[10px] text-[#64748B]"
                            >
                                {replyMessage.messageType ===
                                "IMAGE"
                                    ? "[Hình ảnh]"
                                    : replyMessage.content}
                            </Text>
                        </View>

                        <Pressable
                            onPress={() =>
                                setReplyMessage(
                                    null,
                                )
                            }
                            className="h-8 w-8 items-center justify-center"
                        >
                            <X
                                size={
                                    16
                                }
                                color="#64748B"
                            />
                        </Pressable>
                    </View>
                )}

                {/* ================================================= */}
                {/* MODERATION NOTICE */}
                {/* ================================================= */}

                {moderationNotice && (
                    <View
                        className={`mx-3 mb-2 rounded-xl border px-3 py-2 ${
                            moderationNotice.type ===
                            "BLOCKED"
                                ? "border-red-200 bg-red-50"
                                : "border-amber-200 bg-amber-50"
                        }`}
                    >
                        <Text
                            className={`text-[10px] font-semibold ${
                                moderationNotice.type ===
                                "BLOCKED"
                                    ? "text-red-600"
                                    : "text-amber-700"
                            }`}
                        >
                            {
                                moderationNotice.message
                            }
                        </Text>
                    </View>
                )}

                {/* ================================================= */}
                {/* INPUT */}
                {/* ================================================= */}

                {!!typingName && !bookingChatClosed && (
                    <View className="bg-white px-4 py-1.5">
                        <Text className="text-[11px] italic text-[#64748B]">{typingName} đang nhập...</Text>
                    </View>
                )}
                <View className="border-t border-[#E2E8F0] bg-white px-3 pb-2.5 pt-2">
                    {showEmoji && !bookingChatClosed && !sending && (
                        <ScrollView className="mb-2 max-h-36 rounded-lg bg-[#F1F5F9] p-2" keyboardShouldPersistTaps="always">
                            <View className="flex-row flex-wrap">
                                {["😀", "😃", "😄", "😁", "😂", "🤣", "😊", "🙂", "😉", "😍", "🥰", "😘", "😅", "😎", "🤔", "😮", "😢", "😭", "😡", "🙏", "👍", "👎", "👏", "🙌", "🤝", "💪", "❤️", "💙", "🎉", "✨", "✅", "👌", "💯", "🙋", "🌷", "⭐"].map(emoji => (
                                    <Pressable key={emoji} onPress={() => { if (text.length + emoji.length <= 2000) handleChangeText(text + emoji); }} className="h-10 w-10 items-center justify-center">
                                        <Text className="text-[23px]">{emoji}</Text>
                                    </Pressable>
                                ))}
                            </View>
                        </ScrollView>
                    )}
                    <View className="flex-row items-end">
                        <Pressable
                            disabled={
                                bookingChatClosed || sending
                            }
                            onPress={() =>
                                void chooseImages()
                            }
                            className="mr-1 h-11 w-11 items-center justify-center rounded-full active:bg-[#F1F5F9]"
                        >
                            <ImageIcon
                                size={
                                    20
                                }
                                color={
                                    bookingChatClosed
                                        ? "#CBD5E1"
                                        : "#587C8D"
                                }
                            />
                        </Pressable>

                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Chọn biểu tượng cảm xúc"
                            disabled={bookingChatClosed || sending}
                            onPress={() => { Keyboard.dismiss(); setShowEmoji(value => !value); }}
                            className="h-10 w-8 items-center justify-center"
                        >
                            <Smile size={20} color={bookingChatClosed || sending ? "#CBD5E1" : "#587C8D"} />
                        </Pressable>
                        <View
                            className={`mr-2 flex-1 flex-row items-end rounded-[22px] border px-3 ${
                                connected
                                    ? "border-[#E2E8F0] bg-[#F8FAFC]"
                                    : "border-amber-200 bg-amber-50"
                            }`}
                        >
                            <TextInput
                                value={
                                    text
                                }
                                onChangeText={
                                    handleChangeText
                                }
                                editable={
                                    !bookingChatClosed && !sending
                                }
                                onFocus={() => setShowEmoji(false)}
                                multiline
                                maxLength={
                                    2000
                                }
                                placeholder={
                                    bookingChatClosed
                                        ? "Phòng chat đã đóng"
                                        : connected
                                            ? "Nhập tin nhắn..."
                                            : "Đang kết nối..."
                                }
                                placeholderTextColor="#94A3B8"
                                textAlignVertical="center"
                                className="max-h-[110px] min-h-[43px] flex-1 py-2.5 text-[13px] leading-5 text-[#172033]"
                            />
                        </View>

                        <Pressable
                            disabled={
                                (!text.trim() &&
                                    selectedImages.length ===
                                        0) ||
                                bookingChatClosed || sending ||
                                (!!text.trim() && !connected)
                            }
                            onPress={() =>
                                void handleSend()
                            }
                            className={`h-11 w-11 items-center justify-center rounded-full ${
                                (text.trim() ||
                                    selectedImages.length >
                                        0) &&
                                (connected || !text.trim()) &&
                                !bookingChatClosed && !sending
                                    ? "bg-[#2F416D]"
                                    : "bg-[#CBD5E1]"
                            }`}
                        >
                            {sending ? <ActivityIndicator size="small" color="white" /> : <Send
                                size={
                                    18
                                }
                                color="#FFFFFF"
                            />}
                        </Pressable>
                    </View>
                </View>
            </KeyboardAvoidingView>

            {/* ================================================= */}
            {/* XEM ẢNH TRỰC TIẾP TRONG KHUNG CHAT */}
            <Modal
                visible={Boolean(chatViewerPhoto)}
                animationType="fade"
                presentationStyle="fullScreen"
                statusBarTranslucent={false}
                onRequestClose={() => setChatViewerKey(null)}
            >
                <SafeAreaProvider style={{ flex: 1 }}>
                <SafeAreaView edges={["top", "bottom", "left", "right"]} style={{ flex: 1, backgroundColor: "#000000" }}>
                    {chatViewerPhoto && (
                        <View className="flex-1 bg-black">
                            <View className="h-14 shrink-0 flex-row items-center justify-between px-4">
                                <Text className="text-sm font-semibold text-white">{chatViewerIndex + 1} / {chatPhotos.length}</Text>
                                <View className="flex-row items-center gap-2">
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel="Tải ảnh về điện thoại"
                                        disabled={downloadingUri !== null}
                                        onPress={() => void downloadChatImage(chatViewerPhoto.uri!)}
                                        className="h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20"
                                    >
                                        {downloadingUri === chatViewerPhoto.uri ? (
                                            <ActivityIndicator size="small" color="#FFFFFF" />
                                        ) : (
                                            <Download size={22} color="#FFFFFF" />
                                        )}
                                    </Pressable>
                                <Pressable accessibilityLabel="Đóng ảnh" onPress={() => setChatViewerKey(null)} accessibilityRole="button" hitSlop={6} className="h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                                    <X size={24} color="#FFFFFF" />
                                </Pressable>
                                </View>
                            </View>
                            <SwipeDismissImage
                                key={chatViewerKey ?? undefined}
                                uri={chatViewerPhoto.uri!}
                                onClose={() => setChatViewerKey(null)}
                            />
                            <View className="flex-row items-center justify-between px-4 py-4">
                                <Pressable disabled={chatViewerIndex <= 0} onPress={() => setChatViewerKey(chatPhotos[chatViewerIndex - 1].key)} className="p-2">
                                    <ChevronLeft size={28} color={chatViewerIndex <= 0 ? "#64748B" : "#FFFFFF"} />
                                </Pressable>
                                <View className="flex-1 items-center">
                                    <Text className="text-sm font-semibold text-white">{chatViewerPhoto.sender}</Text>
                                    <Text className="text-xs text-white/70">{formatTimeSection(chatViewerPhoto.createdAt)}</Text>
                                </View>
                                <Pressable disabled={chatViewerIndex >= chatPhotos.length - 1} onPress={() => setChatViewerKey(chatPhotos[chatViewerIndex + 1].key)} className="p-2">
                                    <ChevronRight size={28} color={chatViewerIndex >= chatPhotos.length - 1 ? "#64748B" : "#FFFFFF"} />
                                </Pressable>
                            </View>
                        </View>
                    )}
                </SafeAreaView>
                </SafeAreaProvider>
            </Modal>

            {/* PROVIDER INFO / SHARED IMAGES */}
            <Modal
                visible={showInfo}
                animationType="slide"
                presentationStyle="fullScreen"
                statusBarTranslucent={false}
                onRequestClose={closeProviderInfo}
            >
                <SafeAreaProvider style={{ flex: 1 }}>
                <SafeAreaView edges={["top", "bottom", "left", "right"]} style={{ flex: 1, backgroundColor: viewerPhoto ? "#000000" : "#FFFFFF" }}>
                    {viewerPhoto ? (
                        <View className="flex-1 bg-black">
                            <View className="h-14 shrink-0 flex-row items-center justify-between px-4">
                                <Text className="text-sm font-semibold text-white">{viewerIndex + 1} / {galleryPhotos.length}</Text>
                                <View className="flex-row items-center gap-2">
                                    <Pressable
                                        accessibilityRole="button"
                                        accessibilityLabel="Tải ảnh về điện thoại"
                                        disabled={downloadingUri !== null}
                                        onPress={() => void downloadChatImage(viewerPhoto.uri!)}
                                        className="h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20"
                                    >
                                        {downloadingUri === viewerPhoto.uri ? (
                                            <ActivityIndicator size="small" color="#FFFFFF" />
                                        ) : (
                                            <Download size={22} color="#FFFFFF" />
                                        )}
                                    </Pressable>
                                <Pressable accessibilityLabel="Đóng ảnh" onPress={() => setViewerKey(null)} accessibilityRole="button" hitSlop={6} className="h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20">
                                    <X size={24} color="#FFFFFF" />
                                </Pressable>
                                </View>
                            </View>
                            <SwipeDismissImage
                                key={viewerKey ?? undefined}
                                uri={viewerPhoto.uri!}
                                onClose={() => setViewerKey(null)}
                            />
                            <View className="flex-row items-center justify-between px-4 py-4">
                                <Pressable disabled={viewerIndex <= 0} onPress={() => setViewerKey(galleryPhotos[viewerIndex - 1].key)} className="p-2">
                                    <ChevronLeft size={28} color={viewerIndex <= 0 ? "#64748B" : "#FFFFFF"} />
                                </Pressable>
                                <View className="flex-1 items-center">
                                    <Text className="text-sm font-semibold text-white">{viewerPhoto.sender}</Text>
                                    <Text className="text-xs text-white/70">{formatTimeSection(viewerPhoto.createdAt)}</Text>
                                    <Pressable onPress={() => { setViewerKey(null); setGalleryOpen(false); setShowInfo(false); void openSearchResult(viewerPhoto.messageId); }}>
                                        <Text className="mt-2 text-xs text-white underline">Xem tin nhắn gốc</Text>
                                    </Pressable>
                                </View>
                                <Pressable disabled={viewerIndex >= galleryPhotos.length - 1} onPress={() => setViewerKey(galleryPhotos[viewerIndex + 1].key)} className="p-2">
                                    <ChevronRight size={28} color={viewerIndex >= galleryPhotos.length - 1 ? "#64748B" : "#FFFFFF"} />
                                </Pressable>
                            </View>
                        </View>
                    ) : (
                        <>
                            <View className="h-14 flex-row items-center border-b border-[#E2E8F0] px-4">
                                {galleryOpen && <Pressable accessibilityLabel="Quay lại" onPress={() => setGalleryOpen(false)} className="mr-2 p-2"><ArrowLeft size={22} color="#587C8D" /></Pressable>}
                                <Text className="flex-1 text-[16px] font-semibold text-[#2F416D]">{galleryOpen ? "Hình ảnh đã chia sẻ" : "Thông tin cuộc trò chuyện"}</Text>
                                <Pressable accessibilityLabel="Đóng thông tin" onPress={() => setShowInfo(false)} className="h-9 w-9 items-center justify-center rounded-full bg-[#F8FAFC]"><ChevronRight size={22} color="#587C8D" /></Pressable>
                            </View>
                            <ScrollView ref={galleryScrollRef} key={galleryOpen ? "gallery" : "profile"} contentContainerStyle={{ paddingBottom: 30 }}>
                                {!galleryOpen && <>
                                    <View className="items-center border-b border-[#E2E8F0] px-5 py-5">
                                        <Pressable accessibilityRole="button" accessibilityLabel="Xem trang nhà cung cấp" onPress={() => void openProviderStore()} disabled={openingProvider} className="items-center">
                                            <View style={{ borderRadius: 999, overflow: "hidden" }}>
                                                <ChatAvatar src={providerInfo.avatar} name={providerInfo.name} providerType={providerType} size="xl" />
                                            </View>
                                            <Text className="mt-3 text-[16px] font-semibold text-[#2F416D]">{providerInfo.name}</Text>
                                        </Pressable>
                                        {openingProvider && <Text className="mt-2 text-[11px] text-[#587C8D]">Đang mở cửa hàng...</Text>}
                                        {!!providerLinkError && <Text className="mt-2 text-center text-[11px] text-red-600">{providerLinkError}</Text>}
                                        <Text className="mt-1 text-[11px] font-medium text-[#587C8D]">{providerInfo.businessType}</Text>
                                        {!!providerInfo.category && <Text className="mt-1 text-[11px] text-[#64748B]">{providerInfo.category}</Text>}
                                        {!!providerInfo.description && <Text className="mt-3 text-center text-[12px] leading-5 text-[#64748B]">{providerInfo.description}</Text>}
                                        <View className="mt-3 flex-row items-center gap-1">
                                            <Star size={15} color="#F59E0B" fill="#F59E0B" />
                                            {countValid && Number(count) === 0 ? (
                                                <Text className="text-[12px] text-[#64748B]">Chưa có đánh giá</Text>
                                            ) : ratingValid || countValid ? (
                                                <Text className="text-[13px] text-[#2F416D]">{ratingValid ? Number(rating).toFixed(1) : "—"}{countValid ? ` (${Number(count)} đánh giá)` : ""}</Text>
                                            ) : providerLoading || roomInfoLoading ? (
                                                <ActivityIndicator size="small" color="#587C8D" />
                                            ) : (
                                                <Pressable onPress={() => setProviderRetry(n => n + 1)}>
                                                    <Text className="text-[12px] text-[#587C8D]">Chưa tải được đánh giá · Thử lại</Text>
                                                </Pressable>
                                            )}
                                        </View>
                                    </View>
                                    <View className="border-b border-[#E2E8F0] px-4 py-4">
                                        <Text className="mb-3 text-[13px] font-semibold text-[#2F416D]">Thông tin hoạt động</Text>
                                        {providerType === "ORGANIZATION" && <View className="mb-3 flex-row items-start gap-3">
                                            <Building2 size={18} color="#587C8D" />
                                            <View className="flex-1"><Text className="text-[11px] text-[#64748B]">Địa chỉ cửa hàng</Text><Text className="mt-1 text-[12px] text-[#2F416D]">{providerInfo.address}</Text></View>
                                        </View>}
                                        <View className="flex-row items-start gap-3">
                                            <MapPin size={18} color="#587C8D" />
                                            <View className="min-w-0 flex-1">
                                                <View className="flex-row flex-wrap items-center justify-between gap-2">
                                                    <Text className="text-[11px] text-[#587C8D]">Khu vực hoạt động</Text>
                                                    {serviceAreas.length > 0 && <Text className="text-[11px] text-[#64748B]">{serviceAreas.length} xã/phường</Text>}
                                                </View>
                                                {serviceAreasLoading ? (
                                                    <Text className="mt-2 text-[11px] text-[#64748B]">Đang tải khu vực hoạt động...</Text>
                                                ) : serviceAreasError ? (
                                                    <View className="mt-2 gap-1">
                                                        <Text className="text-[11px] text-red-600">{serviceAreasError}</Text>
                                                        <Pressable onPress={() => setServiceAreaRetry(value => value + 1)}>
                                                            <Text className="text-[11px] font-semibold text-[#587C8D]">Thử lại</Text>
                                                        </Pressable>
                                                    </View>
                                                ) : !canOpenProvider ? (
                                                    <View className="mt-2 gap-1">
                                                        <Text className="text-[11px] text-[#64748B]">Chưa xác định được nhà cung cấp.</Text>
                                                        <Pressable onPress={() => setProviderRetry(value => value + 1)}>
                                                            <Text className="text-[11px] font-semibold text-[#587C8D]">Thử lại</Text>
                                                        </Pressable>
                                                    </View>
                                                ) : serviceAreas.length === 0 ? (
                                                    <Text className="mt-2 text-[11px] text-[#64748B]">Chưa có khu vực hoạt động.</Text>
                                                ) : (
                                                    <>
                                                        <View className="mt-1 gap-1">
                                                            {visibleServiceAreas.map(area => (
                                                                <View key={area.key} className="flex-row items-start gap-2 py-0.5">
                                                                    <View className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#91A7BC]" />
                                                                    <Text className="min-w-0 flex-1 text-[12px] leading-5 text-[#2F416D]">
                                                                        <Text className="font-medium">{area.communeName}</Text>{", "}{area.provinceName}
                                                                    </Text>
                                                                </View>
                                                            ))}
                                                        </View>
                                                        {remainingServiceAreas > 0 && (
                                                            <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAllServiceAreas }} onPress={() => setShowAllServiceAreas(previous => !previous)} className="mt-1.5 flex-row items-center gap-1.5 self-start py-1">
                                                                <Text className="text-[12px] font-medium text-[#587C8D]">{showAllServiceAreas ? "Thu gọn" : `Xem thêm ${remainingServiceAreas} khu vực`}</Text>
                                                                <ChevronDown size={15} color="#587C8D" style={{ transform: [{ rotate: showAllServiceAreas ? "180deg" : "0deg" }] }} />
                                                            </Pressable>
                                                        )}
                                                    </>
                                                )}
                                            </View>
                                        </View>
                                    </View>
                                </>}
                                <View className="px-4 py-4">
                                    <View className="mb-3 flex-row items-center gap-2">
                                        <Images size={18} color="#587C8D" />
                                        <Text className="flex-1 text-[13px] font-semibold text-[#2F416D]">
                                            {galleryOpen ? `${galleryPhotos.length} ảnh đã tải` : "Hình ảnh đã chia sẻ"}
                                        </Text>
                                    </View>
                                    <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                                        {(galleryOpen ? galleryPhotos : galleryPhotos.slice(0, 6)).map(photo => (
                                            <Pressable key={photo.key} accessibilityLabel="Xem hình ảnh" onPress={() => setViewerKey(photo.key)} style={{ width: "33.333%", padding: 2 }}>
                                                <Image source={{ uri: photo.uri! }} resizeMode="cover" style={{ width: "100%", aspectRatio: 1, borderRadius: 8, backgroundColor: "#F1F5F9" }} />
                                            </Pressable>
                                        ))}
                                    </View>
                                    {galleryLoading && <ActivityIndicator color="#587C8D" style={{ marginVertical: 12 }} />}
                                    {!galleryLoading && !galleryError && galleryPhotos.length === 0 && <Text className="py-4 text-center text-[12px] text-[#94A3B8]">Chưa có hình ảnh được chia sẻ</Text>}
                                    {!!galleryError && <Pressable onPress={() => setGalleryRetry(n => n + 1)} className="py-3"><Text className="text-center text-xs text-red-600">{galleryError} · Thử lại</Text></Pressable>}
                                    {!galleryOpen && galleryPhotos.length > 6 && <Pressable onPress={() => setGalleryOpen(true)} className="mt-3 items-center rounded-lg bg-[#F5EFEB] py-3"><Text className="text-[12px] font-semibold text-[#587C8D]">Xem tất cả</Text></Pressable>}
                                    {galleryOpen && galleryMore && !galleryLoading && <Pressable onPress={() => void loadGallery(galleryCursor, false, galleryGeneration.current)} className="mt-3 items-center rounded-lg bg-[#F5EFEB] py-3"><Text className="text-[12px] font-semibold text-[#587C8D]">Tải thêm hình ảnh</Text></Pressable>}
                                </View>
                            </ScrollView>
                        </>
                    )}
                </SafeAreaView>
                </SafeAreaProvider>
            </Modal>
            {/* Menu thao tác ảnh khi nhấn giữ trong khung chat. */}
            <Modal
                visible={imageActions !== null}
                transparent
                animationType="fade"
                onRequestClose={() => setImageActions(null)}
            >
                <SafeAreaProvider style={{ flex: 1 }}>
                    <SafeAreaView
                        edges={["top", "bottom", "left", "right"]}
                        className="flex-1 justify-center bg-black/40 px-6"
                    >
                        <Pressable
                            style={{ position: "absolute", top: 0, bottom: 0, left: 0, right: 0 }}
                            onPress={() => setImageActions(null)}
                            accessibilityLabel="Đóng menu thao tác"
                        />
                        <View className="w-full max-w-sm self-center overflow-hidden rounded-2xl bg-white">
                            <Text className="border-b border-[#E2E8F0] px-4 py-4 text-[15px] font-semibold text-[#2F416D]">
                                Tin nhắn
                            </Text>
                            {imageActions?.map((action) => {
                                const ActionIcon = action.text === "Tải ảnh"
                                    ? Download
                                    : action.text === "Trả lời"
                                        ? CornerUpLeft
                                        : action.text === "Thu hồi"
                                            ? Undo2
                                            : action.text === "Copy" ? Copy : X;
                                const color = action.style === "destructive" ? "#DC2626" : "#587C8D";
                                return (
                                    <Pressable
                                        key={action.text}
                                        accessibilityRole="button"
                                        disabled={action.text === "Tải ảnh" && downloadingUri !== null}
                                        onPress={() => {
                                            setImageActions(null);
                                            void action.onPress?.();
                                        }}
                                        className="min-h-[48px] flex-row items-center gap-3 border-b border-[#E2E8F0] px-4 py-3 active:bg-[#F1F5F9]"
                                    >
                                        <ActionIcon size={19} color={color} />
                                        <Text style={{ color }} className="text-[13px] font-medium">
                                            {action.text}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </SafeAreaView>
                </SafeAreaProvider>
            </Modal>
        </SafeAreaView>
    );
}
function highlightKeyword(content: string | null | undefined, keyword: string) {
    const value = String(content ?? "");
    if (!keyword) return value;
    const escaped = keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return value.split(new RegExp(`(${escaped})`, "gi")).map((part, index) =>
        index % 2 ? <Text key={index} style={{ backgroundColor: "#FDE68A", color: "#172033" }}>{part}</Text> : part
    );
}
