import {
    businessDayKey,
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
    DeviceEventEmitter,
    FlatList,
    Image,
    Pressable,
    RefreshControl,
    Text,
    TextInput,
    View,
} from "react-native";

import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";

import {
    createInternalStoreRoom,
    getMyChatRooms,
} from "../../api/ChatApi";
import { getProviderProfile } from "../../api/ProviderApi";
import { USER_ROLES, normalizeRole } from "../../constants/roles";
import { AuthContext } from "../../contexts/AuthContext";
import { useChatSocket } from "../../contexts/ChatSocketProvider";
import { CHAT_ROOM_UPDATE_EVENT } from "../../events/chatEvents";

import {
    formatBookingCode,
    type WorkChatRoomInfo,
} from "./WorkChatRoomView";

// =====================================================
// DANH SÁCH PHÒNG CHAT CHO PROVIDER VÀ NHÂN VIÊN
// Giống IndividualMessages.jsx, OrganizationMessages.jsx, StaffMessages.jsx:
// - Nhóm nội bộ ghim trên cùng (tổ chức tự tạo/mở phòng nội bộ một lần).
// - Tổ chức: 2 tab Khách hàng / Nhân viên, có số chưa đọc.
// - Nhân viên: nhóm "Nhà cung cấp" và "Khách hàng theo đơn".
// - Lọc Tất cả / Chưa đọc / Đã đọc, tìm theo tên hoặc tin cuối.
// - Cập nhật khi có tin mới (sự kiện từ ChatSocketProvider) và khi quay lại màn.
// =====================================================

export type WorkChatOpenParams = {
    roomId: number;
    roomName: string;
    roomType: string;
    avatarUrl?: string | null;
};

type Props = {
    viewer: "PROVIDER" | "STAFF";
    onOpenRoom: (params: WorkChatOpenParams) => void;
    // Phần đầu trang (ProviderHeader / StaffHeader).
    header?: React.ReactNode;
};

type ReadFilter = "all" | "unread" | "read";
type OrgTab = "customer" | "staff";

type Row =
    | { kind: "section"; key: string; title: string; icon: keyof typeof Ionicons.glyphMap }
    | { kind: "room"; key: string; room: WorkChatRoomInfo };

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.2:8080";

const getImageUrl = (url?: string | null) => {
    if (!url) return null;
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return `${API_BASE_URL}${url}`;
};

const unreadOf = (room: WorkChatRoomInfo) =>
    Math.max(0, Math.floor(Number(room.unreadCount) || 0));

const isCustomerRoom = (room: WorkChatRoomInfo) =>
    room.roomType === "STORE_CUSTOMER" || room.roomType === "BOOKING_STAFF_CUSTOMER";

// Web ẩn phòng khách chưa có tin nhắn thật (chỉ vừa được tạo).
const hasRealMessage = (room: WorkChatRoomInfo) => {
    const text = (room.lastMessage || "").trim();
    return Boolean(room.lastMessageAt && text && text !== "Chưa có tin nhắn");
};

const formatRoomTime = (value?: string | null) => {
    if (!value) return "";
    const date = apiDate(value);
    if (Number.isNaN(date.getTime())) return "";
    const now = new Date();
    const sameDay = businessDayKey(date) === businessDayKey(now);
    return sameDay
        ? date.toLocaleTimeString("vi-VN", { timeZone: DISPLAY_TIME_ZONE,  hour: "2-digit", minute: "2-digit" })
        : date.toLocaleDateString("vi-VN", { timeZone: DISPLAY_TIME_ZONE,  day: "2-digit", month: "2-digit" });
};

export default function WorkChatRoomList({ viewer, onOpenRoom, header }: Props) {
    const user = useContext(AuthContext)?.user;
    const myId = Number(user?.authId) || 0;
    const isOrganization =
        viewer === "PROVIDER" && normalizeRole(user?.role) === USER_ROLES.PROVIDER_ORGANIZATION;
    const { refreshUnread } = useChatSocket();

    const [rooms, setRooms] = useState<WorkChatRoomInfo[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [readFilter, setReadFilter] = useState<ReadFilter>("all");
    const [orgTab, setOrgTab] = useState<OrgTab>("customer");

    const internalRoomReadyRef = useRef(false);
    const loadingRef = useRef(false);
    const reloadAgainRef = useRef(false);
    const updateTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // ---------------------------------------------
    // PHÒNG NỘI BỘ CỦA TỔ CHỨC (tạo hoặc mở, chỉ 1 lần mỗi lần mở màn)
    // ---------------------------------------------
    const ensureInternalRoom = useCallback(async () => {
        if (!isOrganization || internalRoomReadyRef.current || !myId) return;
        try {
            const profile = await getProviderProfile(myId);
            if (profile?.profileId) {
                await createInternalStoreRoom({ providerId: Number(profile.profileId) });
            }
            internalRoomReadyRef.current = true;
        } catch (error) {
            // Không chặn danh sách nếu tạo phòng nội bộ lỗi (ví dụ cửa hàng chưa duyệt).
            console.warn("CREATE INTERNAL STORE ROOM ERROR:", error);
        }
    }, [isOrganization, myId]);

    const loadRooms = useCallback(
        async (mode: "initial" | "refresh" | "silent" = "silent") => {
            if (!myId) {
                setErrorMessage("Không tìm thấy thông tin tài khoản.");
                setIsLoading(false);
                return;
            }
            if (loadingRef.current) {
                reloadAgainRef.current = true;
                return;
            }
            loadingRef.current = true;
            if (mode === "initial") setIsLoading(true);
            if (mode === "refresh") setIsRefreshing(true);
            try {
                setErrorMessage(null);
                await ensureInternalRoom();
                const response = await getMyChatRooms(myId);
                let list = (Array.isArray(response.data) ? response.data : []) as WorkChatRoomInfo[];
                if (viewer === "STAFF") {
                    list = list.filter((room) =>
                        ["INTERNAL_STORE", "OWNER_STAFF", "BOOKING_STAFF_CUSTOMER"].includes(String(room.roomType)),
                    );
                } else {
                    list = list.filter(
                        (room) => !isCustomerRoom(room) || hasRealMessage(room) || unreadOf(room) > 0,
                    );
                }
                list.sort(
                    (a, b) =>
                        apiDate(b.lastMessageAt || 0).getTime() - apiDate(a.lastMessageAt || 0).getTime(),
                );
                setRooms(list);
            } catch (error) {
                console.error("LOAD CHAT ROOMS ERROR:", error);
                setErrorMessage("Không thể tải danh sách tin nhắn.");
            } finally {
                loadingRef.current = false;
                setIsLoading(false);
                setIsRefreshing(false);
                if (reloadAgainRef.current) {
                    reloadAgainRef.current = false;
                    void loadRooms("silent");
                }
            }
        },
        [myId, viewer, ensureInternalRoom],
    );

    useEffect(() => {
        void loadRooms("initial");
    }, [loadRooms]);

    // Quay lại màn (vd. vừa đọc xong một phòng) thì tải lại để số chưa đọc đúng.
    useFocusEffect(
        useCallback(() => {
            void loadRooms("silent");
            refreshUnread();
        }, [loadRooms, refreshUnread]),
    );

    // Có tin mới / phòng thay đổi: ChatSocketProvider phát sự kiện, ở đây gộp lại rồi tải lại.
    useEffect(() => {
        const subscription = DeviceEventEmitter.addListener(CHAT_ROOM_UPDATE_EVENT, () => {
            if (updateTimerRef.current) clearTimeout(updateTimerRef.current);
            updateTimerRef.current = setTimeout(() => void loadRooms("silent"), 300);
        });
        return () => {
            subscription.remove();
            if (updateTimerRef.current) clearTimeout(updateTimerRef.current);
        };
    }, [loadRooms]);

    // ---------------------------------------------
    // TÊN, NHÃN, XEM TRƯỚC
    // ---------------------------------------------
    const getRoomName = (room: WorkChatRoomInfo) => {
        if (room.roomType === "INTERNAL_STORE") {
            const shop = room.providerName || room.roomName || "Cửa hàng";
            return `${shop.replace(/^Nội bộ - /, "")} - Nội bộ`;
        }
        if (room.roomType === "OWNER_STAFF" && viewer === "STAFF") {
            return room.providerName || room.roomName || "Nhà cung cấp";
        }
        return room.targetDisplayName || room.roomName || "Đoạn chat";
    };

    const getRoomSubtitle = (room: WorkChatRoomInfo) => {
        if (room.roomType === "INTERNAL_STORE") return viewer === "STAFF" ? "Kênh chat chung" : "Nhóm nội bộ";
        if (room.roomType === "OWNER_STAFF") return viewer === "STAFF" ? "Nhà cung cấp" : "Nhân viên";
        if (room.roomType === "BOOKING_STAFF_CUSTOMER") {
            const code = formatBookingCode(room);
            return [code ? `Đơn ${code}` : "Khách hàng theo đơn", room.serviceName].filter(Boolean).join(" · ");
        }
        return isOrganization ? "Khách hàng" : null;
    };

    const getRoomPreview = (room: WorkChatRoomInfo) => {
        const text = room.lastMessage || "Chưa có tin nhắn";
        return Number(room.lastSenderId) === myId ? `Bạn: ${text}` : text;
    };

    // ---------------------------------------------
    // LỌC VÀ CHIA NHÓM
    // ---------------------------------------------
    const keyword = searchQuery.trim().toLowerCase();

    const matches = useCallback(
        (room: WorkChatRoomInfo) => {
            const unread = unreadOf(room);
            if (readFilter === "unread" && unread === 0) return false;
            if (readFilter === "read" && unread > 0) return false;
            if (!keyword) return true;
            return (
                getRoomName(room).toLowerCase().includes(keyword) ||
                (room.lastMessage || "").toLowerCase().includes(keyword)
            );
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [readFilter, keyword, viewer, isOrganization],
    );

    const groups = useMemo(() => {
        const internal = rooms.filter((room) => room.roomType === "INTERNAL_STORE");
        const customers = rooms.filter(isCustomerRoom);
        const owners = rooms.filter((room) => room.roomType === "OWNER_STAFF");
        const sum = (list: WorkChatRoomInfo[]) => list.reduce((total, room) => total + unreadOf(room), 0);
        return {
            internal,
            customers,
            owners,
            customerUnread: sum(customers),
            staffUnread: sum(owners),
        };
    }, [rooms]);

    const rows = useMemo<Row[]>(() => {
        const result: Row[] = [];
        const pushRooms = (list: WorkChatRoomInfo[]) =>
            list.filter(matches).forEach((room) => result.push({ kind: "room", key: `room-${room.roomId}`, room }));

        const internal = groups.internal.filter(matches);
        if (internal.length > 0) {
            result.push({ kind: "section", key: "s-internal", title: "Ghim · Nội bộ", icon: "pin" });
            internal.forEach((room) => result.push({ kind: "room", key: `room-${room.roomId}`, room }));
        }

        if (viewer === "STAFF") {
            if (groups.owners.some(matches)) {
                result.push({ kind: "section", key: "s-owner", title: "Nhà cung cấp", icon: "storefront-outline" });
                pushRooms(groups.owners);
            }
            if (groups.customers.some(matches)) {
                result.push({ kind: "section", key: "s-customer", title: "Khách hàng theo đơn", icon: "people-outline" });
                pushRooms(groups.customers);
            }
            return result;
        }

        if (isOrganization) {
            pushRooms(orgTab === "customer" ? groups.customers : groups.owners);
            return result;
        }

        pushRooms(groups.customers);
        // Cá nhân không có phòng nhân viên; nếu có loại khác thì vẫn hiện cuối danh sách.
        pushRooms(rooms.filter((room) => !isCustomerRoom(room) && room.roomType !== "INTERNAL_STORE"));
        return result;
    }, [groups, rooms, matches, viewer, isOrganization, orgTab]);

    const hasRoomRows = rows.some((row) => row.kind === "room");

    // ---------------------------------------------
    // HIỂN THỊ
    // ---------------------------------------------
    const renderRoom = (room: WorkChatRoomInfo) => {
        const roomName = getRoomName(room);
        const subtitle = getRoomSubtitle(room);
        const avatarUrl = getImageUrl(room.targetAvatarUrl || room.avatarUrl || room.roomAvatar);
        const unread = unreadOf(room);
        const isInternal = room.roomType === "INTERNAL_STORE";

        return (
            <Pressable
                className={`mx-5 mb-2 flex-row items-center rounded-xl border px-3 py-3 active:opacity-75 ${
                    isInternal
                        ? "border-[#CCDCEB] bg-[#F2F6FA]"
                        : unread > 0
                          ? "border-[#BFCFE3] bg-white"
                          : "border-[#D9E6F2] bg-white"
                }`}
                onPress={() =>
                    onOpenRoom({
                        roomId: Number(room.roomId),
                        roomName,
                        roomType: String(room.roomType),
                        avatarUrl: room.targetAvatarUrl || room.avatarUrl || null,
                    })
                }
            >
                {avatarUrl && !isInternal ? (
                    <Image source={{ uri: avatarUrl }} className="h-11 w-11 rounded-full bg-slate-100" />
                ) : (
                    <View className="h-11 w-11 items-center justify-center rounded-full bg-[#EAF0F8]">
                        {isInternal ? (
                            <Ionicons name="people" size={20} color="#2F416D" />
                        ) : (
                            <Text className="text-[15px] font-bold text-[#2F416D]">
                                {roomName.charAt(0).toUpperCase()}
                            </Text>
                        )}
                    </View>
                )}

                <View className="ml-3 flex-1">
                    <View className="flex-row items-center justify-between">
                        <Text
                            numberOfLines={1}
                            className={`mr-2 flex-1 text-[13px] text-[#2F416D] ${
                                unread > 0 ? "font-bold" : "font-semibold"
                            }`}
                        >
                            {roomName}
                        </Text>
                        <Text
                            className={`text-[10px] ${
                                unread > 0 ? "font-semibold text-[#2F416D]" : "text-[#64748B]"
                            }`}
                        >
                            {formatRoomTime(room.lastMessageAt)}
                        </Text>
                    </View>

                    {subtitle ? (
                        <Text numberOfLines={1} className="mt-0.5 text-[10px] font-medium text-[#587C8D]">
                            {subtitle}
                        </Text>
                    ) : null}

                    <View className="mt-1 flex-row items-center">
                        <Text
                            numberOfLines={1}
                            className={`flex-1 text-[12px] ${
                                unread > 0 ? "font-semibold text-[#334155]" : "text-[#64748B]"
                            }`}
                        >
                            {getRoomPreview(room)}
                        </Text>
                        {unread > 0 && (
                            <View className="ml-2 min-w-[20px] items-center justify-center rounded-full bg-[#2F416D] px-1.5 py-0.5">
                                <Text className="text-[10px] font-bold text-white">{unread > 99 ? "99+" : unread}</Text>
                            </View>
                        )}
                    </View>
                </View>
            </Pressable>
        );
    };

    const renderRow = ({ item }: { item: Row }) => {
        if (item.kind === "section") {
            return (
                <View className="mx-5 mb-2 mt-3 flex-row items-center">
                    <Ionicons name={item.icon} size={13} color="#587C8D" />
                    <Text className="ml-1.5 text-[11px] font-semibold text-[#2F416D]">{item.title}</Text>
                </View>
            );
        }
        return renderRoom(item.room);
    };

    const filterChip = (value: ReadFilter, label: string) => (
        <Pressable
            key={value}
            onPress={() => setReadFilter(value)}
            accessibilityRole="button"
            accessibilityState={{ selected: readFilter === value }}
            className={`rounded-lg border px-3.5 py-2 ${
                readFilter === value
                    ? "border-[#A7B9D1] bg-[#EAF0F8]"
                    : "border-[#D9E6F2] bg-white"
            }`}
        >
            <Text className={`text-[11px] ${
                readFilter === value
                    ? "font-bold text-[#2F416D]"
                    : "font-medium text-[#475569]"
            }`}>
                {label}
            </Text>
        </Pressable>
    );

    const orgTabButton = (value: OrgTab, label: string, unread: number) => (
        <Pressable
            key={value}
            onPress={() => setOrgTab(value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: orgTab === value }}
            className={`flex-1 flex-row items-center justify-center rounded-lg border py-2.5 ${
                orgTab === value
                    ? "border-[#CCD9E8] bg-white"
                    : "border-transparent"
            }`}
        >
            <Text className={`text-[13px] ${orgTab === value ? "font-bold text-[#2F416D]" : "font-semibold text-[#64748B]"}`}>
                {label}
            </Text>
            {unread > 0 && (
                <View className="ml-1.5 min-w-[18px] items-center rounded-full bg-[#FCE7E7] px-1.5 py-0.5">
                    <Text className="text-[10px] font-bold text-[#B45360]">{unread > 99 ? "99+" : unread}</Text>
                </View>
            )}
        </Pressable>
    );

    return (
        <View className="flex-1 bg-[#F5EFEB]">
            {header}

            <View className="px-5 pb-3 pt-4">
                <Text className="text-[19px] font-bold text-[#2F416D]">Tin nhắn</Text>
                <Text className="mt-1 text-[11px] leading-4 text-[#475569]">
                    {viewer === "STAFF"
                        ? "Trao đổi với cửa hàng và khách hàng theo đơn"
                        : isOrganization
                          ? "Trao đổi với khách hàng, nhân viên và nhóm nội bộ"
                          : "Trao đổi với khách hàng"}
                </Text>
            </View>

            <View className="px-5 pb-3">
                <View className="flex-row items-center rounded-xl border border-[#D9E6F2] bg-white px-3">
                    <Ionicons name="search-outline" size={19} color="#64748B" />
                    <TextInput
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholder="Tìm kiếm đoạn chat..."
                        placeholderTextColor="#94A3B8"
                        className="ml-2 h-11 flex-1 text-[12px] text-[#2F416D]"
                    />
                    {searchQuery.length > 0 && (
                        <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
                            <Ionicons name="close-circle" size={18} color="#94A3B8" />
                        </Pressable>
                    )}
                </View>
            </View>

            {isOrganization && (
                <View className="mx-5 mb-3 flex-row gap-1 rounded-xl border border-[#D9E6F2] bg-[#E8EDF4] p-1">
                    {orgTabButton("customer", "Khách hàng", groups.customerUnread)}
                    {orgTabButton("staff", "Nhân viên", groups.staffUnread)}
                </View>
            )}

            <View className="flex-row gap-2 px-5 pb-3">
                {filterChip("all", "Tất cả")}
                {filterChip("unread", "Chưa đọc")}
                {filterChip("read", "Đã đọc")}
            </View>

            {isLoading ? (
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator size="small" color="#2F416D" />
                    <Text className="mt-3 text-[13px] text-[#64748B]">Đang tải tin nhắn...</Text>
                </View>
            ) : errorMessage && rooms.length === 0 ? (
                <View className="flex-1 items-center justify-center px-6">
                    <Ionicons name="chatbubble-ellipses-outline" size={42} color="#94A3B8" />
                    <Text className="mt-3 text-center text-[13px] text-[#64748B]">{errorMessage}</Text>
                    <Pressable onPress={() => void loadRooms("initial")} className="mt-4 rounded-xl bg-[#2F416D] px-5 py-2.5">
                        <Text className="text-[12px] font-bold text-white">Thử lại</Text>
                    </Pressable>
                </View>
            ) : (
                <FlatList
                    data={rows}
                    keyExtractor={(item) => item.key}
                    renderItem={renderRow}
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingTop: 2,
                        paddingBottom: 24,
                        flexGrow: hasRoomRows ? undefined : 1,
                    }}
                    refreshControl={
                        <RefreshControl refreshing={isRefreshing} onRefresh={() => void loadRooms("refresh")} />
                    }
                    ListEmptyComponent={
                        <View className="flex-1 items-center justify-center px-6">
                            <View className="h-16 w-16 items-center justify-center rounded-full border border-[#D9E6F2] bg-white">
                                <Ionicons name="chatbubbles-outline" size={28} color="#7890A8" />
                            </View>
                            <Text className="mt-3 text-center text-[13px] font-semibold text-[#475569]">
                                {keyword || readFilter !== "all" ? "Không có đoạn chat phù hợp" : "Chưa có cuộc trò chuyện"}
                            </Text>
                            <Text className="mt-1 text-center text-[12px] text-[#64748B]">
                                Các cuộc trò chuyện sẽ xuất hiện tại đây.
                            </Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}
