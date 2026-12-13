import {
    businessDayKey,
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../utils/dateTime";

import { Search, X, AlertCircle } from "lucide-react-native";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, Text, TextInput, View } from "react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { useIsFocused } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import { markRoomAsRead } from "../../api/ChatApi";
import ChatAvatar from "../../components/chat/ChatAvatar";
import UserScreenHeader from "../../components/user/header/UserScreenHeader";
import { useChatSocket } from "../../contexts/ChatSocketProvider";
import { useAuth } from "../../hooks/useAuth";

type FilterTab = "all" | "unread" | "read";
const LABELS: Record<FilterTab, string> = { all: "Tất cả", unread: "Chưa đọc", read: "Đã đọc" };
const validId = (value: unknown) => Number.isSafeInteger(Number(value)) && Number(value) > 0;
const unreadOf = (room: any) => Math.max(0, Math.floor(Number(room.unreadCount) || 0));

function formatRoomTime(value?: string | null) {
    if (!value) return "";
    const date = apiDate(value);
    if (!Number.isFinite(date.getTime())) return "";
    if (businessDayKey(date) === businessDayKey()) {
        return date.toLocaleTimeString("vi-VN", { timeZone: DISPLAY_TIME_ZONE,  hour: "2-digit", minute: "2-digit" });
    }
    return date.toLocaleDateString("vi-VN", { timeZone: DISPLAY_TIME_ZONE,  day: "2-digit", month: "2-digit" });
}

function getDisplayName(room: any) {
    if (room.roomType === "BOOKING_STAFF_CUSTOMER") {
        const code =
            room.bookingCode ||
            room.roomName ||
            (room.bookingId
                ? `#${room.bookingId}`
                : "Đoạn chat đơn dịch vụ");

        return String(code).replace(/^#?SO/i, "#");
    }

    return room.providerName ||
        room.roomName ||
        room.shopName ||
        room.targetDisplayName ||
        "Đoạn chat";
}

function hasRealMessage(room: any) {
    const text = String(room.lastMessage ?? "").trim();
    return Boolean(room.lastMessageAt && text && text !== "Chưa có tin nhắn");
}

export default function UserMessagesScreen({ navigation, route }: any) {
    const { user, accessToken } = useAuth();
    const userId = Number(user?.authId);
    const focused = useIsFocused();
    const { rooms, loading, refreshing, error, connected, refreshRooms, refreshUnread } = useChatSocket();
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<FilterTab>("all");
    const [opening, setOpening] = useState(false);
    const openLock = useRef(false);
    const mounted = useRef(true);
    const session = useRef({ userId, accessToken, focused });
    session.current = { userId, accessToken, focused };
    const targetId = Number(route?.params?.openedRoomId);
    const attemptedTarget = useRef<number | null>(null);

    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; };
    }, []);

    useEffect(() => {
        setSearch("");
        setFilter("all");
        attemptedTarget.current = null;
    }, [userId, accessToken]);

    useEffect(() => {
        if (focused && accessToken && validId(userId)) refreshUnread();
    }, [focused, accessToken, userId, refreshUnread]);

    async function openRoom(room: any) {
        if (openLock.current || !focused || !accessToken || !validId(userId) || !validId(room.roomId)) return;
        openLock.current = true;
        setOpening(true);
        const token = accessToken;
        const roomId = Number(room.roomId);
        const isCurrent = () => mounted.current && session.current.focused && session.current.accessToken === token && session.current.userId === userId;
        try {
            // Web uses REST for marking read, not REST + STOMP for one action.
            // The room screen keeps its existing realtime read handling.
            if (unreadOf(room) > 0) {
                try { await markRoomAsRead(roomId, userId); } catch {}
            }
            if (!isCurrent()) return;
            refreshUnread();
            if (Number(route?.params?.openedRoomId) === roomId) navigation.setParams?.({ openedRoomId: undefined });
            navigation.navigate("UserChatRoom", {
                roomId,
                roomName: room.roomName,
                roomType: room.roomType,
                avatarUrl: room.roomAvatar || room.providerAvatarUrl || room.targetAvatarUrl || room.avatarUrl,
                providerName: room.providerName,
                providerAvatarUrl: room.providerAvatarUrl,
                providerType: room.providerType,
                providerDescription: room.providerDescription,
                providerPhone: room.providerPhone,
                providerEmail: room.providerEmail,
                providerAddress: room.providerAddress,
                providerRatingAvg: room.providerRatingAvg,
                providerRatingCount: room.providerRatingCount,
                providerServiceCategoryName: room.providerServiceCategoryName,
                targetStatus: room.targetStatus,
                targetLastActiveAt: room.targetLastActiveAt,
                targetUserId: room.targetUserId,
                targetDisplayName: room.targetDisplayName,
                bookingChatClosed: room.bookingChatClosed,
                bookingId: room.bookingId,
                bookingCode: room.bookingCode,
                serviceName: room.serviceName,
                packageName: room.packageName,
            });
        } finally {
            openLock.current = false;
            if (mounted.current) setOpening(false);
        }
    }

    // A newly created room may be empty and absent from an older REST snapshot.
    // Keep the target until the authenticated rooms API confirms membership.
    useEffect(() => {
        if (!validId(targetId)) {
            attemptedTarget.current = null;
            return;
        }
        if (!focused || !accessToken || opening || loading || refreshing) return;
        const room = rooms.find(item => Number(item.roomId) === targetId);
        if (room) {
            void openRoom(room);
        } else if (attemptedTarget.current !== targetId) {
            attemptedTarget.current = targetId;
            refreshRooms();
        }
    }, [targetId, focused, accessToken, rooms, loading, refreshing, opening, refreshRooms]);

    const filteredRooms = useMemo(() => {
        const keyword = search.trim().toLocaleLowerCase("vi-VN");
        return rooms.filter(room => hasRealMessage(room) || Number(room.roomId) === targetId)
            .filter(room => {
                const data: any = room;
                const name = data.targetDisplayName || data.roomName || data.providerName || data.displayName || "Đoạn chat";
                return [name, getDisplayName(room)].some(value => String(value).toLocaleLowerCase("vi-VN").includes(keyword));
            })
            .filter(room => filter === "all" || (filter === "unread" ? unreadOf(room) > 0 : unreadOf(room) === 0));
    }, [rooms, search, filter, targetId]);

    const targetMissing = validId(targetId) && !loading && !refreshing && !rooms.some(room => Number(room.roomId) === targetId);

    return (
        <SafeAreaView className="flex-1 bg-white" edges={["top"]}>
            <UserScreenHeader
                title="Đoạn chat"
                showBack={false}
                onFavoritePress={() => navigation.getParent()?.navigate("UserFavorites")}
            />
            <View className="border-b border-[#E2E8F0] bg-white px-4 pb-3 pt-2">
                <View className="h-10 flex-row items-center rounded-xl bg-[#F5F7FA] px-3">
                    <Search size={16} color="#64748B" />
                    <TextInput
                        value={search}
                        onChangeText={setSearch}
                        placeholder="Tìm kiếm trên đoạn chat"
                        placeholderTextColor="#94A3B8"
                        className="ml-2 flex-1 text-[12px] text-[#172033]"
                    />
                    {!!search && <Pressable onPress={() => setSearch("")} hitSlop={8}><X size={15} color="#64748B" /></Pressable>}
                </View>
                <View className="mt-2.5 flex-row gap-2">
                    {(["all", "unread", "read"] as FilterTab[]).map(item => (
                        <Pressable
                            key={item}
                            onPress={() => setFilter(item)}
                            accessibilityState={{ selected: filter === item }}
                            className={`rounded-full px-3 py-1.5 ${filter === item ? "bg-[#CBD9E6]/60" : "bg-[#F8FAFC]"}`}
                        >
                            <Text className={`text-[10px] font-medium ${filter === item ? "text-[#2F416D]" : "text-[#64748B]"}`}>
                                {LABELS[item]}
                            </Text>
                        </Pressable>
                    ))}
                </View>
            </View>
            {!connected && !loading && (
                <Text className="bg-slate-50 px-4 py-1.5 text-[11px] text-[#64748B]">Đang kết nối lại chat thời gian thực. Bạn vẫn có thể làm mới danh sách.</Text>
            )}
            {!!error && (
                <Pressable onPress={refreshRooms} className="m-3 flex-row items-center gap-2 rounded-md bg-red-50 p-3">
                    <AlertCircle size={16} color="#DC2626" />
                    <Text className="flex-1 text-[12px] text-red-700">{error} Thử lại</Text>
                </Pressable>
            )}
            {targetMissing && (
                <View className="mx-3 mt-2 rounded-md bg-slate-50 p-3">
                    <Text className="text-[12px] text-[#64748B]">Chưa tìm thấy phòng chat vừa mở.</Text>
                    <View className="mt-2 flex-row gap-4">
                        <Pressable onPress={refreshRooms}><Text className="text-[12px] font-semibold text-[#2F416D]">Thử lại</Text></Pressable>
                        <Pressable onPress={() => navigation.setParams?.({ openedRoomId: undefined })}><Text className="text-[12px] text-[#64748B]">Bỏ qua</Text></Pressable>
                    </View>
                </View>
            )}
            <FlatList
                data={filteredRooms}
                keyExtractor={item => String(item.roomId)}
                keyboardShouldPersistTaps="handled"
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshRooms} />}
                contentContainerStyle={{ padding: 10, flexGrow: filteredRooms.length ? undefined : 1 }}
                ListEmptyComponent={
                    <View className="flex-1 items-center justify-center px-8">
                        {loading && <ActivityIndicator color="#587C8D" />}
                        <Text className="mt-2 text-center text-[13px] font-medium text-[#64748B]">
                            {loading ? "Đang tải đoạn chat..." : error ? "Chưa tải được danh sách." : "Không có đoạn chat nào phù hợp."}
                        </Text>
                    </View>
                }
                renderItem={({ item }) => {
                    const room: any = item;
                    const unread = unreadOf(room);
                    const mine = Number(room.lastSenderId ?? room.senderId) === userId;
                    const preview = `${mine ? "Bạn: " : ""}${room.lastMessage || "Chưa có tin nhắn"}`;
                    return (
                        <Pressable
                            disabled={opening}
                            onPress={() => void openRoom(room)}
                            className="mb-1 flex-row items-center rounded-2xl px-2 py-3 active:bg-[#F6F8FB]"
                        >
                            <ChatAvatar
                                src={room.roomAvatar || room.providerAvatarUrl || room.targetAvatarUrl || room.avatarUrl}
                                roomType={room.roomType}
                                providerType={room.providerType}
                                size="lg"
                            />
                            <View className="ml-3 flex-1">
                                <View className="flex-row items-center justify-between">
                                    <Text numberOfLines={1} className={`flex-1 pr-3 text-[14px] ${unread ? "font-bold text-[#172033]" : "font-medium text-[#334155]"}`}>
                                        {getDisplayName(room)}
                                    </Text>
                                    <Text className="text-[9px] text-[#94A3B8]">{formatRoomTime(room.lastMessageAt)}</Text>
                                </View>
                                <View className="mt-1 flex-row items-center">
                                    <Text numberOfLines={1} className={`flex-1 text-[11px] ${unread ? "font-semibold text-[#2F416D]" : "text-[#64748B]"}`}>
                                        {preview}
                                    </Text>
                                    {unread > 0 && (
                                        <View accessibilityLabel={`${unread} tin nhắn chưa đọc`} className="ml-2 min-h-[20px] min-w-[20px] items-center justify-center rounded-full bg-red-500 px-1.5">
                                            <Text className="text-[10px] font-bold text-white">{unread > 99 ? "99+" : unread}</Text>
                                        </View>
                                    )}
                                </View>
                            </View>
                        </Pressable>
                    );
                }}
            />
        </SafeAreaView>
    );
}
