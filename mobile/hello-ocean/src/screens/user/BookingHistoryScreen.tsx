import {
    AlertCircle,
    CheckCircle2,
    ChevronRight,
    CreditCard,
    FileText,
    MessageSquare,
    RefreshCw,
    Search,
    Star,
    Trash2,
    X,
} from "lucide-react-native";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    cancelBooking,
    confirmCompletion,
    getCustomerBookings,
} from "../../api/BookingApi";

import {
    createBookingStaffCustomerRoom,
    createStoreCustomerRoom,
} from "../../api/ChatApi";

import {
    repayPayment,
} from "../../api/PaymentApi";

import {
    useAuth,
} from "../../hooks/useAuth";

import ComplaintDetailModal from "../../components/complaint/ComplaintDetailModal";

import ComplaintModal from "../../components/complaint/ComplaintModal";

import PaymentQrModal from "../../components/payment/PaymentQrModal";

import UserNotificationModal from "../../components/user/UserNotificationModal";

import UserScreenHeader from "../../components/user/header/UserScreenHeader";

import UserLayout from "../../layouts/UserLayout";

// =====================================================
// API
// =====================================================

const API_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

// =====================================================
// IMAGE
// =====================================================

const resolveImageUrl = (
    path?: string | null,
) => {
    if (!path) {
        return null;
    }

    if (
        path.startsWith(
            "http://",
        ) ||
        path.startsWith(
            "https://",
        ) ||
        path.startsWith(
            "file:",
        )
    ) {
        return path;
    }

    return `${API_URL}${
        path.startsWith("/")
            ? ""
            : "/"
    }${path}`;
};

// =====================================================
// STATUS
// =====================================================

const normalizeStatus = (
    rawStatus = "",
) => {
    switch (
        rawStatus
            ?.toUpperCase()
    ) {
        case "PENDING":
            return "pending";

        case "CONFIRMED":
        case "ASSIGNED":
        case "ON_THE_WAY":
        case "ARRIVAL_CONFIRMING":
        case "ARRIVED":
            return "arriving";

        case "START_WORK_CONFIRMING":
        case "IN_PROGRESS":
            return "inprogress";

        case "COMPLETION_CONFIRMING":
            return "waiting_confirmation";

        case "COMPLETED":
            return "completed";

        case "REJECTED":
        case "CANCELLED":
            return "cancelled";

        case "BOOM":
            return "boom";

        default:
            return "unknown";
    }
};

const getStatusConfig = (
    status: string,
) => {
    switch (status) {
        case "pending":
            return {
                label:
                    "Chờ xác nhận",

                backgroundColor:
                    "#FFFBEB",

                borderColor:
                    "#FDE68A",

                color:
                    "#D97706",
            };

        case "arriving":
            return {
                label:
                    "Đang đến",

                backgroundColor:
                    "#F0F9FF",

                borderColor:
                    "#BAE6FD",

                color:
                    "#0369A1",
            };

        case "inprogress":
        case "waiting_confirmation":
            return {
                label:
                    "Đang thực hiện",

                backgroundColor:
                    "#EEF2FF",

                borderColor:
                    "#C7D2FE",

                color:
                    "#4F46E5",
            };

        case "completed":
            return {
                label:
                    "Đã hoàn thành",

                backgroundColor:
                    "#ECFDF5",

                borderColor:
                    "#A7F3D0",

                color:
                    "#059669",
            };

        case "cancelled":
            return {
                label:
                    "Đã hủy",

                backgroundColor:
                    "#FFF1F2",

                borderColor:
                    "#FECDD3",

                color:
                    "#E11D48",
            };

        case "boom":
            return {
                label:
                    "Khách không tiếp nhận",

                backgroundColor:
                    "#FFF1F2",

                borderColor:
                    "#FECDD3",

                color:
                    "#BE123C",
            };

        default:
            return {
                label:
                    "Không xác định",

                backgroundColor:
                    "#F8FAFC",

                borderColor:
                    "#CBD5E1",

                color:
                    "#64748B",
            };
    }
};

// =====================================================
// PAYMENT STATUS
// =====================================================

const getPaymentStatusConfig = (
    status = "",
) => {
    switch (
        status.toUpperCase()
    ) {
        case "UNPAID":
            return {
                label:
                    "Chưa thanh toán",

                color:
                    "#DC2626",
            };

        case "PENDING":
        case "PENDING_PAYMENT":
            return {
                label:
                    "Chờ thanh toán",

                color:
                    "#D97706",
            };

        case "PAID":
            return {
                label:
                    "Đã thanh toán",

                color:
                    "#059669",
            };

        case "FAILED":
            return {
                label:
                    "Thanh toán thất bại",

                color:
                    "#DC2626",
            };

        case "EXPIRED":
            return {
                label:
                    "Thanh toán đã hết hạn",

                color:
                    "#64748B",
            };

        case "REFUNDED":
            return {
                label:
                    "Đã hoàn tiền",

                color:
                    "#4F46E5",
            };

        default:
            return null;
    }
};

// =====================================================
// FORMAT TIME
// =====================================================

const formatScheduledTime =
    (
        isoString?: string,
    ) => {
        if (
            !isoString
        ) {
            return {
                date:
                    "—",

                time:
                    "—",
            };
        }

        const d =
            new Date(
                isoString,
            );

        return {
            date:
                d.toLocaleDateString(
                    "vi-VN",
                ),

            time:
                d.toLocaleTimeString(
                    "vi-VN",
                    {
                        hour:
                            "2-digit",

                        minute:
                            "2-digit",

                        hour12:
                            false,
                    },
                ),
        };
    };

// =====================================================
// FORMAT MONEY
// =====================================================

const formatVND = (
    amount: any,
) =>
    amount != null
        ? `${Number(
              amount,
          ).toLocaleString(
              "vi-VN",
          )}đ`
        : "—";

// =====================================================
// PRICE
// =====================================================

const getBookingPriceInfo =
    (
        booking: any,
    ) => {
        const originalPrice =
            Number(
                booking
                    ?.basePrice ??
                    0,
            );

        const extraFee =
            Number(
                booking
                    ?.extraFee ??
                    0,
            );

        const discountAmount =
            Number(
                booking
                    ?.discountAmount ??
                    0,
            );

        const finalPrice =
            Number(
                booking
                    ?.finalPrice ??
                    Math.max(
                        0,
                        originalPrice -
                            discountAmount,
                    ),
            );

        const totalPrice =
            Number(
                booking
                    ?.totalPrice ??
                    finalPrice +
                        extraFee,
            );

        const hasDiscount =
            Boolean(
                booking
                    ?.hasDiscount,
            ) &&
            discountAmount >
                0 &&
            originalPrice >
                finalPrice;

        return {
            originalPrice,
            extraFee,
            discountAmount,
            finalPrice,
            totalPrice,
            hasDiscount,
        };
    };

// =====================================================
// PAYMENT QR
// =====================================================

const canOpenPaymentQr =
    (
        booking: any,
    ) => {
        const method =
            booking
                ?.paymentMethod
                ?.toUpperCase();

        const payment =
            booking
                ?.paymentStatus
                ?.toUpperCase();

        const status =
            booking
                ?.status
                ?.toUpperCase();

        return (
            method ===
                "BANK" &&
            [
                "UNPAID",
                "PENDING",
                "PENDING_PAYMENT",
            ].includes(
                payment,
            ) &&
            ![
                "CANCELLED",
                "REJECTED",
                "COMPLETED",
            ].includes(
                status,
            )
        );
    };

// =====================================================
// COMPLAINT
// =====================================================

const canComplain = (
    booking: any,
) => {
    if (
        booking
            ?.status
            ?.toUpperCase() !==
        "COMPLETED"
    ) {
        return false;
    }

    if (
        !booking
            ?.completedAt
    ) {
        return false;
    }

    return (
        Date.now() <=
        new Date(
            booking.completedAt,
        ).getTime() +
            48 *
                60 *
                60 *
                1000
    );
};

// =====================================================
// TABS
// =====================================================

const TABS = [
    {
        id:
            "all",

        label:
            "Tất cả",
    },
    {
        id:
            "pending",

        label:
            "Chờ xác nhận",
    },
    {
        id:
            "arriving",

        label:
            "Đang đến",
    },
    {
        id:
            "inprogress",

        label:
            "Đang thực hiện",
    },
    {
        id:
            "completed",

        label:
            "Hoàn thành",
    },
    {
        id:
            "cancelled",

        label:
            "Đã hủy",
    },
    {
        id:
            "boom",

        label:
            "Không tiếp nhận",
    },
];

// =====================================================
// SCREEN
// =====================================================

export default function BookingHistoryScreen({
    navigation,
}: any) {
    const {
        user,
    } =
        useAuth();

    const authUser =
        user as any;

    // =================================================
    // FILTER
    // =================================================

    const [
        activeTab,
        setActiveTab,
    ] =
        useState(
            "all",
        );

    const [
        searchQuery,
        setSearchQuery,
    ] =
        useState("");

    // =================================================
    // BOOKING
    // =================================================

    const [
        selectedBooking,
        setSelectedBooking,
    ] =
        useState<any>(
            null,
        );

    const [
        bookings,
        setBookings,
    ] =
        useState<any[]>(
            [],
        );

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        error,
        setError,
    ] =
        useState("");

    // =================================================
    // COMPLAINT
    // =================================================

    const [
        complaintBooking,
        setComplaintBooking,
    ] =
        useState<any>(
            null,
        );

    const [
        complaintDetailId,
        setComplaintDetailId,
    ] =
        useState<
            number | null
        >(
            null,
        );

    // =================================================
    // PAYMENT
    // =================================================

    const [
        paymentBookingId,
        setPaymentBookingId,
    ] =
        useState<
            number | null
        >(
            null,
        );

    // =================================================
    // NOTIFICATION
    // =================================================

    const [
        notificationVisible,
        setNotificationVisible,
    ] =
        useState(false);

    const notificationSections:
        any[] =
        [];

    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {
        if (
            !authUser
                ?.authId
        ) {
            setLoading(
                false,
            );

            return;
        }

        void loadBookings();
    }, [
        authUser
            ?.authId,
    ]);

    // =================================================
    // LOAD BOOKINGS
    // =================================================

    const loadBookings =
        async () => {
            if (
                !authUser
                    ?.authId
            ) {
                return;
            }

            try {
                setLoading(
                    true,
                );

                setError(
                    "",
                );

                const data =
                    await getCustomerBookings(
                        Number(
                            authUser.authId,
                        ),
                    );

                setBookings(
                    Array.isArray(
                        data,
                    )
                        ? data
                        : [],
                );
            } catch (
                err
            ) {
                console.error(
                    "Load bookings error:",
                    err,
                );

                setError(
                    "Không thể tải dữ liệu. Vui lòng thử lại.",
                );
            } finally {
                setLoading(
                    false,
                );
            }
        };

    // =================================================
    // CONFIRM COMPLETION
    // =================================================

    const handleConfirmCompletion =
        async (
            bookingId:
                number,
        ) => {
            try {
                await confirmCompletion(
                    bookingId,
                );

                await loadBookings();

                setSelectedBooking(
                    (
                        previous:
                            any,
                    ) =>
                        previous
                            ?.bookingId ===
                        bookingId
                            ? {
                                  ...previous,

                                  status:
                                      "COMPLETED",
                              }
                            : previous,
                );

                Alert.alert(
                    "Thành công",
                    "Xác nhận hoàn thành thành công",
                );
            } catch (
                error: any
            ) {
                Alert.alert(
                    "Lỗi",
                    error
                        ?.response
                        ?.data
                        ?.message ||
                        "Xác nhận hoàn thành thất bại",
                );
            }
        };

    // =================================================
    // CHAT
    // =================================================

    const openChatRoom =
        (
            roomId:
                number,
        ) => {
            navigation.navigate(
                "UserTabs",
                {
                    screen:
                        "UserMessages",

                    params: {
                        openedRoomId:
                            roomId,
                    },
                },
            );
        };

    const handleOpenStoreChat =
        async (
            booking:
                any,
        ) => {
            try {
                if (
                    !booking
                        ?.providerId ||
                    !authUser
                        ?.authId
                ) {
                    Alert.alert(
                        "Lỗi",
                        "Thiếu thông tin nhà cung cấp hoặc khách hàng.",
                    );

                    return;
                }

                const res =
                    await createStoreCustomerRoom(
                        {
                            providerId:
                                Number(
                                    booking
                                        .providerId,
                                ),

                            customerId:
                                Number(
                                    authUser
                                        .authId,
                                ),
                        },
                    );

                openChatRoom(
                    Number(
                        res.data
                            .roomId,
                    ),
                );
            } catch (
                error: any
            ) {
                console.error(
                    "OPEN STORE CHAT ERROR:",
                    error,
                );

                Alert.alert(
                    "Lỗi",
                    error
                        ?.response
                        ?.data
                        ?.message ||
                        "Không thể mở cuộc trò chuyện với cửa hàng.",
                );
            }
        };

    const handleOpenStaffChat =
        async (
            booking:
                any,
        ) => {
            try {
                if (
                    !booking
                        ?.bookingId
                ) {
                    return;
                }

                const res =
                    await createBookingStaffCustomerRoom(
                        {
                            bookingId:
                                Number(
                                    booking
                                        .bookingId,
                                ),
                        },
                    );

                openChatRoom(
                    Number(
                        res.data
                            .roomId,
                    ),
                );
            } catch (
                error: any
            ) {
                Alert.alert(
                    "Lỗi",
                    error
                        ?.response
                        ?.data
                        ?.message ||
                        "Không thể mở cuộc trò chuyện với nhân viên.",
                );
            }
        };

    // =================================================
    // CANCEL
    // =================================================

    const handleCancelBooking =
        (
            bookingId:
                number,
        ) => {
            Alert.alert(
                "Hủy đơn",
                "Bạn có chắc muốn hủy đơn này không?",
                [
                    {
                        text:
                            "Không",

                        style:
                            "cancel",
                    },

                    {
                        text:
                            "Hủy đơn",

                        style:
                            "destructive",

                        onPress:
                            async () => {
                                try {
                                    await cancelBooking(
                                        bookingId,
                                    );

                                    await loadBookings();

                                    if (
                                        selectedBooking
                                            ?.bookingId ===
                                        bookingId
                                    ) {
                                        setSelectedBooking(
                                            null,
                                        );
                                    }

                                    Alert.alert(
                                        "Thành công",
                                        "Hủy đơn thành công",
                                    );
                                } catch (
                                    error: any
                                ) {
                                    Alert.alert(
                                        "Lỗi",
                                        error
                                            ?.response
                                            ?.data
                                            ?.message ||
                                            "Hủy đơn thất bại",
                                    );
                                }
                            },
                    },
                ],
            );
        };

    // =================================================
    // REPAY
    // =================================================

    const handleRepay =
        async (
            bookingId:
                number,
        ) => {
            try {
                await repayPayment(
                    bookingId,
                );

                setPaymentBookingId(
                    bookingId,
                );

                await loadBookings();
            } catch (
                error: any
            ) {
                console.error(
                    "REPAY ERROR:",
                    error,
                );

                Alert.alert(
                    "Lỗi",
                    error
                        ?.response
                        ?.data
                        ?.message ||
                        "Không thể tạo lại yêu cầu thanh toán.",
                );
            }
        };

    // =================================================
    // FILTER BOOKINGS
    // =================================================

    const filteredBookings =
        useMemo(
            () => {
                const query =
                    searchQuery
                        .trim()
                        .toLowerCase();

                return bookings.filter(
                    (
                        booking,
                    ) => {
                        const status =
                            normalizeStatus(
                                booking.status,
                            );

                        const matchTab =
                            activeTab ===
                                "all" ||
                            status ===
                                activeTab;

                        const matchSearch =
                            !query ||
                            booking
                                .serviceName
                                ?.toLowerCase()
                                .includes(
                                    query,
                                ) ||
                            booking
                                .packageName
                                ?.toLowerCase()
                                .includes(
                                    query,
                                ) ||
                            booking
                                .providerName
                                ?.toLowerCase()
                                .includes(
                                    query,
                                ) ||
                            String(
                                booking.bookingId,
                            ).includes(
                                query,
                            );

                        return (
                            matchTab &&
                            matchSearch
                        );
                    },
                );
            },
            [
                bookings,
                activeTab,
                searchQuery,
            ],
        );

    // =================================================
    // COUNT
    // =================================================

    const getCount =
        (
            id:
                string,
        ) =>
            id ===
            "all"
                ? bookings.length
                : bookings.filter(
                      (
                          booking,
                      ) =>
                          normalizeStatus(
                              booking.status,
                          ) ===
                          id,
                  ).length;

    // =================================================
    // HEADER ACTIONS
    // =================================================

    const handleFavorite =
        () => {
            navigation
                .getParent()
                ?.navigate(
                    "UserFavorites",
                );
        };

    const handleNotification =
        () => {
            setNotificationVisible(
                true,
            );
        };

    // =================================================
    // RENDER
    // =================================================

    return (
        <UserLayout
            backgroundColor="#F8FAFC"
            keyboardAvoiding={
                false
            }
        >
            <View className="flex-1 bg-[#F8FAFC]">
                {/* ================================= */}
                {/* COMMON HEADER */}
                {/* ================================= */}

                <UserScreenHeader
                    title="Lịch sử đặt dịch vụ"
                    showBack={
                        false
                    }
                    onFavoritePress={
                        handleFavorite
                    }
                    onNotificationPress={
                        handleNotification
                    }
                />

                {/* ================================= */}
                {/* SEARCH + FILTER */}
                {/* ================================= */}

                <View className="border-b border-slate-200 bg-white px-4 pb-3 pt-2">
                    {/* SEARCH */}

                    <View className="h-10 flex-row items-center rounded-xl border border-slate-200 bg-[#F8FAFC] px-3">
                        <Search
                            size={
                                16
                            }
                            color="#587C8D"
                        />

                        <TextInput
                            value={
                                searchQuery
                            }
                            onChangeText={
                                setSearchQuery
                            }
                            placeholder="Tìm dịch vụ, nhà cung cấp, mã đơn..."
                            placeholderTextColor="#94A3B8"
                            className="ml-2 flex-1 text-[11px] text-[#172033]"
                        />
                    </View>

                    {/* STATUS TABS */}

                    <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={
                            false
                        }
                        className="mt-2.5"
                    >
                        {TABS.map(
                            (
                                tab,
                            ) => {
                                const active =
                                    activeTab ===
                                    tab.id;

                                return (
                                    <Pressable
                                        key={
                                            tab.id
                                        }
                                        onPress={() =>
                                            setActiveTab(
                                                tab.id,
                                            )
                                        }
                                        className={`mr-2 rounded-xl border px-3 py-1.5 ${
                                            active
                                                ? "border-[#2F416D] bg-[#2F416D]"
                                                : "border-[#CBD9E6] bg-white"
                                        }`}
                                    >
                                        <Text
                                            className={`text-[9px] font-medium ${
                                                active
                                                    ? "text-white"
                                                    : "text-[#587C8D]"
                                            }`}
                                        >
                                            {
                                                tab.label
                                            }{" "}
                                            (
                                            {getCount(
                                                tab.id,
                                            )}
                                            )
                                        </Text>
                                    </Pressable>
                                );
                            },
                        )}
                    </ScrollView>
                </View>

                {/* ================================= */}
                {/* CONTENT */}
                {/* ================================= */}

                {loading ? (
                    <View className="flex-1 items-center justify-center">
                        <ActivityIndicator
                            size="large"
                            color="#2F416D"
                        />

                        <Text className="mt-3 text-xs text-[#64748B]">
                            Đang tải đơn đặt...
                        </Text>
                    </View>
                ) : error ? (
                    <View className="flex-1 items-center justify-center px-6">
                        <AlertCircle
                            size={
                                34
                            }
                            color="#E11D48"
                        />

                        <Text className="mt-3 text-center text-xs font-bold text-rose-600">
                            {error}
                        </Text>

                        <Pressable
                            onPress={() =>
                                void loadBookings()
                            }
                            className="mt-4 rounded-xl bg-[#2F416D] px-5 py-3"
                        >
                            <Text className="text-xs font-bold text-white">
                                Thử lại
                            </Text>
                        </Pressable>
                    </View>
                ) : (
                    <ScrollView
                        showsVerticalScrollIndicator={
                            false
                        }
                        contentContainerStyle={{
                            padding:
                                14,

                            paddingBottom:
                                35,
                        }}
                    >
                        {filteredBookings.length ===
                        0 ? (
                            <View className="items-center rounded-2xl border border-slate-200 bg-white p-8">
                                <FileText
                                    size={
                                        30
                                    }
                                    color="#94A3B8"
                                />

                                <Text className="mt-3 text-sm font-black text-[#172033]">
                                    Không tìm thấy lịch sử đặt
                                </Text>

                                <Text className="mt-1 text-[10px] text-[#64748B]">
                                    Không có đơn dịch vụ phù hợp
                                </Text>
                            </View>
                        ) : (
                            filteredBookings.map(
                                (
                                    booking,
                                ) => (
                                    <BookingCard
                                        key={
                                            booking.bookingId
                                        }
                                        booking={
                                            booking
                                        }
                                        onOpen={() =>
                                            setSelectedBooking(
                                                booking,
                                            )
                                        }
                                        onStoreChat={() =>
                                            void handleOpenStoreChat(
                                                booking,
                                            )
                                        }
                                        onStaffChat={() =>
                                            void handleOpenStaffChat(
                                                booking,
                                            )
                                        }
                                        onCancel={() =>
                                            handleCancelBooking(
                                                booking.bookingId,
                                            )
                                        }
                                        onConfirm={() =>
                                            void handleConfirmCompletion(
                                                booking.bookingId,
                                            )
                                        }
                                        onPayment={() =>
                                            setPaymentBookingId(
                                                booking.bookingId,
                                            )
                                        }
                                        onRepay={() =>
                                            void handleRepay(
                                                booking.bookingId,
                                            )
                                        }
                                        onComplaint={() => {
                                            if (
                                                booking.hasComplaint ===
                                                true
                                            ) {
                                                setComplaintDetailId(
                                                    Number(
                                                        booking.complaintId,
                                                    ),
                                                );
                                            } else {
                                                setComplaintBooking(
                                                    booking,
                                                );
                                            }
                                        }}
                                    />
                                ),
                            )
                        )}
                    </ScrollView>
                )}

                {/* ================================= */}
                {/* MODALS */}
                {/* ================================= */}

                <BookingDetailModal
                    booking={
                        selectedBooking
                    }
                    onClose={() =>
                        setSelectedBooking(
                            null,
                        )
                    }
                />

                <ComplaintModal
                    booking={
                        complaintBooking
                    }
                    onSuccess={
                        loadBookings
                    }
                    onClose={() =>
                        setComplaintBooking(
                            null,
                        )
                    }
                />

                <ComplaintDetailModal
                    complaintId={
                        complaintDetailId
                    }
                    onClose={() =>
                        setComplaintDetailId(
                            null,
                        )
                    }
                />

                <PaymentQrModal
                    open={
                        paymentBookingId !==
                        null
                    }
                    bookingId={
                        paymentBookingId
                    }
                    onPaid={
                        loadBookings
                    }
                    onClose={() =>
                        setPaymentBookingId(
                            null,
                        )
                    }
                />

                <UserNotificationModal
                    visible={
                        notificationVisible
                    }
                    onClose={() =>
                        setNotificationVisible(
                            false,
                        )
                    }
                    sections={
                        notificationSections
                    }
                />
            </View>
        </UserLayout>
    );
}

// =====================================================
// BOOKING CARD
// =====================================================

function BookingCard({
    booking,
    onOpen,
    onStoreChat,
    onStaffChat,
    onCancel,
    onConfirm,
    onPayment,
    onRepay,
    onComplaint,
}: any) {
    const status =
        normalizeStatus(
            booking.status,
        );

    const cfg =
        getStatusConfig(
            status,
        );

    const {
        date,
    } =
        formatScheduledTime(
            booking.scheduledTime,
        );

    const price =
        getBookingPriceInfo(
            booking,
        );

    const avatar =
        resolveImageUrl(
            booking.providerAvatar,
        );

    return (
        <Pressable
            onPress={
                onOpen
            }
            className="mb-3 overflow-hidden rounded-2xl border border-[#CBD9E6]/60 bg-white active:opacity-90"
        >
            {/* TOP */}

            <View className="flex-row items-center border-b border-slate-100 px-3 py-2.5">
                <Text className="rounded-md bg-[#CBD9E6]/35 px-2 py-1 text-[9px] font-black text-[#2F416D]">
                    #SO
                    {
                        booking.bookingId
                    }
                </Text>

                <Text className="ml-2 flex-1 text-[9px] font-semibold text-slate-400">
                    {date}
                </Text>

                <View
                    style={{
                        backgroundColor:
                            cfg.backgroundColor,

                        borderColor:
                            cfg.borderColor,
                    }}
                    className="rounded-full border px-2 py-1"
                >
                    <Text
                        style={{
                            color:
                                cfg.color,
                        }}
                        className="text-[9px] font-black"
                    >
                        {
                            cfg.label
                        }
                    </Text>
                </View>
            </View>

            {/* PROVIDER */}

            <View className="flex-row p-3">
                {avatar ? (
                    <Image
                        source={{
                            uri:
                                avatar,
                        }}
                        className="h-12 w-12 rounded-full"
                        resizeMode="cover"
                    />
                ) : (
                    <View className="h-12 w-12 items-center justify-center rounded-full bg-[#F5EFEB]">
                        <Text className="font-black text-[#2F416D]">
                            {booking
                                ?.providerName
                                ?.charAt(
                                    0,
                                ) ||
                                "?"}
                        </Text>
                    </View>
                )}

                <View className="ml-3 flex-1">
                    <View className="flex-row items-center">
                        <Text
                            numberOfLines={
                                1
                            }
                            className="flex-1 text-[12px] font-black text-[#172033]"
                        >
                            {booking.providerName ||
                                "—"}
                        </Text>

                        <CheckCircle2
                            size={
                                13
                            }
                            color="#059669"
                        />
                    </View>

                    <Text
                        numberOfLines={
                            1
                        }
                        className="mt-1 text-[11px] font-bold text-[#64748B]"
                    >
                        {booking.serviceName ||
                            "—"}
                    </Text>

                    {!!booking.packageName && (
                        <Text className="mt-1 self-start rounded-full bg-indigo-50 px-2 py-1 text-[9px] font-semibold text-indigo-600">
                            {
                                booking.packageName
                            }
                        </Text>
                    )}
                </View>

                <ChevronRight
                    size={
                        17
                    }
                    color="#CBD5E1"
                />
            </View>

            {/* PRICE */}

            <View className="flex-row items-center border-t border-slate-100 px-3 py-2.5">
                <Text className="text-[10px] font-semibold text-[#64748B]">
                    Tổng:
                </Text>

                {price.hasDiscount && (
                    <Text className="ml-2 text-[9px] text-slate-400 line-through">
                        {formatVND(
                            price.originalPrice,
                        )}
                    </Text>
                )}

                <Text className="ml-2 flex-1 text-[12px] font-black text-red-500">
                    {formatVND(
                        price.totalPrice,
                    )}
                </Text>
            </View>

            {/* ACTIONS */}

            <View className="flex-row flex-wrap border-t border-slate-100 px-2 pb-2 pt-1">
                <ActionButton
                    icon={
                        MessageSquare
                    }
                    label="Liên hệ"
                    onPress={
                        onStoreChat
                    }
                />

                {booking.staffUserId !=
                    null && (
                    <ActionButton
                        icon={
                            MessageSquare
                        }
                        label="Nhân viên"
                        onPress={
                            onStaffChat
                        }
                    />
                )}

                <ActionButton
                    icon={
                        FileText
                    }
                    label="Xem đơn"
                    primary
                    onPress={
                        onOpen
                    }
                />

                {booking
                    .paymentStatus
                    ?.toUpperCase() ===
                "EXPIRED" ? (
                    <ActionButton
                        icon={
                            RefreshCw
                        }
                        label="Thanh toán lại"
                        onPress={
                            onRepay
                        }
                    />
                ) : (
                    canOpenPaymentQr(
                        booking,
                    ) && (
                        <ActionButton
                            icon={
                                CreditCard
                            }
                            label="Thanh toán"
                            onPress={
                                onPayment
                            }
                        />
                    )
                )}

                {status ===
                    "pending" && (
                    <ActionButton
                        icon={
                            Trash2
                        }
                        label="Hủy"
                        danger
                        onPress={
                            onCancel
                        }
                    />
                )}

                {status ===
                    "waiting_confirmation" && (
                    <ActionButton
                        icon={
                            CheckCircle2
                        }
                        label="Xác nhận hoàn thành"
                        primary
                        onPress={
                            onConfirm
                        }
                    />
                )}

                {status ===
                    "completed" &&
                    !booking.isRated && (
                    <ActionButton
                        icon={
                            Star
                        }
                        label="Đánh giá"
                    />
                )}

                {canComplain(
                    booking,
                ) && (
                    <ActionButton
                        icon={
                            AlertCircle
                        }
                        label={
                            booking.hasComplaint
                                ? "Xem khiếu nại"
                                : "Khiếu nại"
                        }
                        danger={
                            !booking.hasComplaint
                        }
                        onPress={
                            onComplaint
                        }
                    />
                )}

                {[
                    "completed",
                    "cancelled",
                    "boom",
                ].includes(
                    status,
                ) && (
                    <ActionButton
                        icon={
                            RefreshCw
                        }
                        label="Đặt lại"
                    />
                )}
            </View>
        </Pressable>
    );
}

// =====================================================
// ACTION BUTTON
// =====================================================

function ActionButton({
    icon: Icon,
    label,
    onPress,
    primary = false,
    danger = false,
}: any) {
    return (
        <Pressable
            onPress={
                onPress
            }
            disabled={
                !onPress
            }
            className={`m-1 flex-row items-center rounded-lg border px-2.5 py-2 ${
                primary
                    ? "border-[#2F416D] bg-[#2F416D]"
                    : danger
                      ? "border-red-200 bg-red-50"
                      : "border-[#CBD9E6] bg-white"
            }`}
        >
            <Icon
                size={
                    12
                }
                color={
                    primary
                        ? "#FFFFFF"
                        : danger
                          ? "#DC2626"
                          : "#587C8D"
                }
            />

            <Text
                className={`ml-1 text-[9px] font-bold ${
                    primary
                        ? "text-white"
                        : danger
                          ? "text-red-600"
                          : "text-[#587C8D]"
                }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}

// =====================================================
// DETAIL MODAL
// =====================================================

function BookingDetailModal({
    booking,
    onClose,
}: {
    booking:
        any | null;

    onClose:
        () => void;
}) {
    if (!booking) {
        return null;
    }

    const {
        date,
        time,
    } =
        formatScheduledTime(
            booking.scheduledTime,
        );

    const status =
        normalizeStatus(
            booking.status,
        );

    const cfg =
        getStatusConfig(
            status,
        );

    const payment =
        getPaymentStatusConfig(
            booking.paymentStatus,
        );

    const price =
        getBookingPriceInfo(
            booking,
        );

    const proofImages =
        booking
            .proofImageUrls
            ?.length
            ? booking
                  .proofImageUrls
            : booking
                  .completionImageUrl
              ? [
                    booking
                        .completionImageUrl,
                ]
              : [];

    return (
        <Modal
            visible
            transparent
            animationType="slide"
            onRequestClose={
                onClose
            }
        >
            <View className="flex-1 justify-end bg-black/40">
                <View className="max-h-[90%] overflow-hidden rounded-t-[28px] bg-white">
                    {/* HANDLE */}

                    <View className="items-center pt-2">
                        <View className="h-1 w-10 rounded-full bg-slate-300" />
                    </View>

                    {/* HEADER */}

                    <View className="flex-row items-center border-b border-slate-100 px-4 pb-3 pt-3">
                        <View className="flex-1">
                            <Text className="text-[14px] font-black text-[#172033]">
                                Chi tiết đơn dịch vụ
                            </Text>

                            <Text className="mt-0.5 text-[9px] text-[#64748B]">
                                #
                                {
                                    booking.bookingId
                                }
                            </Text>
                        </View>

                        <Pressable
                            onPress={
                                onClose
                            }
                            className="h-9 w-9 items-center justify-center rounded-full bg-slate-100"
                        >
                            <X
                                size={
                                    18
                                }
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    {/* CONTENT */}

                    <ScrollView
                        showsVerticalScrollIndicator={
                            false
                        }
                        contentContainerStyle={{
                            padding:
                                16,

                            paddingBottom:
                                30,
                        }}
                    >
                        <DetailRow
                            label="Nhà cung cấp"
                            value={
                                booking.providerName
                            }
                        />

                        <DetailRow
                            label="Dịch vụ"
                            value={
                                booking.serviceName
                            }
                        />

                        <DetailRow
                            label="Gói dịch vụ"
                            value={
                                booking.packageName
                            }
                        />

                        <DetailRow
                            label="Ngày thực hiện"
                            value={
                                date
                            }
                        />

                        <DetailRow
                            label="Giờ bắt đầu"
                            value={
                                time
                            }
                        />

                        <DetailRow
                            label="Trạng thái"
                            value={
                                cfg.label
                            }
                            valueColor={
                                cfg.color
                            }
                        />

                        {payment && (
                            <DetailRow
                                label="Thanh toán"
                                value={
                                    payment.label
                                }
                                valueColor={
                                    payment.color
                                }
                            />
                        )}

                        {!!booking.note && (
                            <View className="mt-3 rounded-xl border border-amber-100 bg-amber-50 p-3">
                                <Text className="text-[10px] font-black text-amber-800">
                                    Ghi chú của bạn
                                </Text>

                                <Text className="mt-1 text-[10px] leading-5 text-amber-700">
                                    {
                                        booking.note
                                    }
                                </Text>
                            </View>
                        )}

                        <View className="mt-4 border-t border-slate-100 pt-3">
                            <DetailRow
                                label="Giá gốc"
                                value={formatVND(
                                    price.originalPrice,
                                )}
                            />

                            {price.hasDiscount && (
                                <>
                                    <DetailRow
                                        label="Số tiền giảm"
                                        value={`-${formatVND(
                                            price.discountAmount,
                                        )}`}
                                        valueColor="#E11D48"
                                    />

                                    <DetailRow
                                        label="Sau ưu đãi"
                                        value={formatVND(
                                            price.finalPrice,
                                        )}
                                    />
                                </>
                            )}

                            <DetailRow
                                label="Phí di chuyển"
                                value={
                                    Number(
                                        booking.travelFee ??
                                            0,
                                    ) >
                                    0
                                        ? formatVND(
                                              booking.travelFee,
                                          )
                                        : "Miễn phí"
                                }
                            />

                            <DetailRow
                                label="Phí phát sinh"
                                value={
                                    price.extraFee >
                                    0
                                        ? formatVND(
                                              price.extraFee,
                                          )
                                        : "Miễn phí"
                                }
                            />

                            <DetailRow
                                label="Tổng thanh toán"
                                value={formatVND(
                                    price.totalPrice,
                                )}
                                valueColor="#E11D48"
                                strong
                            />
                        </View>

                        {proofImages.length >
                            0 && (
                            <View className="mt-4">
                                <Text className="mb-2 text-[11px] font-black text-[#172033]">
                                    Ảnh nghiệm thu
                                </Text>

                                <View className="flex-row flex-wrap">
                                    {proofImages.map(
                                        (
                                            image:
                                                string,
                                            index:
                                                number,
                                        ) => {
                                            const uri =
                                                resolveImageUrl(
                                                    image,
                                                );

                                            if (
                                                !uri
                                            ) {
                                                return null;
                                            }

                                            return (
                                                <Image
                                                    key={
                                                        index
                                                    }
                                                    source={{
                                                        uri,
                                                    }}
                                                    className="mb-3 mr-3 h-28 w-28 rounded-xl"
                                                    resizeMode="cover"
                                                />
                                            );
                                        },
                                    )}
                                </View>
                            </View>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

// =====================================================
// DETAIL ROW
// =====================================================

function DetailRow({
    label,
    value,
    valueColor,
    strong = false,
}: any) {
    return (
        <View className="mb-3 flex-row items-start">
            <Text className="w-[40%] text-[10px] text-[#64748B]">
                {label}
            </Text>

            <Text
                style={
                    valueColor
                        ? {
                              color:
                                  valueColor,
                          }
                        : undefined
                }
                className={`flex-1 text-right text-[11px] ${
                    strong
                        ? "font-black text-[#172033]"
                        : "font-bold text-[#172033]"
                }`}
            >
                {value ||
                    "—"}
            </Text>
        </View>
    );
}