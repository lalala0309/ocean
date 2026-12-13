import { useMemo, useState } from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    RefreshControl,
    ScrollView,
    SectionList,
    Text,
    View,
} from "react-native";

import {
    SafeAreaProvider,
    SafeAreaView,
} from "react-native-safe-area-context";

import {
    Bell,
    CheckCheck,
    ChevronRight,
    Clock3,
    X,
} from "lucide-react-native";

import { API_BASE_URL } from "../../api/apiClient";
import { USER_ROLES } from "../../constants/roles";
import { useAuth } from "../../hooks/useAuth";
import {
    useProviderNotifications,
    type NotiNavigation,
} from "../../contexts/ProviderNotificationContext";
import {
    formatNotiTime,
    getNotiCategory,
    getNotiTabs,
    getNotiTarget,
    getNotiVisual,
    groupNotiByDate,
    type NotiTab,
} from "../../utils/providerNotificationUtils";

type Props = {
    visible: boolean;
    onClose: () => void;
    navigation: NotiNavigation;
};

// =========================================================
// ẢNH DỊCH VỤ (không có ảnh thì hiện icon theo loại)
// =========================================================

function resolveImageUrl(path?: unknown) {
    if (typeof path !== "string" || !path.trim()) return null;

    const value = path.trim();
    if (/^(https?:|data:)/i.test(value)) return value;

    return `${String(API_BASE_URL).replace(/\/+$/, "")}/${value.replace(/^\/+/, "")}`;
}

function NotiImage({ item }: { item: any }) {
    const src = resolveImageUrl(item.serviceImage);
    const [failed, setFailed] = useState(false);

    if (!src || failed) {
        const { Icon, color, bg } = getNotiVisual(item.type);

        return (
            <View
                className="h-16 w-16 items-center justify-center rounded-lg border border-[#E5EAF0]"
                style={{ backgroundColor: bg }}
            >
                <Icon size={24} color={color} strokeWidth={1.8} />
            </View>
        );
    }

    return (
        <Image
            source={{ uri: src }}
            onError={() => setFailed(true)}
            className="h-16 w-16 rounded-lg border border-[#E5EAF0]"
            resizeMode="cover"
        />
    );
}

// =========================================================
// MỘT DÒNG THÔNG BÁO
// =========================================================

function NotiItem({ item, onPress }: { item: any; onPress: (item: any) => void }) {
    const unread = item.isRead === false;

    const serviceLine = [item.serviceName, item.packageName]
        .filter(Boolean)
        .join(" · ");

    return (
        <Pressable
            onPress={() => onPress(item)}
            className={`border-b border-[#E5EAF0] px-4 py-3 active:opacity-80 ${
                unread ? "bg-[#E5F0FF]" : "bg-white"
            }`}
        >
            <View className="flex-row items-start gap-3">
                <NotiImage item={item} />

                <View className="flex-1">
                    <View className="mb-1 flex-row items-center justify-between">
                        <Text numberOfLines={1} className="text-[10px] font-bold text-[#587C8D]">
                            {item.bookingCode ? `Đơn #${item.bookingCode}` : "Thông báo"}
                        </Text>

                        {unread && <View className="h-2 w-2 rounded-full bg-red-500" />}
                    </View>

                    <View className="flex-row items-start">
                        <Text
                            className={`flex-1 text-[13px] leading-[19px] text-[#2F416D] ${
                                unread ? "font-semibold" : "font-normal"
                            }`}
                        >
                            {item.title}
                        </Text>
                        <ChevronRight size={15} color="#B1BEC9" />
                    </View>

                    {!!serviceLine && (
                        <Text numberOfLines={1} className="mt-0.5 text-[11px] text-[#0D9488]">
                            {serviceLine}
                        </Text>
                    )}

                    {!!item.content && (
                        <Text numberOfLines={2} className="mt-1 text-[11px] leading-[17px] text-[#7890A3]">
                            {item.content}
                        </Text>
                    )}

                    <View className="mt-1.5 flex-row items-center gap-1">
                        <Clock3 size={11} color="#9AAABA" />
                        <Text className="text-[10px] text-[#9AAABA]">
                            {formatNotiTime(item.eventOccurredAt || item.createdAt)}
                        </Text>
                    </View>
                </View>
            </View>
        </Pressable>
    );
}

// =========================================================
// BẢNG THÔNG BÁO
// =========================================================

export default function ProviderNotificationModal({ visible, onClose, navigation }: Props) {
    const { user } = useAuth();
    const { data, role } = useProviderNotifications();

    const {
        notifications,
        unreadCount,
        loading,
        refreshing,
        loadingMore,
        updating,
        hasMore,
        error,
        refresh,
        loadMore,
        markAsRead,
        markAllAsRead,
    } = data;

    const [filter, setFilter] = useState<NotiTab>("ALL");

    const tabs = useMemo(
        () => getNotiTabs(role, user?.role === USER_ROLES.PROVIDER_ORGANIZATION),
        [role, user?.role],
    );

    // Số chưa đọc từng thẻ
    const unreadByTab = useMemo(() => {
        const result: Record<string, number> = {};
        notifications.forEach((item) => {
            if (item.isRead === false) {
                const key = getNotiCategory(item);
                result[key] = (result[key] || 0) + 1;
            }
        });
        return result;
    }, [notifications]);

    const sections = useMemo(() => {
        const filtered =
            filter === "ALL"
                ? notifications
                : notifications.filter((item) => getNotiCategory(item) === filter);
        return groupNotiByDate(filtered);
    }, [notifications, filter]);

    const handlePress = async (item: any) => {
        if (item.isRead === false) {
            try {
                await markAsRead(item.notificationId);
            } catch (e) {
                console.error("MARK NOTIFICATION READ ERROR:", e);
            }
        }

        const target = getNotiTarget(item, role);

        if (!target) {
            Alert.alert("Thông báo", "Mục này chưa có trên ứng dụng di động.");
            return;
        }

        onClose();
        navigation.navigate(target.name, target.params);
    };

    const handleMarkAll = async () => {
        try {
            await markAllAsRead();
        } catch (e) {
            console.error("MARK ALL READ ERROR:", e);
        }
    };

    const showInitialLoading = loading && notifications.length === 0;

    return (
        <Modal
            visible={visible}
            animationType="slide"
            onRequestClose={onClose}
        >
            <SafeAreaProvider>
                <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-white">
                    {/* HEADER */}
                    <View className="border-b border-[#E5EAF0] px-4 pb-3 pt-2">
                        <View className="flex-row items-center justify-between">
                            <View className="flex-row items-center gap-2">
                                <Bell size={19} color="#2F416D" />
                                <Text className="text-[16px] font-bold text-[#2F416D]">Thông báo</Text>
                                {unreadCount > 0 && (
                                    <View className="rounded-full bg-red-500 px-2 py-0.5">
                                        <Text className="text-[10px] font-bold text-white">
                                            {unreadCount > 99 ? "99+" : unreadCount}
                                        </Text>
                                    </View>
                                )}
                            </View>

                            <Pressable onPress={onClose} className="rounded-lg p-1.5 active:bg-[#F1F5F9]">
                                <X size={20} color="#8296A7" />
                            </Pressable>
                        </View>

                        <View className="mt-2 flex-row items-center justify-between">
                            <Text className="text-[10px] text-[#8DA0B0]">Đơn hàng và hoạt động của bạn</Text>

                            <Pressable
                                onPress={handleMarkAll}
                                disabled={updating || unreadCount === 0}
                                className={`flex-row items-center gap-1 ${
                                    updating || unreadCount === 0 ? "opacity-40" : ""
                                }`}
                            >
                                {updating ? (
                                    <ActivityIndicator size="small" color="#587C8D" />
                                ) : (
                                    <CheckCheck size={13} color="#587C8D" />
                                )}
                                <Text className="text-[11px] text-[#587C8D]">Đánh dấu tất cả đã đọc</Text>
                            </Pressable>
                        </View>

                        {/* THẺ LỌC */}
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3">
                            {tabs.map((tab) => {
                                const active = filter === tab.key;
                                const count = tab.key === "ALL" ? unreadCount : unreadByTab[tab.key] || 0;

                                return (
                                    <Pressable
                                        key={tab.key}
                                        onPress={() => setFilter(tab.key)}
                                        className={`mr-1.5 flex-row items-center gap-1 rounded-full border px-3 py-1 ${
                                            active ? "border-[#2F416D] bg-[#2F416D]" : "border-[#E5EAF0] bg-white"
                                        }`}
                                    >
                                        <Text
                                            className={`text-[11px] font-semibold ${
                                                active ? "text-white" : "text-[#587C8D]"
                                            }`}
                                        >
                                            {tab.label}
                                        </Text>

                                        {count > 0 && (
                                            <View
                                                className={`rounded-full px-1.5 ${active ? "bg-white" : "bg-red-500"}`}
                                            >
                                                <Text
                                                    className={`text-[9px] font-bold ${
                                                        active ? "text-[#2F416D]" : "text-white"
                                                    }`}
                                                >
                                                    {count > 99 ? "99+" : count}
                                                </Text>
                                            </View>
                                        )}
                                    </Pressable>
                                );
                            })}
                        </ScrollView>
                    </View>

                    {/* DANH SÁCH */}
                    {showInitialLoading ? (
                        <View className="flex-1 items-center justify-center">
                            <ActivityIndicator color="#2F416D" />
                            <Text className="mt-2 text-[12px] text-[#8DA0B0]">Đang tải thông báo...</Text>
                        </View>
                    ) : (
                        <SectionList
                            sections={sections}
                            keyExtractor={(item, index) => String(item.notificationId ?? index)}
                            stickySectionHeadersEnabled
                            refreshControl={
                                <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} />
                            }
                            onEndReached={() => {
                                if (hasMore && !loadingMore) void loadMore();
                            }}
                            onEndReachedThreshold={0.3}
                            renderSectionHeader={({ section }) => (
                                <View className="border-y border-[#EFF2F5] bg-[#F8FAFC] px-4 py-2">
                                    <Text className="text-[10px] font-medium text-[#7890A3]">{section.title}</Text>
                                </View>
                            )}
                            renderItem={({ item }) => <NotiItem item={item} onPress={handlePress} />}
                            ListHeaderComponent={
                                error ? (
                                    <View className="mx-4 mt-3 rounded-lg border border-red-100 bg-red-50 p-3">
                                        <Text className="text-[11px] text-red-600">{error}</Text>
                                        <Pressable onPress={() => void refresh()}>
                                            <Text className="mt-1 text-[11px] text-red-600 underline">Thử lại</Text>
                                        </Pressable>
                                    </View>
                                ) : undefined
                            }
                            ListEmptyComponent={
                                <View className="items-center px-6 py-16">
                                    <View className="mb-3 rounded-full bg-[#F1F5F9] p-4">
                                        <Bell size={23} color="#8DA0B0" />
                                    </View>
                                    <Text className="text-[13px] font-medium text-[#2F416D]">
                                        {notifications.length === 0
                                            ? "Chưa có thông báo"
                                            : "Không có thông báo nào ở mục này."}
                                    </Text>
                                </View>
                            }
                            ListFooterComponent={
                                loadingMore ? (
                                    <View className="py-4">
                                        <ActivityIndicator color="#587C8D" />
                                    </View>
                                ) : undefined
                            }
                        />
                    )}
                </SafeAreaView>
            </SafeAreaProvider>
        </Modal>
    );
}
