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
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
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
                    <View className="px-5 pb-4 pt-6">
                        <View className="flex-row items-start justify-between">
                            <View className="flex-1 pr-4">
                                <Text className="text-[24px] font-black text-primary">
                                    Quản lý đơn
                                </Text>

                                <Text className="mt-1.5 text-[12px] leading-5 text-text-secondary">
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
                                    border-border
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
                            gap: 8,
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
                                        className={`
                                            flex-row
                                            items-center
                                            rounded-full
                                            border
                                            px-3.5
                                            py-2
                                            ${
                                                active
                                                    ? "border-primary bg-primary"
                                                    : "border-border bg-white"
                                            }
                                        `}
                                    >
                                        <Text
                                            className={`text-[11px] font-bold ${
                                                active
                                                    ? "text-white"
                                                    : "text-text-secondary"
                                            }`}
                                        >
                                            {
                                                item.label
                                            }
                                        </Text>

                                        <View
                                            className={`ml-1.5 min-w-[20px] items-center rounded-full px-1.5 py-0.5 ${
                                                active
                                                    ? "bg-white/15"
                                                    : "bg-[#EEF2F7]"
                                            }`}
                                        >
                                            <Text
                                                className={`text-[9px] font-bold ${
                                                    active
                                                        ? "text-white"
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
                    <View className="mb-3 mt-6 flex-row items-center justify-between px-5">
                        <Text className="text-[16px] font-bold text-text">
                            Danh sách đơn
                        </Text>

                        <Text className="text-[11px] font-semibold text-text-secondary">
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

                            <Text className="mt-3 text-[12px] text-text-secondary">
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
                            <View className="mx-5 items-center rounded-2xl border border-border bg-white px-5 py-10">
                                <Package
                                    size={30}
                                    color="#94A3B8"
                                />

                                <Text className="mt-3 text-[13px] font-bold text-text">
                                    Không có đơn
                                    hàng
                                </Text>

                                <Text className="mt-1 text-center text-[11px] leading-5 text-text-secondary">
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
            className="
                overflow-hidden
                rounded-2xl
                border
                border-border
                bg-white
                active:opacity-80
            "
        >
            {/* TOP */}
            <View className="flex-row items-center justify-between border-b border-border px-4 py-3">
                <View className="flex-1 flex-row items-center gap-2">
                    <Text className="text-[12px] font-black text-primary">
                        #SO{order.bookingId}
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

            {/* BODY */}
            <View className="p-4">
                <View className="flex-row items-start">
                    <View className="h-12 w-12 items-center justify-center rounded-xl bg-[#EEF2F7]">
                        <Package
                            size={21}
                            color="#2F416D"
                        />
                    </View>

                    <View className="ml-3 flex-1">
                        <Text
                            numberOfLines={1}
                            className="text-[14px] font-bold text-text"
                        >
                            {order.serviceName ??
                                "Dịch vụ"}
                        </Text>

                        <Text
                            numberOfLines={1}
                            className="mt-1 text-[11px] text-text-secondary"
                        >
                            {order.packageName ??
                                "Gói dịch vụ"}
                        </Text>
                    </View>

                    <ChevronRight
                        size={18}
                        color="#94A3B8"
                    />
                </View>

                <View className="mt-4 gap-2">
                    <View className="flex-row items-center">
                        <UserRound
                            size={14}
                            color="#587C8D"
                        />

                        <Text className="ml-2 text-[11px] text-text-secondary">
                            {order.customerName ??
                                "Chưa có tên khách"}
                        </Text>
                    </View>

                    <View className="flex-row items-center">
                        <CalendarDays
                            size={14}
                            color="#587C8D"
                        />

                        <Text className="ml-2 text-[11px] text-text-secondary">
                            {formatDateTime(
                                order.scheduledTime,
                            )}
                        </Text>
                    </View>
                </View>
            </View>

            {/* PRICE */}
            <View className="flex-row items-center justify-between border-t border-border bg-[#FAFAFA] px-4 py-3">
                <View className="flex-row items-center">
                    <Clock3
                        size={13}
                        color="#94A3B8"
                    />

                    <Text className="ml-1.5 text-[10px] text-text-secondary">
                        Xem chi tiết đơn
                    </Text>
                </View>

                <Text className="text-[15px] font-black text-red-500">
                    {formatMoney(
                        order.totalPrice,
                    )}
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

function formatDateTime(
    value?: string,
) {
    if (!value) {
        return "Chưa có lịch";
    }

    const date = new Date(value);

    if (
        Number.isNaN(
            date.getTime(),
        )
    ) {
        return "Chưa có lịch";
    }

    return date.toLocaleString(
        "vi-VN",
        {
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
            <View className="rounded-full bg-orange-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-orange-500">
                    Chờ xác nhận
                </Text>
            </View>
        );
    }

    if (status === "CONFIRMED") {
        return (
            <View className="rounded-full bg-blue-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-blue-600">
                    Đã xác nhận
                </Text>
            </View>
        );
    }

    if (
        status === "ON_THE_WAY"
    ) {
        return (
            <View className="rounded-full bg-blue-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-blue-600">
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
            <View className="rounded-full bg-blue-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-blue-600">
                    Chờ xác nhận đến
                </Text>
            </View>
        );
    }

    if (status === "ARRIVED") {
        return (
            <View className="rounded-full bg-blue-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-blue-600">
                    Đã tới nơi
                </Text>
            </View>
        );
    }

    if (status === "IN_PROGRESS") {
        return (
            <View className="rounded-full bg-indigo-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-indigo-600">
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
            <View className="rounded-full bg-yellow-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-yellow-600">
                    Chờ khách xác nhận
                </Text>
            </View>
        );
    }

    if (status === "COMPLETED") {
        return (
            <View className="rounded-full bg-emerald-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-emerald-600">
                    Hoàn thành
                </Text>
            </View>
        );
    }

    if (status === "REJECTED") {
        return (
            <View className="rounded-full bg-red-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-red-500">
                    Đã từ chối
                </Text>
            </View>
        );
    }

    if (status === "CANCELLED") {
        return (
            <View className="rounded-full bg-slate-100 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-slate-500">
                    Đã hủy
                </Text>
            </View>
        );
    }

    if (status === "BOOM") {
        return (
            <View className="rounded-full bg-rose-50 px-2.5 py-1">
                <Text className="text-[10px] font-bold text-rose-600">
                    Khách không tiếp nhận
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-full bg-slate-100 px-2.5 py-1">
            <Text className="text-[10px] font-bold text-slate-500">
                {status}
            </Text>
        </View>
    );
}