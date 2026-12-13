import {
    formatPaymentDateTime,
    parsePaymentTimestamp,
} from "../../utils/paymentTime";

import {
    BOOKING_SCHEDULE_OFFSET,
    DISPLAY_TIME_ZONE,
    formatApiDate,
    formatApiDateTime,
    formatBookingScheduledParts,
    parseApiDateTime,
    parseApiTimestamp,
    parseBookingScheduledTime,
} from "../../utils/dateTime";

import {
    AlertCircle,
    ArrowLeft,
    CalendarDays,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    Clock3,
    CreditCard,
    FileText,
    Images,
    Layers3,
    MapPin,
    MessageSquare,
    RefreshCw,
    Search,
    SlidersHorizontal,
    Star,
    WalletCards,
    X,
    Zap,
} from "lucide-react";
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useNavigate } from "react-router-dom";
import {
    cancelBooking,
    confirmCompletion,
    getCustomerBookings,
    getInstantAvailability,
    getPaymentByBookingId,
} from "../../api/BookingApi";
import {
    createReview,
    formatReviewRemaining,
    getMyReviewByBookingId,
    getReviewEligibility,
    getReviewRemainingMs,
} from "../../api/ReviewApi";
import {
    getPackagesByService,
    getServiceById,
} from "../../api/ServiceApi";

import {
    getProviderCurrentOpenStatus,
    getPublicProviderProfile,
} from "../../api/ProviderApi";
import { API_BASE_URL } from "../../api/apiClient";

import { useAuth } from "../../context/AuthContext";

import ComplaintDetailModal from "../../components/complaint/ComplaintDetailModal";
import ComplaintModal from "../../components/complaint/ComplaintModal";
import PaymentQrModal from "../../components/payment/PaymentQrModal";
import { resolveApiUrl } from "../../utils/apiUrl";

// =========================================================
// STYLE CHUNG - NÚT THAO TÁC ĐƠN DỊCH VỤ
// =========================================================

const ACTION_BUTTON_BASE =
    "inline-flex h-7 shrink-0 items-center justify-center " +
    "gap-1 whitespace-nowrap rounded-md border px-2.5 " +
    "text-[11px] font-medium transition-all duration-150 " +
    "active:scale-[0.97] focus-visible:outline-none " +
    "focus-visible:ring-2 focus-visible:ring-[#8CA7D0] " +
    "disabled:cursor-not-allowed disabled:opacity-50";

const ACTION_BUTTON_OUTLINE =
    `${ACTION_BUTTON_BASE} border-[#DCE5F1] bg-white ` +
    "text-[#2F416D] hover:border-[#A8B9D1] hover:bg-[#F4F7FC]";

const ACTION_BUTTON_PRIMARY =
    `${ACTION_BUTTON_BASE} border-[#2F416D] bg-[#2F416D] ` +
    "text-white hover:border-[#405683] hover:bg-[#405683]";

const ACTION_BUTTON_DANGER =
    `${ACTION_BUTTON_BASE} border-[#F2D5D8] bg-[#FFF5F5] ` +
    "text-[#B45359] hover:border-[#E6A9AF] hover:bg-[#FDEBEC]";

// =====================================================
// THỜI GIAN CẬP NHẬT ĐƠN GẦN NHẤT
// =====================================================

const getBookingUpdatedTime = (booking) => {
    const dates = [
        booking?.updatedAt,
        booking?.completedAt,
        booking?.createdAt,
    ];

    for (const value of dates) {
        if (!value) continue;

        const timestamp = parseApiTimestamp(value);

        if (Number.isFinite(timestamp)) {
            return timestamp;
        }
    }

    return 0;
};

const sortBookingsByLatestUpdate = (a, b) => {
    return (
        getBookingUpdatedTime(b) -
        getBookingUpdatedTime(a) ||
        Number(b.bookingId) - Number(a.bookingId)
    );
};

const normalizeStatus = (rawStatus = "") => {
    switch (rawStatus?.toUpperCase()) {
        case "PENDING_PAYMENT":
            return "pending_payment";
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

const getStatusConfig = (status, rawStatus = "") => {
    const actualStatus = String(rawStatus || "").toUpperCase();

    // Đơn đã được xác nhận nhưng chưa bắt đầu di chuyển.
    if (["CONFIRMED", "ASSIGNED"].includes(actualStatus)) {
        return {
            label: "Đã xác nhận",
            bg: "bg-slate-100 text-slate-700 border-slate-200",
            dotBg: "bg-sky-500",
        };
    }

    switch (status) {
        case "pending_payment":
            return {
                label: "Chờ thanh toán",
                bg: "bg-amber-50 text-amber-700 border-amber-200",
                dotBg: "bg-amber-500",
            };
        case "pending":
            return {
                label: "Chờ xác nhận",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-amber-500",
            };

        case "arriving":
            return {
                label: "Đang đến",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-sky-500",
            };

        case "inprogress":
            return {
                label: "Đang thực hiện",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-indigo-500",
            };

        case "waiting_confirmation":
            return {
                label: "Đang thực hiện",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-indigo-500",
            };

        case "completed":
            return {
                label: "Hoàn thành",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-emerald-500",
            };

        case "cancelled":
            return {
                label: "Đã hủy",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-rose-500",
            };

        case "boom":
            return {
                label: "Khách không tiếp nhận",
                bg: "bg-slate-100 text-slate-700 border-slate-200",
                dotBg: "bg-rose-600",
            };

        default:
            return {
                label: "Không xác định",
                bg: "bg-gray-50 text-gray-600 border-gray-200",
                dotBg: "bg-gray-500",
            };
    }
};

const getPaymentStatusConfig = (rawPaymentStatus = "") => {
    switch (rawPaymentStatus?.toUpperCase()) {
        case "UNPAID":
            return {
                label: "Chưa thanh toán",
                bg: "bg-rose-50 text-rose-600 border-rose-200",
                dotBg: "bg-rose-500",
            };

        case "PENDING":
        case "PENDING_PAYMENT":
            return {
                label: "Chờ thanh toán",
                bg: "bg-amber-50 text-amber-700 border-amber-200",
                dotBg: "bg-amber-500",
            };

        case "PAID":
            return {
                label: "Đã thanh toán",
                bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
                dotBg: "bg-emerald-500",
            };

        case "FAILED":
            return {
                label: "Thanh toán thất bại",
                bg: "bg-rose-50 text-rose-700 border-rose-200",
                dotBg: "bg-rose-600",
            };

        case "EXPIRED":
            return {
                label: "Thanh toán đã hết hạn",
                bg: "bg-slate-100 text-slate-600 border-slate-300",
                dotBg: "bg-slate-500",
            };

        case "REFUND_PENDING":
            return {
                label: "Đang hoàn tiền",
                bg: "bg-amber-50 text-amber-700 border-amber-200",
                dotBg: "bg-amber-500",
            };

        case "REFUNDED":
            return {
                label: "Đã hoàn tiền",
                bg: "bg-emerald-50 text-emerald-700 border-emerald-200",
                dotBg: "bg-emerald-500",
            };

        default:
            return null;
    }
};
// =========================================================
// REFUND HELPERS
// =========================================================

const REFUND_STATUS_CONFIG = {
    PENDING: {
        label: "Chờ hoàn tiền",
        color: "text-amber-600",
    },

    PROCESSING: {
        label: "Đang hoàn tiền",
        color: "text-amber-600",
    },

    COMPLETED: {
        label: "Đã hoàn tiền",
        color: "text-emerald-600",
    },

    WAITING_BANK_INFO: {
        label: "Chờ thông tin nhận tiền",
        color: "text-amber-600",
    },

    REVIEW_REQUIRED: {
        label: "Cần kiểm tra hoàn tiền",
        color: "text-rose-600",
    },

    FAILED: {
        label: "Hoàn tiền chưa thành công",
        color: "text-rose-600",
    },
};

// =========================================================
// XÁC ĐỊNH TRẠNG THÁI HOÀN TIỀN
// =========================================================

const getRefundDisplay = (
    booking,
    refundDetail = null
) => {
    const paymentStatus = String(
        booking?.paymentStatus || ""
    ).toUpperCase();

    const refundStatus = String(
        refundDetail?.status || ""
    ).toUpperCase();

    // Ưu tiên dữ liệu trực tiếp từ Payment Refund.
    if (refundStatus) {
        return REFUND_STATUS_CONFIG[refundStatus] || {
            label: "Chưa xác định trạng thái hoàn tiền",
            color: "text-slate-500",
        };
    }

    // Sử dụng trạng thái thanh toán đã được đồng bộ
    // nếu chưa tải được chi tiết hoàn tiền.
    if (paymentStatus === "REFUNDED") {
        return REFUND_STATUS_CONFIG.COMPLETED;
    }

    if (paymentStatus === "REFUND_PENDING") {
        return REFUND_STATUS_CONFIG.PROCESSING;
    }

    return null;
};

// =========================================================
// XÁC ĐỊNH ĐƠN CẦN KIỂM TRA HOÀN TIỀN
// =========================================================

const shouldCheckRefund = (booking) => {
    const paymentMethod = String(
        booking?.paymentMethod || ""
    ).toUpperCase();

    const paymentStatus = String(
        booking?.paymentStatus || ""
    ).toUpperCase();

    const bookingStatus = normalizeStatus(
        booking?.status
    );

    if (paymentMethod !== "SEPAY") {
        return false;
    }

    if (
        ["REFUND_PENDING", "REFUNDED"].includes(
            paymentStatus
        )
    ) {
        return true;
    }

    return (
        bookingStatus === "cancelled" &&
        ["PAID", "SUCCESS"].includes(paymentStatus)
    );
};

// =========================================================
// TẢI THÔNG TIN HOÀN TIỀN THEO BOOKING
// =========================================================

async function fetchBookingRefundDetail(
    bookingId,
    token,
    signal
) {
    const baseUrl = String(
        API_BASE_URL || ""
    ).replace(/\/$/, "");

    const response = await fetch(
        `${baseUrl}/api/payment-refunds/booking/${encodeURIComponent(bookingId)}`,
        {
            method: "GET",
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${token}`,
            },
            signal,
        }
    );

    if (
        response.status === 404 ||
        response.status === 204
    ) {
        return null;
    }

    if (!response.ok) {
        throw new Error(
            `Không thể tải thông tin hoàn tiền (${response.status}).`
        );
    }

    const data = await response.json();

    return data?.data ?? data;
}

// =========================================================
// ĐỊNH DẠNG NGÀY GIỜ
// =========================================================

const formatBookingDateTime = (value) => formatApiDateTime(value);

// Hiển thị ngày giờ hẹn theo loại đơn dịch vụ.
const formatScheduledTime = (isoString, bookingType) =>
    formatBookingScheduledParts(isoString, bookingType);

const formatVND = (amount) =>
    amount != null ? Number(amount).toLocaleString("vi-VN") + "đ" : "—";

const getBookingPriceInfo = (booking) => {
    const originalPrice = Number(
        booking?.basePrice ?? 0
    );

    const extraFee = Number(
        booking?.extraFee ?? 0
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
}

const canCancelBooking = (booking) => {
    const status = String(
        booking?.status || ""
    ).toUpperCase();

    return [
        "PENDING_PAYMENT",
        "PENDING",
        "CONFIRMED",
        "ON_THE_WAY",
    ].includes(status);
};

const canOpenPaymentQr = (booking) => {
    const paymentMethod = String(
        booking?.paymentMethod || ""
    ).toUpperCase();

    const paymentStatus = String(
        booking?.paymentStatus || ""
    ).toUpperCase();

    const bookingStatus = String(
        booking?.status || ""
    ).toUpperCase();

    return (
        paymentMethod === "SEPAY" &&
        bookingStatus === "PENDING_PAYMENT" &&
        ["UNPAID", "PENDING", "PENDING_PAYMENT"].includes(
            paymentStatus
        )
    );
};


const canComplain = (booking, now = Date.now()) => {
    if (booking?.status?.toUpperCase() !== "COMPLETED") {
        return false;
    }

    if (booking.hasComplaint || booking.complaintId != null) {
        return false;
    }

    if (!booking.completedAt) {
        return false;
    }

    const completedTime =
        parseApiTimestamp(booking.completedAt);

    if (!Number.isFinite(completedTime)) {
        return false;
    }

    const deadline =
        completedTime + 48 * 60 * 60 * 1000;

    return now < deadline;
};

// =========================================================
// SKELETON LOADING - SHIMMER
// Giữ tỷ lệ của card thật để tránh giật bố cục khi tải xong.
// =========================================================

function SkeletonLine({ className = "" }) {
    return (
        <div
            aria-hidden="true"
            className={`booking-history-shimmer rounded-md bg-[#E9EEF5] ${className}`}
        />
    );
}

function BookingCardSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="min-w-0 overflow-hidden rounded-[17px] border border-[#DCE5F1] bg-white shadow-[0_4px_18px_rgba(47,65,109,0.045)]"
        >
            <div className="flex min-w-0 flex-col gap-3 p-3.5 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-[1.12] items-center gap-2.5">
                    <SkeletonLine className="h-[64px] w-[64px] shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1 space-y-2">
                        <SkeletonLine className="h-3 w-28 max-w-full" />
                        <SkeletonLine className="h-2.5 w-24 max-w-full" />
                        <SkeletonLine className="h-3.5 w-40 max-w-full" />
                        <SkeletonLine className="h-2.5 w-32 max-w-full" />
                    </div>
                </div>
                <div className="flex min-w-0 flex-1 items-center justify-between gap-3 border-t border-[#EEF1F4] pt-2 sm:border-l sm:border-t-0 sm:py-1 sm:pl-3">
                    <div className="min-w-0 flex-1 space-y-2">
                        <SkeletonLine className="h-6 w-28 max-w-full rounded-full" />
                        <SkeletonLine className="h-2.5 w-36 max-w-full" />
                    </div>
                    <div className="shrink-0 space-y-2">
                        <SkeletonLine className="ml-auto h-3.5 w-24" />
                        <SkeletonLine className="ml-auto h-5 w-20 rounded-full" />
                    </div>
                </div>
            </div>
        </div>
    );
}

function BookingDetailSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="hidden h-full min-h-[320px] flex-col overflow-hidden rounded-[17px] border border-[#DCE5F1] bg-white shadow-[0_4px_18px_rgba(47,65,109,0.045)] lg:flex"
        >
            <div className="flex items-center justify-between gap-3 border-b border-[#EDF0F4] px-3.5 py-3.5">
                <div className="space-y-2">
                    <SkeletonLine className="h-4 w-36" />
                    <SkeletonLine className="h-2.5 w-44" />
                </div>
                <SkeletonLine className="h-6 w-24 rounded-full" />
            </div>
            <div className="flex-1 space-y-3 px-3.5 py-3">
                <div className="flex justify-between gap-3">
                    <SkeletonLine className="h-3 w-28" />
                    <SkeletonLine className="h-6 w-24 rounded-full" />
                </div>
                <div className="flex items-center gap-2.5 rounded-xl bg-[#F7F9FC] p-2.5">
                    <SkeletonLine className="h-14 w-14 shrink-0 rounded-xl" />
                    <div className="flex-1 space-y-2">
                        <SkeletonLine className="h-3.5 w-36 max-w-full" />
                        <SkeletonLine className="h-3 w-24 max-w-full" />
                        <SkeletonLine className="h-3 w-40 max-w-full" />
                    </div>
                </div>
                {[0, 1, 2, 3].map((item) => (
                    <div key={item} className="flex justify-between gap-4 border-b border-[#EDF0F4] py-2.5">
                        <SkeletonLine className="h-3 w-24" />
                        <SkeletonLine className="h-3 w-32 max-w-[55%]" />
                    </div>
                ))}
            </div>
            <div className="border-t border-[#EDF0F4] p-3.5">
                <SkeletonLine className="h-10 w-full rounded-xl" />
            </div>
        </div>
    );
}

// =========================================================
// DỮ LIỆU ĐÁNH GIÁ THẬT TỪ REVIEW SERVICE
// =========================================================
const getReviewInfo = (
    booking,
    reviewResults,
    now = Date.now()
) => {
    const result =
        reviewResults[String(booking.bookingId)];

    const data = result?.data;
    const eligibility = result?.eligibility;

    let state = result?.state || "loading";

    const remainingMs = getReviewRemainingMs(
        eligibility,
        now
    );

    // Chỉ kiểm tra hết hạn với đơn chưa đánh giá.
    // Đơn đã đánh giá luôn được giữ nguyên.
    if (
        state === "unrated" &&
        remainingMs !== null &&
        remainingMs <= 0
    ) {
        state = "expired";
    }

    return {
        state,

        isRated: state === "rated",

        canReview: state === "unrated",

        reviewExpired: state === "expired",

        reviewDeadline:
            eligibility?.reviewDeadline ?? null,

        remainingMs,

        remainingLabel:
            state === "unrated"
                ? formatReviewRemaining(eligibility, now)
                : "",

        rating: data?.rating ?? null,

        content: data?.comment ?? null,

        reviewedAt: data?.createdAt ?? null,

        images: Array.isArray(data?.imageUrls)
            ? data.imageUrls
            : [],

        reply: data?.reply ?? null,

        replyAt: data?.replyAt ?? null,

        moderationStatus:
            data?.moderationStatus ?? null,
    };
};

// Hiển thị ngày đánh giá theo múi giờ nghiệp vụ.
const formatReviewDate = (value) =>
    parseApiDateTime(value) ? formatApiDate(value) : "";

function CompactStars({ rating, onChange, size = 13 }) {
    return (
        <div className="flex items-center gap-0.5" aria-label={rating ? `${rating}/5 sao` : "Chưa có số sao"}>
            {[1, 2, 3, 4, 5].map((star) => onChange ? (
                <button key={star} type="button" aria-label={`${star} sao`} onClick={() => onChange(star)}>
                    <Star size={size} className={star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"} />
                </button>
            ) : (
                <Star
                    key={star}
                    size={size}
                    className={star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"}
                />
            ))}
        </div>
    );
}

// =========================================================
// THÔNG TIN CARD ĐƠN DỊCH VỤ DÙNG CHUNG
// =========================================================
function BookingCardContent({
    booking,
    onOpenBooking,
    onOpenProvider,
    showStatus = true,
    refundDetail = null,
}) {
    const status = normalizeStatus(booking.status);

    const cfg = getStatusConfig(
        status,
        booking.status
    );
    const priceInfo = getBookingPriceInfo(booking);

    const isScheduled =
        String(booking.bookingType || "INSTANT")
            .toUpperCase() === "SCHEDULED";

    const { date, time } = formatScheduledTime(
        booking.scheduledTime,
        booking.bookingType
    );

    return (
        <div className="w-full min-w-0 px-3.5 pb-2.5 pt-2">

            {/* NHÀ CUNG CẤP + TRẠNG THÁI */}
            <div className="mb-0 flex items-center justify-between gap-2">

                <button
                    type="button"
                    onClick={(event) => {
                        event.stopPropagation();
                        onOpenProvider(booking);
                    }}
                    className="
                        group flex min-w-0 items-center gap-1
                        rounded-full py-0 pl-0 pr-1.5
                        text-left transition-all duration-200
                        hover:bg-[#EDF3FB]
                        active:scale-[0.98]
                    "
                    title={`Xem cửa hàng ${booking.providerName || "Nhà cung cấp"}`}
                >
                    {/* AVATAR NHÀ CUNG CẤP */}
                    <div className="
                        flex h-6 w-6 shrink-0
                        items-center justify-center
                        overflow-hidden rounded-full
                        border border-[#DCE5F1]
                        bg-[#EAF0F9]
                        text-[11px] font-bold text-[#2F416D]
                        transition-all duration-200
                        group-hover:border-[#8CA7D0]
                    ">
                        {booking.providerAvatar ||
                            booking.providerAvatarUrl ? (
                            <img
                                src={resolveApiUrl(
                                    booking.providerAvatar ||
                                    booking.providerAvatarUrl
                                )}
                                alt={booking.providerName || "Nhà cung cấp"}
                                loading="lazy"
                                decoding="async"
                                className="h-full w-full object-cover"
                            />
                        ) : (
                            booking.providerName
                                ?.charAt(0)
                                ?.toUpperCase() || "N"
                        )}
                    </div>

                    {/* TÊN NHÀ CUNG CẤP */}
                    <span className="
                        truncate text-[11px]
                        font-semibold leading-[14px]
                        text-[#2F416D]
                        transition-colors
                        group-hover:text-[#2563A6]
                    ">
                        {booking.providerName || "Nhà cung cấp"}
                    </span>

                    <ChevronRight
                        size={13}
                        className="
                            -ml-1 shrink-0
                            text-[#8AA1BC] opacity-0
                            transition-all duration-200
                            group-hover:translate-x-0.5
                            group-hover:opacity-100
                        "
                    />
                </button>

                {/* TRẠNG THÁI ĐƠN VÀ HOÀN TIỀN */}
                <div className="
                    flex shrink-0 items-center
                    justify-end gap-x-2
                ">
                    {showStatus ? (
                        <span className={`
                            text-[11px] font-bold
                            ${["cancelled", "boom"].includes(status)
                                ? "text-[#DC2626]"
                                : status === "completed"
                                    ? "text-[#059669]"
                                    : ["pending", "pending_payment"].includes(status)
                                        ? "text-[#D97706]"
                                        : "text-[#2563EB]"
                            }
                        `}>
                            {cfg.label}
                        </span>
                    ) : status === "cancelled" &&
                        getRefundDisplay(booking, refundDetail) ? (
                        <span className={`
                            text-[11px] font-semibold
                            ${getRefundDisplay(booking, refundDetail).color}
                        `}>
                            {getRefundDisplay(booking, refundDetail).label}
                        </span>
                    ) : null}
                </div>
            </div>

            {/* NỘI DUNG ĐƠN DỊCH VỤ */}
            <button
                type="button"
                onClick={(event) => {
                    event.stopPropagation();
                    onOpenBooking(booking);
                }}
                className="
                    flex w-full min-w-0 items-center
                    gap-2.5 rounded-lg text-left
                    transition hover:bg-[#FAFCFF]
                "
            >
                {/* ẢNH DỊCH VỤ */}
                <div className="
                    h-[82px] w-[82px] shrink-0
                    overflow-hidden rounded-xl
                    border border-[#E4EAF2]
                    bg-[#F1F5F9]
                ">
                    {booking.serviceImage ? (
                        <img
                            src={resolveApiUrl(booking.serviceImage)}
                            alt={booking.serviceName || "Dịch vụ"}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="
                            flex h-full items-center
                            justify-center text-[10px]
                            text-[#94A3B8]
                        ">
                            Dịch vụ
                        </div>
                    )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">

                    {/* MÃ ĐƠN + NGÀY TẠO */}
                    <div className="flex items-center gap-1.5">
                        <span className="
                            text-[11px] font-bold
                            text-[#2F416D]
                        ">
                            #{booking.bookingId}
                        </span>

                        <span className="
                            truncate text-[10px]
                            text-[#8A98AC]
                        ">
                            · {(booking.createdAt
                                ? parseApiDateTime(booking.createdAt)
                                : parseBookingScheduledTime(booking.scheduledTime, booking.bookingType)
                            )?.toLocaleDateString("vi-VN", { timeZone: DISPLAY_TIME_ZONE }) || "—"}
                        </span>
                    </div>

                    {/* TÊN DỊCH VỤ + GÓI */}
                    <div className="min-w-0 space-y-0.5">
                        <h3 className="
                            truncate text-[13.5px]
                            font-semibold leading-5
                            text-[#2F416D]
                        ">
                            {booking.serviceName || "Dịch vụ"}
                        </h3>

                        {booking.packageName && (
                            <p className="
                                truncate text-[12px]
                                font-medium leading-4
                                text-[#64748B]
                            ">
                                {booking.packageName}
                            </p>
                        )}
                    </div>

                    {/* LOẠI ĐẶT + THỜI GIAN + GIÁ */}
                    <div className="
                        flex min-w-0 items-center
                        justify-between gap-2
                    ">
                        <div className="
                            flex min-w-0 items-center gap-1.5
                        ">
                            <span className={`
                                inline-flex shrink-0
                                items-center gap-1
                                text-[10px] font-bold
                                ${isScheduled
                                    ? "text-[#0F766E]"
                                    : "text-[#2563EB]"
                                }
                            `}>
                                {isScheduled ? (
                                    <CalendarDays size={13} />
                                ) : (
                                    <Zap size={13} />
                                )}

                                {isScheduled
                                    ? "Đặt lịch hẹn"
                                    : "Đặt ngay"}
                            </span>

                            {isScheduled && (
                                <span className="
                                    min-w-0 truncate
                                    text-[10px] text-[#71829E]
                                ">
                                    · {time}, {date}
                                </span>
                            )}
                        </div>

                        <span className="
                            shrink-0 whitespace-nowrap
                            text-[14px] font-semibold
                            tabular-nums text-[#2F416D]
                        ">
                            {formatVND(priceInfo.totalPrice)}
                        </span>
                    </div>
                </div>
            </button>
        </div>
    );
}

function ReviewBookingCard({
    booking,
    review,
    onReview,
    onRetry,
    submitting = false,
}) {
    const navigate = useNavigate();

    const [replyOpen, setReplyOpen] = useState(false);
    const [expanded, setExpanded] = useState(false);
    const [hasMoreContent, setHasMoreContent] = useState(false);
    const [imagesOpen, setImagesOpen] = useState(false);
    const [imagePreviewIndex, setImagePreviewIndex] = useState(null);

    const imageCount = review.images.length;

    const closeImagePreview = () => {
        setImagePreviewIndex(null);
    };

    const showPreviousImage = () => {
        setImagePreviewIndex((previous) => {
            if (previous === null || imageCount === 0) {
                return null;
            }

            return (previous - 1 + imageCount) % imageCount;
        });
    };

    const showNextImage = () => {
        setImagePreviewIndex((previous) => {
            if (previous === null || imageCount === 0) {
                return null;
            }

            return (previous + 1) % imageCount;
        });
    };

    useEffect(() => {
        if (imagePreviewIndex === null) return;

        const onKeyDown = (event) => {
            if (event.key === "Escape") {
                setImagePreviewIndex(null);
            }
        };

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [imagePreviewIndex]);

    const contentRef = useRef(null);

    const viewBooking = () => {
        navigate(`/user/booking-detail/${booking.bookingId}`);
    };

    const openProvider = (item) => {
        if (item?.providerId == null) return;

        navigate(`/user/provider-store/${item.providerId}`);
    };

    // Chỉ hiển thị "Xem thêm" nếu nội dung thực sự quá 2 dòng.
    useEffect(() => {
        if (!review.isRated || !review.content) {
            return;
        }

        const checkOverflow = () => {
            const element = contentRef.current;

            if (!element) return;

            // Khi đang mở rộng, không đo lại phần đã mở.
            if (expanded) return;

            setHasMoreContent(
                element.scrollHeight > element.clientHeight + 1
            );
        };

        const element = contentRef.current;
        const frame = window.requestAnimationFrame(checkOverflow);
        const observer = typeof ResizeObserver !== "undefined"
            ? new ResizeObserver(checkOverflow)
            : null;

        if (element) observer?.observe(element);
        window.addEventListener("resize", checkOverflow);

        return () => {
            window.cancelAnimationFrame(frame);
            observer?.disconnect();
            window.removeEventListener("resize", checkOverflow);
        };
    }, [review.isRated, review.content, expanded]);

    return (
        <div
            onClick={() => {
                if (review.state === "unrated") {
                    viewBooking();
                }
            }}
            onKeyDown={(event) => {
                if (
                    review.state === "unrated" &&
                    event.target === event.currentTarget &&
                    (event.key === "Enter" || event.key === " ")
                ) {
                    event.preventDefault();
                    viewBooking();
                }
            }}
            role={
                review.state === "unrated"
                    ? "link"
                    : undefined
            }
            tabIndex={
                review.state === "unrated"
                    ? 0
                    : undefined
            }
            className="
                flex min-w-0 flex-col
                rounded-[17px]
                border border-[#DCE5F1]
                bg-white
                shadow-[0_4px_18px_rgba(47,65,109,0.045)]
                transition
                hover:border-[#A8B9D1]
            "
        >
            <BookingCardContent
                booking={booking}
                onOpenBooking={viewBooking}
                onOpenProvider={openProvider}
                showStatus={false}
            />

            {/* =========================================
                ĐƠN ĐÃ ĐÁNH GIÁ
            ========================================= */}

            {review.isRated ? (
                <div
                    className="
                        flex min-w-0 flex-col
                        rounded-b-[16px]
                        border-t border-[#EDF0F4]
                        bg-[#FAFBFD]
                        px-3.5 py-2
                    "
                >
                    {/* Số sao và ngày đánh giá */}
                    <div
                        className="
                            flex shrink-0 items-center
                            justify-between gap-2
                        "
                    >
                        <CompactStars
                            rating={Number(review.rating || 0)}
                            size={13}
                        />

                        {review.reviewedAt && (
                            <span
                                className="
                                    text-[10px]
                                    text-[#94A3B8]
                                "
                            >
                                {formatReviewDate(
                                    review.reviewedAt
                                )}
                            </span>
                        )}
                    </div>

                    {/* =================================
                        NỘI DUNG NHẬN XÉT
                    ================================= */}

                    {review.content && (
                        <div className="mt-1.5 shrink-0">
                            <p
                                ref={contentRef}
                                className="
                                    whitespace-pre-wrap
                                    break-words
                                    text-[11px]
                                    leading-[17px]
                                    text-[#475569]
                                "
                                style={
                                    expanded
                                        ? undefined
                                        : {
                                            display: "-webkit-box",
                                            WebkitLineClamp: 2,
                                            WebkitBoxOrient: "vertical",
                                            overflow: "hidden",
                                        }
                                }
                            >
                                {review.content}
                            </p>

                            {/* Xem thêm / Thu gọn */}
                            {(hasMoreContent || expanded) && (
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();

                                        setExpanded(
                                            (previous) => !previous
                                        );
                                    }}
                                    aria-expanded={expanded}
                                    className="
                                        mt-0.5 text-[10px]
                                        font-semibold
                                        text-[#2F416D]
                                        hover:underline
                                    "
                                >
                                    {expanded
                                        ? "Thu gọn"
                                        : "Xem thêm"}
                                </button>
                            )}
                        </div>
                    )}

                    {/* Ảnh đánh giá: xổ ảnh nhỏ 40 x 40 px khi cần */}
                    {imageCount > 0 && (
                        <div className="mt-1.5 shrink-0">
                            <div className="flex items-center justify-between gap-2">
                                <span className="flex items-center gap-1.5 text-[10px] text-[#718198]">
                                    <Images size={13} className="text-[#64748B]" />
                                    {imageCount} ảnh đính kèm
                                </span>

                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        setImagesOpen((previous) => !previous);
                                    }}
                                    aria-expanded={imagesOpen}
                                    className="flex items-center gap-1 text-[10px] font-semibold text-[#2F416D] transition-colors hover:text-blue-600"
                                >
                                    {imagesOpen ? "Ẩn ảnh" : "Xem ảnh"}
                                    <ChevronDown
                                        size={13}
                                        className={`transition-transform duration-200 ${imagesOpen ? "rotate-180" : ""}`}
                                    />
                                </button>
                            </div>

                            {imagesOpen && (
                                <div className="mt-1.5 flex flex-wrap gap-1.5 border-t border-[#E5EAF1] pt-1.5">
                                    {review.images.map((url, index) => (
                                        <button
                                            key={`${url}-${index}`}
                                            type="button"
                                            title={`Xem ảnh ${index + 1}`}
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                setImagePreviewIndex(index);
                                            }}
                                            className="group relative h-10 w-10 shrink-0 overflow-hidden rounded-md border border-[#DCE5F1] bg-white transition-all duration-200 hover:border-[#2F416D]"
                                        >
                                            <img
                                                src={resolveApiUrl(url)}
                                                alt={`Ảnh đánh giá ${index + 1}`}
                                                loading="lazy"
                                                className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* =================================
                        PHẢN HỒI NHÀ CUNG CẤP
                    ================================= */}

                    {review.reply && (
                        <div className="shrink-0">
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();

                                    setReplyOpen(
                                        (previous) => !previous
                                    );
                                }}
                                aria-expanded={replyOpen}
                                className="
                                    mt-1.5 flex w-full
                                    items-center justify-between
                                    text-left text-[10px]
                                    font-medium text-[#64748B]
                                "
                            >
                                <span
                                    className="
                                        flex items-center gap-1
                                    "
                                >
                                    <MessageSquare size={12} />
                                    Phản hồi nhà cung cấp
                                </span>

                                <ChevronDown
                                    size={13}
                                    className={
                                        replyOpen
                                            ? "rotate-180"
                                            : ""
                                    }
                                />
                            </button>

                            {replyOpen && (
                                <div
                                    className="
                                        mt-1.5 rounded-md
                                        border-l-2 border-[#CBD5E1]
                                        bg-white px-2.5 py-2
                                        text-[11px] text-[#64748B]
                                    "
                                >
                                    <p
                                        className="
                                            whitespace-pre-wrap
                                            break-words
                                        "
                                    >
                                        {review.reply}
                                    </p>

                                    {review.replyAt && (
                                        <span
                                            className="
                                                mt-1 block
                                                text-[10px]
                                                text-[#94A3B8]
                                            "
                                        >
                                            {formatReviewDate(
                                                review.replyAt
                                            )}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            ) : review.state === "unrated" ? (
                <div
                    className="
                        flex items-center justify-between gap-2
                        rounded-b-[16px]
                        border-t border-[#EDF0F4]
                        bg-[#FAFBFD]
                        px-3.5 py-1.5
                    "
                    onClick={(event) => event.stopPropagation()}
                >
                    {/* THỜI HẠN ĐÁNH GIÁ */}
                    <span
                        className={`
                            inline-flex min-w-0 items-center gap-1
                            text-[10px] font-medium
                            ${review.remainingMs !== null &&
                                review.remainingMs <= 24 * 60 * 60 * 1000
                                ? "text-amber-600"
                                : "text-[#718198]"
                            }
                        `}
                    >
                        <Clock3
                            size={12}
                            className="shrink-0"
                        />

                        <span>
                            {review.remainingLabel}
                        </span>
                    </span>

                    {/* VIẾT ĐÁNH GIÁ */}
                    <button
                        type="button"
                        disabled={
                            submitting || !review.canReview
                        }
                        onClick={(event) => {
                            event.stopPropagation();
                            onReview(booking, 5);
                        }}
                        className={ACTION_BUTTON_PRIMARY}
                    >
                        <FileText
                            size={14}
                            strokeWidth={1.8}
                        />

                        Viết đánh giá
                    </button>
                </div>
            ) : (
                /* =====================================
                    ĐANG TẢI / LỖI REVIEW API
                ===================================== */

                <div
                    className="
                        mt-2 flex items-center
                        justify-between
                        border-t border-[#EDF1F5]
                        pt-2
                    "
                >
                    <span
                        className="
                            text-[10px] text-[#94A3B8]
                        "
                    >
                        {review.state === "error"
                            ? "Không thể kiểm tra đánh giá"
                            : "Đang kiểm tra đánh giá..."}
                    </span>

                    {review.state === "error" && (
                        <button
                            type="button"
                            onClick={(event) => {
                                event.stopPropagation();
                                onRetry();
                            }}
                            className="
                                text-[10px] font-semibold
                                text-[#2F416D] underline
                            "
                        >
                            Thử lại
                        </button>
                    )}


                </div>
            )}

            {/* =========================================
                POPUP XEM ẢNH ĐÁNH GIÁ
            ========================================= */}

            {imagePreviewIndex !== null && imageCount > 0 && (
                <div
                    role="presentation"
                    onClick={closeImagePreview}
                    className="
                        fixed inset-0 z-[150]
                        flex items-center justify-center
                        bg-black/80 p-4
                        backdrop-blur-sm
                    "
                >
                    {/* Khung xem ảnh */}
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label="Xem ảnh đánh giá"
                        onClick={(event) => {
                            event.stopPropagation();
                        }}
                        className="
                            relative flex w-full max-w-4xl
                            flex-col items-center
                            rounded-2xl
                            bg-[#111827] p-3
                            shadow-2xl
                            sm:p-5
                        "
                    >
                        {/* Thanh tiêu đề */}
                        <div
                            className="
                                mb-3 flex w-full
                                items-center justify-between
                                gap-3
                            "
                        >
                            <div className="min-w-0">
                                <p className="text-[12px] font-semibold text-white">
                                    Ảnh đánh giá dịch vụ
                                </p>

                                <p className="mt-0.5 text-[10px] text-slate-400">
                                    Ảnh {imagePreviewIndex + 1}/{imageCount}
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={closeImagePreview}
                                aria-label="Đóng xem ảnh"
                                className="
                                    flex h-8 w-8
                                    items-center justify-center
                                    rounded-full
                                    bg-white/10 text-white
                                    hover:bg-white/20
                                "
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Ảnh hiện tại */}
                        <div
                            className="
                                relative flex w-full
                                items-center justify-center
                                overflow-hidden
                                rounded-xl
                                bg-black/30
                            "
                        >
                            <img
                                src={resolveApiUrl(
                                    review.images[imagePreviewIndex]
                                )}
                                alt={`Ảnh đánh giá ${imagePreviewIndex + 1}`}
                                className="
                                    max-h-[70vh] max-w-full
                                    object-contain
                                "
                            />

                            {/* Chuyển ảnh trước */}
                            {imageCount > 1 && (
                                <button
                                    type="button"
                                    onClick={showPreviousImage}
                                    aria-label="Ảnh trước"
                                    className="
                                        absolute left-2 top-1/2
                                        flex h-9 w-9
                                        -translate-y-1/2
                                        items-center justify-center
                                        rounded-full
                                        bg-black/55 text-white
                                        hover:bg-black/75
                                    "
                                >
                                    <ChevronRight
                                        size={20}
                                        className="rotate-180"
                                    />
                                </button>
                            )}

                            {/* Chuyển ảnh tiếp theo */}
                            {imageCount > 1 && (
                                <button
                                    type="button"
                                    onClick={showNextImage}
                                    aria-label="Ảnh tiếp theo"
                                    className="
                                        absolute right-2 top-1/2
                                        flex h-9 w-9
                                        -translate-y-1/2
                                        items-center justify-center
                                        rounded-full
                                        bg-black/55 text-white
                                        hover:bg-black/75
                                    "
                                >
                                    <ChevronRight size={20} />
                                </button>
                            )}
                        </div>

                        {/* Số thứ tự ảnh */}
                        {imageCount > 1 && (
                            <p className="mt-3 text-[11px] text-slate-300">
                                {imagePreviewIndex + 1} / {imageCount}
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}


// =========================================================
// MODAL VIẾT ĐÁNH GIÁ DỊCH VỤ
// =========================================================

function ReviewImageThumbnail({ file, index, onRemove, submitting }) {
    const imageRef = useRef(null);

    useEffect(() => {
        const element = imageRef.current;
        if (!element) return;

        const url = URL.createObjectURL(file);
        element.src = url;

        return () => {
            element.removeAttribute("src");
            URL.revokeObjectURL(url);
        };
    }, [file]);

    return (
        <div className="relative h-[80px] w-[80px] shrink-0">
            <img
                ref={imageRef}
                alt={`Ảnh đánh giá ${index + 1}`}
                title={file.name}
                decoding="async"
                className="h-full w-full rounded-lg border border-[#DCE5F1] bg-[#F8FAFC] object-cover"
            />
            <button
                type="button"
                disabled={submitting}
                title="Xóa ảnh"
                aria-label={`Xóa ảnh ${index + 1}`}
                onClick={onRemove}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white transition-colors hover:bg-rose-600 disabled:opacity-50"
            >
                <X size={12} />
            </button>
        </div>
    );
}

function ReviewModal({
    booking,
    onClose,
    onSubmit,
    submitting,
    error,
    reviewInfo,
    initialRating = 5,
}) {
    const [rating, setRating] = useState(initialRating);
    const [hoverRating, setHoverRating] = useState(0);
    const [content, setContent] = useState("");
    const [images, setImages] = useState([]);

    const displayRating = hoverRating || rating;

    const ratingLabels = {
        1: "Rất không hài lòng",
        2: "Không hài lòng",
        3: "Bình thường",
        4: "Hài lòng",
        5: "Rất hài lòng",
    };

    // =====================================================
    // ĐÓNG MODAL BẰNG PHÍM ESC
    // =====================================================

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (
                event.key === "Escape" &&
                !submitting
            ) {
                onClose();
            }
        };

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [onClose, submitting]);

    if (!booking) return null;

    return (
        <div
            className="
                fixed inset-0 z-[9999]
                flex items-center justify-center
                bg-[#0F172A]/45 p-4
                backdrop-blur-[2px]
            "
            onMouseDown={(event) => {
                if (
                    event.target === event.currentTarget &&
                    !submitting
                ) {
                    onClose();
                }
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label="Đánh giá dịch vụ"
                className="
                    flex w-full max-w-[480px]
                    max-h-[calc(100dvh-32px)]
                    min-h-0 flex-col
                    overflow-hidden rounded-[18px]
                    border border-[#E0E7F0]
                    bg-white
                    shadow-[0_24px_80px_rgba(15,23,42,0.22)]
                "
            >
                {/* =====================================
                    HEADER
                ===================================== */}

                <div className="
                    flex shrink-0 items-center
                    justify-between gap-3
                    border-b border-[#EDF0F4]
                    px-4 py-3
                ">
                    <div className="
                        flex min-w-0 items-center gap-2.5
                    ">
                        <div className="
                            flex h-10 w-10 shrink-0
                            items-center justify-center
                            rounded-xl
                            bg-[#EDF3FB]
                            text-[#2F416D]
                        ">
                            <MessageSquare
                                size={21}
                                strokeWidth={1.8}
                            />
                        </div>

                        <div className="min-w-0">
                            <h2 className="
                                text-[17px] font-bold
                                tracking-tight
                                text-[#2F416D]
                            ">
                                Đánh giá dịch vụ
                            </h2>

                            <p className="
                                mt-0.5 text-[11px]
                                text-[#718198]
                            ">
                                Chia sẻ trải nghiệm của bạn với Ocean
                            </p>
                        </div>
                    </div>

                    {/* NÚT ĐÓNG */}

                    <button
                        type="button"
                        disabled={submitting}
                        aria-label="Đóng"
                        title="Đóng"
                        onClick={onClose}
                        className="
                            flex h-8 w-8 shrink-0
                            items-center justify-center
                            rounded-lg
                            text-[#94A3B8]
                            transition-colors duration-150
                            hover:bg-[#F1F5F9]
                            hover:text-[#2F416D]
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >
                        <X
                            size={20}
                            strokeWidth={1.8}
                        />
                    </button>
                </div>

                {/* =====================================
                    NỘI DUNG MODAL
                ===================================== */}

                <div className="
                    min-h-0 flex-1
                    space-y-3.5
                    overflow-y-auto
                    px-4 py-3.5
                    scrollbar-thin
                ">

                    {/* =================================
                        THÔNG TIN ĐƠN DỊCH VỤ
                    ================================= */}

                    <div className="
                        flex min-w-0 items-center gap-3
                        rounded-xl
                        border border-[#E7EDF5]
                        bg-[#F6F8FB]
                        p-2.5
                    ">
                        <div className="
                            flex h-[60px] w-[60px]
                            shrink-0 items-center
                            justify-center
                            overflow-hidden rounded-lg
                            border border-[#E0E7F0]
                            bg-[#EAF0F7]
                        ">
                            {booking.serviceImage ? (
                                <img
                                    src={resolveApiUrl(
                                        booking.serviceImage
                                    )}
                                    alt={
                                        booking.serviceName ||
                                        "Dịch vụ"
                                    }
                                    className="
                                        h-full w-full
                                        object-cover
                                    "
                                />
                            ) : (
                                <FileText
                                    size={24}
                                    className="text-[#94A3B8]"
                                />
                            )}
                        </div>

                        <div className="
                            min-w-0 flex-1 space-y-0.5
                        ">
                            <p className="
                                text-[10px] font-medium
                                text-[#718198]
                            ">
                                Đơn dịch vụ #{booking.bookingId}
                            </p>

                            <h3 className="
                                truncate text-[13px]
                                font-bold text-[#2F416D]
                            ">
                                {booking.serviceName || "Dịch vụ"}
                            </h3>

                            {booking.packageName && (
                                <p className="
                                    truncate text-[11px]
                                    text-[#64748B]
                                ">
                                    {booking.packageName}
                                </p>
                            )}

                            <p className="
                                truncate text-[11px]
                                text-[#718198]
                            ">
                                {booking.providerName ||
                                    "Nhà cung cấp"}
                            </p>
                        </div>
                    </div>

                    {/* =================================
                        CHỌN SỐ SAO
                    ================================= */}

                    <div className="
                        flex flex-col items-center
                        gap-2 py-1.5
                    ">
                        <h3 className="
                            text-center text-[13px]
                            font-semibold text-[#2F416D]
                        ">
                            Bạn hài lòng với dịch vụ như thế nào?
                        </h3>

                        <div
                            role="group"
                            aria-label="Chọn số sao đánh giá"
                            className="flex items-center gap-1.5"
                            onMouseLeave={() => setHoverRating(0)}
                        >
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star}
                                    type="button"
                                    disabled={submitting}
                                    title={ratingLabels[star]}
                                    aria-label={`${star} sao`}
                                    aria-pressed={rating === star}
                                    onMouseEnter={() => {
                                        if (!submitting) {
                                            setHoverRating(star);
                                        }
                                    }}
                                    onClick={() => {
                                        setRating(star);
                                        setHoverRating(0);
                                    }}
                                    className="
                                        flex h-10 w-10
                                        items-center justify-center
                                        rounded-lg
                                        transition-transform
                                        duration-150
                                        hover:scale-110
                                        active:scale-95
                                        focus-visible:outline-none
                                        focus-visible:ring-2
                                        focus-visible:ring-amber-300
                                        disabled:cursor-not-allowed
                                        disabled:opacity-60
                                    "
                                >
                                    <Star
                                        size={32}
                                        strokeWidth={1.5}
                                        className={`
                                            transition-colors
                                            duration-150
                                            ${star <= displayRating
                                                ? "fill-amber-400 text-amber-400"
                                                : "fill-transparent text-[#CBD5E1]"
                                            }
                                        `}
                                    />
                                </button>
                            ))}
                        </div>

                        {/* MỨC ĐỘ HÀI LÒNG */}

                        <span className="
                            min-h-[18px]
                            text-[13px] font-semibold
                            text-[#B77912]
                        ">
                            {ratingLabels[displayRating] ||
                                "Chọn mức độ hài lòng"}
                        </span>
                    </div>

                    {/* =================================
                        NỘI DUNG ĐÁNH GIÁ
                    ================================= */}

                    <div>
                        <div className="
                            mb-1.5 flex items-center
                            justify-between gap-2
                        ">
                            <label
                                htmlFor="review-comment"
                                className="
                                    text-[12px] font-semibold
                                    text-[#2F416D]
                                "
                            >
                                Nội dung đánh giá
                            </label>

                            <span className="
                                text-[10px] text-[#94A3B8]
                            ">
                                Không bắt buộc
                            </span>
                        </div>

                        <textarea
                            id="review-comment"
                            rows={4}
                            disabled={submitting}
                            value={content}
                            onChange={(event) =>
                                setContent(event.target.value)
                            }
                            placeholder="Chia sẻ cảm nhận của bạn về chất lượng dịch vụ, thái độ nhân viên..."
                            className="
                                block min-h-[100px] w-full
                                resize-none rounded-xl
                                border border-[#DCE5F1]
                                bg-white
                                px-3 py-2.5
                                text-[12px] leading-[19px]
                                text-[#334155]
                                outline-none
                                transition-all duration-150
                                placeholder:text-[#A0AEC0]
                                focus:border-[#8CA7D0]
                                focus:ring-2
                                focus:ring-[#EDF3FB]
                                disabled:bg-[#F8FAFC]
                            "
                        />

                        <div className="
                            mt-1 flex justify-end
                            text-[10px] text-[#94A3B8]
                        ">
                            {content.length} ký tự
                        </div>
                    </div>

                    {/* =================================
                        HÌNH ẢNH ĐÁNH GIÁ
                    ================================= */}

                    <div>
                        <div className="
                            mb-1.5 flex items-center
                            justify-between gap-2
                        ">
                            <h3 className="
                                text-[12px] font-semibold
                                text-[#2F416D]
                            ">
                                Hình ảnh đánh giá
                            </h3>

                            <span className="
                                text-[10px] text-[#94A3B8]
                            ">
                                {images.length > 0
                                    ? `${images.length} ảnh đã chọn`
                                    : "Không bắt buộc"}
                            </span>
                        </div>

                        {/* KHU VỰC THÊM ẢNH */}

                        <label className={`
                            flex w-full items-center
                            justify-center gap-2.5
                            rounded-xl
                            border border-dashed
                            border-[#C8D5E5]
                            bg-[#F8FAFD]
                            px-3 py-3
                            transition-colors duration-150
                            ${submitting
                                ? "cursor-not-allowed opacity-60"
                                : "cursor-pointer hover:border-[#8CA7D0] hover:bg-[#EDF3FB]"
                            }
                        `}>
                            <Images
                                size={23}
                                strokeWidth={1.6}
                                className="
                                    shrink-0 text-[#718198]
                                "
                            />

                            <div className="min-w-0">
                                <p className="
                                    text-[11px] font-semibold
                                    text-[#2F416D]
                                ">
                                    Thêm hình ảnh
                                </p>

                                <p className="
                                    mt-0.5 text-[10px]
                                    text-[#94A3B8]
                                ">
                                    Chia sẻ hình ảnh trải nghiệm thực tế
                                </p>
                            </div>

                            <input
                                type="file"
                                accept="image/*"
                                multiple
                                disabled={submitting}
                                className="sr-only"
                                onChange={(event) => {
                                    const files = Array.from(
                                        event.target.files || []
                                    );

                                    setImages((previous) => [
                                        ...previous,
                                        ...files,
                                    ]);

                                    event.target.value = "";
                                }}
                            />
                        </label>

                        {/* ẢNH XEM TRƯỚC ĐÃ CHỌN */}

                        {images.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                                {images.map((file, index) => (
                                    <ReviewImageThumbnail
                                        key={`${file.name}-${index}`}
                                        file={file}
                                        index={index}
                                        submitting={submitting}
                                        onRemove={() =>
                                            setImages((previous) =>
                                                previous.filter(
                                                    (_, i) => i !== index
                                                )
                                            )
                                        }
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* =================================
                        THÔNG BÁO HẾT HẠN
                    ================================= */}

                    {reviewInfo?.reviewExpired && (
                        <div className="
                            flex items-center gap-2
                            rounded-lg
                            border border-amber-200
                            bg-amber-50
                            px-3 py-2
                            text-[11px] text-amber-700
                        ">
                            <Clock3
                                size={15}
                                className="shrink-0"
                            />

                            Đã hết thời hạn đánh giá dịch vụ.
                        </div>
                    )}

                    {/* =================================
                        THÔNG BÁO LỖI
                    ================================= */}

                    {error && (
                        <div
                            role="alert"
                            className="
                                flex items-start gap-2
                                rounded-lg
                                border border-rose-200
                                bg-rose-50
                                px-3 py-2
                                text-[11px] leading-4
                                text-rose-600
                            "
                        >
                            <AlertCircle
                                size={15}
                                className="mt-0.5 shrink-0"
                            />

                            <span>{error}</span>
                        </div>
                    )}
                </div>

                {/* =====================================
                    FOOTER - CHỈ GIỮ NÚT GỬI ĐÁNH GIÁ
                ===================================== */}

                <div className="
                    shrink-0
                    border-t border-[#EDF0F4]
                    bg-white
                    px-4 py-3
                ">
                    <button
                        type="button"
                        disabled={
                            submitting ||
                            rating < 1 ||
                            rating > 5 ||
                            !reviewInfo?.canReview
                        }
                        onClick={() =>
                            onSubmit({
                                bookingId: booking.bookingId,
                                rating,
                                comment: content.trim(),
                                images,
                            })
                        }
                        className="
                            inline-flex h-10 w-full
                            items-center justify-center
                            gap-2 rounded-lg
                            bg-[#2F416D]
                            px-4
                            text-[13px] font-semibold
                            text-white
                            shadow-[0_3px_8px_rgba(47,65,109,0.12)]
                            transition-all duration-150
                            hover:bg-[#405683]
                            active:scale-[0.99]
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                        "
                    >
                        {submitting ? (
                            <RefreshCw
                                size={16}
                                className="animate-spin"
                            />
                        ) : (
                            <CheckCircle2
                                size={17}
                                strokeWidth={1.8}
                            />
                        )}

                        {submitting
                            ? "Đang gửi đánh giá..."
                            : "Gửi đánh giá"}
                    </button>
                </div>
            </div>
        </div>
    );
}

// =====================================================
// ĐẾM NGƯỢC THỜI GIAN THANH TOÁN
// =====================================================

function PaymentCountdown({
    bookingId,
    onExpired,
}) {
    const [expiredAt, setExpiredAt] = useState(null);
    const [now, setNow] = useState(Date.now);
    const [failed, setFailed] = useState(false);

    const notifiedRef = useRef(false);
    const onExpiredRef = useRef(onExpired);

    useEffect(() => {
        onExpiredRef.current = onExpired;
    }, [onExpired]);

    // Lấy thời hạn thanh toán thực tế từ Backend.
    useEffect(() => {
        let active = true;

        notifiedRef.current = false;

        setExpiredAt(null);
        setFailed(false);
        setNow(Date.now());

        const loadPayment = async () => {
            try {
                const payment =
                    await getPaymentByBookingId(bookingId);

                if (!active) return;

                const status = String(
                    payment?.status || ""
                ).toUpperCase();

                if (status !== "PENDING") {
                    setFailed(true);

                    if (!notifiedRef.current) {
                        notifiedRef.current = true;
                        onExpiredRef.current?.();
                    }

                    return;
                }

                const deadline = parsePaymentTimestamp(payment?.expiredAt);

                if (!Number.isFinite(deadline)) {
                    throw new Error(
                        "Thời hạn thanh toán không hợp lệ."
                    );
                }

                setExpiredAt(deadline);
                setNow(Date.now());

            } catch (error) {
                if (!active) return;

                setFailed(true);

                console.error(
                    "LOAD PAYMENT DEADLINE ERROR:",
                    error
                );
            }
        };

        void loadPayment();

        return () => {
            active = false;
        };
    }, [bookingId]);

    // Chỉ cập nhật đồng hồ trên Frontend.
    useEffect(() => {
        if (expiredAt === null) return;

        const timer = window.setInterval(() => {
            setNow(Date.now());
        }, 1000);

        return () => {
            window.clearInterval(timer);
        };
    }, [expiredAt]);

    const remaining =
        expiredAt === null
            ? null
            : Math.max(
                0,
                Math.ceil((expiredAt - now) / 1000)
            );

    // Tải lại trạng thái đơn khi hết hạn.
    useEffect(() => {
        if (
            remaining !== 0 ||
            notifiedRef.current
        ) {
            return;
        }

        notifiedRef.current = true;

        onExpiredRef.current?.();
    }, [remaining]);

    const urgent =
        remaining !== null &&
        remaining <= 60;

    const countdown =
        remaining === null
            ? "--:--"
            : `${String(
                Math.floor(remaining / 60)
            ).padStart(2, "0")}:${String(
                remaining % 60
            ).padStart(2, "0")}`;

    return (
        <div
            className={`
                mr-auto inline-flex shrink-0
                items-center gap-1.5
                text-[11px] font-medium
                ${urgent
                    ? "text-red-600"
                    : "text-amber-600"}
            `}
        >
            <Clock3
                size={14}
                strokeWidth={1.9}
            />

            {failed ? (
                <span className="text-slate-400">
                    Chưa cập nhật thời hạn
                </span>
            ) : remaining === 0 ? (
                <span className="font-semibold">
                    Đã hết thời gian
                </span>
            ) : (
                <>
                    <span>Còn</span>

                    <span className="
                        font-bold tabular-nums
                    ">
                        {countdown}
                    </span>
                </>
            )}
        </div>
    );
}

const HISTORY_BATCH = 12;

// Thời gian tự động cập nhật danh sách đơn.
const BOOKING_REFRESH_INTERVAL = 10000;

function HistoryLoadMore({ onClick }) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="mx-auto block rounded-lg border border-[#DCE5F1] bg-white px-4 py-2 text-[11px] font-semibold text-[#2F416D]"
        >
            Xem thêm đơn dịch vụ
        </button>
    );
}

export default function BookingHistory() {
    const { user } = useAuth();
    return <BookingHistoryContent key={user?.authId ?? "guest"} />;
}

function BookingHistoryContent() {
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const [rebookingId, setRebookingId] = useState(null);
    const rebookingRef = useRef(false);
    const [activeTab, setActiveTab] = useState("all");
    const [activeType, setActiveType] = useState("ALL");
    const [reviewTab, setReviewTab] = useState("unrated");
    const [reviewResults, setReviewResults] = useState({});
    const [reviewNow, setReviewNow] = useState(() => Date.now());
    const [reviewLookupVersion, setReviewLookupVersion] = useState(0);
    const [reviewModalBooking, setReviewModalBooking] = useState(null);
    const [submittingReview, setSubmittingReview] = useState(false);
    const [reviewSubmitError, setReviewSubmitError] = useState("");
    const [reviewInitialRating, setReviewInitialRating] = useState(5);
    const reviewSubmittingRef = useRef(false);
    const [typeMenuOpen, setTypeMenuOpen] = useState(false);
    const typeMenuRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                typeMenuRef.current &&
                !typeMenuRef.current.contains(event.target)
            ) {
                setTypeMenuOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setTypeMenuOpen(false);
            }
        };

        document.addEventListener("pointerdown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("pointerdown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, []);

    // =====================================================
    // CẬP NHẬT THỜI HẠN ĐÁNH GIÁ
    // =====================================================

    useEffect(() => {
        const timer = window.setInterval(() => {
            setReviewNow(Date.now());
        }, 10000);
        const refreshClock = () => setReviewNow(Date.now());
        window.addEventListener("focus", refreshClock);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener("focus", refreshClock);
        };
    }, []);

    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [renderLimit, setRenderLimit] = useState(HISTORY_BATCH);
    const bookingRequestRef = useRef(null);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearch(searchQuery);
        }, 250);
        return () => window.clearTimeout(timer);
    }, [searchQuery]);

    const renderLimitKey = JSON.stringify([
        activeTab, activeType, reviewTab, debouncedSearch,
    ]);
    const [previousRenderLimitKey, setPreviousRenderLimitKey] =
        useState(renderLimitKey);

    if (previousRenderLimitKey !== renderLimitKey) {
        setPreviousRenderLimitKey(renderLimitKey);
        setRenderLimit(HISTORY_BATCH);
    }

    const increaseRenderLimit = () => {
        setRenderLimit((previous) => previous + HISTORY_BATCH);
    };
    const [selectedBooking, setSelectedBooking] = useState(null);
    const [bookings, setBookings] = useState([]);
    const [refundResults, setRefundResults] = useState({});
    const [refundLookupVersion, setRefundLookupVersion] =
        useState(0);
    const customerId = user?.authId;
    const [loading, setLoading] = useState(Boolean(customerId));
    const [error, setError] = useState("");
    const [previousToken, setPreviousToken] = useState(token);

    if (previousToken !== token) {
        setPreviousToken(token);
        setLoading(Boolean(customerId));
        setError("");
    }
    const [showComplaintModal, setShowComplaintModal] = useState(false);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [paymentBookingId, setPaymentBookingId] = useState(null);
    const [showComplaintDetailModal, setShowComplaintDetailModal] = useState(false);
    const [selectedComplaintId, setSelectedComplaintId] = useState(null);
    const [selectedComplaintBooking, setSelectedComplaintBooking] = useState(null);

    // =====================================================
    // TẢI DANH SÁCH ĐƠN VÀ TỰ ĐỘNG CẬP NHẬT
    // =====================================================

    const requestBookings = useCallback(
        async ({ silent = false } = {}) => {
            if (!customerId || !token) return;

            // Không gửi request ngầm khi đang có request khác.
            if (silent && bookingRequestRef.current) {
                return;
            }

            // Yêu cầu tải chủ động được ưu tiên.
            bookingRequestRef.current?.abort();

            const controller = new AbortController();

            bookingRequestRef.current = controller;

            // Chỉ hiển thị loading khi tải chủ động.
            if (!silent) {
                setLoading(true);
                setError("");
            }

            try {
                const data = await getCustomerBookings(
                    customerId,
                    {
                        signal: controller.signal,
                    }
                );

                if (controller.signal.aborted) return;

                if (!Array.isArray(data)) {
                    throw new Error(
                        "Dữ liệu booking không hợp lệ."
                    );
                }

                // Giữ nguyên dữ liệu cũ nếu không có thay đổi.
                // Tránh tải lại thông tin đánh giá và hoàn tiền.
                setBookings((previous) => {
                    const previousSignature = JSON.stringify(
                        [...previous].sort(
                            (a, b) =>
                                Number(a.bookingId) -
                                Number(b.bookingId)
                        )
                    );

                    const nextSignature = JSON.stringify(
                        [...data].sort(
                            (a, b) =>
                                Number(a.bookingId) -
                                Number(b.bookingId)
                        )
                    );

                    if (previousSignature === nextSignature) {
                        return previous;
                    }

                    return data;
                });

                setError("");

            } catch (error) {
                if (controller.signal.aborted) return;

                console.error(
                    "Load bookings error:",
                    error
                );

                // Lỗi cập nhật ngầm không làm mất danh sách hiện tại.
                if (!silent) {
                    setError(
                        "Không thể tải dữ liệu. Vui lòng thử lại."
                    );
                }

            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }

                if (bookingRequestRef.current === controller) {
                    bookingRequestRef.current = null;
                }
            }
        },
        [customerId, token]
    );

    // =====================================================
    // TẢI DỮ LIỆU VÀ POLLING ĐỊNH KỲ
    // =====================================================

    useEffect(() => {
        if (!customerId || !token) return;

        // Tải danh sách khi mở trang.
        void requestBookings();

        // Cập nhật ngầm khi trang đang được hiển thị.
        const refreshBookings = () => {
            if (document.hidden) return;

            void requestBookings({
                silent: true,
            });
        };

        // Tự động cập nhật định kỳ.
        const timer = window.setInterval(
            refreshBookings,
            BOOKING_REFRESH_INTERVAL
        );

        // Cập nhật khi người dùng quay lại cửa sổ.
        window.addEventListener(
            "focus",
            refreshBookings
        );

        // Cập nhật khi người dùng quay lại tab trình duyệt.
        document.addEventListener(
            "visibilitychange",
            refreshBookings
        );

        // Dọn dẹp khi rời trang hoặc thay đổi tài khoản.
        return () => {
            window.clearInterval(timer);

            window.removeEventListener(
                "focus",
                refreshBookings
            );

            document.removeEventListener(
                "visibilitychange",
                refreshBookings
            );

            bookingRequestRef.current?.abort();
            bookingRequestRef.current = null;
        };
    }, [
        customerId,
        token,
        requestBookings,
    ]);

    // =====================================================
    // TẢI LẠI SAU KHI THỰC HIỆN NGHIỆP VỤ
    // =====================================================

    const loadBookings = async () => {
        await requestBookings({
            silent: false,
        });
    };

    const handleConfirmCompletion = async (bookingId) => {
        try {
            await confirmCompletion(bookingId);
            await loadBookings();

            setSelectedBooking((prev) =>
                prev && prev.bookingId === bookingId
                    ? {
                        ...prev,
                        status: "COMPLETED",
                    }
                    : prev
            );

            alert("Xác nhận hoàn thành thành công");
        } catch (error) {
            console.error(error);
            alert(error.response?.data?.message || "Xác nhận hoàn thành thất bại");
        }
    };

    const handleCancelBooking = async (bookingId) => {
        const confirmed = window.confirm("Bạn có chắc muốn hủy đơn này không?");
        if (!confirmed) return;

        try {
            await cancelBooking(bookingId);
            await loadBookings();

            if (selectedBooking?.bookingId === bookingId) {
                setSelectedBooking(null);
            }

            alert("Hủy đơn thành công");
        } catch (error) {
            console.error(error);
            alert(error.response?.data?.message || "Hủy đơn thất bại");
        }
    };

    const handleOpenProvider = (booking) => {
        const profileId = booking?.providerId;

        if (profileId == null) return;

        navigate(`/user/provider-store/${profileId}`);
    };

    // =========================================================
    // ĐẶT LẠI DỊCH VỤ
    // =========================================================

    const handleRebook = async (booking) => {
        if (rebookingRef.current) return;

        if (
            !booking?.serviceId ||
            !booking?.providerId ||
            !booking?.packageId
        ) {
            alert("Không tìm thấy thông tin dịch vụ cần đặt lại.");
            return;
        }

        rebookingRef.current = true;
        setRebookingId(booking.bookingId);

        try {
            // =============================================
            // 1. LẤY DỮ LIỆU MỚI NHẤT
            // =============================================

            const [service, packages, provider] =
                await Promise.all([
                    getServiceById(booking.serviceId),

                    getPackagesByService(booking.serviceId),

                    getPublicProviderProfile(booking.providerId),
                ]);

            if (
                !service?.serviceId ||
                Number(service.providerId) !==
                Number(booking.providerId)
            ) {
                throw new Error(
                    "Dịch vụ này không còn khả dụng."
                );
            }

            if (!provider) {
                throw new Error(
                    "Không tìm thấy nhà cung cấp."
                );
            }

            if (
                String(provider.status || "").toUpperCase() ===
                "SUSPENDED"
            ) {
                throw new Error(
                    "Nhà cung cấp đang tạm ngừng hoạt động."
                );
            }

            // =============================================
            // 2. TÌM ĐÚNG GÓI DỊCH VỤ CỦA ĐƠN CŨ
            // =============================================

            const selectedPackage = Array.isArray(packages)
                ? packages.find(
                    (pkg) =>
                        Number(pkg.packageId) ===
                        Number(booking.packageId)
                )
                : null;

            if (!selectedPackage) {
                throw new Error(
                    "Gói dịch vụ này không còn khả dụng."
                );
            }

            // =============================================
            // 3. LẤY GIÁ VÀ KHUYẾN MÃI HIỆN TẠI
            // =============================================

            const originalPrice = Number(
                selectedPackage.originalPrice ??
                selectedPackage.basePrice ??
                0
            );

            const basePrice = Number(
                selectedPackage.basePrice ?? originalPrice
            );

            const discountedPrice = Number(
                selectedPackage.discountedPrice ?? basePrice
            );

            const discountEndRaw =
                selectedPackage.discountEndAt ??
                selectedPackage.discountEndsAt ??
                selectedPackage.discountEndDate ??
                selectedPackage.discountEndTime ??
                selectedPackage.promotionEndAt ??
                selectedPackage.endAt;

            const discountEndTime = discountEndRaw
                ? parseApiTimestamp(discountEndRaw, BOOKING_SCHEDULE_OFFSET)
                : null;

            const isDiscountExpired =
                discountEndTime !== null &&
                (
                    !Number.isFinite(discountEndTime) ||
                    discountEndTime <= Date.now()
                );

            const hasDiscount =
                Boolean(selectedPackage.hasDiscount) &&
                originalPrice > discountedPrice &&
                discountedPrice >= 0 &&
                !isDiscountExpired;

            const finalPrice = hasDiscount
                ? discountedPrice
                : basePrice;

            if (
                !Number.isFinite(originalPrice) ||
                !Number.isFinite(finalPrice) ||
                originalPrice <= 0 ||
                finalPrice <= 0
            ) {
                throw new Error(
                    "Giá gói dịch vụ không hợp lệ."
                );
            }

            // =============================================
            // 4. KIỂM TRA THỜI LƯỢNG VÀ NHÀ CUNG CẤP
            // =============================================

            const durationMinutes = Number(
                selectedPackage.durationMinutes
            );

            if (
                !Number.isInteger(durationMinutes) ||
                durationMinutes <= 0
            ) {
                throw new Error(
                    "Thời lượng gói dịch vụ không hợp lệ."
                );
            }

            const providerType = String(
                provider.providerType || ""
            ).toUpperCase();

            if (
                !["INDIVIDUAL", "ORGANIZATION"].includes(
                    providerType
                )
            ) {
                throw new Error(
                    "Không xác định được loại nhà cung cấp."
                );
            }

            if (
                providerType === "ORGANIZATION" &&
                (
                    !Number.isInteger(Number(provider.userId)) ||
                    Number(provider.userId) <= 0
                )
            ) {
                throw new Error(
                    "Không xác định được tài khoản nhà cung cấp."
                );
            }

            let initialBookingType =
                booking.bookingType === "SCHEDULED"
                    ? "SCHEDULED"
                    : "INSTANT";

            // =============================================
            // 5. KIỂM TRA KHẢ DỤNG ĐẶT NGAY
            // =============================================

            if (initialBookingType === "INSTANT") {
                if (providerType === "INDIVIDUAL") {
                    const availability =
                        await getInstantAvailability(
                            service.providerId,
                            durationMinutes
                        );

                    if (availability?.available !== true) {
                        initialBookingType = "SCHEDULED";
                    }
                }

                if (providerType === "ORGANIZATION") {
                    const openStatus =
                        await getProviderCurrentOpenStatus(
                            provider.userId
                        );

                    if (
                        openStatus !== true &&
                        openStatus !== "true"
                    ) {
                        initialBookingType = "SCHEDULED";
                    }
                }
            }

            // =============================================
            // 6. CHUYỂN TRỰC TIẾP ĐẾN BOOKING PAGE
            // =============================================

            navigate(`/user/booking/${service.serviceId}`, {
                state: {
                    rebook: true,

                    // Dịch vụ
                    serviceId: service.serviceId,
                    serviceName: service.name,
                    serviceImage: service.imageUrl
                        ? resolveApiUrl(service.imageUrl)
                        : "",

                    serviceCategoryName:
                        service.categoryName ??
                        service.name ??
                        "Dịch vụ",

                    // Nhà cung cấp
                    providerId: service.providerId,
                    providerName: provider.shopName,
                    providerType,
                    providerUserId: provider.userId,
                    providerStatus: provider.status,
                    isOpen: provider.isOpen,

                    // Gói dịch vụ
                    packageId: selectedPackage.packageId,
                    packageName: selectedPackage.name,
                    packageDescription:
                        selectedPackage.description,

                    durationMinutes,

                    // Giá hiện tại
                    packagePrice: hasDiscount
                        ? originalPrice
                        : basePrice,

                    finalPrice,
                    hasDiscount,

                    discountScope: hasDiscount
                        ? selectedPackage.discountScope ?? null
                        : null,

                    discountType: hasDiscount
                        ? selectedPackage.discountType ?? null
                        : null,

                    discountValue: hasDiscount
                        ? Number(
                            selectedPackage.discountValue ?? 0
                        )
                        : 0,

                    discountAmount: hasDiscount
                        ? originalPrice - finalPrice
                        : 0,

                    initialBookingType,
                },
            });

        } catch (error) {
            console.error("REBOOK ERROR:", error);

            alert(
                error?.response?.data?.message ||
                error?.message ||
                "Không thể đặt lại dịch vụ. Vui lòng thử lại."
            );
        } finally {
            rebookingRef.current = false;
            setRebookingId(null);
        }
    };

    const openPaymentModal = (bookingId) => {
        setPaymentBookingId(bookingId);
        setPaymentModalOpen(true);
    };

    // =========================================================
    // KIỂM TRA ĐÁNH GIÁ CỦA KHÁCH HÀNG
    // =========================================================
    const [reviewSource, setReviewSource] = useState({
        bookings, token, customerId, version: reviewLookupVersion,
    });

    if (reviewSource.bookings !== bookings ||
        reviewSource.token !== token ||
        reviewSource.customerId !== customerId ||
        reviewSource.version !== reviewLookupVersion) {
        setReviewSource({
            bookings, token, customerId, version: reviewLookupVersion,
        });
        setReviewResults({});
    }

    useEffect(() => {

        let active = true;
        const controller = new AbortController();

        const completed = bookings.filter(
            (booking) =>
                normalizeStatus(booking.status) === "completed"
        ).sort(sortBookingsByLatestUpdate);

        if (!token || !customerId) {
            return;
        }

        const loadReviewStatuses = async () => {

            for (let i = 0; i < completed.length; i += 5) {

                if (!active) return;

                const batch = completed.slice(i, i + 5);

                const results = await Promise.all(

                    batch.map(async (booking) => {

                        const key = String(booking.bookingId);

                        try {

                            // =================================
                            // 1. KIỂM TRA QUYỀN ĐÁNH GIÁ
                            // =================================

                            const eligibilityData =
                                await getReviewEligibility(
                                    token,
                                    booking.bookingId,
                                    { signal: controller.signal }
                                );

                            const eligibility = {
                                ...eligibilityData,
                                receivedAt: Date.now(),
                            };

                            // =================================
                            // 2. ĐƠN ĐÃ ĐÁNH GIÁ
                            // =================================

                            if (eligibility.reviewed === true) {

                                const data =
                                    await getMyReviewByBookingId(
                                        token,
                                        booking.bookingId,
                                        { signal: controller.signal }
                                    );

                                if (
                                    !data ||
                                    String(data.userId) !==
                                    String(customerId)
                                ) {

                                    return [
                                        key,
                                        {
                                            state: "conflict",
                                            data: null,
                                            eligibility,
                                        },
                                    ];
                                }

                                return [
                                    key,
                                    {
                                        state: "rated",
                                        data,
                                        eligibility,
                                    },
                                ];
                            }

                            // =================================
                            // 3. ĐƠN ĐÃ HẾT HẠN
                            // =================================

                            if (eligibility.reviewExpired === true) {

                                return [
                                    key,
                                    {
                                        state: "expired",
                                        data: null,
                                        eligibility,
                                    },
                                ];
                            }

                            // =================================
                            // 4. ĐƠN CÒN QUYỀN ĐÁNH GIÁ
                            // =================================

                            if (eligibility.canReview === true) {

                                return [
                                    key,
                                    {
                                        state: "unrated",
                                        data: null,
                                        eligibility,
                                    },
                                ];
                            }

                            // =================================
                            // 5. KHÔNG ĐỦ ĐIỀU KIỆN KHÁC
                            // =================================

                            return [
                                key,
                                {
                                    state: "unavailable",
                                    data: null,
                                    eligibility,
                                },
                            ];

                        } catch (err) {
                            if (controller.signal.aborted) {
                                return [key, { state: "loading", data: null }];
                            }

                            const status =
                                err?.response?.status;

                            if (status === 409) {

                                return [
                                    key,
                                    {
                                        state: "conflict",
                                        data: null,
                                    },
                                ];
                            }

                            console.error(
                                `LOAD REVIEW #${booking.bookingId} ERROR`,
                                err
                            );

                            return [
                                key,
                                {
                                    state: "error",
                                    data: null,
                                },
                            ];
                        }
                    })
                );

                if (active) {

                    setReviewResults((previous) => ({
                        ...previous,
                        ...Object.fromEntries(
                            results.filter(([key]) => !previous[key]?.justSubmitted)
                        ),
                    }));
                }
            }
        };

        void loadReviewStatuses();

        return () => {
            active = false;
            controller.abort();
        };

    }, [
        bookings,
        token,
        customerId,
        reviewLookupVersion,
    ]);


    // =====================================================
    // GỬI ĐÁNH GIÁ DỊCH VỤ
    // =====================================================

    const submitBookingReview = async ({
        booking,
        rating,
        comment = "",
        images = [],
    }) => {
        if (reviewSubmittingRef.current) {
            return {
                success: false,
                message: "Đánh giá đang được gửi. Vui lòng chờ.",
            };
        }

        if (!token || !user?.authId) {
            return {
                success: false,
                message: "Vui lòng đăng nhập lại trước khi đánh giá.",
            };
        }

        if (
            !booking?.bookingId ||
            normalizeStatus(booking.status) !== "completed"
        ) {
            return {
                success: false,
                message: "Đơn dịch vụ không đủ điều kiện đánh giá.",
            };
        }

        if (
            !Number.isInteger(rating) ||
            rating < 1 ||
            rating > 5
        ) {
            return {
                success: false,
                message: "Vui lòng chọn từ 1 đến 5 sao.",
            };
        }

        // Kiểm tra thời hạn đánh giá hiện tại
        const reviewInfo = getReviewInfo(
            booking,
            reviewResults,
            Date.now()
        );

        if (reviewInfo.reviewExpired) {
            return {
                success: false,
                message: "Đã hết thời hạn đánh giá dịch vụ.",
            };
        }

        if (!reviewInfo.canReview) {
            return {
                success: false,
                message: "Đơn dịch vụ không còn đủ điều kiện đánh giá.",
            };
        }

        reviewSubmittingRef.current = true;

        setSubmittingReview(true);

        try {
            // Kiểm tra lại điều kiện từ backend trước khi gửi
            const eligibility = await getReviewEligibility(
                token,
                booking.bookingId
            );

            if (
                eligibility?.reviewed === true ||
                eligibility?.reviewExpired === true ||
                eligibility?.canReview !== true
            ) {
                setReviewLookupVersion((v) => v + 1);

                return {
                    success: false,
                    message: eligibility?.reviewed
                        ? "Đơn dịch vụ đã được đánh giá."
                        : eligibility?.reviewExpired
                            ? "Đã hết thời hạn đánh giá."
                            : "Đơn không còn đủ điều kiện đánh giá.",
                };
            }

            const response = await createReview(token, {
                bookingId: booking.bookingId,
                rating,
                comment: comment.trim(),
                images,
            });

            // Cập nhật dữ liệu đánh giá
            setReviewResults((previous) => ({
                ...previous,
                [String(booking.bookingId)]: {
                    state: "rated",
                    data: response,
                    justSubmitted: true,
                },
            }));

            // Đóng modal nếu đang mở
            setReviewModalBooking(null);
            setReviewSubmitError("");

            // Chuyển sang danh sách đã đánh giá
            setActiveTab("reviews");
            setReviewTab("rated");
            setSelectedBooking(null);

            return {
                success: true,
            };

        } catch (error) {
            console.error("CREATE REVIEW ERROR:", error);

            if (error?.response?.status === 409) {
                setReviewLookupVersion((v) => v + 1);
            }

            return {
                success: false,
                message:
                    error?.response?.data?.message ||
                    error?.response?.data?.detail ||
                    "Gửi đánh giá thất bại. Vui lòng thử lại.",
            };

        } finally {
            reviewSubmittingRef.current = false;
            setSubmittingReview(false);
        }
    };


    // =====================================================
    // GỬI ĐÁNH GIÁ TỪ MODAL
    // =====================================================

    const handleSubmitReview = async (payload) => {
        if (!reviewModalBooking) return;

        if (
            String(reviewModalBooking.bookingId) !==
            String(payload.bookingId)
        ) {
            setReviewSubmitError(
                "Thông tin đơn đánh giá không hợp lệ."
            );

            return;
        }

        setReviewSubmitError("");

        const result = await submitBookingReview({
            booking: reviewModalBooking,
            rating: payload.rating,
            comment: payload.comment,
            images: payload.images,
        });

        if (!result.success) {
            setReviewSubmitError(result.message);
        }
    };

    // =====================================================
    // MỞ FORM VIẾT ĐÁNH GIÁ
    // =====================================================

    const handleOpenReviewModal = (booking, rating = 5) => {
        if (reviewSubmittingRef.current) return;

        const reviewInfo = getReviewInfo(
            booking,
            reviewResults,
            Date.now()
        );

        if (!reviewInfo.canReview) return;

        setReviewInitialRating(
            Number.isInteger(rating) &&
                rating >= 1 &&
                rating <= 5
                ? rating
                : 5
        );

        setReviewSubmitError("");
        setReviewModalBooking(booking);
    };

    const sortedBookings = useMemo(() => {
        return [...bookings].sort(sortBookingsByLatestUpdate);
    }, [bookings]);

    const reviewBookings = useMemo(() => {

        const query = debouncedSearch.trim().toLowerCase();

        return sortedBookings.filter((booking) => {

            const reviewInfo = getReviewInfo(
                booking,
                reviewResults,
                reviewNow
            );

            const matchesStatus =
                normalizeStatus(booking.status) === "completed";

            const matchesType =
                activeType === "ALL" ||
                String(
                    booking.bookingType || "INSTANT"
                ).toUpperCase() === activeType;

            const matchesReview =
                reviewTab === "rated"
                    ? reviewInfo.isRated
                    : reviewInfo.canReview;

            const matchesSearch =
                !query ||
                [
                    booking.serviceName,
                    booking.packageName,
                    booking.providerName,
                    booking.bookingId,
                ].some((value) =>
                    String(value ?? "")
                        .toLowerCase()
                        .includes(query)
                );

            return (
                matchesStatus &&
                matchesType &&
                matchesReview &&
                matchesSearch
            );

        });

    }, [
        sortedBookings,
        activeType,
        reviewTab,
        reviewResults,
        debouncedSearch,
        reviewNow,
    ]);

    const pendingReviewLookups = bookings.filter((b) => normalizeStatus(b.status) === "completed" &&
        ["loading", "error"].includes(getReviewInfo(b, reviewResults).state)).length;

    const conflictingReviewCount = bookings.filter(
        (booking) => {

            return (
                normalizeStatus(booking.status) === "completed" &&

                (
                    activeType === "ALL" ||
                    String(
                        booking.bookingType || "INSTANT"
                    ).toUpperCase() === activeType
                ) &&

                getReviewInfo(
                    booking,
                    reviewResults
                ).state === "conflict"
            );
        }
    ).length;

    const { tabCounts, reviewCounts } = useMemo(() => {
        const counts = { all: 0, reviews: 0 };
        const reviews = { rated: 0, unrated: 0 };

        for (const booking of bookings) {
            const type = String(booking.bookingType || "INSTANT").toUpperCase();
            if (activeType !== "ALL" && type !== activeType) continue;

            const status = normalizeStatus(booking.status);
            counts.all += 1;
            counts[status] = (counts[status] || 0) + 1;

            if (status === "waiting_confirmation") {
                counts.inprogress = (counts.inprogress || 0) + 1;
            }

            if (status === "completed") {
                const info = getReviewInfo(booking, reviewResults, reviewNow);
                if (info.isRated || info.canReview) counts.reviews += 1;
                if (info.state === "rated" || info.state === "unrated") {
                    reviews[info.state] += 1;
                }
            }
        }

        return { tabCounts: counts, reviewCounts: reviews };
    }, [bookings, activeType, reviewResults, reviewNow]);

    const filteredBookings = useMemo(() => {
        const q = debouncedSearch.trim().toLowerCase();
        return sortedBookings.filter((booking) => {
            const type = String(booking.bookingType || "INSTANT").toUpperCase();
            const matchesType = activeType === "ALL" || type === activeType;
            const status = normalizeStatus(booking.status);
            const matchesStatus =
                activeTab === "all" ||
                status === activeTab ||
                (
                    activeTab === "inprogress" &&
                    status === "waiting_confirmation"
                );
            const matchesSearch = !q || [booking.serviceName, booking.packageName, booking.providerName, booking.bookingId]
                .some((value) => String(value ?? "").toLowerCase().includes(q));
            return matchesType && matchesStatus && matchesSearch;
        });
    }, [sortedBookings, activeType, activeTab, debouncedSearch]);

    const visibleBookings = filteredBookings.slice(0, renderLimit);
    const visibleReviewBookings = reviewBookings.slice(0, renderLimit);

    const handleListScroll = (event, total) => {
        const element = event.currentTarget;
        if (renderLimit < total &&
            element.scrollHeight - element.scrollTop - element.clientHeight < 240) {
            setRenderLimit((previous) => Math.min(total, previous + HISTORY_BATCH));
        }
    };

    // Giữ thông tin đơn đang chọn luôn mới sau khi tải lại dữ liệu.
    const activeBooking = filteredBookings.find((item) =>
        item.bookingId === selectedBooking?.bookingId
    ) || null;

    const refundSelectedId = activeTab === "cancelled"
        ? ""
        : String(activeBooking?.bookingId ?? "");

    // =========================================================
    // TẢI DỮ LIỆU HOÀN TIỀN
    // =========================================================

    const refundAllCancelled = activeTab === "cancelled";
    const [refundSource, setRefundSource] = useState({
        bookings, token, customerId, version: refundLookupVersion,
        allCancelled: refundAllCancelled, selectedId: refundSelectedId,
    });

    if (refundSource.bookings !== bookings ||
        refundSource.token !== token ||
        refundSource.customerId !== customerId ||
        refundSource.version !== refundLookupVersion ||
        refundSource.allCancelled !== refundAllCancelled ||
        refundSource.selectedId !== refundSelectedId) {
        setRefundSource({
            bookings, token, customerId, version: refundLookupVersion,
            allCancelled: refundAllCancelled, selectedId: refundSelectedId,
        });
        setRefundResults({});
    }

    useEffect(() => {
        const controller = new AbortController();

        let active = true;

        if (!token || !customerId) {
            return () => {
                active = false;
                controller.abort();
            };
        }

        const eligibleBookings = bookings.filter((booking) =>
            shouldCheckRefund(booking) && (
                refundAllCancelled ||
                String(booking.bookingId) === refundSelectedId
            )
        );

        const loadRefundResults = async () => {
            // Giới hạn tối đa 5 request đồng thời.
            for (
                let i = 0;
                i < eligibleBookings.length;
                i += 5
            ) {
                if (!active) return;

                const batch = eligibleBookings.slice(
                    i,
                    i + 5
                );

                const results = await Promise.all(
                    batch.map(async (booking) => {
                        const key = String(
                            booking.bookingId
                        );

                        try {
                            const data =
                                await fetchBookingRefundDetail(
                                    booking.bookingId,
                                    token,
                                    controller.signal
                                );

                            return [
                                key,
                                {
                                    state: data
                                        ? "success"
                                        : "empty",
                                    data,
                                },
                            ];
                        } catch (error) {
                            if (
                                error.name !== "AbortError"
                            ) {
                                console.error(
                                    `LOAD REFUND #${key} ERROR`,
                                    error
                                );
                            }

                            return [
                                key,
                                {
                                    state: "error",
                                    data: null,
                                },
                            ];
                        }
                    })
                );

                if (!active) return;

                setRefundResults((previous) => ({
                    ...previous,
                    ...Object.fromEntries(results),
                }));
            }
        };

        void loadRefundResults();

        return () => {
            active = false;
            controller.abort();
        };
    }, [
        bookings,
        token,
        customerId,
        refundLookupVersion,
        refundAllCancelled,
        refundSelectedId,
    ]);

    return (
        <div className="flex flex-col h-[calc(100dvh-64px)] min-h-[600px] overflow-hidden bg-[#F5EFEB] font-sans text-[#2F416D]">
            <div className="shrink-0 border-b border-[#DCE5F1] bg-white px-3 py-2 sm:px-4">
                <div className="mx-auto w-full max-w-[1300px]">
                    <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                title="Quay lại"
                                aria-label="Quay lại trang trước"
                                className="
                                    flex h-9 w-9 shrink-0
                                    items-center justify-center
                                    rounded-xl
                                    border border-[#E0E8F3]
                                    bg-[#EDF3FB]
                                    text-[#2F416D]
                                    transition-all duration-200
                                    hover:border-[#C7D5EA]
                                    hover:bg-[#E3EBF7]
                                    active:scale-95
                                "
                            >
                                <ArrowLeft size={19} strokeWidth={1.8} />
                            </button>

                            <h1 className="text-[18px] font-bold tracking-tight">
                                Lịch sử đặt dịch vụ
                            </h1>
                        </div>
                        <div className="relative w-full md:w-[340px]">
                            <Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6E8097]" />
                            <input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Tìm theo mã đơn, dịch vụ, nhà cung cấp..."
                                className="h-10 w-full rounded-xl border border-[#D5DFEA] bg-white pl-10 pr-4 text-[12px] outline-none transition focus:border-[#2F416D]"
                            />
                        </div>
                    </div>
                    {/* TRẠNG THÁI ĐƠN + LỌC LOẠI ĐẶT */}
                    <div className="mt-2 flex min-w-0 items-center justify-between gap-3 border-b border-[#DDE5EC]">

                        {/* DANH SÁCH TRẠNG THÁI */}
                        <div className="flex min-w-0 flex-1 items-center gap-4 overflow-x-auto scrollbar-thin">

                            {[
                                { id: "all", label: "Tất cả" },
                                { id: "pending_payment", label: "Chờ thanh toán" },
                                { id: "pending", label: "Chờ xác nhận" },
                                { id: "arriving", label: "Đã xác nhận / Đang đến" },
                                { id: "inprogress", label: "Đang thực hiện" },
                                { id: "completed", label: "Hoàn thành" },
                                { id: "cancelled", label: "Đã hủy" },
                                { id: "boom", label: "Khách không tiếp nhận" },
                                { id: "reviews", label: "Đánh giá" },
                            ].map((tab) => (

                                <button
                                    type="button"
                                    key={tab.id}
                                    onClick={() => {
                                        setActiveTab(tab.id);
                                        setSelectedBooking(null);
                                    }}
                                    className={`
                                        relative shrink-0 whitespace-nowrap
                                        border-b-[3px] px-1 pb-3 pt-2
                                        transition-all duration-200 ease-out

                                        ${activeTab === tab.id
                                            ? `
                                                    -translate-y-[2px]
                                                    border-[#2F416D]
                                                    text-[12px] sm:text-[13px]
                                                    font-bold
                                                    text-[#2F416D]
                                                `
                                            : `
                                                    translate-y-0
                                                    border-transparent
                                                    text-[12px] sm:text-[13px]
                                                    font-medium
                                                    text-[#657895]
                                                    hover:text-[#2F416D]
                                                `
                                        }
                                    `}
                                >
                                    {tab.label}

                                    <span className={`
                                        tabular-nums transition-colors duration-200
                                        ${activeTab === tab.id
                                            ? "font-semibold text-[#2F416D]"
                                            : "font-normal text-[#8693A5]"
                                        }
                                    `}>
                                        {" "}({tabCounts[tab.id] || 0})
                                    </span>
                                </button>
                            ))}

                        </div>
                        {/* DROPDOWN LOẠI ĐẶT - GÓC PHẢI */}
                        <div
                            ref={typeMenuRef}
                            className="relative z-50 w-[150px] shrink-0 pb-1"
                        >
                            {/* NÚT CHÍNH */}
                            <button
                                type="button"
                                onClick={() => setTypeMenuOpen((prev) => !prev)}
                                aria-expanded={typeMenuOpen}
                                aria-label="Lọc theo loại đặt dịch vụ"
                                className="
                                    flex h-[36px] w-full items-center
                                    gap-2 rounded-[10px]
                                    bg-[#2F416D] px-3
                                    text-white
                                    shadow-[0_3px_8px_rgba(47,65,109,0.12)]
                                    transition-colors duration-200
                                    hover:bg-[#3C5182]
                                "
                            >
                                <SlidersHorizontal size={15} strokeWidth={1.9} />

                                <span className="flex-1 text-left text-[12px] font-semibold">
                                    {activeType === "ALL"
                                        ? "Tất cả"
                                        : activeType === "INSTANT"
                                            ? "Đặt ngay"
                                            : "Đặt lịch hẹn"}
                                </span>

                                <ChevronDown
                                    size={16}
                                    strokeWidth={2}
                                    className={`transition-transform duration-200 ${typeMenuOpen ? "rotate-180" : ""
                                        }`}
                                />
                            </button>

                            {/* MENU XỔ XUỐNG */}
                            {typeMenuOpen && (
                                <div
                                    className="
                                        absolute right-0 top-full z-50 mt-1.5
                                        w-full rounded-[15px]
                                        border border-[#D9DADD]
                                        bg-[#F5F5F5]
                                        p-[5px]
                                        shadow-[0_5px_16px_rgba(0,0,0,0.04)]
                                    "
                                >
                                    {[
                                        {
                                            value: "ALL",
                                            label: "Tất cả",
                                            Icon: Layers3,
                                        },
                                        {
                                            value: "INSTANT",
                                            label: "Đặt ngay",
                                            Icon: Zap,
                                        },
                                        {
                                            value: "SCHEDULED",
                                            label: "Đặt lịch hẹn",
                                            Icon: CalendarDays,
                                        },
                                    ].map(({ value, label, Icon }) => {
                                        const isActive = activeType === value;

                                        return (
                                            <button
                                                key={value}
                                                type="button"
                                                onClick={() => {
                                                    setActiveType(value);
                                                    setSelectedBooking(null);
                                                    setTypeMenuOpen(false);
                                                }}
                                                className={`
                                                    flex h-[45px] w-full
                                                    items-center gap-3
                                                    rounded-[11px] px-3
                                                    text-left transition-colors
                                                    duration-150
                                                    ${isActive
                                                        ? "bg-[#E0E2E7] text-[#252525]"
                                                        : "text-[#666666] hover:bg-[#E9EAED]"
                                                    }
                                                `}
                                            >
                                                <Icon
                                                    size={17}
                                                    strokeWidth={1.9}
                                                    className="shrink-0"
                                                />

                                                <span
                                                    className={`flex-1 text-[13px] ${isActive
                                                        ? "font-semibold"
                                                        : "font-normal"
                                                        }`}
                                                >
                                                    {label}
                                                </span>

                                                {isActive && (
                                                    <Check
                                                        size={16}
                                                        strokeWidth={1.9}
                                                        className="shrink-0 text-[#2F416D]"
                                                    />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </div>

            {activeTab === "reviews" ? (
                <main className="
                        mx-auto flex flex-col
                        w-full max-w-[1300px]
                        min-h-0 flex-1
                        gap-1.5 overflow-hidden
                        px-3 py-1.5 sm:px-4
                    ">
                    <div className="flex h-10 w-full shrink-0 items-center gap-1 rounded-xl border border-[#DCE5F1] bg-white p-1">
                        {[
                            { id: "unrated", label: "Chưa đánh giá" },
                            { id: "rated", label: "Đã đánh giá" },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setReviewTab(tab.id)}
                                className={`
                                    flex h-full flex-1
                                    items-center justify-center
                                    rounded-lg px-3
                                    text-[12px] font-semibold
                                    transition-colors duration-200
                                    ${reviewTab === tab.id
                                        ? "bg-[#2F416D] text-white"
                                        : "text-[#718198] hover:bg-[#F3F6FA]"
                                    }
                                `}
                            >
                                {tab.label} ({reviewCounts[tab.id] || 0})
                            </button>
                        ))}
                    </div>
                    <div
                        className="booking-history-scroll min-h-0 min-w-0 w-full flex-1 space-y-1.5 overflow-y-auto overflow-x-hidden pb-1 pr-1"
                        onScroll={(event) => handleListScroll(event, reviewBookings.length)}
                    >
                        {!loading && conflictingReviewCount > 0 && (

                            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">

                                <AlertCircle
                                    size={15}
                                    className="mt-0.5 shrink-0 text-amber-600"
                                />

                                <div className="min-w-0 flex-1">

                                    <p className="text-[11px] font-semibold text-amber-700">

                                        Có {conflictingReviewCount} đơn có dữ liệu đánh giá không nhất quán.

                                    </p>

                                    <p className="mt-0.5 text-[10px] leading-4 text-amber-700">

                                        Các đơn này tạm thời không được phân loại đánh giá. Vui lòng liên hệ hỗ trợ.

                                    </p>

                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setReviewLookupVersion(
                                            (previous) => previous + 1
                                        )
                                    }
                                    className="shrink-0 text-[10px] font-bold text-[#2F416D] hover:underline"
                                >
                                    Tải lại
                                </button>

                            </div>

                        )}
                        {!loading && pendingReviewLookups > 0 && (
                            <div className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-[11px] text-[#718198]">
                                <span>Đang kiểm tra đánh giá / có đơn chưa tải được ({pendingReviewLookups})</span>
                                <button
                                    type="button"
                                    onClick={() => setReviewLookupVersion((v) => v + 1)}
                                    className="shrink-0 font-semibold text-[#2F416D] underline"
                                >Tải lại</button>
                            </div>
                        )}
                        {loading ? <BookingCardSkeleton /> : error ? (
                            <div className="rounded-xl bg-white p-5 text-center text-[12px]">{error} <button type="button" onClick={loadBookings} className="font-bold underline">Thử lại</button></div>
                        ) : reviewBookings.length === 0 ? (
                            <div className="rounded-xl border border-[#DCE5F1] bg-white px-4 py-12 text-center text-[12px] text-[#76879B]">
                                {pendingReviewLookups ? "Chưa có kết quả xác minh đánh giá đầy đủ. Có thể thử tải lại." : "Không có đơn dịch vụ phù hợp."}
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 items-start content-start gap-1.5 lg:grid-cols-2">
                                {visibleReviewBookings.map((booking) => (
                                    <ReviewBookingCard
                                        key={booking.bookingId}
                                        booking={booking}

                                        review={
                                            getReviewInfo(
                                                booking,
                                                reviewResults,
                                                reviewNow
                                            )
                                        }

                                        onReview={handleOpenReviewModal}

                                        submitting={submittingReview}

                                        onRetry={() =>
                                            setReviewLookupVersion((v) => v + 1)
                                        }
                                    />
                                ))}
                            </div>
                        )}
                        {!loading && !error && renderLimit < reviewBookings.length && (
                            <HistoryLoadMore onClick={increaseRenderLimit} />
                        )}
                    </div>
                </main>
            ) : (
                <main className="
                    mx-auto grid
                    w-full max-w-[1300px]
                    min-h-0 flex-1
                    grid-cols-1
                    grid-rows-[minmax(0,1fr)]
                    items-stretch gap-2
                    overflow-hidden
                    px-3 py-1.5 sm:px-4
                    lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]
                ">
                    <div
                        className="booking-history-scroll h-full min-h-0 min-w-0 space-y-1.5 overflow-y-auto overflow-x-hidden pb-1 pr-1.5"
                        onScroll={(event) => handleListScroll(event, filteredBookings.length)}
                    >
                        {loading ? (
                            <div role="status" aria-label="Đang tải danh sách đơn dịch vụ" className="space-y-2">
                                {[0, 1, 2, 3].map((item) => (
                                    <BookingCardSkeleton key={item} />
                                ))}
                                <span className="sr-only">Đang tải danh sách đơn dịch vụ...</span>
                            </div>
                        ) : error ? (
                            <div className="rounded-xl bg-white p-6 text-center text-[12px]">
                                <AlertCircle size={22} className="mx-auto mb-2" />{error}
                                <button
                                    type="button"
                                    onClick={loadBookings}
                                    className="mx-auto mt-3 block rounded-lg bg-[#2F416D] px-4 py-2 text-white"
                                >Thử lại</button>
                            </div>
                        ) : filteredBookings.length === 0 ? (
                            <div className="rounded-2xl border border-[#DCE4EC] bg-white px-4 py-14 text-center text-[12px] text-[#76879B]">Không có đơn dịch vụ phù hợp.</div>
                        ) : visibleBookings.map((booking) => {
                            const status = normalizeStatus(booking.status);

                            const selected =
                                activeBooking?.bookingId === booking.bookingId;

                            const showCancel = canCancelBooking(booking);

                            const showPayment = canOpenPaymentQr(booking);

                            const showComplaint =
                                status === "completed" &&
                                canComplain(booking, reviewNow);

                            const showReview =
                                status === "completed" &&
                                getReviewInfo(
                                    booking,
                                    reviewResults,
                                    reviewNow
                                ).canReview;

                            const showRebook = [
                                "completed",
                                "cancelled",
                                "boom",
                            ].includes(status);

                            const showConfirm =
                                status === "waiting_confirmation";

                            const hasActions =
                                showCancel ||
                                showPayment ||
                                showComplaint ||
                                showReview ||
                                showRebook ||
                                showConfirm;
                            return (
                                <div
                                    key={booking.bookingId}
                                    className={`min-w-0 overflow-hidden rounded-[17px] border bg-white transition ${selected ? "border-[#2F416D] shadow-[0_0_0_1px_#2F416D]" : "border-[#DCE5F1] shadow-[0_4px_18px_rgba(47,65,109,0.045)] hover:border-[#A8B9D1]"}`}
                                >
                                    <BookingCardContent
                                        booking={booking}
                                        onOpenBooking={setSelectedBooking}
                                        onOpenProvider={handleOpenProvider}
                                        showStatus={activeTab === "all"}
                                        refundDetail={
                                            refundResults[String(booking.bookingId)]?.data
                                        }
                                    />
                                    {/* =============================================
                                        NÚT THAO TÁC ĐƠN DỊCH VỤ
                                        Luôn hiển thị khi đủ điều kiện
                                    ============================================= */}

                                    {hasActions && (
                                        <div
                                            className="
                                                flex flex-wrap items-center
                                                justify-end gap-1.5
                                                border-t border-[#EDF0F4]
                                                bg-[#FAFBFD]
                                                px-3.5 py-1.5
                                            "
                                            onClick={(event) => event.stopPropagation()}
                                        >

                                            {/* THỜI GIAN THANH TOÁN CÒN LẠI */}

                                            {showPayment && (
                                                <PaymentCountdown
                                                    bookingId={booking.bookingId}
                                                    onExpired={() =>
                                                        requestBookings({
                                                            silent: true,
                                                        })
                                                    }
                                                />
                                            )}

                                            {/* HỦY ĐƠN */}

                                            {showCancel && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleCancelBooking(booking.bookingId)
                                                    }
                                                    className={ACTION_BUTTON_DANGER}
                                                >
                                                    <X
                                                        size={14}
                                                        strokeWidth={2}
                                                    />
                                                    Hủy đơn
                                                </button>
                                            )}

                                            {/* THANH TOÁN NGAY */}

                                            {showPayment && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        openPaymentModal(booking.bookingId)
                                                    }
                                                    className={ACTION_BUTTON_PRIMARY}
                                                >
                                                    <CreditCard
                                                        size={14}
                                                        strokeWidth={1.8}
                                                    />
                                                    Thanh toán ngay
                                                </button>
                                            )}

                                            {/* XÁC NHẬN HOÀN THÀNH */}

                                            {showConfirm && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        handleConfirmCompletion(
                                                            booking.bookingId
                                                        )
                                                    }
                                                    className={ACTION_BUTTON_PRIMARY}
                                                >
                                                    <CheckCircle2
                                                        size={14}
                                                        strokeWidth={1.8}
                                                    />
                                                    Xác nhận hoàn thành
                                                </button>
                                            )}

                                            {/* KHIẾU NẠI */}

                                            {showComplaint && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (!canComplain(booking)) return;

                                                        setSelectedComplaintBooking(booking);
                                                        setShowComplaintModal(true);
                                                    }}
                                                    className={ACTION_BUTTON_DANGER}
                                                >
                                                    <AlertCircle
                                                        size={14}
                                                        strokeWidth={1.8}
                                                    />
                                                    Khiếu nại
                                                </button>
                                            )}

                                            {/* ĐÁNH GIÁ */}

                                            {showReview && (
                                                <button
                                                    type="button"
                                                    disabled={submittingReview}
                                                    onClick={() =>
                                                        handleOpenReviewModal(booking, 5)
                                                    }
                                                    className={ACTION_BUTTON_OUTLINE}
                                                >
                                                    <FileText
                                                        size={14}
                                                        strokeWidth={1.8}
                                                    />

                                                    Viết đánh giá
                                                </button>
                                            )}

                                            {/* ĐẶT LẠI DỊCH VỤ */}

                                            {showRebook && (
                                                <button
                                                    type="button"
                                                    disabled={rebookingId !== null}
                                                    onClick={() => handleRebook(booking)}
                                                    className={ACTION_BUTTON_PRIMARY}
                                                >
                                                    <RefreshCw
                                                        size={14}
                                                        strokeWidth={1.8}
                                                        className={
                                                            rebookingId === booking.bookingId
                                                                ? "animate-spin"
                                                                : ""
                                                        }
                                                    />

                                                    {rebookingId === booking.bookingId
                                                        ? "Đang tải..."
                                                        : "Đặt lại"}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                        {!loading && !error && renderLimit < filteredBookings.length && (
                            <HistoryLoadMore onClick={increaseRenderLimit} />
                        )}
                    </div>
                    <div className={`fixed inset-0 z-[70] flex items-end bg-black/35 lg:static lg:z-auto lg:block lg:h-full lg:min-h-0 lg:min-w-0 lg:overflow-hidden lg:bg-transparent ${activeBooking ? "" : "pointer-events-none opacity-0 lg:pointer-events-auto lg:opacity-100"}`}>
                        <div className="absolute inset-0 lg:hidden" onClick={() => setSelectedBooking(null)} />
                        {loading ? (
                            <BookingDetailSkeleton />
                        ) : activeBooking ? (
                            <BookingDetail
                                booking={activeBooking}

                                refundResult={
                                    refundResults[
                                    String(activeBooking.bookingId)
                                    ]
                                }

                                onRetryRefund={() =>
                                    setRefundLookupVersion(
                                        (previous) => previous + 1
                                    )
                                }

                                onViewRefund={() =>
                                    navigate(
                                        "/user/profile?section=refund"
                                    )
                                }

                                onViewComplaint={(complaintId) => {
                                    setSelectedComplaintId(complaintId);
                                    setShowComplaintDetailModal(true);
                                }}

                                onClose={() =>
                                    setSelectedBooking(null)
                                }

                                onViewDetail={() =>
                                    navigate(
                                        `/user/booking-detail/${activeBooking.bookingId}`
                                    )
                                }
                            />
                        ) : (
                            <div className="hidden h-full min-h-0 items-center justify-center rounded-[17px] border border-[#DCE5F1] bg-white text-center shadow-[0_4px_18px_rgba(47,65,109,0.045)] lg:flex">
                                <div><FileText size={26} className="mx-auto mb-3 text-[#94A2B2]" /><h3 className="text-[13px] font-semibold">Xem chi tiết đơn</h3><p className="mt-1 text-[11px] text-[#8693A5]">Chọn một đơn ở danh sách bên trái</p></div>
                            </div>
                        )}
                    </div>
                </main>
            )}
            <style>{`
                @keyframes booking-history-shimmer {
                    0% { background-position: 200% 0; }
                    100% { background-position: -200% 0; }
                }
                .booking-history-shimmer {
                    background-image: linear-gradient(
                        100deg,
                        #E9EEF5 20%,
                        #F8FAFD 45%,
                        #E9EEF5 70%
                    );
                    background-size: 200% 100%;
                    animation: booking-history-shimmer 1.6s linear infinite;
                }
                @media (prefers-reduced-motion: reduce) {
                    .booking-history-shimmer { animation: none; }
                }
            `}</style>
            {showComplaintModal && (
                <ComplaintModal
                    booking={selectedComplaintBooking}
                    onSuccess={loadBookings}
                    onClose={() => {
                        setShowComplaintModal(false);
                        setSelectedComplaintBooking(null);
                    }}
                />
            )}

            {showComplaintDetailModal && (
                <ComplaintDetailModal
                    complaintId={selectedComplaintId}
                    onClose={() => {
                        setShowComplaintDetailModal(false);
                        setSelectedComplaintId(null);
                    }}
                />
            )}

            {reviewModalBooking && (
                <ReviewModal
                    key={reviewModalBooking.bookingId}
                    booking={reviewModalBooking}
                    initialRating={reviewInitialRating}
                    submitting={submittingReview}
                    error={reviewSubmitError}
                    onClose={() => {
                        setReviewModalBooking(null);
                        setReviewSubmitError("");
                    }}
                    onSubmit={handleSubmitReview}
                    reviewInfo={
                        getReviewInfo(
                            reviewModalBooking,
                            reviewResults,
                            reviewNow
                        )
                    }
                />
            )}
            <PaymentQrModal
                open={paymentModalOpen}
                bookingId={paymentBookingId}
                onPaid={async () => {
                    await loadBookings();
                }}
                onClose={() => {
                    setPaymentModalOpen(false);
                    setPaymentBookingId(null);
                }}
            />

        </div>
    );
}

// =========================================================
// DÒNG THÔNG TIN CHI TIẾT ĐƠN
// =========================================================

function DetailInfoRow({
    icon: Icon,
    label,
    value,
    valueClass = "text-[#2F416D]",
    last = false,
}) {
    return (
        <div className={`
            flex min-w-0 items-start
            justify-between gap-3 py-2.5
            text-[11px]
            ${last
                ? ""
                : "border-b border-[#E8EDF2]"
            }
        `}>
            <span className="
                flex shrink-0 items-center gap-2
                text-[#718198]
            ">
                {Icon && (
                    <Icon
                        size={15}
                        strokeWidth={1.8}
                    />
                )}

                {label}
            </span>

            <span className={`
                min-w-0 max-w-[68%]
                break-words text-right font-medium
                ${valueClass}
            `}>
                {value ?? "—"}
            </span>
        </div>
    );
}

// =========================================================
// THÔNG TIN HOÀN TIỀN
// =========================================================

function BookingRefundSummary({
    booking,
    refundResult,
    onRetry,
    onViewRefund,
}) {
    const refund = refundResult?.data;

    const refundDisplay = getRefundDisplay(
        booking,
        refund
    );

    const shouldCheck = shouldCheckRefund(booking);

    const isLoading =
        shouldCheck && !refundResult;

    const hasError =
        refundResult?.state === "error";

    // Không phát sinh hoàn tiền.
    if (
        !refundDisplay &&
        !isLoading &&
        !hasError
    ) {
        return null;
    }

    const refundStatus = String(
        refund?.status || ""
    ).toUpperCase();

    const completed =
        refundStatus === "COMPLETED" ||
        (
            !refundStatus &&
            String(
                booking.paymentStatus || ""
            ).toUpperCase() === "REFUNDED"
        );

    return (
        <section className="
            mt-3 overflow-hidden
            rounded-xl border border-[#DCE5F1]
            bg-white
        ">
            {/* HEADER */}

            <div className="
                flex items-center justify-between
                gap-2 border-b border-[#E8EDF2]
                bg-[#F6F8FB] px-3 py-2.5
            ">
                <div className="
                    flex items-center gap-1.5
                    text-[#2F416D]
                ">
                    <WalletCards
                        size={16}
                        strokeWidth={1.8}
                    />

                    <h3 className="
                        text-[12px] font-semibold
                    ">
                        Thông tin hoàn tiền
                    </h3>
                </div>

                {refundDisplay && (
                    <span className={`
                        text-right text-[10px]
                        font-semibold
                        ${refundDisplay.color}
                    `}>
                        {refundDisplay.label}
                    </span>
                )}
            </div>

            {/* NỘI DUNG */}

            <div className="px-3 py-1.5">

                {isLoading && (
                    <div className="
                        flex items-center gap-2
                        py-2.5 text-[11px]
                        text-[#718198]
                    ">
                        <RefreshCw
                            size={13}
                            className="animate-spin"
                        />

                        Đang kiểm tra hoàn tiền...
                    </div>
                )}

                {hasError && (
                    <div className="
                        flex items-center
                        justify-between gap-2 py-2
                    ">
                        <span className="
                            flex items-center gap-1
                            text-[10px] text-amber-700
                        ">
                            <AlertCircle size={13} />

                            Chưa tải được chi tiết hoàn tiền
                        </span>

                        <button
                            type="button"
                            onClick={onRetry}
                            className="
                                shrink-0 text-[10px]
                                font-semibold
                                text-[#2F416D]
                                hover:underline
                            "
                        >
                            Thử lại
                        </button>
                    </div>
                )}

                {/* MÃ HOÀN TIỀN */}

                {refund?.refundCode && (
                    <DetailInfoRow
                        label="Mã hoàn tiền"
                        value={refund.refundCode}
                    />
                )}

                {/* MÃ GIAO DỊCH SEPAY */}

                {refund?.sepayRefundId && (
                    <DetailInfoRow
                        label="Mã hoàn tiền SePay"
                        value={refund.sepayRefundId}
                    />
                )}

                {/* THỜI GIAN */}

                {refund?.createdAt && (
                    <DetailInfoRow
                        label="Thời gian yêu cầu"
                        value={
                            formatPaymentDateTime(refund.createdAt)
                        }
                    />
                )}

                {refund?.completedAt && completed && (
                    <DetailInfoRow
                        label="Thời gian hoàn tiền"
                        value={
                            formatPaymentDateTime(refund.completedAt)
                        }
                    />
                )}

                {/* SỐ TIỀN */}

                {refund?.amount != null && (
                    <div className="
                        flex items-center
                        justify-between gap-2 py-3
                    ">
                        <span className="
                            text-[11px]
                            font-medium text-[#718198]
                        ">
                            {completed
                                ? "Số tiền đã hoàn"
                                : "Số tiền hoàn"}
                        </span>

                        <strong className={`
                            text-[14px] font-bold
                            tabular-nums
                            ${completed
                                ? "text-emerald-600"
                                : "text-[#2F416D]"
                            }
                        `}>
                            {formatVND(refund.amount)}
                        </strong>
                    </div>
                )}

                {/* THÔNG BÁO BỔ SUNG */}

                {refundStatus === "WAITING_BANK_INFO" && (
                    <div className="
                        mb-2 flex items-start gap-1.5
                        rounded-lg bg-amber-50
                        px-2.5 py-2
                        text-[10px] leading-4
                        text-amber-700
                    ">
                        <AlertCircle
                            size={14}
                            className="shrink-0"
                        />

                        <span>
                            Vui lòng cập nhật thông tin
                            nhận tiền để hệ thống tiếp tục
                            xử lý khoản hoàn tiền.
                        </span>
                    </div>
                )}

                {refundStatus === "PROCESSING" && (
                    <p className="
                        pb-2 text-[10px] leading-4
                        text-[#718198]
                    ">
                        Khoản hoàn tiền đang được xử lý.
                    </p>
                )}
            </div>

            {/* ĐIỀU HƯỚNG */}

            {refundDisplay && (
                <div className="
                    flex justify-end
                    border-t border-[#E8EDF2]
                    px-3 py-2
                ">
                    <button
                        type="button"
                        onClick={onViewRefund}
                        className="
                            inline-flex items-center gap-1
                            text-[10px] font-semibold
                            text-[#2F416D]
                            transition-colors
                            hover:text-blue-600
                        "
                    >
                        {refundStatus === "WAITING_BANK_INFO"
                            ? "Cập nhật thông tin nhận tiền"
                            : "Xem lịch sử hoàn tiền"}

                        <ChevronRight size={13} />
                    </button>
                </div>
            )}
        </section>
    );
}

// =========================================================
// BOOKING DETAIL - PANEL CHI TIẾT BÊN PHẢI
// =========================================================

function BookingDetail({
    booking,
    onClose,
    onViewDetail,
    refundResult,
    onRetryRefund,
    onViewRefund,
    onViewComplaint,
}) {
    const { date, time } = formatScheduledTime(
        booking.scheduledTime,
        booking.bookingType
    );

    const status = normalizeStatus(
        booking.status
    );

    const statusCfg = getStatusConfig(
        status,
        booking.status
    );

    const paymentCfg = getPaymentStatusConfig(
        booking.paymentStatus
    );

    const priceInfo = getBookingPriceInfo(
        booking
    );

    const isScheduled =
        String(
            booking.bookingType || "INSTANT"
        ).toUpperCase() === "SCHEDULED";

    const proofImages =
        booking.proofImageUrls?.length
            ? booking.proofImageUrls
            : booking.completionImageUrl
                ? [booking.completionImageUrl]
                : [];

    const hasComplaint =
        Boolean(booking.hasComplaint) ||
        booking.complaintId != null;

    const paymentMethodLabels = {
        SEPAY: "SePay",
        CASH: "Tiền mặt",
    };

    const paymentMethod =
        paymentMethodLabels[
        String(
            booking.paymentMethod || ""
        ).toUpperCase()
        ] || booking.paymentMethod;

    return (
        <div className="
            relative z-10 flex
            max-h-[90dvh] w-full
            min-h-0 flex-col
            overflow-hidden
            rounded-t-2xl
            border border-[#DCE5F1]
            bg-white shadow-xl
            lg:h-full lg:max-h-none
            lg:rounded-[17px]
            lg:shadow-[0_4px_18px_rgba(47,65,109,0.045)]
        ">

            {/* =========================================
                HEADER
            ========================================= */}

            <div className="
                flex shrink-0 items-center
                justify-between gap-2
                border-b border-[#EDF0F4]
                px-3.5 py-3.5
            ">
                <h2 className="
                    text-[15px] font-bold
                    text-[#2F416D]
                ">
                    Chi tiết đơn #{booking.bookingId}
                </h2>

                <div className="
                    flex items-center gap-2
                ">
                    {/* TRẠNG THÁI ĐƠN */}

                    <span className={`
                        inline-flex shrink-0
                        items-center gap-1.5
                        text-[11px] font-semibold
                        ${["cancelled", "boom"]
                            .includes(status)
                            ? "text-rose-600"
                            : status === "completed"
                                ? "text-emerald-600"
                                : [
                                    "pending",
                                    "pending_payment",
                                ].includes(status)
                                    ? "text-amber-600"
                                    : "text-blue-600"
                        }
                    `}>
                        <span className={`
                            h-1.5 w-1.5 rounded-full
                            ${statusCfg.dotBg}
                        `} />

                        {statusCfg.label}
                    </span>

                    {/* ĐÓNG PANEL TRÊN MOBILE */}

                    <button
                        type="button"
                        aria-label="Đóng chi tiết đơn"
                        onClick={onClose}
                        className="
                            rounded-lg p-1
                            text-[#8392A4]
                            hover:bg-[#F1F5F9]
                            lg:hidden
                        "
                    >
                        <X size={18} />
                    </button>
                </div>
            </div>

            {/* =========================================
                NỘI DUNG CÓ THỂ CUỘN
            ========================================= */}

            <div className="
                booking-history-scroll
                min-h-0 flex-1
                overflow-y-auto overflow-x-hidden
                px-3.5 py-3
                scrollbar-thin
            ">

                {/* =====================================
                    THÔNG TIN DỊCH VỤ
                ===================================== */}

                <div className="
                    flex min-w-0 items-center
                    gap-2.5 rounded-xl
                    border border-[#E8EDF2]
                    bg-[#F6F8FB] p-2.5
                ">
                    <div className="
                        flex h-[64px] w-[64px]
                        shrink-0 items-center
                        justify-center
                        overflow-hidden rounded-lg
                        border border-[#E0E7F0]
                        bg-[#EAF0F7]
                    ">
                        {booking.serviceImage ? (
                            <img
                                src={resolveApiUrl(
                                    booking.serviceImage
                                )}
                                alt={
                                    booking.serviceName ||
                                    "Dịch vụ"
                                }
                                className="
                                    h-full w-full object-cover
                                "
                            />
                        ) : (
                            <FileText
                                size={23}
                                className="text-[#94A3B8]"
                            />
                        )}
                    </div>

                    <div className="
                        min-w-0 flex-1
                        space-y-0.5
                    ">
                        <h3 className="
                            truncate text-[13px]
                            font-bold text-[#2F416D]
                        ">
                            {booking.serviceName ||
                                "Dịch vụ"}
                        </h3>

                        <div className="
                            flex min-w-0 items-center gap-1
                        ">
                            {(booking.providerAvatar ||
                                booking.providerAvatarUrl) && (
                                    <img
                                        src={resolveApiUrl(
                                            booking.providerAvatar ||
                                            booking.providerAvatarUrl
                                        )}
                                        alt="Nhà cung cấp"
                                        className="
                                        h-4 w-4 shrink-0
                                        rounded-full object-cover
                                    "
                                    />
                                )}

                            <span className="
                                truncate text-[11px]
                                text-[#718198]
                            ">
                                {booking.providerName ||
                                    "Nhà cung cấp"}
                            </span>
                        </div>

                        {booking.packageName && (
                            <p className="
                                truncate text-[11px]
                                text-[#64748B]
                            ">
                                {booking.packageName}
                            </p>
                        )}
                    </div>
                </div>

                {/* =====================================
                    THÔNG TIN ĐẶT DỊCH VỤ
                ===================================== */}

                <div className="mt-2">

                    <DetailInfoRow
                        icon={isScheduled
                            ? CalendarDays
                            : Zap
                        }
                        label="Loại đặt"
                        value={isScheduled
                            ? "Đặt lịch hẹn"
                            : "Đặt ngay"
                        }
                        valueClass={
                            isScheduled
                                ? "text-[#0F766E]"
                                : "text-blue-600"
                        }
                    />

                    {booking.createdAt && (
                        <DetailInfoRow
                            icon={Clock3}
                            label="Thời gian đặt"
                            value={
                                formatBookingDateTime(
                                    booking.createdAt
                                )
                            }
                        />
                    )}

                    {isScheduled && (
                        <DetailInfoRow
                            icon={CalendarDays}
                            label="Lịch hẹn"
                            value={`${time} · ${date}`}
                        />
                    )}

                    {booking.serviceAddress && (
                        <DetailInfoRow
                            icon={MapPin}
                            label="Địa điểm"
                            value={
                                booking.serviceAddress
                            }
                        />
                    )}

                    <DetailInfoRow
                        icon={CreditCard}
                        label="Thanh toán"
                        value={
                            <>
                                {paymentCfg?.label ||
                                    booking.paymentStatus ||
                                    "Chưa cập nhật"}

                                {paymentMethod
                                    ? ` · ${paymentMethod}`
                                    : ""}
                            </>
                        }
                    />

                    {/* =================================
                        CHI TIẾT GIÁ
                    ================================= */}

                    {priceInfo.hasDiscount && (
                        <>
                            <DetailInfoRow
                                label="Giá gốc"
                                value={
                                    formatVND(
                                        priceInfo.originalPrice
                                    )
                                }
                            />

                            <DetailInfoRow
                                label="Ưu đãi"
                                value={`-${formatVND(
                                    priceInfo.discountAmount
                                )}`}
                                valueClass="text-emerald-600"
                            />
                        </>
                    )}

                    {priceInfo.extraFee > 0 && (
                        <DetailInfoRow
                            label="Phụ phí"
                            value={
                                formatVND(
                                    priceInfo.extraFee
                                )
                            }
                        />
                    )}

                    {/* TỔNG TIỀN */}

                    <div className="
                        flex items-center
                        justify-between gap-3
                        py-3
                    ">
                        <span className="
                            text-[12px] font-medium
                            text-[#718198]
                        ">
                            Tổng tiền đơn
                        </span>

                        <strong className="
                            text-[14px] font-bold
                            tabular-nums
                            text-[#2F416D]
                        ">
                            {formatVND(
                                priceInfo.totalPrice
                            )}
                        </strong>
                    </div>
                </div>

                {/* =====================================
                    LÝ DO HỦY
                ===================================== */}

                {status === "cancelled" &&
                    booking.cancelReason && (
                        <div className="
                        mt-1 rounded-xl
                        border border-[#E6EAF0]
                        bg-[#F8FAFC] p-3
                    ">
                            <div className="
                            flex items-center gap-1.5
                            text-[11px] font-semibold
                            text-[#2F416D]
                        ">
                                <AlertCircle
                                    size={14}
                                    className="text-[#718198]"
                                />

                                Lý do hủy đơn
                            </div>

                            <p className="
                            mt-1 whitespace-pre-wrap
                            break-words text-[11px]
                            leading-[18px]
                            text-[#64748B]
                        ">
                                {booking.cancelReason}
                            </p>
                        </div>
                    )}

                {/* =====================================
                    THÔNG TIN HOÀN TIỀN
                ===================================== */}

                <BookingRefundSummary
                    booking={booking}
                    refundResult={refundResult}
                    onRetry={onRetryRefund}
                    onViewRefund={onViewRefund}
                />

                {/* =====================================
                    KHÁCH KHÔNG TIẾP NHẬN
                ===================================== */}

                {status === "boom" && (
                    <div className="
                        mt-3 rounded-xl
                        border border-[#E6EAF0]
                        bg-[#F8F9FB] p-3
                        text-[11px] leading-[18px]
                        text-[#64748B]
                    ">
                        Đơn đã kết thúc vì khách không
                        tiếp nhận dịch vụ.

                        {booking.noShowResult
                            ? ` Kết quả: ${booking.noShowResult}.`
                            : ""}
                    </div>
                )}

                {/* =====================================
                    ẢNH NGHIỆM THU
                ===================================== */}

                {proofImages.length > 0 && (
                    <section className="
                        mt-3 overflow-hidden rounded-xl
                        border border-[#DCE5F1]
                    ">
                        <div className="
                            flex items-center
                            justify-between gap-2
                            border-b border-[#E8EDF2]
                            bg-[#F6F8FB] px-3 py-2.5
                        ">
                            <div className="
                                flex items-center gap-1.5
                                text-[#2F416D]
                            ">
                                <Images size={15} />

                                <h3 className="
                                    text-[12px] font-semibold
                                ">
                                    Ảnh nghiệm thu
                                </h3>
                            </div>

                            <span className="
                                text-[10px] text-[#718198]
                            ">
                                {proofImages.length} ảnh
                            </span>
                        </div>

                        <div className="
                            flex flex-wrap gap-1.5 p-2.5
                        ">
                            {proofImages.map(
                                (img, index) => (
                                    <img
                                        key={`${img}-${index}`}
                                        src={resolveApiUrl(img)}
                                        alt={`Ảnh nghiệm thu ${index + 1}`}
                                        loading="lazy"
                                        className="
                                            h-[54px] w-[54px]
                                            shrink-0 rounded-lg
                                            border border-[#E6EAF0]
                                            object-cover
                                        "
                                    />
                                )
                            )}
                        </div>
                    </section>
                )}

                {/* =====================================
                    THÔNG TIN KHIẾU NẠI
                ===================================== */}

                {hasComplaint && (
                    <section className="
                        mt-3 overflow-hidden rounded-xl
                        border border-[#DCE5F1]
                    ">
                        <div className="
                            flex items-center
                            justify-between gap-2
                            border-b border-[#E8EDF2]
                            bg-[#F6F8FB] px-3 py-2.5
                        ">
                            <div className="
                                flex items-center gap-1.5
                                text-[#2F416D]
                            ">
                                <AlertCircle size={15} />

                                <h3 className="
                                    text-[12px] font-semibold
                                ">
                                    Thông tin khiếu nại
                                </h3>
                            </div>

                            <span className="
                                text-[10px] font-medium
                                text-[#718198]
                            ">
                                Đã gửi khiếu nại
                            </span>
                        </div>

                        <div className="px-3 py-1.5">

                            {booking.complaintId != null && (
                                <DetailInfoRow
                                    label="Mã khiếu nại"
                                    value={`#${booking.complaintId}`}
                                    last
                                />
                            )}

                            <div className="
                                flex justify-end py-2
                            ">
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (
                                            booking.complaintId != null
                                        ) {
                                            onViewComplaint(
                                                booking.complaintId
                                            );
                                        } else {
                                            onViewDetail();
                                        }
                                    }}
                                    className="
                                        inline-flex items-center
                                        gap-1 text-[10px]
                                        font-semibold
                                        text-[#2F416D]
                                        hover:text-blue-600
                                    "
                                >
                                    Xem khiếu nại

                                    <ChevronRight size={13} />
                                </button>
                            </div>
                        </div>
                    </section>
                )}

                {/* =====================================
                    GHI CHÚ
                ===================================== */}

                {booking.note && (
                    <div className="
                        mt-3 rounded-xl
                        border border-[#E6EAF0]
                        bg-[#F8F9FB] p-3
                    ">
                        <h3 className="
                            text-[11px] font-semibold
                            text-[#2F416D]
                        ">
                            Ghi chú
                        </h3>

                        <p className="
                            mt-1 whitespace-pre-wrap
                            break-words text-[11px]
                            leading-[18px]
                            text-[#64748B]
                        ">
                            {booking.note}
                        </p>
                    </div>
                )}
            </div>

            {/* =========================================
                FOOTER CỐ ĐỊNH
            ========================================= */}

            <div className="
                shrink-0 border-t border-[#EDF0F4]
                bg-white p-3.5
            ">
                <button
                    type="button"
                    onClick={onViewDetail}
                    className="
                        flex h-10 w-full
                        items-center justify-center
                        gap-2 rounded-xl
                        bg-[#2F416D] px-3
                        text-[12px] font-semibold
                        text-white
                        transition-colors duration-150
                        hover:bg-[#25365C]
                        active:scale-[0.99]
                    "
                >
                    <FileText
                        size={16}
                        strokeWidth={1.8}
                    />

                    Xem chi tiết đơn

                    <ChevronRight size={16} />
                </button>
            </div>
        </div>
    );
}
