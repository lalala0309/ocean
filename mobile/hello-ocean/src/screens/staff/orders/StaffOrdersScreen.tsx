import {
    businessCalendarDate,
    bookingDate,
    DISPLAY_TIME_ZONE,
} from "../../../utils/dateTime";

import {
    CalendarDays,
    ChevronRight,
    Clock3,
    Package,
    Phone,
    RefreshCcw,
    UserRound,
} from "lucide-react-native";

import {
    useCallback,
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    DeviceEventEmitter,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import type {
    StaffStackParamList,
} from "../../../navigation/types";

import {
    getStaffBookings,
    type ProviderBooking,
} from "../../../api/BookingApi";

import StaffHeader from "../../../components/staff/StaffHeader";
import { ORDER_NOTIFICATION_EVENT } from "../../../events/notificationEvents";

import {
    useAuth,
} from "../../../hooks/useAuth";

const ACTIVE_STATUSES = [
    "ON_THE_WAY",
    "ARRIVAL_CONFIRMING",
    "ARRIVED",
    "IN_PROGRESS",
    "COMPLETION_CONFIRMING",
];

const HISTORY_STATUSES = [
    "COMPLETED",
    "CANCELLED",
    "REJECTED",
    "BOOM",
];

export default function StaffOrdersScreen() {
    const {
        user,
    } = useAuth();

    const [
        orders,
        setOrders,
    ] = useState<ProviderBooking[]>([]);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        refreshing,
        setRefreshing,
    ] = useState(false);

    const [
        activeTab,
        setActiveTab,
    ] = useState<
        "UPCOMING" | "ACTIVE" | "HISTORY"
    >("ACTIVE");

    const loadOrders =
        useCallback(async () => {
            if (!user?.authId) {
                setOrders([]);
                setLoading(false);
                return;
            }

            try {
                const data =
                    await getStaffBookings(
                        Number(user.authId),
                    );

                console.log(
                    "STAFF BOOKINGS:",
                    data,
                );

                setOrders(data ?? []);
            } catch (error) {
                console.error(
                    "LOAD STAFF BOOKINGS ERROR:",
                    error,
                );
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        }, [user?.authId]);

    useEffect(() => {
        void loadOrders();
    }, [loadOrders]);

    useEffect(() => {
        const sub = DeviceEventEmitter.addListener(
            ORDER_NOTIFICATION_EVENT,
            () => {
                void loadOrders();
            },
        );

        return () => sub.remove();
    }, [loadOrders]);

    const upcomingOrders = orders
        .filter(
            (order) =>
                order.bookingType === "SCHEDULED" &&
                order.status === "CONFIRMED"
        )
        .sort(
            (a, b) =>
                bookingDate(a.scheduledTime ?? 0, a.bookingType).getTime() -
                bookingDate(b.scheduledTime ?? 0, b.bookingType).getTime()
        );

    const activeOrders = orders.filter(
        (order) =>
            ACTIVE_STATUSES.includes(order.status)
    );

    const historyOrders = orders.filter(
        (order) =>
            HISTORY_STATUSES.includes(order.status)
    );

    const filteredOrders =
        activeTab === "UPCOMING"
            ? upcomingOrders
            : activeTab === "ACTIVE"
                ? activeOrders
                : historyOrders;

    const upcomingCount = upcomingOrders.length;
    const activeCount = activeOrders.length;
    const historyCount = historyOrders.length;

    if (loading) {
        return (
           <SafeAreaView className="flex-1 bg-[#F5EFEB]" style={{ backgroundColor: "#F5EFEB" }}>
                <StaffHeader />

                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#2F416D"
                    />

                    <Text className="mt-3 text-[11px] text-[#587C8D]">
                        Đang tải đơn được phân công...
                    </Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView edges={["top"]} className="flex-1 bg-[#F5EFEB]" style={{ backgroundColor: "#F5EFEB" }}>
            <StaffHeader />

            {/* Tiêu đề trang */}
            <View className="px-4 pb-3 pt-4">
                <View className="flex-row items-center justify-between">
                    <View className="flex-1 pr-3">
                        <Text className="text-[19px] font-bold text-[#2F416D]">
                            Đơn hàng
                        </Text>

                        <Text className="mt-1 text-[10px] text-[#587C8D]">
                            Theo dõi các đơn được nhà cung cấp phân công
                        </Text>
                    </View>

                    <Pressable
                        onPress={() => {
                            setRefreshing(true);
                            void loadOrders();
                        }}
                        className="h-9 w-9 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white active:opacity-70"
                    >
                        <RefreshCcw
                            size={17}
                            color="#2F416D"
                        />
                    </Pressable>
                </View>
            </View>

            {/* Bộ lọc đơn hàng và số lượng từng nhóm */}
            <View className="mb-3">
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ paddingHorizontal: 16, gap: 6 }}
                >
                    {([
                        { key: "UPCOMING", label: "Lịch sắp tới", count: upcomingCount },
                        { key: "ACTIVE", label: "Đang thực hiện", count: activeCount },
                        { key: "HISTORY", label: "Lịch sử", count: historyCount },
                    ] as const).map((tab) => {
                        const selected = activeTab === tab.key;

                        return (
                            <Pressable
                                key={tab.key}
                                onPress={() => setActiveTab(tab.key)}
                                accessibilityRole="tab"
                                accessibilityState={{ selected }}
                                className={`flex-row items-center rounded-xl border px-3 py-2.5 ${
                                    selected
                                        ? "border-[#9DAFCD] bg-[#EAF0F8]"
                                        : "border-[#D9E6F2] bg-white"
                                }`}
                            >
                                <Text className={`text-[11px] font-semibold ${selected ? "text-[#2F416D]" : "text-[#475569]"}`}>
                                    {tab.label}
                                </Text>
                                <View className={`ml-1.5 min-w-[20px] items-center rounded-md px-1.5 py-0.5 ${selected ? "bg-[#D8E3F2]" : "bg-[#EEF2F7]"}`}>
                                    <Text className="text-[10px] font-bold text-[#2F416D]">
                                        {tab.count}
                                    </Text>
                                </View>
                            </Pressable>
                        );
                    })}
                </ScrollView>
            </View>

            <ScrollView
                className="flex-1"
                style={{ backgroundColor: "#F5EFEB" }}
                showsVerticalScrollIndicator={
                    false
                }
                refreshControl={
                    <RefreshControl
                        refreshing={
                            refreshing
                        }
                        onRefresh={() => {
                            setRefreshing(
                                true,
                            );
                            void loadOrders();
                        }}
                        tintColor="#2F416D"
                    />
                }
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingBottom: 30,
                }}
            >
                {filteredOrders.length ===
                0 ? (
                    <View className="mt-8 items-center rounded-2xl border border-dashed border-[#CBD9E6] bg-white px-5 py-10">
                        <Package
                            size={30}
                            color="#94A3B8"
                        />

                        <Text className="mt-3 text-[13px] font-semibold text-[#2F416D]">
                            Không có đơn
                        </Text>

                        <Text className="mt-1 text-center text-[10px] leading-4 text-[#587C8D]">
                            Chưa có đơn phù hợp trong mục này.
                        </Text>
                    </View>
                ) : (
                    filteredOrders.map(
                        (order, index) => (
                            <StaffOrderCard
                                key={order.bookingId}
                                order={order}
                                isActive={
                                    activeTab === "ACTIVE"
                                        ? index === 0
                                        : true
                                }
                            />
                        ),
                    )
                )}
            </ScrollView>
        </SafeAreaView>
    );
}


function StaffOrderCard({
    order,
    isActive,
}: {
    order: ProviderBooking;
    isActive: boolean;
}) {
    const navigation =
        useNavigation<
            NativeStackNavigationProp<StaffStackParamList>
        >();

    const isScheduledUpcoming =
        order.bookingType === "SCHEDULED" &&
        order.status === "CONFIRMED";

    const dateBadge = getDateBadgeParts(order.scheduledTime, order.bookingType);

    return (
        <Pressable
            onPress={() =>
                navigation.navigate(
                    "StaffOrderDetail",
                    {
                        bookingId:
                            order.bookingId,
                    },
                )
            }
            className="
                mb-3
                overflow-hidden
                rounded-2xl
                border
                border-[#D9E6F2]
                bg-white
                active:opacity-80
            "
        >
            {/* Mã đơn, hình thức đặt và trạng thái */}
            <View className="flex-row items-center justify-between gap-2 border-b border-[#EAF0F5] px-3.5 py-2.5">
                <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
                    <Text className="text-[12px] font-bold text-[#2F416D]">
                        #{order.bookingId}
                    </Text>
                    <View className={`rounded-md border px-2 py-1 ${
                        order.bookingType === "SCHEDULED"
                            ? "border-violet-200 bg-violet-50"
                            : "border-blue-200 bg-blue-50"
                    }`}>
                        <Text className={`text-[9px] font-bold ${
                            order.bookingType === "SCHEDULED" ? "text-violet-600" : "text-blue-600"
                        }`}>
                            {order.bookingType === "SCHEDULED" ? "Đặt lịch trước" : "Đặt ngay"}
                        </Text>
                    </View>
                </View>
                {!isScheduledUpcoming && <StatusBadge status={order.status} />}
            </View>

            {/* Thông tin dịch vụ và lịch hẹn */}
            <View className="px-3.5 py-3">
                {isScheduledUpcoming && (
                    <View className="flex-row items-center rounded-xl bg-[#F2F6FA] p-2.5">
                        <View className="w-[64px] items-center justify-center rounded-lg bg-white px-1 py-2">
                            <Text className="text-[9px] font-bold text-[#587C8D]">
                                {dateBadge.weekday}
                            </Text>

                            <Text className="text-[20px] font-bold text-[#2F416D]">
                                {dateBadge.day}
                            </Text>

                            <Text className="text-[10px] text-[#587C8D]">
                                {dateBadge.monthYear}
                            </Text>
                        </View>

                        <View className="ml-3 flex-1 gap-1">
                            <Text
                                numberOfLines={1}
                                className="text-[13px] font-bold text-[#2F416D]"
                            >
                                {order.serviceName || "Dịch vụ"}
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="text-[10px] text-[#587C8D]"
                            >
                                Giờ hẹn: {formatDateTime(order.scheduledTime, order.bookingType)}
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="text-[10px] text-[#587C8D]"
                            >
                                Khách hàng: {order.customerName || "Chưa có tên khách"}
                            </Text>

                            <Text className="text-[10px] text-[#587C8D]">
                                Thời lượng: {order.durationMinutes ?? "--"} phút
                            </Text>
                        </View>
                    </View>
                )}

                {!isScheduledUpcoming && (
                    <>
                        <View className="flex-row items-start">
                            <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#EDF3F8]">
                                <Package
                                    size={21}
                                    color="#2F416D"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text
                                    numberOfLines={1}
                                    className="text-[14px] font-bold text-[#2F416D]"
                                >
                                    {order.serviceName ??
                                        "Dịch vụ"}
                                </Text>

                                <Text
                                    numberOfLines={1}
                                    className="mt-1 text-[11px] text-[#587C8D]"
                                >
                                    {order.packageName ??
                                        "Gói dịch vụ"}
                                </Text>

                                <Text
                                    numberOfLines={1}
                                    className="mt-1 text-[10px] text-[#64748B]"
                                >
                                    {order.providerName ??
                                        "Nhà cung cấp"}
                                </Text>
                            </View>

                            <ChevronRight
                                size={18}
                                color="#94A3B8"
                            />
                        </View>

                        <View className="mt-3 gap-2">
                            <View className="flex-row items-center">
                                <UserRound
                                    size={14}
                                    color="#587C8D"
                                />

                                <Text className="ml-2 text-[11px] text-[#587C8D]">
                                    {order.customerName ??
                                        "Chưa có tên khách"}
                                </Text>
                            </View>

                            <View className="flex-row items-center rounded-lg bg-[#F2F6FA] px-2.5 py-2">
                                <CalendarDays
                                    size={14}
                                    color="#587C8D"
                                />

                                <Text className="ml-2 text-[11px] text-[#587C8D]">
                                    {formatDateTime(order.scheduledTime, order.bookingType)}
                                </Text>
                            </View>
                        </View>
                    </>
                )}
            </View>
            

            {/* Tổng tiền và chi tiết đơn */}
            <View className="flex-row items-center justify-between gap-2 border-t border-[#EAF0F5] px-3.5 py-2.5">
                <View className="flex-row items-center">
                    <Clock3
                        size={13}
                        color="#94A3B8"
                    />

                    <Text className="ml-1.5 text-[10px] text-[#587C8D]">
                        Xem chi tiết đơn
                    </Text>
                </View>

                <Text numberOfLines={1} adjustsFontSizeToFit className="max-w-[55%] text-[17px] font-bold text-[#2F416D]">
                    {formatMoney(
                        order.totalPrice,
                    )}
                </Text>
            </View>
        </Pressable>
    );
}

function InfoLine({
    icon,
    label,
    value,
}: {
    icon: React.ReactNode;
    label: string;
    value: string;
}) {
    return (
        <View className="flex-row items-center">
            <View className="w-6">
                {icon}
            </View>

            <Text className="w-[78px] text-[10px] text-[#587C8D]">
                {label}
            </Text>

            <Text
                numberOfLines={1}
                className="flex-1 text-[10px] font-semibold text-[#2F416D]"
            >
                {value}
            </Text>
        </View>
    );
}

function StatusBadge({
    status,
}: {
    status: string;
}) {
    const normalized =
        String(status ?? "")
            .toUpperCase();

    let label =
        normalized;

    let className =
        "bg-slate-100 text-slate-500";

    if (
        normalized ===
        "ON_THE_WAY"
    ) {
        label =
            "Đang di chuyển";
        className =
            "bg-blue-50 text-blue-600";
    }

    if (
        normalized ===
        "ARRIVAL_CONFIRMING"
    ) {
        label =
            "Chờ khách xác nhận";
        className =
            "bg-blue-50 text-blue-600";
    }

    if (
        normalized ===
        "ARRIVED"
    ) {
        label =
            "Đã đến nơi";
        className =
            "bg-indigo-50 text-indigo-600";
    }

    if (
        normalized ===
        "IN_PROGRESS"
    ) {
        label =
            "Đang thực hiện";
        className =
            "bg-indigo-50 text-indigo-600";
    }

    if (
        normalized ===
        "COMPLETION_CONFIRMING"
    ) {
        label =
            "Chờ hoàn thành";
        className =
            "bg-amber-50 text-amber-600";
    }

    if (
        normalized ===
        "COMPLETED"
    ) {
        label =
            "Hoàn thành";
        className =
            "bg-emerald-50 text-emerald-600";
    }

    if (
        normalized ===
        "BOOM"
    ) {
        label =
            "Khách không tiếp nhận";
        className =
            "bg-rose-50 text-rose-600";
    }

    if (normalized === "CANCELLED") {
        label = "Đã hủy";
        className = "bg-slate-100 text-slate-500";
    }

    if (normalized === "REJECTED") {
        label = "Đã từ chối";
        className = "bg-red-50 text-red-700";
    }

    return (
        <View
            className={`rounded-md px-2.5 py-1 ${className}`}
        >
            <Text
                className={`text-[10px] font-semibold ${className
                    .split(" ")
                    .find(
                        (item) =>
                            item.startsWith(
                                "text-",
                            ),
                    )}`}
            >
                {label}
            </Text>
        </View>
    );
}

function getDateBadgeParts(value?: string, bookingType?: string) {
    if (!value) {
        return {
            weekday: "---",
            day: "--",
            monthYear: "--/----",
        };
    }

    const date = bookingDate(value, bookingType);

    if (Number.isNaN(date.getTime())) {
        return {
            weekday: "---",
            day: "--",
            monthYear: "--/----",
        };
    }

    const weekdays = [
        "CHỦ NHẬT",
        "THỨ HAI",
        "THỨ BA",
        "THỨ TƯ",
        "THỨ NĂM",
        "THỨ SÁU",
        "THỨ BẢY",
    ];

    return {
        weekday: weekdays[businessCalendarDate(date).getDay()],
        day: String(businessCalendarDate(date).getDate()).padStart(2, "0"),
        monthYear: `${String(businessCalendarDate(date).getMonth() + 1).padStart(2, "0")}/${businessCalendarDate(date).getFullYear()}`,
    };
}

function formatDateTime(value?: string, bookingType?: string) {
    if (!value) {
        return "Chưa có lịch";
    }

    const date =
        bookingDate(value, bookingType);

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return "Chưa có lịch";
    }

    return date.toLocaleString(
        "vi-VN",
        { timeZone: DISPLAY_TIME_ZONE, 
            hour: "2-digit",
            minute: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        },
    );
}

function formatMoney(
    value?: number | null,
) {
    return (
        Number(
            value ?? 0,
        ).toLocaleString(
            "vi-VN",
        ) + "đ"
    );
}