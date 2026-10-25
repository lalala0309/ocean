import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    ChevronDown,
    X,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminBookingListItem from "../../../components/admin/bookings/AdminBookingListItem";
import AdminEmptyState from "../../../components/admin/common/AdminEmptyState";
import AdminFilterChip from "../../../components/admin/common/AdminFilterChip";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";
import AdminSearchBar from "../../../components/admin/common/AdminSearchBar";
import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";
import type {
    AdminBooking,
    AdminBookingStatus,
    AdminPaymentMethod,
} from "../../../types/admin/booking";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminBookings"
    >;

type BookingStatusFilter =
    | "ALL"
    | AdminBookingStatus;

type PaymentMethodFilter =
    | "ALL"
    | AdminPaymentMethod;

const mockBookings: AdminBooking[] = [
    {
        bookingId: 501,
        hasAcceptance: false, bookingCode: "BK-20260806-0501",

        status: "IN_PROGRESS",

        customerId: 7,
        customerName:
            "Nguyễn Minh Thư",
        customerAvatarUrl: null,

        providerId: 201,
        providerName:
            "Minh Anh Home Care",
        providerAvatarUrl: null,

        serviceId: 1001,
        serviceName:
            "Vệ sinh nhà theo giờ",
        serviceImageUrl:
            "https://picsum.photos/seed/booking-501/500/500",

        packageId: 1,
        packageName: "Gói 2 giờ",

        province: "Cần Thơ",
        ward: "An Khánh",
        address:
            "123 Nguyễn Văn Cừ, phường An Khánh, Cần Thơ",

        paymentMethod: "ONLINE",
        paymentStatus: "PAID",

        totalAmount: 150000,

        createdAt:
            "2026-08-06T08:30:00",
        updatedAt:
            "2026-08-06T09:40:00",
    },
    {
        bookingId: 502,
        hasAcceptance: false, bookingCode: "BK-20260806-0502",

        status: "PENDING_PROVIDER",

        customerId: 12,
        customerName:
            "Trần Hoàng Nam",
        customerAvatarUrl: null,

        providerId: 202,
        providerName:
            "Ocean Service Cần Thơ",
        providerAvatarUrl: null,

        serviceId: 1003,
        serviceName:
            "Vệ sinh máy lạnh",
        serviceImageUrl:
            "https://picsum.photos/seed/booking-502/500/500",

        packageId: 3,
        packageName:
            "Gói vệ sinh tiêu chuẩn",

        province: "Cần Thơ",
        ward: "Hưng Lợi",
        address:
            "45 đường 3/2, phường Hưng Lợi, Cần Thơ",

        paymentMethod: "COD",
        paymentStatus: "UNPAID",

        totalAmount: 120000,

        createdAt:
            "2026-08-06T10:20:00",
        updatedAt:
            "2026-08-06T10:20:00",
    },
    {
        bookingId: 503,
        hasAcceptance: false, bookingCode: "BK-20260805-0503",

        status: "COMPLETED",

        customerId: 19,
        customerName:
            "Lê Thu Trang",
        customerAvatarUrl: null,

        providerId: 201,
        providerName:
            "Minh Anh Home Care",
        providerAvatarUrl: null,

        serviceId: 1004,
        serviceName:
            "Giặt sofa tại nhà",
        serviceImageUrl:
            "https://picsum.photos/seed/booking-503/500/500",

        packageId: 4,
        packageName:
            "Gói sofa 3 chỗ",

        province: "Cần Thơ",
        ward: "Hưng Phú",
        address:
            "Khu dân cư Hưng Phú, Cần Thơ",

        paymentMethod: "ONLINE",
        paymentStatus: "PAID",

        totalAmount: 300000,

        createdAt:
            "2026-08-05T13:10:00",
        updatedAt:
            "2026-08-05T16:30:00",
    },
    {
        bookingId: 504,
        hasAcceptance: false, bookingCode: "BK-20260805-0504",

        status: "BOOM",

        customerId: 25,
        customerName:
            "Phạm Quốc Huy",
        customerAvatarUrl: null,

        providerId: 202,
        providerName:
            "Ocean Service Cần Thơ",
        providerAvatarUrl: null,

        serviceId: 1006,
        serviceName:
            "Sửa máy lạnh không lạnh",
        serviceImageUrl:
            "https://picsum.photos/seed/booking-504/500/500",

        packageId: 6,
        packageName:
            "Gói kiểm tra và sửa chữa",

        province: "Cần Thơ",
        ward: "Bình Thủy",
        address:
            "Phường Bình Thủy, Cần Thơ",

        paymentMethod: "COD",
        paymentStatus: "UNPAID",

        totalAmount: 350000,

        createdAt:
            "2026-08-05T07:45:00",
        updatedAt:
            "2026-08-05T09:20:00",
    },
    {
        bookingId: 505,
        hasAcceptance: false, bookingCode: "BK-20260804-0505",

        status: "DISPUTED",

        customerId: 31,
        customerName:
            "Đỗ Tuấn Kiệt",
        customerAvatarUrl: null,

        providerId: 203,
        providerName:
            "An Phát Repair",
        providerAvatarUrl: null,

        serviceId: 1007,
        serviceName:
            "Sửa máy giặt không vắt",
        serviceImageUrl:
            "https://picsum.photos/seed/booking-505/500/500",

        packageId: 8,
        packageName:
            "Gói sửa chữa tiêu chuẩn",

        province: "Cần Thơ",
        ward: "Bình Thủy",
        address:
            "Phường Bình Thủy, Cần Thơ",

        paymentMethod: "ONLINE",
        paymentStatus: "PAID",

        totalAmount: 420000,

        createdAt:
            "2026-08-04T14:15:00",
        updatedAt:
            "2026-08-05T08:30:00",
    },
];

const statusFilters: {
    key: BookingStatusFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả",
        },
        {
            key: "PENDING_PROVIDER",
            label: "Chờ nhận",
        },
        {
            key: "IN_PROGRESS",
            label: "Đang làm",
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
        {
            key: "DISPUTED",
            label: "Tranh chấp",
        },
    ];

const paymentMethods: {
    key: PaymentMethodFilter;
    label: string;
}[] = [
        {
            key: "ALL",
            label: "Tất cả phương thức",
        },
        {
            key: "ONLINE",
            label: "Thanh toán Online",
        },
        {
            key: "COD",
            label: "Thanh toán COD",
        },
    ];

export default function AdminBookingsScreen({
    navigation,
}: Props) {
    const [
        keyword,
        setKeyword,
    ] = useState("");

    const [
        activeStatus,
        setActiveStatus,
    ] =
        useState<BookingStatusFilter>(
            "ALL",
        );

    const [
        paymentMethod,
        setPaymentMethod,
    ] =
        useState<PaymentMethodFilter>(
            "ALL",
        );

    const [
        paymentModalVisible,
        setPaymentModalVisible,
    ] = useState(false);

    const filteredBookings =
        useMemo(() => {
            const normalizedKeyword =
                keyword
                    .trim()
                    .toLowerCase();

            return mockBookings.filter(
                (booking) => {
                    const matchesKeyword =
                        normalizedKeyword
                            .length === 0 ||
                        booking.bookingCode
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        booking.customerName
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        booking.providerName
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        booking.serviceName
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            );

                    const matchesStatus =
                        activeStatus ===
                        "ALL" ||
                        booking.status ===
                        activeStatus;

                    const matchesPayment =
                        paymentMethod ===
                        "ALL" ||
                        booking.paymentMethod ===
                        paymentMethod;

                    return (
                        matchesKeyword &&
                        matchesStatus &&
                        matchesPayment
                    );
                },
            );
        }, [
            keyword,
            activeStatus,
            paymentMethod,
        ]);

    const getStatusCount = (
        status: BookingStatusFilter,
    ) => {
        if (status === "ALL") {
            return mockBookings.length;
        }

        return mockBookings.filter(
            (booking) =>
                booking.status === status,
        ).length;
    };

    const resetFilters = () => {
        setKeyword("");
        setActiveStatus("ALL");
        setPaymentMethod("ALL");
    };

    const selectedPaymentLabel =
        paymentMethods.find(
            (item) =>
                item.key ===
                paymentMethod,
        )?.label ??
        "Tất cả phương thức";

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Booking"
                subtitle={`${mockBookings.length} Booking`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-4 pb-10 pt-4"
                showsVerticalScrollIndicator={
                    false
                }
                keyboardShouldPersistTaps="handled"
            >
                <AdminSearchBar
                    value={keyword}
                    placeholder="Tìm mã Booking, khách hàng..."
                    onChangeText={
                        setKeyword
                    }
                    onClear={() => {
                        setKeyword("");
                    }}
                />

                <Pressable
                    onPress={() => {
                        setPaymentModalVisible(
                            true,
                        );
                    }}
                    className="mb-4 flex-row items-center rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                >
                    <View className="flex-1">
                        <Text className="text-[11px] font-semibold text-text-secondary">
                            Phương thức thanh toán
                        </Text>

                        <Text className="mt-1 text-sm font-black text-text">
                            {
                                selectedPaymentLabel
                            }
                        </Text>
                    </View>

                    <ChevronDown
                        size={19}
                        color="#64748B"
                    />
                </Pressable>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    className="mb-5"
                    contentContainerStyle={{
                        gap: 8,
                    }}
                >
                    {statusFilters.map(
                        (filter) => (
                            <AdminFilterChip
                                key={
                                    filter.key
                                }
                                label={
                                    filter.label
                                }
                                count={getStatusCount(
                                    filter.key,
                                )}
                                active={
                                    activeStatus ===
                                    filter.key
                                }
                                onPress={() => {
                                    setActiveStatus(
                                        filter.key,
                                    );
                                }}
                            />
                        ),
                    )}
                </ScrollView>

                <View className="mb-3 flex-row items-end justify-between gap-3">
                    <View className="flex-1">
                        <Text className="text-base font-black text-text">
                            Danh sách Booking
                        </Text>

                        <Text className="mt-1 text-xs text-text-secondary">
                            Theo dõi toàn bộ đơn đặt dịch vụ.
                        </Text>
                    </View>

                    <Text className="text-xs font-semibold text-text-secondary">
                        {
                            filteredBookings.length
                        }{" "}
                        kết quả
                    </Text>
                </View>

                {filteredBookings.length ===
                    0 ? (
                    <AdminEmptyState
                        title="Không tìm thấy Booking"
                        description="Không có Booking phù hợp với bộ lọc hiện tại."
                        actionLabel="Xóa bộ lọc"
                        onPressAction={
                            resetFilters
                        }
                        compact
                    />
                ) : (
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        {filteredBookings.map(
                            (
                                booking,
                                index,
                            ) => (
                                <AdminBookingListItem
                                    key={
                                        booking.bookingId
                                    }
                                    booking={
                                        booking
                                    }
                                    showDivider={
                                        index <
                                        filteredBookings.length -
                                        1
                                    }
                                    onPress={() => {
                                        navigation.navigate(
                                            "AdminBookingDetail",
                                            {
                                                bookingId:
                                                    booking.bookingId,
                                            },
                                        );
                                    }}
                                />
                            ),
                        )}
                    </View>
                )}
            </ScrollView>

            <Modal
                visible={
                    paymentModalVisible
                }
                transparent
                animationType="fade"
                statusBarTranslucent
                onRequestClose={() => {
                    setPaymentModalVisible(
                        false,
                    );
                }}
            >
                <View className="flex-1 justify-end bg-black/40">
                    <View className="rounded-t-3xl bg-white px-5 pb-8 pt-5">
                        <View className="mb-4 flex-row items-center justify-between">
                            <View>
                                <Text className="text-xl font-black text-text">
                                    Phương thức thanh toán
                                </Text>

                                <Text className="mt-1 text-sm text-text-secondary">
                                    Lọc Booking theo hình thức thanh toán
                                </Text>
                            </View>

                            <Pressable
                                onPress={() => {
                                    setPaymentModalVisible(
                                        false,
                                    );
                                }}
                                className="h-10 w-10 items-center justify-center rounded-xl bg-background"
                            >
                                <X
                                    size={20}
                                    color="#64748B"
                                />
                            </Pressable>
                        </View>

                        {paymentMethods.map(
                            (
                                method,
                                index,
                            ) => {
                                const active =
                                    paymentMethod ===
                                    method.key;

                                return (
                                    <Pressable
                                        key={
                                            method.key
                                        }
                                        onPress={() => {
                                            setPaymentMethod(
                                                method.key,
                                            );

                                            setPaymentModalVisible(
                                                false,
                                            );
                                        }}
                                        className={`flex-row items-center py-4 ${index <
                                            paymentMethods.length -
                                            1
                                            ? "border-b border-border"
                                            : ""
                                            }`}
                                    >
                                        <Text
                                            className={`flex-1 text-sm font-bold ${active
                                                ? "text-primary"
                                                : "text-text"
                                                }`}
                                        >
                                            {
                                                method.label
                                            }
                                        </Text>

                                        <View
                                            className={`h-4 w-4 rounded-full border ${active
                                                ? "border-primary bg-primary"
                                                : "border-border"
                                                }`}
                                        />
                                    </Pressable>
                                );
                            },
                        )}
                    </View>
                </View>
            </Modal>
        </AdminLayout>
    );
}

