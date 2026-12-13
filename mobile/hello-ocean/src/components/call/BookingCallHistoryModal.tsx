import {
    apiDate,
    DISPLAY_TIME_ZONE,
} from "../../utils/dateTime";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    FlatList,
    Modal,
    Pressable,
    Text,
    View,
} from "react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import {
    Clock3,
    History,
    Phone,
    PhoneIncoming,
    PhoneMissed,
    PhoneOff,
    PhoneOutgoing,
    X,
} from "lucide-react-native";

import {
    getBookingCallHistory,
    type CallSession,
} from "../../api/CallApi";

import {
    useAuth,
} from "../../hooks/useAuth";

import {
    useCall,
} from "../../contexts/CallContext";

// Số dòng hiện thêm mỗi lần
const PAGE_SIZE = 10;

// Nhãn và màu theo trạng thái cuộc gọi (giống web)
const STATUS_INFO: Record<
    string,
    { label: string; bg: string; color: string }
> = {
    RINGING: { label: "Đang đổ chuông", bg: "#EFF6FF", color: "#2563EB" },
    ACCEPTED: { label: "Đang gọi", bg: "#ECFDF5", color: "#059669" },
    ENDED: { label: "Đã kết thúc", bg: "#F1F5F9", color: "#475569" },
    MISSED: { label: "Cuộc gọi nhỡ", bg: "#FFF1F2", color: "#E11D48" },
    REJECTED: { label: "Đã từ chối", bg: "#FFF7ED", color: "#EA580C" },
    CANCELLED: { label: "Đã hủy", bg: "#F8FAFC", color: "#64748B" },
};

function timeOf(call: CallSession) {
    const value = apiDate(
        call.startedAt ?? call.createdAt ?? 0,
    ).getTime();

    return Number.isNaN(value) ? 0 : value;
}

function formatDateTime(value?: string | null) {
    if (!value) return "—";

    const date = apiDate(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function formatDuration(value?: number | null) {
    const total = Math.max(0, Number(value) || 0);
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;

    if (hours > 0) return `${hours} giờ ${minutes} phút ${seconds} giây`;
    if (minutes > 0) return `${minutes} phút ${seconds} giây`;

    return `${seconds} giây`;
}

type Props = {
    visible: boolean;
    bookingId: number;
    onClose: () => void;
};

export default function BookingCallHistoryModal({
    visible,
    bookingId,
    onClose,
}: Props) {
    const { user } = useAuth();
    const call = useCall();

    const myId = Number(user?.authId);

    // Toàn bộ dữ liệu tải về (đã sắp xếp)
    const [allCalls, setAllCalls] = useState<CallSession[]>([]);

    // Số dòng đang hiển thị
    const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

    const [loading, setLoading] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    // Chặn 2 lần gọi API chồng nhau
    const runningRef = useRef(false);

    const loadHistory = useCallback(
        async (mode: "first" | "refresh") => {
            if (runningRef.current) return;

            runningRef.current = true;

            if (mode === "first") setLoading(true);
            if (mode === "refresh") setRefreshing(true);

            try {
                const data = await getBookingCallHistory(bookingId);

                // Mới nhất lên trên
                setAllCalls(
                    [...data].sort((a, b) => timeOf(b) - timeOf(a)),
                );

                setError("");
            } catch (e: any) {
                setError(
                    e?.response?.data?.message ??
                        e?.message ??
                        "Không thể tải lịch sử cuộc gọi.",
                );
            } finally {
                runningRef.current = false;
                setLoading(false);
                setRefreshing(false);
            }
        },
        [bookingId],
    );

    // Mỗi lần mở modal: tải lại, quay về 10 dòng đầu
    useEffect(() => {
        if (!visible) return;

        setAllCalls([]);
        setVisibleCount(PAGE_SIZE);
        setError("");

        void loadHistory("first");
    }, [visible, loadHistory]);

    // Cuộc gọi vừa kết thúc -> làm mới danh sách
    const currentCallId = call?.current?.callSessionId ?? null;
    const prevCallIdRef = useRef<number | null>(null);

    useEffect(() => {
        const prev = prevCallIdRef.current;

        prevCallIdRef.current = currentCallId;

        if (visible && prev !== null && currentCallId === null) {
            void loadHistory("refresh");
        }
    }, [currentCallId, visible, loadHistory]);

    // Chỉ đưa vào FlatList phần đang hiển thị
    const shownCalls = useMemo(
        () => allCalls.slice(0, visibleCount),
        [allCalls, visibleCount],
    );

    const hasMore = visibleCount < allCalls.length;

    const missedToMe = useMemo(
        () =>
            allCalls.filter(
                (x) =>
                    String(x.status ?? "").toUpperCase() === "MISSED" &&
                    Number(x.receiverId) === myId,
            ).length,
        [allCalls, myId],
    );

    const showMore = () => {
        if (!hasMore || loading) return;

        setVisibleCount((n) => n + PAGE_SIZE);
    };

    const renderItem = ({ item }: { item: CallSession }) => {
        const status = String(item.status ?? "").toUpperCase();

        const info = STATUS_INFO[status] ?? {
            label: status || "Không xác định",
            bg: "#F8FAFC",
            color: "#64748B",
        };

        const outgoing = Number(item.callerId) === myId;
        const incoming = Number(item.receiverId) === myId;

        const title = outgoing
            ? "Cuộc gọi đi"
            : incoming
              ? "Cuộc gọi đến"
              : "Cuộc gọi";

        const Icon =
            status === "MISSED"
                ? PhoneMissed
                : status === "REJECTED" || status === "CANCELLED"
                  ? PhoneOff
                  : outgoing
                    ? PhoneOutgoing
                    : incoming
                      ? PhoneIncoming
                      : Phone;

        return (
            <View className="mb-2 flex-row items-center rounded-xl border border-slate-200 bg-white p-3">
                <View className="h-9 w-9 items-center justify-center rounded-full bg-[#F0F4F8]">
                    <Icon size={15} color={info.color} />
                </View>

                <View className="ml-3 flex-1">
                    <View className="flex-row flex-wrap items-center">
                        <Text className="mr-2 text-[12px] font-bold text-[#2F416D]">
                            {title}
                        </Text>

                        <View
                            style={{ backgroundColor: info.bg }}
                            className="rounded-full px-2 py-0.5"
                        >
                            <Text
                                style={{ color: info.color }}
                                className="text-[9px] font-bold"
                            >
                                {info.label}
                            </Text>
                        </View>
                    </View>

                    <View className="mt-1.5 flex-row items-center">
                        <Clock3 size={11} color="#64748B" />

                        <Text className="ml-1 text-[10px] text-slate-500">
                            {formatDateTime(item.startedAt ?? item.createdAt)}
                        </Text>

                        <Text className="ml-3 text-[10px] text-slate-500">
                            Thời lượng:{" "}
                            <Text className="font-bold text-[#2F416D]">
                                {formatDuration(item.durationSeconds)}
                            </Text>
                        </Text>
                    </View>
                </View>
            </View>
        );
    };

    const header = (
        <View className="flex-row gap-2 pb-3">
            <View className="flex-1 rounded-xl bg-[#F4F7FC] px-3 py-2.5">
                <Text className="text-[10px] text-[#71829E]">
                    Tổng cuộc gọi
                </Text>

                <Text className="mt-1 text-[18px] font-bold text-[#2F416D]">
                    {allCalls.length}
                </Text>
            </View>

            <View
                className={`flex-1 rounded-xl px-3 py-2.5 ${
                    missedToMe > 0 ? "bg-rose-50" : "bg-[#F4F7FC]"
                }`}
            >
                <Text
                    className={`text-[10px] ${
                        missedToMe > 0 ? "text-rose-600" : "text-[#71829E]"
                    }`}
                >
                    Cuộc gọi nhỡ đến bạn
                </Text>

                <Text
                    className={`mt-1 text-[18px] font-bold ${
                        missedToMe > 0 ? "text-rose-600" : "text-[#2F416D]"
                    }`}
                >
                    {missedToMe}
                </Text>
            </View>
        </View>
    );

    const footer = hasMore ? (
        <Pressable
            onPress={showMore}
            className="mt-1 items-center rounded-xl border border-[#CBD9E6] py-2.5 active:opacity-70"
        >
            <Text className="text-[12px] font-semibold text-[#2F416D]">
                Xem thêm ({allCalls.length - visibleCount} cuộc gọi)
            </Text>
        </Pressable>
    ) : undefined;

    const empty = loading ? (
        <View className="items-center py-10">
            <ActivityIndicator size="small" color="#2F416D" />

            <Text className="mt-2 text-[11px] text-slate-500">
                Đang tải...
            </Text>
        </View>
    ) : error ? (
        <View className="rounded-xl border border-red-200 bg-red-50 p-3">
            <Text className="text-[11px] text-red-600">{error}</Text>

            <Pressable
                onPress={() => void loadHistory("first")}
                className="mt-2 self-start rounded-lg border border-red-200 bg-white px-3 py-1.5"
            >
                <Text className="text-[11px] font-bold text-red-600">
                    Thử lại
                </Text>
            </Pressable>
        </View>
    ) : (
        <View className="items-center py-10">
            <View className="h-10 w-10 items-center justify-center rounded-full bg-slate-100">
                <Phone size={17} color="#94A3B8" />
            </View>

            <Text className="mt-2 text-[12px] font-bold text-slate-600">
                Chưa có cuộc gọi
            </Text>
        </View>
    );

    return (
        <Modal
            visible={visible}
            transparent
            animationType="slide"
            onRequestClose={onClose}
        >
            <View className="flex-1 justify-end bg-black/40">
                {/* Bấm vùng tối phía trên để đóng */}
                <Pressable className="flex-1" onPress={onClose} />

                <SafeAreaView
                    edges={["bottom"]}
                    className="h-[80%] rounded-t-3xl bg-white"
                >
                    {/* HEADER */}
                    <View className="flex-row items-center border-b border-[#E8EEF6] px-4 py-3">
                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EAF0F9]">
                            <History size={18} color="#2F416D" />
                        </View>

                        <View className="ml-2.5 flex-1">
                            <Text className="text-[14px] font-bold text-[#2F416D]">
                                Lịch sử cuộc gọi
                            </Text>

                            <Text className="mt-0.5 text-[10px] text-[#8292AB]">
                                Đơn #SO{bookingId}
                            </Text>
                        </View>

                        <Pressable
                            onPress={onClose}
                            accessibilityLabel="Đóng"
                            className="h-9 w-9 items-center justify-center rounded-lg active:bg-slate-100"
                        >
                            <X size={20} color="#64748B" />
                        </Pressable>
                    </View>

                    {/* DANH SÁCH HIỆN DẦN */}
                    <FlatList
                        data={shownCalls}
                        keyExtractor={(item, index) =>
                            String(item.callSessionId ?? index)
                        }
                        renderItem={renderItem}
                        contentContainerStyle={{ padding: 16 }}
                        ListHeaderComponent={
                            allCalls.length > 0 ? header : undefined
                        }
                        ListEmptyComponent={empty}
                        ListFooterComponent={footer}
                        onEndReached={showMore}
                        onEndReachedThreshold={0.3}
                        refreshing={refreshing}
                        onRefresh={() => void loadHistory("refresh")}
                        showsVerticalScrollIndicator={false}
                    />
                </SafeAreaView>
            </View>
        </Modal>
    );
}
