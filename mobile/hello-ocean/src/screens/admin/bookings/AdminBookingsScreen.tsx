import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import type {
    LucideIcon,
} from "lucide-react-native";
import {
    CalendarDays,
    ChevronDown,
    MapPin,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminBookingListItem from "../../../components/admin/bookings/AdminBookingListItem";
import AdminBookingAreaFilter from "../../../components/admin/bookings/filters/AdminBookingAreaFilter";
import AdminBookingDateFilter, {
    type BookingDateFilterValue,
} from "../../../components/admin/bookings/filters/AdminBookingDateFilter";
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
} from "../../../types/admin/booking";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminBookings"
    >;

type BookingStatusFilter =
    | "ALL"
    | AdminBookingStatus;

const mockBookings: AdminBooking[] = [
    {
        bookingId: 501,
        bookingCode:
            "BK-20260806-0501",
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
        packageName:
            "Gói 2 giờ",

        province: "Cần Thơ",
        ward: "An Khánh",
        address:
            "123 Nguyễn Văn Cừ, An Khánh, Cần Thơ",

        paymentMethod: "ONLINE",
        paymentStatus: "PAID",

        totalAmount: 150000,

        hasAcceptance: false,
        reviewRating: null,

        createdAt:
            "2026-08-06T08:30:00",
        updatedAt:
            "2026-08-06T09:40:00",
    },
    {
        bookingId: 502,
        bookingCode:
            "BK-20260806-0502",
        status: "PENDING_PROVIDER",

        customerId: 12,
        customerName:
            "Trần Hoàng Nam",
        customerAvatarUrl: null,

        providerId: 203,
        providerName:
            "An Phát Repair",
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
            "45 đường 3/2, Hưng Lợi, Cần Thơ",

        paymentMethod: "COD",
        paymentStatus: "UNPAID",

        totalAmount: 120000,

        hasAcceptance: false,
        reviewRating: null,

        createdAt:
            "2026-08-06T10:20:00",
        updatedAt:
            "2026-08-06T10:20:00",
    },
    {
        bookingId: 503,
        bookingCode:
            "BK-20260805-0503",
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

        hasAcceptance: true,
        reviewRating: 5,

        createdAt:
            "2026-08-05T13:10:00",
        updatedAt:
            "2026-08-05T17:20:00",
    },
    {
        bookingId: 504,
        bookingCode:
            "BK-20260805-0504",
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

        hasAcceptance: false,
        reviewRating: null,

        createdAt:
            "2026-08-05T07:45:00",
        updatedAt:
            "2026-08-05T09:20:00",
    },
    {
        bookingId: 505,
        bookingCode:
            "BK-20260804-0505",
        status: "DISPUTED",

        customerId: 31,
        customerName:
            "Đỗ Tuấn Kiệt",
        customerAvatarUrl: null,

        providerId: 204,
        providerName:
            "Điện lạnh Thành Công",
        providerAvatarUrl: null,

        serviceId: 1008,
        serviceName:
            "Sửa máy giặt không vắt",
        serviceImageUrl:
            "https://picsum.photos/seed/booking-505/500/500",

        packageId: 8,
        packageName:
            "Gói kiểm tra và sửa chữa",

        province: "An Giang",
        ward: "Mỹ Bình",
        address:
            "Phường Mỹ Bình, An Giang",

        paymentMethod: "ONLINE",
        paymentStatus: "PAID",

        totalAmount: 420000,

        hasAcceptance: false,
        reviewRating: null,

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
            key: "ACCEPTED",
            label: "Đã nhận",
        },
        {
            key: "MOVING",
            label: "Di chuyển",
        },
        {
            key: "ARRIVED",
            label: "Đã đến",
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
        dateFilter,
        setDateFilter,
    ] =
        useState<BookingDateFilterValue>({
            type: "ALL",
            startDate: null,
            endDate: null,
        });

    const [
        selectedProvince,
        setSelectedProvince,
    ] = useState("ALL");

    const [
        selectedWard,
        setSelectedWard,
    ] = useState("ALL");

    const [
        dateModalVisible,
        setDateModalVisible,
    ] = useState(false);

    const [
        areaModalVisible,
        setAreaModalVisible,
    ] = useState(false);



    const provinces =
        useMemo(() => {
            return Array.from(
                new Set(
                    mockBookings.map(
                        (booking) =>
                            booking.province,
                    ),
                ),
            ).sort();
        }, []);

    const wards =
        useMemo(() => {
            if (
                selectedProvince ===
                "ALL"
            ) {
                return [];
            }

            return Array.from(
                new Set(
                    mockBookings
                        .filter(
                            (booking) =>
                                booking.province ===
                                selectedProvince,
                        )
                        .map(
                            (booking) =>
                                booking.ward,
                        ),
                ),
            ).sort();
        }, [selectedProvince]);

    const filteredBookings =
        useMemo(() => {
            const normalizedKeyword =
                keyword
                    .trim()
                    .toLowerCase();

            return mockBookings.filter(
                (booking) => {
                    const matchesKeyword =
                        normalizedKeyword.length ===
                        0 ||
                        booking.bookingCode
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        booking.serviceName
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            ) ||
                        booking.packageName
                            .toLowerCase()
                            .includes(
                                normalizedKeyword,
                            );

                    const matchesStatus =
                        activeStatus ===
                        "ALL" ||
                        booking.status ===
                        activeStatus;

                    const matchesDate =
                        checkDateFilter(
                            booking.createdAt,
                            dateFilter,
                        );

                    const matchesProvince =
                        selectedProvince ===
                        "ALL" ||
                        booking.province ===
                        selectedProvince;

                    const matchesWard =
                        selectedWard ===
                        "ALL" ||
                        booking.ward ===
                        selectedWard;

                    return (
                        matchesKeyword &&
                        matchesStatus &&
                        matchesDate &&
                        matchesProvince &&
                        matchesWard
                    );
                },
            );
        }, [
            keyword,
            activeStatus,
            dateFilter,
            selectedProvince,
            selectedWard,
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

        setDateFilter({
            type: "ALL",
            startDate: null,
            endDate: null,
        });

        setSelectedProvince("ALL");
        setSelectedWard("ALL");
    };
    const hasActiveFilter =
        keyword.trim().length > 0 ||
        activeStatus !== "ALL" ||
        dateFilter.type !== "ALL" ||
        selectedProvince !== "ALL" ||
        selectedWard !== "ALL";

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Booking"
                subtitle={`${mockBookings.length} đơn đặt dịch vụ`}
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="px-3 pb-10 pt-3"
                showsVerticalScrollIndicator={
                    false
                }
                keyboardShouldPersistTaps="handled"
            >
                <AdminSearchBar
                    value={keyword}
                    placeholder="Tìm mã hoặc tên dịch vụ..."
                    onChangeText={
                        setKeyword
                    }
                    onClear={() => {
                        setKeyword("");
                    }}
                />

                <View className="mb-3 flex-row gap-2">
                    <FilterButton
                        icon={CalendarDays}
                        label={getDateLabel(
                            dateFilter,
                        )}
                        active={
                            dateFilter.type !== "ALL"
                        }
                        onPress={() => {
                            setDateModalVisible(true);
                        }}
                    />

                    <FilterButton
                        icon={MapPin}
                        label={getAreaLabel(
                            selectedProvince,
                            selectedWard,
                        )}
                        active={
                            selectedProvince !==
                            "ALL"
                        }
                        onPress={() => {
                            setAreaModalVisible(
                                true,
                            );
                        }}
                    />
                </View>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    className="mb-3"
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

                <View className="mb-2 flex-row items-end justify-between gap-2">
                    <View className="flex-1">
                        <Text className="text-base font-black text-text">
                            Danh sách Booking
                        </Text>

                        <Text className="mt-0.5 text-xs text-text-secondary">
                            {
                                filteredBookings.length
                            }{" "}
                            kết quả
                        </Text>
                    </View>

                    {hasActiveFilter && (
                        <Pressable
                            onPress={
                                resetFilters
                            }
                            className="rounded-lg px-2 py-1 active:bg-cream"
                        >
                            <Text className="text-xs font-bold text-primary">
                                Xóa lọc
                            </Text>
                        </Pressable>
                    )}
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

            <AdminBookingDateFilter
                visible={dateModalVisible}
                value={dateFilter}
                onApply={setDateFilter}
                onClose={() => {
                    setDateModalVisible(false);
                }}
            />

            <AdminBookingAreaFilter
                visible={
                    areaModalVisible
                }
                provinces={provinces}
                wards={wards}
                selectedProvince={
                    selectedProvince
                }
                selectedWard={
                    selectedWard
                }
                onChangeProvince={(
                    province,
                ) => {
                    setSelectedProvince(
                        province,
                    );

                    setSelectedWard(
                        "ALL",
                    );
                }}
                onChangeWard={
                    setSelectedWard
                }
                onClose={() => {
                    setAreaModalVisible(
                        false,
                    );
                }}
            />
        </AdminLayout>
    );
}

type FilterButtonProps = {
    icon: LucideIcon;
    label: string;
    active?: boolean;
    onPress: () => void;
};

function FilterButton({
    icon: Icon,
    label,
    active = false,
    onPress,
}: FilterButtonProps) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-1 flex-row items-center gap-2 rounded-xl border px-3 py-3 active:bg-cream ${active
                ? "border-primary bg-primary/5"
                : "border-border bg-white"
                }`}
        >
            <Icon
                size={17}
                color="#2F416D"
            />

            <Text
                numberOfLines={1}
                className={`flex-1 text-xs font-bold ${active
                    ? "text-primary"
                    : "text-text"
                    }`}
            >
                {label}
            </Text>

            <ChevronDown
                size={15}
                color="#64748B"
            />
        </Pressable>
    );
}
function checkDateFilter(
    value: string,
    filter: BookingDateFilterValue,
) {
    if (
        filter.type === "ALL" ||
        !filter.startDate ||
        !filter.endDate
    ) {
        return true;
    }

    const bookingDate =
        value.slice(0, 10);

    return (
        bookingDate >=
        filter.startDate &&
        bookingDate <=
        filter.endDate
    );
}


function getDateLabel(
    value: BookingDateFilterValue,
) {
    const labels: Record<
        BookingDateFilterValue["type"],
        string
    > = {
        ALL: "Tất cả ngày",
        TODAY: "Hôm nay",
        LAST_7_DAYS:
            "7 ngày gần đây",
        LAST_30_DAYS:
            "30 ngày gần đây",
        THIS_MONTH: "Tháng này",
        LAST_MONTH: "Tháng trước",
        THIS_QUARTER: "Quý này",
        THIS_YEAR: "Năm nay",
        CUSTOM: "Khoảng ngày",
    };

    if (
        value.type === "CUSTOM" &&
        value.startDate &&
        value.endDate
    ) {
        return `${formatFilterDate(
            value.startDate,
        )} - ${formatFilterDate(
            value.endDate,
        )}`;
    }

    return labels[value.type];
}

function formatFilterDate(
    value: string,
) {
    const [year, month, day] =
        value.split("-");

    return `${day}/${month}/${year}`;
}

function getAreaLabel(
    province: string,
    ward: string,
) {
    if (province === "ALL") {
        return "Tất cả khu vực";
    }

    if (ward === "ALL") {
        return province;
    }

    return `${ward}, ${province}`;
}
