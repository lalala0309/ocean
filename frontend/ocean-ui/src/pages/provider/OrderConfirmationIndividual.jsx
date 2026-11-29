import {
    AlertTriangle,
    CalendarDays,
    Check,
    CheckCircle2,
    Clock,
    Map,
    MessageSquare,
    Package,
    Phone,
    RefreshCcw,
    Tag,
    Timer,
    User,
    UserRound,
    X,
    XCircle
} from "lucide-react";

import { useCallback, useEffect, useState, } from "react";
import {
    confirmArrival,
    confirmBooking,
    getProviderBookings,
    markArriving,
    providerCancelBooking,
    rejectBooking,
    requestCompleteBooking,
    resolveArrivalNoShow,
    startBooking,
} from "../../api/BookingApi";
import { API_BASE_URL } from "../../api/apiClient";
import { getProviderProfile } from "../../api/ProviderApi";
import NoShowResolutionModal from "../../components/booking/NoShowResolutionModal";
import BookingCallButton from "../../components/call/BookingCallButton";
import BookingCallHistory from "../../components/call/BookingCallHistory";
import LiveTrackingMap from "../../components/map/LiveTrackingMap";
import { useAuth } from "../../context/AuthContext";
const STATUS_MAP = {
    PENDING: {
        label: "Chờ xác nhận",
        style: "bg-orange-50 text-orange-500 border border-orange-100",
    },
    CONFIRMED: {
        label: "Đã xác nhận",
        style: "bg-green-50 text-green-600 border border-green-100",
    },
    ON_THE_WAY: {
        label: "Đang đến",
        style: "bg-blue-50 text-blue-600 border border-blue-100",
    },
    ARRIVAL_CONFIRMING: {
        label: "Đang xác nhận đến nơi",
        style: "bg-blue-50 text-blue-600 border border-blue-100",
    },
    ARRIVED: {
        label: "Đã tới nơi",
        style: "bg-blue-50 text-blue-600 border border-blue-100",
    },
    IN_PROGRESS: {
        label: "Đang thực hiện",
        style: "bg-indigo-50 text-indigo-600 border border-indigo-100",
    },
    COMPLETION_CONFIRMING: {
        label: "Chờ khách xác nhận",
        style: "bg-yellow-50 text-yellow-600 border border-yellow-100",
    },
    COMPLETED: {
        label: "Đã hoàn thành",
        style: "bg-green-50 text-green-600 border border-green-100",
    },
    REJECTED: {
        label: "Đã hủy",
        style: "bg-gray-50 text-gray-500 border border-gray-100",
    },
    CANCELLED: {
        label: "Đã hủy",
        style: "bg-gray-50 text-gray-500 border border-gray-100",
    },
    BOOM: {
        label: "Khách không tiếp nhận",
        style: "bg-rose-50 text-rose-600 border border-rose-200",
    },
};

const PROCESSING_STATUSES = [
    "CONFIRMED",
    "ON_THE_WAY",
    "ARRIVAL_CONFIRMING",
    "ARRIVED",
    "IN_PROGRESS",
    "COMPLETION_CONFIRMING",
];

const TAB_LABELS = [
    { key: "ALL", label: "Tất cả" },
    { key: "PENDING", label: "Chờ xác nhận" },
    { key: "UPCOMING", label: "Lịch sắp tới" },
    { key: "PROCESSING", label: "Đang thực hiện" },
    { key: "COMPLETED", label: "Hoàn thành" },
    { key: "CANCELLED", label: "Đã hủy" },
    { key: "BOOM", label: "Khách không tiếp nhận" },
];

const resolveImageUrl = (path) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const formatMoney = (value) => {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "0đ";
    }

    return number.toLocaleString(
        "vi-VN"
    ) + "đ";
};

const formatDateTime = (value) => {
    if (!value) return "Chưa có lịch";

    return new Date(value).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const isArrivalWaitingExpired = (deadline) => {
    if (!deadline) {
        return false;
    }

    const deadlineTime =
        new Date(deadline).getTime();

    return (
        Number.isFinite(deadlineTime)
        && deadlineTime <= Date.now()
    );
};
const getPaymentMethodLabel = (
    paymentMethod
) => {
    const normalized =
        String(paymentMethod || "")
            .trim()
            .toUpperCase();

    switch (normalized) {
        case "CASH":
            return "Thanh toán khi hoàn thành";

        case "SEPAY":
            return "Chuyển khoản ngân hàng qua SePay";

        default:
            return "Chưa xác định";
    }
};


const getBookingPriceInfo = (booking) => {
    const originalPrice = Number(
        booking?.basePrice ?? 0
    );

    const discountAmount = Number(
        booking?.discountAmount ?? 0
    );

    const finalPrice = Number(
        booking?.finalPrice
        ?? Math.max(
            0,
            originalPrice - discountAmount
        )
    );

    const extraFee = Number(
        booking?.extraFee ?? 0
    );

    const totalPrice = Number(
        booking?.totalPrice
        ?? finalPrice + extraFee
    );

    const hasDiscount =
        Boolean(booking?.hasDiscount)
        && discountAmount > 0
        && originalPrice > finalPrice;

    return {
        originalPrice,
        discountAmount,
        finalPrice,
        extraFee,
        totalPrice,
        hasDiscount,
    };
};

const getErrorMessage = (error) => {
    const responseData =
        error?.response?.data;

    let message = "";

    // Backend trả trực tiếp một chuỗi
    if (typeof responseData === "string") {
        message = responseData;
    }

    // Backend trả object JSON
    if (
        responseData
        && typeof responseData === "object"
    ) {
        message =
            responseData.message
            || responseData.error
            || responseData.detail
            || "";
    }

    if (!message) {
        message =
            error?.message
            || "Không thể xử lý yêu cầu.";
    }

    /*
     * Loại bỏ phần kỹ thuật như:
     * 409 CONFLICT
     * 400 BAD_REQUEST
     */
    return String(message)
        .replace(
            /^\s*\d{3}\s+[A-Z_]+\s*[:\-]?\s*/i,
            ""
        )
        .replace(/^["']|["']$/g, "")
        .trim();
};

const isInsufficientEvidence = (error) => {
    const responseData =
        error?.response?.data;

    const code = String(
        responseData?.code || ""
    ).toUpperCase();

    const message =
        getErrorMessage(error)
            .toLowerCase();

    const hasEvidenceMessage =
        message.includes(
            "chưa đủ bằng chứng"
        )
        || message.includes(
            "không đủ bằng chứng"
        )
        || message.includes(
            "cần ít nhất 3 cuộc gọi"
        )
        || message.includes(
            "cuộc gọi missed hợp lệ"
        )
        || message.includes(
            "cuộc gọi nhỡ hợp lệ"
        )
        || message.includes(
            "không có cuộc gọi được khách nghe"
        )
        || message.includes(
            "không ghi nhận cuộc gọi"
        );

    return (
        code ===
        "INSUFFICIENT_CALL_EVIDENCE"
        || code ===
        "INSUFFICIENT_MISSED_CALLS"
        || code ===
        "NO_ACCEPTED_CALL_EVIDENCE"
        || hasEvidenceMessage
    );
};

const mapBookingToOrder = (booking) => {
    const priceInfo =
        getBookingPriceInfo(booking);

    return {
        booking_id:
            booking.bookingId,

        bookingType:
            booking.bookingType || "INSTANT",

        scheduledTime:
            booking.scheduledTime || null,

        customer_name:
            booking.customerName
            || "Chưa có tên khách",

        customer_phone:
            booking.customerPhone
            || "Chưa có SĐT",

        scheduled_at:
            formatDateTime(
                booking.scheduledTime
            ),

        booked_at:
            formatDateTime(
                booking.createdAt
            ),

        status:
            booking.status,

        customer_note:
            booking.note || "",

        original_price:
            priceInfo.originalPrice,

        has_discount:
            priceInfo.hasDiscount,

        discount_scope:
            booking.discountScope,

        discount_type:
            booking.discountType,

        discount_value:
            booking.discountValue,

        discount_amount:
            priceInfo.discountAmount,

        final_price:
            priceInfo.finalPrice,

        extra_fee:
            priceInfo.extraFee,

        total_price:
            priceInfo.totalPrice,

        paymentMethod:
            booking.paymentMethod,

        completionImageUrl:
            booking.completionImageUrl,

        proofImageUrls:
            booking.proofImageUrls || [],

        arrivalReportedAt:
            booking.arrivalReportedAt
            || null,

        arrivalWaitingDeadline:
            booking.arrivalWaitingDeadline
            || null,

        customerMetConfirmed:
            booking.customerMetConfirmed
            === true,

        customerMetConfirmedAt:
            booking.customerMetConfirmedAt
            || null,

        staffReportedNotMet:
            booking.staffReportedNotMet
            === true,

        staffReportedNotMetAt:
            booking.staffReportedNotMetAt
            || null,

        serviceStartedAt:
            booking.serviceStartedAt
            || null,

        noShowResult:
            booking.noShowResult
            || null,

        noShowProcessedAt:
            booking.noShowProcessedAt
            || null,

        customerCancelReported:
            booking.customerCancelReported
            === true,

        customerCancelReportedAt:
            booking.customerCancelReportedAt
            || null,

        customerCancelConfirmed:
            booking.customerCancelConfirmed
            === true,

        customerCancelConfirmedAt:
            booking.customerCancelConfirmedAt
            || null,

        customer_reputation_score:
            booking.customerReputationScore
            ?? null,

        customer_cod_allowed:
            booking.customerCodAllowed
            ?? null,

        customer_booking_blocked:
            booking.customerBookingBlocked
            === true,

        service: {
            name:
                booking.serviceName
                || "Dịch vụ",

            category:
                booking.serviceCategoryName
                || "Dịch vụ",

            image_url:
                resolveImageUrl(
                    booking.serviceImage
                ),
        },

        package: {
            name:
                booking.packageName
                || "Gói dịch vụ",

            duration_minutes:
                booking.durationMinutes
                || "--",

            unit: "lần",
        },
    };
};

export default function OrderConfirmation() {
    const { user } = useAuth();

    const [orders, setOrders] = useState([]);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [routeOrder, setRouteOrder] = useState(null);
    const [activeTab, setActiveTab] = useState("ALL");
    const [completionImages, setCompletionImages] = useState([]);
    const [previewImage, setPreviewImage] = useState(null);
    const [noShowOrder, setNoShowOrder] = useState(null);
    const [resolvingNoShow, setResolvingNoShow,] = useState(false);
    const [toast, setToast] = useState(null);
    const [noShowWarning, setNoShowWarning] = useState("");

    useEffect(() => {
        if (
            user?.authId
            || localStorage.getItem("authId")
        ) {
            loadBookings();
        }
    }, [user?.authId]);

    const loadBookings = async () => {
        try {
            const authId = user?.authId || localStorage.getItem("authId");
            if (!authId) return;

            const profile = await getProviderProfile(authId);
            const providerId = profile.profileId;

            const data = await getProviderBookings(providerId);
            const mappedOrders = data.map(mapBookingToOrder);

            setOrders(mappedOrders);

            setSelectedOrder((previous) => {
                if (!previous) {
                    return mappedOrders[0] || null;
                }

                return mappedOrders.find(
                    (order) =>
                        order.booking_id === previous.booking_id
                ) || mappedOrders[0] || null;
            });
        } catch (error) {
            console.error("LOAD BOOKING ERROR", error);
        }
    };

    const hasArrivalConfirming =
        orders.some(
            (order) =>
                order.status
                === "ARRIVAL_CONFIRMING"
        );

    useEffect(() => {
        if (!hasArrivalConfirming) {
            return undefined;
        }

        const intervalId =
            window.setInterval(() => {
                loadBookings();
            }, 5000);

        return () => {
            window.clearInterval(
                intervalId
            );
        };
    }, [
        hasArrivalConfirming,
        user?.authId,
    ]);

    const filteredOrders = orders.filter((order) => {
        if (activeTab === "ALL") return true;

        if (activeTab === "UPCOMING") {
            return (
                order.bookingType === "SCHEDULED" &&
                order.status === "CONFIRMED"
            );
        }

        if (activeTab === "PROCESSING") {
            return (
                PROCESSING_STATUSES.includes(order.status) &&
                !(
                    order.bookingType === "SCHEDULED" &&
                    order.status === "CONFIRMED"
                )
            );
        }

        if (activeTab === "CANCELLED") {
            return ["CANCELLED", "REJECTED"].includes(order.status);
        }

        return order.status === activeTab;
    });

    useEffect(() => {
        if (!selectedOrder) return;

        const still = filteredOrders.find(
            (order) => order.booking_id === selectedOrder.booking_id
        );

        setSelectedOrder(still || null);
    }, [activeTab, orders]);

    const updateStatus = (bookingId, status) => {
        setOrders((prev) =>
            prev.map((order) =>
                order.booking_id === bookingId
                    ? {
                        ...order,
                        status,
                    }
                    : order
            )
        );

        setSelectedOrder((prev) =>
            prev && prev.booking_id === bookingId
                ? {
                    ...prev,
                    status,
                }
                : prev
        );
    };

    const handleConfirm = async (bookingId) => {
        try {
            const currentOrder = orders.find(
                (order) =>
                    Number(order.booking_id) === Number(bookingId)
            );

            await confirmBooking(bookingId);

            updateStatus(bookingId, "CONFIRMED");

            if (currentOrder?.bookingType === "SCHEDULED") {
                setActiveTab("UPCOMING");
            } else {
                setActiveTab("PROCESSING");
            }

        } catch (error) {
            console.error("CONFIRM BOOKING ERROR", error);

            alert(
                error.response?.data?.message ||
                "Xác nhận đơn thất bại"
            );
        }
    };

    const handleReject = async (bookingId) => {
        try {
            await rejectBooking(bookingId);
            updateStatus(bookingId, "REJECTED");
            setActiveTab("CANCELLED");
        } catch (error) {
            console.error("REJECT BOOKING ERROR", error);
            alert(error.response?.data?.message || "Từ chối đơn thất bại");
        }
    };

    const handleProviderCancel = async (bookingId) => {
        const reason = window.prompt(
            "Nhập lý do hủy lịch hẹn (khách sẽ nhận được thông báo):"
        );

        if (reason === null) {
            return;
        }

        if (!reason.trim()) {
            alert("Vui lòng nhập lý do hủy.");
            return;
        }

        try {
            await providerCancelBooking(bookingId, reason.trim());
            updateStatus(bookingId, "CANCELLED");
            setActiveTab("CANCELLED");
        } catch (error) {
            console.error("PROVIDER CANCEL ERROR", error);
            alert(error.response?.data?.message || "Hủy lịch hẹn thất bại");
        }
    };

    const handleArriving = async (bookingId) => {
        try {
            await markArriving(bookingId);
            updateStatus(bookingId, "ON_THE_WAY");
            setActiveTab("PROCESSING");
            return true;
        } catch (error) {
            console.error("ARRIVING BOOKING ERROR", error);

            alert(
                error.response?.data?.message ||
                error.message ||
                "Không thể bắt đầu di chuyển."
            );

            return false;
        }
    };

    const handleConfirmArrival = async (
        bookingId
    ) => {
        try {
            const response =
                await confirmArrival(
                    bookingId
                );

            const nextStatus =
                response?.status
                || response?.bookingStatus
                || "ARRIVAL_CONFIRMING";

            setOrders((previous) =>
                previous.map((order) =>
                    Number(order.booking_id)
                        === Number(bookingId)
                        ? {
                            ...order,

                            status:
                                nextStatus,

                            arrivalReportedAt:
                                response?.reportedAt
                                || response?.arrivalReportedAt
                                || order.arrivalReportedAt,

                            arrivalWaitingDeadline:
                                response?.waitingDeadline
                                || response?.arrivalWaitingDeadline
                                || order.arrivalWaitingDeadline,
                        }
                        : order
                )
            );

            setSelectedOrder((previous) =>
                previous
                    && Number(previous.booking_id)
                    === Number(bookingId)
                    ? {
                        ...previous,

                        status:
                            nextStatus,

                        arrivalReportedAt:
                            response?.reportedAt
                            || response?.arrivalReportedAt
                            || previous.arrivalReportedAt,

                        arrivalWaitingDeadline:
                            response?.waitingDeadline
                            || response?.arrivalWaitingDeadline
                            || previous.arrivalWaitingDeadline,
                    }
                    : previous
            );
            await loadBookings();

            return response;
        } catch (error) {
            console.error(
                "CONFIRM ARRIVAL ERROR",
                {
                    bookingId,
                    status:
                        error?.response?.status,
                    data:
                        error?.response?.data,
                    message:
                        error?.message,
                }
            );

            alert(
                error?.response?.data?.message
                || error?.response?.data?.error
                || error?.message
                || "Báo đã đến thất bại"
            );

            throw error;
        }
    };

    const handleStart = async (
        bookingId
    ) => {
        const currentOrder =
            orders.find(
                (order) =>
                    Number(order.booking_id)
                    === Number(bookingId)
            );

        if (!currentOrder) {
            showToast(
                "Không tìm thấy đơn cần bắt đầu.",
                "error"
            );
            return;
        }

        if (
            currentOrder.status
            !== "ARRIVAL_CONFIRMING"
        ) {
            showToast(
                "Đơn không còn ở trạng thái chờ bắt đầu.",
                "error"
            );
            return;
        }

        if (
            !currentOrder.customerMetConfirmed
        ) {
            showToast(
                "Khách chưa xác nhận đã gặp người thực hiện.",
                "error"
            );
            return;
        }

        if (
            currentOrder.customerCancelReported
            || currentOrder.customerCancelConfirmed
        ) {
            showToast(
                "Đơn đã được khách hủy.",
                "error"
            );
            return;
        }

        if (
            currentOrder.serviceStartedAt
        ) {
            showToast(
                "Dịch vụ đã được bắt đầu.",
                "error"
            );
            return;
        }

        try {
            const response =
                await startBooking(
                    bookingId
                );

            updateStatus(
                bookingId,
                response?.status
                || response?.bookingStatus
                || "IN_PROGRESS"
            );

            await loadBookings();

            showToast(
                response?.message
                || "Đã bắt đầu thực hiện dịch vụ."
            );
        } catch (error) {
            console.error(
                "START BOOKING ERROR",
                error
            );

            showToast(
                error?.response?.data?.message
                || error?.response?.data?.error
                || "Bắt đầu dịch vụ thất bại.",
                "error"
            );

            await loadBookings();
        }
    };

    const handleComplete = async (bookingId) => {
        try {
            if (!completionImages.length) {
                alert("Vui lòng chọn ít nhất 1 ảnh nghiệm thu");
                return;
            }

            await requestCompleteBooking(bookingId, null, completionImages);

            updateStatus(bookingId, "COMPLETION_CONFIRMING");
            setCompletionImages([]);
            await loadBookings();
        } catch (error) {
            console.error("COMPLETE BOOKING ERROR", error);
            alert(error.response?.data?.message || "Gửi yêu cầu hoàn thành thất bại");
        }
    };

    const getInitials = (name) =>
        name ? name.split(" ").pop().charAt(0).toUpperCase() : "?";
    
    const getCount = (key) => {
        if (key === "ALL") return orders.length;

        if (key === "UPCOMING") {
            return orders.filter(
                (order) =>
                    order.bookingType === "SCHEDULED" &&
                    order.status === "CONFIRMED"
            ).length;
        }

        if (key === "PROCESSING") {
            return orders.filter(
                (order) =>
                    PROCESSING_STATUSES.includes(order.status) &&
                    !(
                        order.bookingType === "SCHEDULED" &&
                        order.status === "CONFIRMED"
                    )
            ).length;
        }

        if (key === "CANCELLED") {
            return orders.filter(
                (order) =>
                    ["CANCELLED", "REJECTED"].includes(order.status)
            ).length;
        }

        return orders.filter(
            (order) => order.status === key
        ).length;
    };

    const showToast = (
        message,
        type = "success"
    ) => {
        setToast({
            message,
            type,
        });

        window.setTimeout(() => {
            setToast(null);
        }, 3500);
    };


    const handleOpenNoShow = (order) => {
        if (!order?.booking_id) {
            showToast(
                "Không tìm thấy mã đơn.",
                "error"
            );
            return;
        }

        if (
            order.status
            !== "ARRIVAL_CONFIRMING"
        ) {
            showToast(
                "Đơn không còn trong trạng thái chờ khách.",
                "error"
            );
            return;
        }

        const deadlineTime =
            new Date(
                order.arrivalWaitingDeadline
            ).getTime();

        if (!Number.isFinite(deadlineTime)) {
            showToast(
                "Không tìm thấy thời hạn chờ hợp lệ.",
                "error"
            );
            return;
        }

        if (deadlineTime > Date.now()) {
            showToast(
                "Thời gian chờ khách chưa kết thúc.",
                "error"
            );
            return;
        }

        /*
        * Chỉ khi dịch vụ thật sự đã bắt đầu
        * thì mới không được xử lý BOOM.
        *
        * Không kiểm tra customerMetConfirmed tại đây.
        */
        if (order.serviceStartedAt) {
            showToast(
                "Dịch vụ đã bắt đầu. Không thể xác nhận không gặp khách.",
                "error"
            );
            return;
        }


        if (order.customerCancelConfirmed) {
            showToast(
                "Khách đã xác nhận hủy đơn.",
                "error"
            );
            return;
        }
        setNoShowOrder(order);
        setNoShowWarning("");
    };

    const handleCloseNoShow = () => {
        if (resolvingNoShow) {
            return;
        }
        setNoShowOrder(null);
        setNoShowWarning("");
    };

    const getCurrentMissedCallCount = (
        error
    ) => {
        const message =
            getErrorMessage(error);

        const match = message.match(
            /hiện có\s*(\d+)/i
        );

        return match
            ? Number(match[1])
            : null;
    };

    const handleResolveNoShow = async (
        order,
        resolutionType
    ) => {
        setToast(null);
        setNoShowWarning("");

        const currentOrder =
            orders.find(
                (item) =>
                    Number(item.booking_id)
                    === Number(order.booking_id)
            );

        if (!currentOrder) {
            showToast(
                "Không tìm thấy đơn hiện tại.",
                "error"
            );

            setNoShowOrder(null);

            return;
        }

        if (
            currentOrder.status
            !== "ARRIVAL_CONFIRMING"
            || currentOrder.serviceStartedAt
            || currentOrder.customerCancelReported
            || currentOrder.customerCancelConfirmed
        ) {
            showToast(
                "Trạng thái đơn đã thay đổi. Vui lòng kiểm tra lại.",
                "error"
            );

            setNoShowOrder(null);

            await loadBookings();
            return;
        }

        try {
            setResolvingNoShow(true);

            const response =
                await resolveArrivalNoShow(
                    currentOrder.booking_id,
                    resolutionType
                );

            const processedAt =
                response?.processedAt
                || response?.noShowProcessedAt
                || currentOrder.noShowProcessedAt
                || null;

            const noShowResult =
                response?.noShowResult
                || resolutionType;

            setOrders((previous) =>
                previous.map((item) =>
                    item.booking_id
                        === currentOrder.booking_id
                        ? {
                            ...item,
                            status:
                                response?.bookingStatus
                                || "BOOM",
                            noShowResult,
                            noShowProcessedAt:
                                processedAt,
                        }
                        : item
                )
            );

            setSelectedOrder(
                (previous) =>
                    previous?.booking_id
                        === currentOrder.booking_id
                        ? {
                            ...previous,
                            status:
                                response?.bookingStatus
                                || "BOOM",
                            noShowResult,
                            noShowProcessedAt:
                                processedAt,
                        }
                        : previous
            );

            setNoShowOrder(null);
            setActiveTab("BOOM");

            showToast(
                response?.message
                || "Đơn đã kết thúc do khách không tiếp nhận dịch vụ."
            );

            await loadBookings();
        } catch (error) {
            console.error(
                "RESOLVE NO SHOW ERROR:",
                error
            );

            if (
                isInsufficientEvidence(error)
            ) {
                setToast(null);

                const currentCount =
                    getCurrentMissedCallCount(
                        error
                    );

                setNoShowWarning(
                    currentCount !== null
                        ? `Hệ thống mới ghi nhận ${currentCount}/3 cuộc gọi nhỡ hợp lệ.`
                        : "Hệ thống chưa ghi nhận đủ số cuộc gọi hợp lệ."
                );

                return;
            }

            const message =
                getErrorMessage(error);

            showToast(
                message,
                "error"
            );
        } finally {
            setResolvingNoShow(false);
        }
    };

    return (
        <>
            {toast && (
                <div className="
                fixed left-1/2 top-6
                z-[9999]
                -translate-x-1/2
            ">
                    <div
                        className={`flex w-[380px] max-w-[calc(100vw-32px)] items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl ${toast.type === "success"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : toast.type === "warning"
                                ? "border-amber-200 bg-amber-50 text-amber-800"
                                : "border-rose-200 bg-rose-50 text-rose-800"
                            }`}
                    >
                        <div className="mt-0.5 shrink-0">
                            {toast.type === "success" ? (
                                <CheckCircle2 size={18} />
                            ) : toast.type === "warning" ? (
                                <AlertTriangle size={18} />
                            ) : (
                                <XCircle size={18} />
                            )}
                        </div>

                        <p className="min-w-0 flex-1 text-xs leading-5">
                            {toast.message}
                        </p>

                        <button
                            type="button"
                            onClick={() =>
                                setToast(null)
                            }
                            className="shrink-0 rounded-md p-1 opacity-60 hover:bg-black/5 hover:opacity-100"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}
            <div className="mx-auto w-full max-w-[1440px] px-4 pb-5 pt-3 xl:px-5 bg-slate-50 h-[640px] flex flex-col overflow-hidden border border-sky/40 shadow-sm">
                <div className="flex items-center justify-between pb-2 shrink-0">
                    <div>
                        <h1 className="text-[18px] font-bold text-navy">
                            Quản lý đơn
                        </h1>
                        <p className="text-[10px] text-teal">
                            Xem và xử lý nhanh các yêu cầu dịch vụ từ khách hàng.
                        </p>
                    </div>

                    <button
                        onClick={loadBookings}
                        className="flex h-8 items-center gap-1.5 px-3 rounded-lg border border-sky bg-white text-navy text-[10px] font-semibold hover:bg-beige transition shadow-sm"
                    >
                        <RefreshCcw size={14} /> Làm mới
                    </button>
                </div>

                <section className="bg-white border border-sky rounded-[14px] flex shadow-sm overflow-hidden shrink-0 mb-3">
                    {TAB_LABELS.map(({ key, label }) => {
                        const isActive = activeTab === key;

                        return (
                            <button
                                key={key}
                                onClick={() => setActiveTab(key)}
                                className={`flex-1 text-center py-2 text-[10px] font-semibold transition-all border-b-2 ${isActive
                                    ? "text-navy border-navy bg-slate-50/50"
                                    : "text-teal border-transparent bg-white hover:text-navy"
                                    }`}
                            >
                                {label}
                                <span className="text-[10px] opacity-60">
                                    {" "}
                                    ({getCount(key)})
                                </span>
                            </button>
                        );
                    })}
                </section>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 flex-1 min-h-0 overflow-hidden">
                    <section className="lg:col-span-5 space-y-2.5 overflow-y-auto h-full pr-1 scrollbar-thin">
                        {filteredOrders.length === 0 ? (
                            <div className="bg-white border border-sky rounded-[14px] p-8 text-center text-teal text-[11px]">
                                Không tìm thấy đơn hàng nào.
                            </div>
                        ) : (
                            filteredOrders.map((order) => {
                                const isSelected =
                                    selectedOrder?.booking_id === order.booking_id;

                                return (
                                    <div
                                        key={order.booking_id}
                                        onClick={() => setSelectedOrder(order)}
                                        className={`border rounded-[14px] shadow-xs overflow-hidden flex flex-col cursor-pointer transition-all duration-150 ${isSelected
                                            ? "bg-sky/20 border-sky/30 translate-x-0.5"
                                            : "bg-white border-sky/70 hover:border-teal/50"
                                            }`}
                                    >
                                        <div
                                            className={`px-3 py-1.5 border-b flex items-center justify-between text-[10px] ${isSelected
                                                ? "bg-sky/10 border-sky/20"
                                                : "bg-slate-50/80 border-sky/40"
                                                }`}
                                        >
                                            <div className="flex items-center gap-2 min-w-0">
                                                <span className="font-bold text-navy whitespace-nowrap">
                                                    #SO{order.booking_id}
                                                </span>

                                                <span
                                                    className={`rounded-md border px-1.5 py-0.5 text-[9px] font-semibold whitespace-nowrap ${
                                                        order.bookingType === "SCHEDULED"
                                                            ? "border-violet-200 bg-violet-50 text-violet-600"
                                                            : "border-sky-200 bg-sky-50 text-sky-700"
                                                    }`}
                                                >
                                                    {order.bookingType === "SCHEDULED"
                                                        ? "Đặt lịch trước"
                                                        : "Đặt ngay"}
                                                </span>
                                            </div>

                                            <StatusBadge status={order.status} />
                                        </div>

                                        <div className="p-2.5 flex gap-2.5 items-center">
                                            <img
                                                src={order.service.image_url}
                                                alt={order.service.name}
                                                className="w-11 h-11 rounded object-cover border border-sky/40 bg-slate-100 shrink-0"
                                            />

                                            <div className="flex-1 min-w-0 space-y-0.5">
                                                <h4 className="font-bold text-navy text-[11px] truncate leading-tight">
                                                    {order.service.name}
                                                </h4>

                                                <p className="text-[10px] text-teal/80 truncate flex items-center gap-1">
                                                    <Package size={10} /> {order.package.name}
                                                </p>

                                                <div className="flex items-center gap-1 text-[11px] text-teal">
                                                    <div className="w-3.5 h-3.5 rounded-full bg-slate-200 text-slate-700 font-bold flex items-center justify-center text-[8px] shrink-0">
                                                        {getInitials(order.customer_name)}
                                                    </div>
                                                    <span className="truncate">
                                                        {order.customer_name}
                                                    </span>
                                                </div>

                                                <p className="text-[10px] text-teal/60 truncate flex items-center gap-1">
                                                    <Clock size={10} /> {order.scheduled_at}
                                                </p>
                                            </div>
                                        </div>
                                        <div
                                            className={`px-3 py-1.5 border-t flex items-center justify-between gap-3 text-[11px] ${isSelected
                                                ? "border-sky/20"
                                                : "bg-slate-50/10 border-sky/20"
                                                }`}
                                        >
                                            <span className="text-teal/70 text-[10px]">
                                                Tổng thu:
                                            </span>

                                            <div className="flex items-baseline gap-1.5">
                                                {order.has_discount && (
                                                    <span className="text-[10px] font-semibold text-slate-400 line-through">
                                                        {formatMoney(
                                                            order.original_price
                                                        )}
                                                    </span>
                                                )}

                                                <span className="font-bold text-[16px] text-red-500">
                                                    {formatMoney(
                                                        order.total_price
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </section>

                    <section className="lg:col-span-7 bg-white border border-sky rounded-[14px] shadow-sm h-full overflow-hidden flex flex-col">
                        {selectedOrder ? (
                            <OrderDetailPane

                                order={selectedOrder}
                                onConfirm={() =>
                                    handleConfirm(
                                        selectedOrder.booking_id
                                    )
                                }
                                onReject={() =>
                                    handleReject(
                                        selectedOrder.booking_id
                                    )
                                }

                                onProviderCancel={() =>
                                    handleProviderCancel(
                                        selectedOrder.booking_id
                                    )
                                }

                                onStart={() =>
                                    handleStart(
                                        selectedOrder.booking_id
                                    )
                                }
                                onComplete={() =>
                                    handleComplete(
                                        selectedOrder.booking_id
                                    )
                                }

                                onOpenNoShow={() =>
                                    handleOpenNoShow(
                                        selectedOrder
                                    )
                                }
                                onOpenRoute={async () => {
                                    if (selectedOrder.status === "CONFIRMED") {
                                        const success = await handleArriving(
                                            selectedOrder.booking_id
                                        );

                                        if (!success) {
                                            return;
                                        }
                                    } else if (selectedOrder.status !== "ON_THE_WAY") {
                                        return;
                                    }

                                    setRouteOrder({
                                        ...selectedOrder,
                                        status: "ON_THE_WAY",
                                    });
                                }}
                                completionImages={
                                    completionImages
                                }
                                setCompletionImages={
                                    setCompletionImages
                                }
                                setPreviewImage={
                                    setPreviewImage
                                }
                                getInitials={
                                    getInitials
                                }
                            />
                        ) : (
                            <div className="m-auto flex flex-col items-center justify-center text-center p-8 max-w-sm">
                                <div className="w-14 h-14 rounded-full bg-slate-50 border border-sky/60 flex items-center justify-center text-teal shadow-xs mb-3">
                                    <UserRound size={24} className="opacity-60 text-navy" />
                                </div>

                                <h3 className="text-[11px] font-bold text-navy mb-1">
                                    Chưa chọn đơn hàng
                                </h3>

                                <p className="text-[11px] text-teal/70 leading-normal">
                                    Nhấp chọn một đơn hàng bên trái để xem chi tiết thông tin đặt
                                    lịch và dịch vụ.
                                </p>
                            </div>
                        )}
                    </section>
                </div>

                {routeOrder && (
                    <RouteModal
                        order={routeOrder}
                        onClose={() => setRouteOrder(null)}
                        onReportArrival={async (bookingId) => {
                            await handleConfirmArrival(bookingId);
                            setRouteOrder(null);
                        }}
                    />
                )}

                {previewImage && (
                    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
                        <div className="bg-white rounded-xl overflow-hidden max-w-3xl w-full relative">
                            <button
                                onClick={() => setPreviewImage(null)}
                                className="absolute top-3 right-3 z-10 bg-white rounded-full p-1"
                            >
                                <XCircle size={20} />
                            </button>

                            <img
                                src={previewImage}
                                alt="Ảnh nghiệm thu"
                                className="w-full max-h-[80vh] object-contain"
                            />
                        </div>
                    </div>
                )}
            </div>
            <NoShowResolutionModal
                order={noShowOrder}
                resolving={resolvingNoShow}
                warning={noShowWarning}
                onClose={handleCloseNoShow}
                onConfirm={() =>
                    handleResolveNoShow(
                        noShowOrder,
                        "AUTO"
                    )
                }
            />
        </>
    );
}

function OrderDetailPane({
    order,
    onConfirm,
    onReject,
    onProviderCancel,
    onStart,
    onComplete,
    onOpenRoute,
    onOpenNoShow,
    completionImages,
    setCompletionImages,
    setPreviewImage,
    getInitials,
}) {
    const proofImages =
        order.proofImageUrls?.length > 0
            ? order.proofImageUrls
            : order.completionImageUrl
                ? [order.completionImageUrl]
                : [];
    const reputation = order.customer_reputation_score;

    const reputationClass =
        reputation == null
            ? "text-slate-500"
            : reputation >= 70
                ? "text-emerald-600"
                : reputation >= 50
                    ? "text-amber-600"
                    : "text-red-600";
    const calculateExpired = () => {
        if (
            !order.arrivalWaitingDeadline
        ) {
            return false;
        }

        const deadlineTime =
            new Date(
                order.arrivalWaitingDeadline
            ).getTime();

        return Number.isFinite(
            deadlineTime
        ) && deadlineTime <= Date.now();
    };

    const [
        arrivalExpired,
        setArrivalExpired,
    ] = useState(calculateExpired);

    useEffect(() => {
        setArrivalExpired(
            calculateExpired()
        );
    }, [
        order.arrivalWaitingDeadline,
        order.status,
    ]);

    const handleArrivalExpired =
        useCallback(() => {
            setArrivalExpired(true);
        }, []);
    return (
        <div className="flex flex-col h-full text-xs">
            <div className="px-4 py-3 border-b border-sky bg-[#EEF5FB] shrink-0 flex justify-between items-center">
                <div>
                    <h2 className="text-[13px] font-bold text-navy">
                        Chi tiết đơn #SO{order.booking_id}
                    </h2>
                    <p className="text-[10px] text-teal">
                        Đặt lúc: {order.booked_at}
                    </p>
                </div>

                <StatusBadge status={order.status} />
            </div>

            <div className="p-3 flex-1 flex flex-col gap-2 overflow-y-auto">
                <div className="relative h-20 w-full rounded-lg overflow-hidden border border-sky/50 shadow-xs shrink-0">
                    <img
                        src={order.service.image_url}
                        alt={order.service.name}
                        className="w-full h-full object-cover"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent flex items-center p-2.5">
                        <div>
                            <p className="text-white/80 text-[9px] mb-0.5">
                                {order.service.category}
                            </p>
                            <h3 className="text-white font-bold text-xs truncate drop-shadow-xs">
                                {order.service.name}
                            </h3>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
                    <InfoCard title="Khách hàng">
                        <div className="flex items-center gap-2 mb-1.5">
                            <div className="w-5 h-5 rounded-full bg-navy text-white font-bold flex items-center justify-center text-[9px] shrink-0">
                                {getInitials(order.customer_name)}
                            </div>
                            <p className="font-bold text-navy text-[11px] truncate">
                                {order.customer_name}
                            </p>
                        </div>

                        <InfoLine icon={Phone} label="SĐT" value={order.customer_phone} />
                        <div className="mt-1.5 flex items-center justify-between rounded border border-sky/40 bg-slate-50 px-2 py-1">
                            <span className="text-[10px] text-teal">
                                Điểm uy tín
                            </span>
                            <span className={`text-[11px] font-bold ${reputationClass}`}>
                                {reputation ?? "--"}/100
                            </span>
                        </div>
                    </InfoCard>

                    <InfoCard title="Lịch thực hiện">
                        <div className="space-y-1">
                            <InfoLine
                                icon={CalendarDays}
                                label="Hẹn lúc"
                                value={order.scheduled_at}
                            />
                            <InfoLine
                                icon={Timer}
                                label="Thời lượng"
                                value={`${order.package.duration_minutes} phút`}
                            />
                        </div>
                    </InfoCard>
                </div>

                <InfoCard title="Thông tin gói dịch vụ">
                    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                        <InfoLine
                            icon={Package}
                            label="Tên gói"
                            value={order.package.name}
                        />

                        <InfoLine
                            icon={Tag}
                            label="Danh mục"
                            value={order.service.category}
                        />

                        <InfoLine
                            icon={Timer}
                            label="Thời lượng"
                            value={
                                `${order.package.duration_minutes}m / `
                                + order.package.unit
                            }
                        />

                        <InfoLine
                            icon={Tag}
                            label="Giá gốc"
                            value={formatMoney(
                                order.original_price
                            )}
                        />
                    </div>

                    {order.has_discount && (
                        <div className="mt-2 rounded border border-rose-200 bg-rose-50 px-2 py-1.5 text-[10px]">
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-rose-600">
                                    Loại ưu đãi
                                </span>

                                <span className="font-bold text-rose-700">
                                    {order.discount_type ===
                                        "PERCENT"
                                        ? `Giảm ${Number(
                                            order.discount_value
                                            ?? 0
                                        ).toLocaleString(
                                            "vi-VN"
                                        )}%`
                                        : order.discount_type ===
                                            "FIXED_AMOUNT"
                                            ? "Giảm theo số tiền"
                                            : "Ưu đãi từ nhà cung cấp"}
                                </span>
                            </div>

                            <div className="mt-1 flex items-center justify-between gap-3">
                                <span className="text-rose-600">
                                    Số tiền giảm
                                </span>

                                <span className="font-bold text-rose-700">
                                    -{formatMoney(
                                        order.discount_amount
                                    )}
                                </span>
                            </div>

                            <div className="mt-1 flex items-center justify-between gap-3 border-t border-rose-200 pt-1">
                                <span className="text-rose-600">
                                    Giá sau ưu đãi
                                </span>

                                <span className="font-black text-rose-700">
                                    {formatMoney(
                                        order.final_price
                                    )}
                                </span>
                            </div>
                        </div>
                    )}
                </InfoCard>

                <InfoCard title="Ghi chú của khách">
                    <div className="flex items-center gap-1.5">
                        <MessageSquare size={11} className="text-teal shrink-0" />
                        <p className="text-[11px] text-navy truncate flex-1">
                            {order.customer_note?.trim() ? (
                                order.customer_note
                            ) : (
                                <span className="text-teal/40 italic">
                                    Không có ghi chú.
                                </span>
                            )}
                        </p>
                    </div>
                </InfoCard>
                <div className="shrink-0 rounded-lg border border-sky bg-slate-50 p-2">
                    <div className="flex items-center justify-between gap-3 border-b border-sky/40 pb-1.5">
                        <span className="text-teal">
                            Thanh toán:{" "}
                            <b className="text-navy">
                                {getPaymentMethodLabel(
                                    order.paymentMethod
                                )}
                            </b>
                        </span>

                        {order.has_discount && (
                            <span className="rounded border border-rose-200 bg-rose-50 px-1.5 py-0.5 text-[9px] font-bold text-rose-600">
                                Đã giảm{" "}
                                {formatMoney(
                                    order.discount_amount
                                )}
                            </span>
                        )}
                    </div>

                    <div className="mt-1.5 space-y-1 text-[10px]">
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-teal/70">
                                Giá gốc dịch vụ
                            </span>

                            <span
                                className={
                                    order.has_discount
                                        ? "font-semibold text-slate-400 line-through"
                                        : "font-semibold text-navy"
                                }
                            >
                                {formatMoney(
                                    order.original_price
                                )}
                            </span>
                        </div>

                        {order.has_discount && (
                            <>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-teal/70">
                                        Số tiền giảm
                                    </span>

                                    <span className="font-bold text-rose-600">
                                        -{formatMoney(
                                            order.discount_amount
                                        )}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-teal/70">
                                        Giá sau ưu đãi
                                    </span>

                                    <span className="font-bold text-navy">
                                        {formatMoney(
                                            order.final_price
                                        )}
                                    </span>
                                </div>
                            </>
                        )}

                        <div className="flex items-center justify-between gap-3">
                            <span className="text-teal/70">
                                Phí phát sinh
                            </span>

                            <span className="font-semibold text-navy">
                                {order.extra_fee > 0
                                    ? formatMoney(
                                        order.extra_fee
                                    )
                                    : "Miễn phí"}
                            </span>
                        </div>

                        <div className="flex items-center justify-between gap-3 border-t border-sky/40 pt-1.5">
                            <span className="font-bold text-navy">
                                Tổng thanh toán
                            </span>

                            <span className="text-sm font-black text-red-500">
                                {formatMoney(
                                    order.total_price
                                )}
                            </span>
                        </div>
                    </div>
                </div>
                {(order.status === "COMPLETION_CONFIRMING" ||
                    order.status === "COMPLETED") &&
                    proofImages.length > 0 && (
                        <InfoCard title="Ảnh nghiệm thu">
                            <div className="grid grid-cols-3 gap-2">
                                {proofImages.map((url, index) => (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => setPreviewImage(resolveImageUrl(url))}
                                        className="border border-sky rounded-lg overflow-hidden bg-slate-50"
                                    >
                                        <img
                                            src={resolveImageUrl(url)}
                                            alt={`Ảnh nghiệm thu ${index + 1}`}
                                            className="w-full h-20 object-cover"
                                        />
                                    </button>
                                ))}
                            </div>
                        </InfoCard>
                    )}
                {order.status === "BOOM" && (
                    <InfoCard title="Kết quả xử lý khách không tiếp nhận">
                        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2">
                            <div className="flex items-start gap-2">
                                <AlertTriangle
                                    size={14}
                                    className="mt-0.5 shrink-0 text-rose-600"
                                />

                                <div className="min-w-0">
                                    <p className="text-[11px] font-bold text-rose-700">
                                        Đơn đã kết thúc
                                    </p>

                                    <p className="mt-1 text-[10px] leading-relaxed text-rose-600">
                                        {order.noShowResult ===
                                            "CUSTOMER_UNREACHABLE"
                                            ? "Không liên hệ được khách. Hệ thống đã xác minh đầy đủ các cuộc gọi nhỡ."
                                            : order.noShowResult ===
                                                "CUSTOMER_CONTACTED_BUT_NOT_PRESENT"
                                                ? "Khách đã nghe máy nhưng không xuất hiện tại điểm hẹn."
                                                : "Khách không tiếp nhận dịch vụ."}
                                    </p>

                                    {order.noShowProcessedAt && (
                                        <p className="mt-1.5 text-[9px] text-rose-500">
                                            Xử lý lúc:{" "}
                                            {formatDateTime(
                                                order.noShowProcessedAt
                                            )}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </InfoCard>
                )}
            </div>

            <div className="p-2 border-t border-sky bg-slate-50/50 shrink-0">
                {PROCESSING_STATUSES.includes(order.status)
                    && order.status !== "ARRIVAL_CONFIRMING"
                    && (
                        <div className="mb-2 flex justify-end">
                            <BookingCallButton
                                bookingId={order.booking_id}
                                bookingStatus={order.status}
                                compact
                            />
                        </div>
                )}

                {order.status === "PENDING" && (
                    <div className="grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={onReject}
                            className="h-8 rounded-lg border border-red-200 text-red-500 font-semibold hover:bg-red-50 transition flex items-center justify-center gap-1 text-xs bg-white"
                        >
                            <X size={12} />
                            Từ chối
                        </button>

                        <button
                            type="button"
                            onClick={onConfirm}
                            className="h-8 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-xs"
                        >
                            <Check size={12} />
                            Xác nhận
                        </button>
                    </div>
                )}

                {order.status === "CONFIRMED" && (
                    <button
                        type="button"
                        onClick={onOpenRoute}
                        className="w-full h-8 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-xs"
                    >
                        <Map size={12} />

                        {order.bookingType === "SCHEDULED"
                            ? "Bắt đầu di chuyển"
                            : "Định vị đường đi"}
                    </button>
                )}

                {order.status === "CONFIRMED" && order.bookingType === "SCHEDULED" && (
                    <button
                        type="button"
                        onClick={onProviderCancel}
                        className="w-full h-8 mt-2 rounded-lg border border-red-200 text-red-500 font-semibold hover:bg-red-50 transition flex items-center justify-center gap-1 text-xs bg-white"
                    >
                        <X size={12} />
                        Hủy lịch hẹn
                    </button>
                )}

                {order.status === "ON_THE_WAY" && (
                    <button
                        type="button"
                        onClick={onOpenRoute}
                        className="w-full h-8 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-1 text-xs"
                    >
                        <Map size={12} />
                        Bản đồ chỉ đường
                    </button>
                )}
                {order.status === "ARRIVAL_CONFIRMING" && (
                    <div
                        className="
                            grid w-full
                            grid-cols-1
                            items-start
                            gap-3
                            lg:grid-cols-2
                        "
                    >
                        {/* =============================
                            CỘT TRÁI: THAO TÁC ĐƠN
                        ============================== */}
                        <section
                            className="
                                flex h-[290px]
                                min-w-0 flex-col
                                rounded-lg
                                border border-blue-200
                                bg-blue-50/50
                                p-4
                                shadow-sm
                            "
                        >
                            <div
                                className="
                                    flex items-start
                                    justify-between
                                    gap-4
                                "
                            >
                                <div className="min-w-0 flex-1">
                                    <h3
                                        className="
                                            text-xs
                                            font-extrabold
                                            uppercase
                                            text-[#2F416D]
                                        "
                                    >
                                        Đã báo đến nơi
                                    </h3>

                                    <p
                                        className="
                                            mt-1
                                            text-[11px]
                                            leading-5
                                            text-[#587C8D]
                                        "
                                    >
                                        Chờ khách xác nhận đã gặp trước khi
                                        bắt đầu thực hiện dịch vụ.
                                    </p>
                                </div>

                                <div className="w-[150px] shrink-0">
                                    <ArrivalCountdown
                                        deadline={
                                            order.arrivalWaitingDeadline
                                        }
                                        onExpired={
                                            handleArrivalExpired
                                        }
                                    />
                                </div>
                            </div>

                            <div className="mt-3 space-y-2">
                                {order.customerMetConfirmed && (
                                    <div
                                        className="
                                            rounded-lg
                                            border border-emerald-200
                                            bg-emerald-50
                                            px-3 py-2
                                            text-[10px]
                                            font-semibold
                                            text-emerald-700
                                        "
                                    >
                                        Khách đã xác nhận gặp. Bạn có thể bắt đầu dịch vụ.
                                    </div>
                                )}

                                {order.customerCancelReported && (
                                    <div
                                        className="
                                            rounded-lg
                                            border border-blue-200
                                            bg-blue-50
                                            px-3 py-2
                                            text-[10px]
                                            font-semibold
                                            text-blue-700
                                        "
                                    >
                                        Khách đã gửi yêu cầu hủy đơn.
                                    </div>
                                )}
                            </div>

                            {/* Đẩy cụm nút xuống dưới */}
                            <div className="mt-auto space-y-2">
                                <div className="[&>button]:w-full">
                                    <BookingCallButton
                                        bookingId={order.booking_id}
                                        bookingStatus={order.status}
                                        compact
                                    />
                                </div>

                                <button
                                    type="button"
                                    onClick={onStart}
                                    disabled={
                                        !order.customerMetConfirmed
                                        || order.serviceStartedAt
                                        || order.customerCancelReported
                                        || order.customerCancelConfirmed
                                    }
                                    className="
                                        flex h-10 w-full
                                        items-center
                                        justify-center gap-1
                                        rounded-lg
                                        bg-[#2F416D]
                                        px-4
                                        text-xs
                                        font-extrabold
                                        text-white
                                        transition
                                        hover:bg-[#24365c]
                                        disabled:cursor-not-allowed
                                        disabled:bg-slate-300
                                        disabled:text-slate-500
                                    "
                                >
                                    <Check size={12} />

                                    {order.customerMetConfirmed
                                        ? "Bắt đầu dịch vụ"
                                        : "Chờ khách xác nhận gặp"}
                                </button>

                                <button
                                    type="button"
                                    onClick={onOpenNoShow}
                                    disabled={
                                        !arrivalExpired
                                        || order.serviceStartedAt
                                        || order.customerCancelReported
                                        || order.customerCancelConfirmed
                                    }
                                    className="
                                        flex h-10 w-full
                                        items-center
                                        justify-center gap-1
                                        rounded-lg
                                        border border-rose-200
                                        bg-white
                                        px-4
                                        text-xs
                                        font-bold
                                        text-rose-600
                                        transition
                                        hover:bg-rose-50
                                        disabled:cursor-not-allowed
                                        disabled:border-slate-200
                                        disabled:bg-slate-100
                                        disabled:text-slate-400
                                    "
                                >
                                    <AlertTriangle size={13} />

                                    {arrivalExpired
                                        ? "Kết thúc đơn"
                                        : "Chưa hết thời gian chờ"}
                                </button>
                            </div>
                        </section>

                        {/* =============================
                            CỘT PHẢI: LỊCH SỬ CUỘC GỌI
                        ============================== */}
                        <div className="min-w-0">
                            <BookingCallHistory
                                bookingId={order.booking_id}
                                className="h-[290px]"
                            />
                        </div>
                    </div>
                )}

                {order.status === "IN_PROGRESS" && (
                    <div className="space-y-2">
                        <label className="w-full h-8 rounded-lg border border-sky bg-white text-navy font-semibold hover:bg-beige transition flex items-center justify-center gap-1 text-xs cursor-pointer">
                            {completionImages.length > 0
                                ? `Đã chọn ${completionImages.length} ảnh`
                                : "Chọn ảnh nghiệm thu"}

                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(event) => {
                                    const files = Array.from(
                                        event.target.files || []
                                    );

                                    setCompletionImages(
                                        (previous) => [
                                            ...previous,
                                            ...files,
                                        ]
                                    );

                                    event.target.value = "";
                                }}
                                className="hidden"
                            />
                        </label>

                        {completionImages.length > 0 && (
                            <div className="grid grid-cols-3 gap-2">
                                {completionImages.map((file, index) => (
                                    <img
                                        key={`${file.name}-${index}`}
                                        src={URL.createObjectURL(file)}
                                        alt={`Ảnh nghiệm thu ${index + 1}`}
                                        className="w-full h-20 object-cover rounded-lg border border-sky"
                                    />
                                ))}
                            </div>
                        )}

                        <button
                            type="button"
                            onClick={onComplete}
                            className="w-full h-8 rounded-lg bg-navy text-white font-semibold hover:bg-teal transition flex items-center justify-center gap-1 text-xs"
                        >
                            <Check size={12} />
                            Gửi yêu cầu hoàn thành
                        </button>
                    </div>
                )}

                {order.status === "COMPLETION_CONFIRMING" && (
                    <div className="h-8 rounded-lg bg-yellow-50 text-yellow-600 font-semibold flex items-center justify-center text-[10px] border border-yellow-100">
                        Đang chờ khách hàng xác nhận hoàn thành
                    </div>
                )}

                {order.status === "COMPLETED" && (
                    <div className="h-8 rounded-lg bg-green-50 text-green-600 font-semibold flex items-center justify-center text-[10px] border border-green-100">
                        Đơn này đã hoàn thành.
                    </div>
                )}

                {order.status === "REJECTED" && (
                    <div className="h-8 rounded-lg bg-red-50/50 text-red-400 font-medium flex items-center justify-center text-[10px] border border-red-100">
                        Đơn này đã bị từ chối.
                    </div>
                )}

                {order.status === "CANCELLED" && (
                    <div className="h-8 rounded-lg bg-yellow-100 border border-yellow-300 text-yellow-800 font-semibold flex items-center justify-center text-xs">
                        ⚠️ Đơn này đã bị hủy
                    </div>
                )}

                {order.status === "BOOM" && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-[10px] font-bold text-rose-700">
                        Đơn đã kết thúc vì khách không tiếp nhận dịch vụ.
                    </div>
                )}
            </div>
        </div>
    );
}

function ArrivalCountdown({
    deadline,
    onExpired,
}) {
    const calculateRemainingSeconds =
        () => {
            if (!deadline) {
                return 0;
            }

            const deadlineTime =
                new Date(
                    deadline
                ).getTime();

            if (
                !Number.isFinite(
                    deadlineTime
                )
            ) {
                return 0;
            }

            const remainingMilliseconds =
                deadlineTime
                - Date.now();

            return Math.max(
                0,
                Math.ceil(
                    remainingMilliseconds
                    / 1000
                )
            );
        };

    const [
        remainingSeconds,
        setRemainingSeconds,
    ] = useState(
        calculateRemainingSeconds
    );

    useEffect(() => {
        const updateCountdown = () => {
            const next =
                calculateRemainingSeconds();

            setRemainingSeconds(next);

            if (next <= 0) {
                onExpired?.();
            }

            return next;
        };

        const firstValue =
            updateCountdown();

        if (firstValue <= 0) {
            return undefined;
        }

        const intervalId =
            window.setInterval(() => {
                const next =
                    updateCountdown();

                if (next <= 0) {
                    window.clearInterval(
                        intervalId
                    );
                }
            }, 1000);

        return () => {
            window.clearInterval(
                intervalId
            );
        };
    }, [
        deadline,
        onExpired,
    ]);

    if (!deadline) {
        return (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-600">
                <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase">
                        Đang tải thời gian chờ
                    </span>

                    <span className="font-mono text-sm font-extrabold">
                        --:--
                    </span>
                </div>
            </div>
        );
    }

    const minutes =
        Math.floor(
            remainingSeconds / 60
        );

    const seconds =
        remainingSeconds % 60;

    const expired =
        remainingSeconds <= 0;

    return (
        <div
            className={`rounded-lg border px-3 py-2 ${expired
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : "border-blue-200 bg-blue-50 text-blue-700"
                }`}
        >
            <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] font-bold uppercase">
                    {expired
                        ? "Đã hết thời gian chờ"
                        : "Thời gian chờ khách"}
                </span>

                <span className="font-mono text-sm font-extrabold">
                    {String(
                        minutes
                    ).padStart(
                        2,
                        "0"
                    )}
                    :
                    {String(
                        seconds
                    ).padStart(
                        2,
                        "0"
                    )}
                </span>
            </div>
        </div>
    );
}


function InfoCard({ title, children }) {
    return (
        <div className="border border-sky rounded-lg p-2.5 bg-white shadow-xs">
            <h4 className="text-[11px] font-bold text-navy mb-1 pb-0.5 border-b border-slate-100">
                {title}
            </h4>
            <div className="min-w-0">{children}</div>
        </div>
    );
}

function InfoLine({ icon: Icon, label, value }) {
    return (
        <div className="flex items-center gap-1 text-[11px] min-w-0 whitespace-nowrap">
            <Icon size={11} className="text-teal shrink-0" />
            <span className="text-[10px] text-teal/70 shrink-0">{label}:</span>
            <span className="font-semibold text-navy truncate flex-1">{value}</span>
        </div>
    );
}

function StatusBadge({ status }) {
    const s = STATUS_MAP[status] || {
        label: status,
        style: "bg-slate-100 text-slate-500",
    };

    return (
        <span
            className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[9px] font-bold whitespace-nowrap ${s.style}`}
        >
            {s.label}
        </span>
    );
}

function RouteModal({
    order,
    onClose,
    onReportArrival,
}) {
    const [arrivalInfo, setArrivalInfo] = useState({
        allowed: false,
        distanceMeters: null,
        accuracy: null,
        updatedAt: null,
    });

    const [submitting, setSubmitting] = useState(false);

    if (!order) return null;

    const handleReportArrival = async () => {
        if (!arrivalInfo.allowed) {
            alert("Bạn chưa đủ điều kiện báo đã đến");
            return;
        }

        try {
            setSubmitting(true);
            await onReportArrival(order.booking_id);
        } finally {
            setSubmitting(false);
        }
    };

    const footerMessage = arrivalInfo.allowed
        ? "Đến nơi"
        : arrivalInfo.distanceMeters != null
            ? "Chưa nằm trong phạm vi di chuyển đến gần hơn"
            : "Đang nhận dữ liệu vị trí";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm animate-fade-in">
            <div className="flex h-[90vh] w-[94vw] max-w-[1200px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
                <div className="flex shrink-0 items-center justify-between bg-[#2F416D] px-5 py-3.5 text-white shadow-md">
                    <div className="flex flex-col gap-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold tracking-tight text-white">
                                {order.service?.name || "Dịch vụ"}
                            </h3>

                            <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-blue-100">
                                <Tag size={10} />
                                #{order.booking_id}
                            </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/80">
                            <div className="flex items-center gap-1 font-medium">
                                <User size={12} className="text-white/60" />
                                <span>{order.customer_name}</span>
                            </div>

                            <span className="hidden h-2.5 w-px bg-white/20 sm:inline" />

                            <div className="flex items-center gap-1 font-mono">
                                <Phone size={12} className="text-white/60" />
                                <span>{order.customer_phone}</span>
                            </div>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl p-2 text-white/70 transition-all duration-200 hover:bg-white/10 hover:text-white active:scale-95"
                    >
                        <X size={18} strokeWidth={2.5} />
                    </button>
                </div>

                <div className="min-h-0 flex-1 overflow-hidden bg-slate-50/30 p-3">
                    <div className="h-full min-h-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                        <LiveTrackingMap
                            bookingId={order.booking_id}
                            role="PROVIDER"
                            onArrivalEligibilityChange={setArrivalInfo}
                        />
                    </div>
                </div>

                <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                            <p
                                className={`text-xs font-semibold ${arrivalInfo.allowed
                                    ? "text-emerald-600"
                                    : "text-slate-600"
                                    }`}
                            >
                                {footerMessage}
                            </p>

                            {!arrivalInfo.allowed &&
                                arrivalInfo.accuracy != null &&
                                Number(arrivalInfo.accuracy) > 100 && (
                                    <p className="mt-1 text-[10px] text-rose-600">
                                        GPS chưa đủ chính xác, vui lòng đợi tín hiệu ổn định
                                    </p>
                                )}
                        </div>

                        <button
                            type="button"
                            onClick={handleReportArrival}
                            disabled={!arrivalInfo.allowed || submitting}
                            className="rounded-lg bg-[#2F416D] px-4 py-2 text-xs font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                        >
                            {submitting
                                ? "Đang xác nhận..."
                                : "Xác nhận đến nơi"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function RouteInfo({ icon: Icon, label, value, color }) {
    return (
        <div className="flex items-start gap-2 text-[11px]">
            <div
                className={`w-7 h-7 rounded-lg bg-[#EEF5FB] flex items-center justify-center shrink-0 ${color}`}
            >
                <Icon size={14} />
            </div>

            <div>
                <p className="text-[10px] text-teal">{label}</p>
                <p className="font-semibold text-navy leading-tight mt-0.5">
                    {value}
                </p>
            </div>
        </div>
    );
}