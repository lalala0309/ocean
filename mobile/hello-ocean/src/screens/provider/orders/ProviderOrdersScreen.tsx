import {
    bookingDate,
    DISPLAY_TIME_ZONE,
} from "../../../utils/dateTime";

import {
    CalendarDays,
    ChevronRight,
    Clock3,
    Package,
    RefreshCcw,
    UserRound,
} from "lucide-react-native";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    DeviceEventEmitter,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useFocusEffect,
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import {
    getProviderBookings,
    type ProviderBooking,
} from "../../../api/BookingApi";

import {
    getProviderProfile,
} from "../../../api/ProviderApi";

import ProviderHeader from "../../../components/provider/ProviderHeader";
import { ORDER_NOTIFICATION_EVENT } from "../../../events/notificationEvents";

import {
    useAuth,
} from "../../../hooks/useAuth";

import ProviderLayout from "../../../layouts/ProviderLayout";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

type FilterKey =
    | "ALL"
    | "PENDING"
    | "UPCOMING"
    | "PROCESSING"
    | "COMPLETED"
    | "CANCELLED"
    | "BOOM";

const PROCESSING_STATUSES = [
    "CONFIRMED",
    "ON_THE_WAY",
    "ARRIVAL_CONFIRMING",
    "ARRIVED",
    "IN_PROGRESS",
    "COMPLETION_CONFIRMING",
];

const CANCELLED_STATUSES = [
    "CANCELLED",
    "REJECTED",
];

const FILTERS: {
    key: FilterKey;
    label: string;
}[] = [
    {
        key: "ALL",
        label: "Tất cả",
    },
    {
        key: "PENDING",
        label: "Chờ xác nhận",
    },
    {
        key: "UPCOMING",
        label: "Lịch sắp tới",
    },
    {
        key: "PROCESSING",
        label: "Đang thực hiện",
    },
    {
        key: "COMPLETED",
        label: "Hoàn thành",
    },
    {
        key: "CANCELLED",
        label: "Đã hủy",
    },
    {
        key: "BOOM",
        label: "BOOM",
    },
];

export default function ProviderOrdersScreen() {
    const navigation =
        useNavigation<
            NativeStackNavigationProp<
                ProviderStackParamList
            >
        >();

    const {
        user,
    } = useAuth();

    const isOrganization =
        user?.role ===
        "SERVICE_PROVIDER_ORGANIZATION";

    const [
        orders,
        setOrders,
    ] = useState<ProviderBooking[]>([]);

    const [
        activeFilter,
        setActiveFilter,
    ] = useState<FilterKey>("ALL");

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        refreshing,
        setRefreshing,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState<string | null>(null);

    const loadBookings =
        useCallback(
            async (
                isRefresh = false,
            ) => {
                try {
                    if (isRefresh) {
                        setRefreshing(true);
                    } else {
                        setLoading(true);
                    }

                    setError(null);

                    const authId =
                        user?.authId;

                    if (!authId) {
                        setOrders([]);

                        setError(
                            "Không tìm thấy thông tin tài khoản Provider.",
                        );

                        return;
                    }

                    console.log(
                        "PROVIDER AUTH ID:",
                        authId,
                    );

                    const profile =
                        await getProviderProfile(
                            authId,
                        );

                    console.log(
                        "PROVIDER PROFILE:",
                        profile,
                    );

                    if (!profile?.profileId) {
                        setOrders([]);

                        setError(
                            "Không tìm thấy hồ sơ nhà cung cấp.",
                        );

                        return;
                    }

                    console.log(
                        "PROVIDER PROFILE ID:",
                        profile.profileId,
                    );

                    const data =
                        await getProviderBookings(
                            profile.profileId,
                        );

                    console.log(
                        "PROVIDER BOOKINGS:",
                        data,
                    );

                    setOrders(
                        Array.isArray(data)
                            ? data
                            : [],
                    );
                } catch (err: any) {
                    console.error(
                        "LOAD PROVIDER BOOKINGS ERROR:",
                        err,
                    );

                    setOrders([]);

                    setError(
                        err?.response?.data
                            ?.message ??
                            err?.message ??
                            "Không thể tải danh sách đơn.",
                    );
                } finally {
                    setLoading(false);
                    setRefreshing(false);
                }
            },
            [user?.authId],
        );

    useFocusEffect(
        useCallback(() => {
            void loadBookings();
        }, [loadBookings]),
    );

    useEffect(() => {
        const sub = DeviceEventEmitter.addListener(
            ORDER_NOTIFICATION_EVENT,
            () => {
                void loadBookings(true);
            },
        );

        return () => sub.remove();
    }, [loadBookings]);

    const getCount = (
        key: FilterKey,
    ) => {
        if (key === "ALL") {
            return orders.length;
        }

        if (key === "UPCOMING") {
            return orders.filter(
                (order) =>
                    order.bookingType === "SCHEDULED" &&
                    order.status === "CONFIRMED",
            ).length;
        }

        if (key === "PROCESSING") {
            return orders.filter(
                (order) =>
                    PROCESSING_STATUSES.includes(
                        order.status,
                    ) &&
                    !(
                        !isOrganization &&
                        order.bookingType === "SCHEDULED" &&
                        order.status === "CONFIRMED"
                    ),
            ).length;
        }

        if (key === "CANCELLED") {
            return orders.filter(
                (order) =>
                    CANCELLED_STATUSES.includes(
                        order.status,
                    ),
            ).length;
        }

        return orders.filter(
            (order) =>
                order.status === key,
        ).length;
    };

    const filteredOrders =
        useMemo(() => {
            if (
                activeFilter === "ALL"
            ) {
                return orders;
            }

            if (activeFilter === "UPCOMING") {
                return orders.filter(
                    (order) =>
                        order.bookingType === "SCHEDULED" &&
                        order.status === "CONFIRMED",
                );
            }

            if (activeFilter === "PROCESSING") {
                return orders.filter(
                    (order) =>
                        PROCESSING_STATUSES.includes(
                            order.status,
                        ) &&
                        !(
                            !isOrganization &&
                            order.bookingType === "SCHEDULED" &&
                            order.status === "CONFIRMED"
                        ),
                );
            }

            if (
                activeFilter ===
                "CANCELLED"
            ) {
                return orders.filter(
                    (order) =>
                        CANCELLED_STATUSES.includes(
                            order.status,
                        ),
                );
            }

            return orders.filter(
                (order) =>
                    order.status ===
                    activeFilter,
            );
        }, [
            activeFilter,
            orders,
            isOrganization,
        ]);

    return (
        <ProviderLayout>
            <ProviderHeader/>

            <View className="flex-1 bg-[#F5EFEB]">
                <ScrollView
                    showsVerticalScrollIndicator={
                        false
                    }
                    contentContainerStyle={{
                        paddingBottom: 28,
                    }}
                >
                    {/* HEADER */}
                    <View className="px-5 pb-3 pt-5">
                        <View className="flex-row items-start justify-between">
                            <View className="flex-1 pr-4">
                                <Text className="text-[19px] font-bold text-[#2F416D]">
                                    Quản lý đơn
                                </Text>

                                <Text className="mt-1.5 text-[12px] leading-5 text-[#475569]">
                                    Theo dõi và xử lý
                                    các yêu cầu dịch vụ
                                    của khách hàng.
                                </Text>
                            </View>

                            <Pressable
                                disabled={
                                    refreshing
                                }
                                onPress={() =>
                                    void loadBookings(
                                        true,
                                    )
                                }
                                className="
                                    h-10
                                    w-10
                                    items-center
                                    justify-center
                                    rounded-xl
                                    border
                                    border-[#D9E6F2]
                                    bg-white
                                    active:opacity-70
                                "
                            >
                                {refreshing ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#2F416D"
                                    />
                                ) : (
                                    <RefreshCcw
                                        size={18}
                                        color="#2F416D"
                                    />
                                )}
                            </Pressable>
                        </View>
                    </View>

                    {/* FILTER */}
                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={
                            false
                        }
                        contentContainerStyle={{
                            paddingHorizontal: 20,
                            gap: 6,
                        }}
                    >
                        {FILTERS.filter(
                            (item) =>
                                item.key !== "UPCOMING" ||
                                !isOrganization,
                        ).map(
                            (item) => {
                                const active =
                                    item.key ===
                                    activeFilter;

                                const count =
                                    getCount(
                                        item.key,
                                    );

                                return (
                                    <Pressable
                                        key={
                                            item.key
                                        }
                                        onPress={() =>
                                            setActiveFilter(
                                                item.key,
                                            )
                                        }
                                        accessibilityRole="tab"
                                        accessibilityState={{ selected: active }}
                                        className={`
                                            flex-row
                                            items-center
                                            rounded-xl
                                            border
                                            px-3
                                            py-2.5
                                            ${
                                                active
                                                    ? "border-[#9DAFCD] bg-[#EAF0F8]"
                                                    : "border-[#D9E6F2] bg-white"
                                            }
                                        `}
                                    >
                                        <Text
                                            className={`text-[11px] font-semibold ${
                                                active
                                                    ? "text-[#2F416D]"
                                                    : "text-[#475569]"
                                            }`}
                                        >
                                            {
                                                item.label
                                            }
                                        </Text>

                                        <View
                                            className={`ml-1.5 min-w-[20px] items-center rounded-md px-1.5 py-0.5 ${
                                                active
                                                    ? "bg-[#D8E3F2]"
                                                    : "bg-[#EEF2F7]"
                                            }`}
                                        >
                                            <Text
                                                className={`text-[10px] font-bold ${
                                                    active
                                                        ? "text-[#2F416D]"
                                                        : "text-primary"
                                                }`}
                                            >
                                                {
                                                    count
                                                }
                                            </Text>
                                        </View>
                                    </Pressable>
                                );
                            },
                        )}
                    </ScrollView>

                    {/* LIST HEADER */}
                    <View className="mb-3 mt-5 flex-row items-center justify-between px-5">
                        <View className="flex-row items-center">
                            <View className="mr-2 h-4 w-1 rounded-full bg-[#2F416D]" />
                            <Text className="text-[15px] font-bold text-[#2F416D]">
                                Danh sách đơn
                            </Text>
                        </View>

                        <Text className="text-[11px] font-semibold text-[#475569]">
                            {
                                filteredOrders.length
                            }{" "}
                            đơn
                        </Text>
                    </View>

                    {/* LOADING */}
                    {loading && (
                        <View className="items-center px-5 py-12">
                            <ActivityIndicator
                                size="large"
                                color="#2F416D"
                            />

                            <Text className="mt-3 text-[12px] text-[#475569]">
                                Đang tải danh
                                sách đơn...
                            </Text>
                        </View>
                    )}

                    {/* ERROR */}
                    {!loading &&
                        error && (
                            <View className="mx-5 rounded-2xl border border-red-100 bg-white px-4 py-5">
                                <Text className="text-center text-[12px] font-semibold text-red-500">
                                    {error}
                                </Text>

                                <Pressable
                                    onPress={() =>
                                        void loadBookings()
                                    }
                                    className="mt-4 items-center rounded-xl bg-primary py-2.5 active:opacity-80"
                                >
                                    <Text className="text-[12px] font-bold text-white">
                                        Thử lại
                                    </Text>
                                </Pressable>
                            </View>
                        )}

                    {/* EMPTY */}
                    {!loading &&
                        !error &&
                        filteredOrders
                            .length ===
                            0 && (
                            <View className="mx-5 items-center rounded-2xl border border-[#D9E6F2] bg-white px-5 py-10">
                                <Package
                                    size={30}
                                    color="#94A3B8"
                                />

                                <Text className="mt-3 text-[13px] font-bold text-text">
                                    Không có đơn
                                    hàng
                                </Text>

                                <Text className="mt-1 text-center text-[11px] leading-5 text-[#475569]">
                                    Chưa có đơn
                                    phù hợp với
                                    trạng thái
                                    này.
                                </Text>
                            </View>
                        )}

                    {/* ORDER LIST */}
                    {!loading &&
                        !error &&
                        filteredOrders
                            .length >
                            0 && (
                            <View className="gap-3 px-5">
                                {filteredOrders.map(
                                    (
                                        order,
                                    ) => (
                                        <OrderCard
                                            key={
                                                order.bookingId
                                            }
                                            order={
                                                order
                                            }
                                            onPress={() =>
                                                navigation.navigate(
                                                    "ProviderOrderDetail",
                                                    {
                                                        bookingId:
                                                            order.bookingId,
                                                    },
                                                )
                                            }
                                        />
                                    ),
                                )}
                            </View>
                        )}
                </ScrollView>
            </View>
        </ProviderLayout>
    );
}

type OrderCardProps = {
    order: ProviderBooking;
    onPress?: () => void;
};

function OrderCard({
    order,
    onPress,
}: OrderCardProps) {
    return (
        <Pressable
            onPress={onPress}
            className="overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white active:opacity-80"
        >
            {/* Mã đơn và trạng thái */}
            <View className="flex-row items-center justify-between gap-2 border-b border-[#EAF0F5] px-3.5 py-2.5">
                <View className="flex-1 flex-row flex-wrap items-center gap-1.5">
                    <Text className="text-[12px] font-bold text-[#2F416D]">
                        #{order.bookingId}
                    </Text>

                    <View
                        className={`rounded-md border px-2 py-1 ${
                            order.bookingType === "SCHEDULED"
                                ? "border-violet-200 bg-violet-50"
                                : "border-blue-200 bg-blue-50"
                        }`}
                    >
                        <Text
                            className={`text-[9px] font-bold ${
                                order.bookingType === "SCHEDULED"
                                    ? "text-violet-600"
                                    : "text-blue-600"
                            }`}
                        >
                            {order.bookingType === "SCHEDULED"
                                ? "Đặt lịch trước"
                                : "Đặt ngay"}
                        </Text>
                    </View>
                </View>

                <StatusBadge status={order.status} />
            </View>

            {/* Dịch vụ và khách hàng */}
            <View className="px-3.5 py-3">
                <View className="flex-row items-center">
                    <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#EDF3F8]">
                        <Package size={20} color="#2F416D" />
                    </View>

                    <View className="ml-3 flex-1">
                        <Text
                            numberOfLines={2}
                            className="text-[14px] font-bold leading-5 text-[#2F416D]"
                        >
                            {order.serviceName ?? "Dịch vụ"}
                        </Text>

                        <Text
                            numberOfLines={2}
                            className="mt-0.5 text-[11px] text-[#64748B]"
                        >
                            {order.packageName ?? "Gói dịch vụ"}
                        </Text>
                    </View>

                    <ChevronRight size={17} color="#94A3B8" />
                </View>

                <View className="mt-3 flex-row items-center">
                    <UserRound size={14} color="#587C8D" />

                    <Text className="ml-2 flex-1 text-[11px] font-semibold text-[#475569]">
                        {order.customerName ?? "Chưa có tên khách"}
                    </Text>
                </View>

                {/* Lịch hẹn nổi bật nhẹ */}
                <View className="mt-2 flex-row items-center rounded-lg bg-[#F2F6FA] px-2.5 py-2">
                    <CalendarDays size={14} color="#587C8D" />

                    <Text className="ml-2 flex-1 text-[11px] font-semibold text-[#2F416D]">
                        {formatDateTime(order.scheduledTime, order.bookingType)}
                    </Text>
                </View>
            </View>

            {/* Tổng tiền và đường dẫn chi tiết */}
            <View className="flex-row items-center justify-between gap-2 border-t border-[#EAF0F5] px-3.5 py-2.5">
                <View className="flex-1 flex-row items-center">
                    <Clock3 size={13} color="#64748B" />

                    <Text className="ml-1.5 text-[10px] font-medium text-[#64748B]">
                        Xem chi tiết đơn
                    </Text>
                </View>

                <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    className="max-w-[55%] text-[17px] font-bold text-[#2F416D]"
                >
                    {formatMoney(order.totalPrice)}
                </Text>
            </View>
        </Pressable>
    );
}

function formatMoney(
    value?: number,
) {
    const number = Number(value ?? 0);

    if (!Number.isFinite(number)) {
        return "0đ";
    }

    return (
        number.toLocaleString(
            "vi-VN",
        ) + "đ"
    );
}

function formatDateTime(value?: string, bookingType?: string) {
    if (!value) {
        return "Chưa có lịch";
    }

    const date = bookingDate(value, bookingType);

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

function StatusBadge({
    status,
}: {
    status: string;
}) {
    if (status === "PENDING") {
        return (
            <View className="rounded-md bg-orange-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-orange-700">
                    Chờ xác nhận
                </Text>
            </View>
        );
    }

    if (status === "CONFIRMED") {
        return (
            <View className="rounded-md bg-blue-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-blue-600">
                    Đã xác nhận
                </Text>
            </View>
        );
    }

    if (
        status === "ON_THE_WAY"
    ) {
        return (
            <View className="rounded-md bg-blue-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-blue-600">
                    Đang đến
                </Text>
            </View>
        );
    }

    if (
        status ===
        "ARRIVAL_CONFIRMING"
    ) {
        return (
            <View className="rounded-md bg-blue-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-blue-600">
                    Chờ xác nhận đến
                </Text>
            </View>
        );
    }

    if (status === "ARRIVED") {
        return (
            <View className="rounded-md bg-blue-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-blue-600">
                    Đã tới nơi
                </Text>
            </View>
        );
    }

    if (status === "IN_PROGRESS") {
        return (
            <View className="rounded-md bg-indigo-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-indigo-600">
                    Đang thực hiện
                </Text>
            </View>
        );
    }

    if (
        status ===
        "COMPLETION_CONFIRMING"
    ) {
        return (
            <View className="rounded-md bg-amber-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-amber-800">
                    Chờ khách xác nhận
                </Text>
            </View>
        );
    }

    if (status === "COMPLETED") {
        return (
            <View className="rounded-md bg-emerald-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-emerald-700">
                    Hoàn thành
                </Text>
            </View>
        );
    }

    if (status === "REJECTED") {
        return (
            <View className="rounded-md bg-red-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-red-700">
                    Đã từ chối
                </Text>
            </View>
        );
    }

    if (status === "CANCELLED") {
        return (
            <View className="rounded-md bg-slate-100 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-slate-500">
                    Đã hủy
                </Text>
            </View>
        );
    }

    if (status === "BOOM") {
        return (
            <View className="rounded-md bg-rose-50 px-2.5 py-1">
                <Text className="text-[10px] font-semibold text-rose-600">
                    Khách không tiếp nhận
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-md bg-slate-100 px-2.5 py-1">
            <Text className="text-[10px] font-semibold text-slate-500">
                {status}
            </Text>
        </View>
    );
}