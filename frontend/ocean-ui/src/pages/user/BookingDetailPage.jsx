import { parsePaymentTimestamp } from "../../utils/paymentTime";

import {
    DISPLAY_TIME_ZONE,
    formatApiDateTime,
    formatBookingScheduledTime,
    parseApiDateTime,
    parseBookingScheduledTime,
} from "../../utils/dateTime";

import {
    AlertTriangle,
    ArrowLeft,
    BriefcaseBusiness,
    CalendarDays,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    ClipboardCheck,
    Clock,
    Copy,
    CreditCard,
    FileText,
    Headset,
    ImageOff,
    MapPin,
    MapPinned,
    MessageCircle,
    Phone,
    ShieldCheck,
    Star,
    Tag,
    UserRound,
    X,
    ZoomIn,
} from "lucide-react";

import {
    memo,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { createPortal } from "react-dom";
import {
    useLocation,
    useNavigate,
    useParams,
    useSearchParams,
} from "react-router-dom";

import {
    MapContainer,
    Marker,
    TileLayer,
} from "react-leaflet";

import "leaflet/dist/leaflet.css";

import L from "leaflet";
import {
    cancelBooking,
    cancelBookingBecauseProviderLate,
    checkProviderLateCancelEligibility,
    customerCancelDuringWaiting,
    customerConfirmComplete,
    customerConfirmMet,
    getBookingDetail,
    getStaffBookings,
} from "../../api/BookingApi";

import {
    createBookingStaffCustomerRoom,
    createStoreCustomerRoom,
} from "../../api/ChatApi";

import {
    createReview,
    formatReviewRemaining,
    getMyReviewByBookingId,
    getReviewEligibility,
    getReviewRemainingMs,
    getStaffReviews,
} from "../../api/ReviewApi";

import {
    getUserInfoById,
} from "../../api/UserApi";

import BookingCallButton from "../../components/call/BookingCallButton";
import BookingCallHistory from "../../components/call/BookingCallHistory";
import CustomerTrackingMap from "../../components/map/CustomerTrackingMap";
import PaymentQrModal from "../../components/payment/PaymentQrModal";

import ComplaintDetailModal from "../../components/complaint/ComplaintDetailModal";
import ComplaintModal from "../../components/complaint/ComplaintModal";
import { useAuth } from "../../context/AuthContext";
import { resolveApiUrl } from "../../utils/apiUrl";

import { API_BASE_URL } from "../../api/apiClient";
import {
    getCustomerBookingPaymentNotifications,
} from "../../api/CustomerNotificationApi";
// ============================================================
// CONSTANTS
// ============================================================

const CARD_CLASS =
    "min-w-0 overflow-hidden rounded-[17px] border border-[#DCE5F1] bg-white shadow-[0_4px_18px_rgba(47,65,109,0.045)]";

const PROGRESS_STEPS = [
    { key: "PENDING", label: "Chờ xác nhận" },
    { key: "CONFIRMED", label: "Xác nhận" },
    { key: "ON_THE_WAY", label: "Đang đến" },
    { key: "ARRIVED", label: "Đã đến" },
    { key: "IN_PROGRESS", label: "Thực hiện" },
    { key: "COMPLETED", label: "Hoàn tất" },
];

const STATUS_LABELS = {
    PENDING_PAYMENT: "Đơn đang chờ thanh toán",
    PENDING: "Chờ nhà cung cấp xác nhận",
    CONFIRMED: "Đã xác nhận",
    ASSIGNED: "Đã phân công",
    ON_THE_WAY: "Nhân viên đang di chuyển",
    ARRIVAL_CONFIRMING: "Chờ bạn xác nhận",
    ARRIVED: "Nhân viên đã đến nơi",
    START_WORK_CONFIRMING: "Chờ bắt đầu",
    IN_PROGRESS: "Đang thực hiện",
    COMPLETION_CONFIRMING: "Chờ nghiệm thu",
    COMPLETED: "Đã hoàn thành",
    CANCELLED: "Đã hủy",
    REJECTED: "Đã từ chối",
    BOOM: "Không tiếp nhận dịch vụ",
};

const HISTORY_TITLES = {
    BOOKING_CREATED: "Đã gửi yêu cầu đặt dịch vụ",
    BOOKING_CONFIRMED: "Đơn đã được xác nhận",
    BOOKING_ASSIGNED: "Đã phân công người thực hiện",
    BOOKING_ON_THE_WAY: "Nhân viên đang di chuyển",
    BOOKING_ARRIVAL_CONFIRMING: "Nhân viên đã đến nơi",
    CUSTOMER_MET_CONFIRMED: "Khách hàng xác nhận đã gặp",
    STAFF_REPORTED_NOT_MET: "Người thực hiện báo chưa gặp khách",
    BOOKING_ARRIVED: "Đã xác nhận đến nơi",
    BOOKING_IN_PROGRESS: "Đã bắt đầu thực hiện dịch vụ",
    BOOKING_COMPLETION_CONFIRMING: "Đã gửi yêu cầu nghiệm thu",
    BOOKING_COMPLETED: "Dịch vụ đã hoàn thành",
    BOOKING_CANCELLED: "Đơn đã bị hủy",
    BOOKING_REJECTED: "Nhà cung cấp đã từ chối đơn",
    BOOKING_BOOM: "Khách không tiếp nhận dịch vụ",
};


const getCancellationTimelineTitle = (reason) => {
    switch (String(reason || "").trim().toUpperCase()) {
        case "CUSTOMER_CANCELLED":
            return "Bạn đã hủy đơn đặt dịch vụ";

        case "PAYMENT_TIMEOUT":
            return "Đơn tự động hủy do hết hạn thanh toán";

        case "PROVIDER_RESPONSE_TIMEOUT":
            return "Đơn tự động hủy do nhà cung cấp không phản hồi";

        default:
            return "Đơn đã bị hủy";
    }
};


const PAYMENT_LABELS = {
    CASH: "Thanh toán khi hoàn thành (Tiền mặt)",
    COD: "Thanh toán tiền mặt",
    SEPAY: "Chuyển khoản ngân hàng qua SePay",
    OCEANPAY: "Ví OceanPay",
    WALLET: "Ví OceanPay",
};

const PAYMENT_STATUS_LABELS = {
    UNPAID: "Chưa thanh toán",
    PENDING: "Chờ thanh toán",
    PENDING_PAYMENT: "Chờ thanh toán",
    EXPIRED: "Đã hết hạn thanh toán",
    PAID: "Đã thanh toán",
    SUCCESS: "Đã thanh toán",
    FAILED: "Thanh toán thất bại",
    REFUNDED: "Đã hoàn tiền",
    REFUND_PENDING: "Đang hoàn tiền",
};

const CUSTOMER_CANCELLABLE_STATUSES = [
    "PENDING_PAYMENT",
    "PENDING",
    "CONFIRMED",
    "ON_THE_WAY",
];

// Đơn đã kết thúc: dữ liệu ít thay đổi nên tự cập nhật thưa hơn.
const FINISHED_BOOKING_STATUSES = [
    "COMPLETED",
    "CANCELLED",
    "REJECTED",
    "BOOM",
];
const FINISHED_POLL_MS = 30000;

const TERMINAL_STATUSES = [
    "CANCELLED",
    "REJECTED",
    "BOOM",
];

const STEP_EVENTS = {
    PENDING: ["BOOKING_CREATED"],
    CONFIRMED: ["BOOKING_CONFIRMED"],
    ON_THE_WAY: ["BOOKING_ON_THE_WAY"],
    ARRIVED: [
        "BOOKING_ARRIVAL_CONFIRMING",
        "BOOKING_ARRIVED",
    ],
    IN_PROGRESS: ["BOOKING_IN_PROGRESS"],
    COMPLETED: ["BOOKING_COMPLETED"],
};

// ============================================================
// DATE HELPERS
// ============================================================

const parseDate = (value) => parseApiDateTime(value);

const formatDateTime = (value) => formatApiDateTime(value);

const formatHistoryDateTime = (value) => {
    const date = parseDate(value);

    if (!date) return "Chưa ghi nhận thời gian";

    const hour = new Intl.DateTimeFormat("vi-VN", {
        timeZone: DISPLAY_TIME_ZONE,
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).format(date);

    const day = new Intl.DateTimeFormat("vi-VN", {
        timeZone: DISPLAY_TIME_ZONE,
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    }).format(date);

    return `${hour} · ${day}`;
};

const formatVND = (value) => {
    if (value == null) return "—";

    const amount = Number(value);

    if (!Number.isFinite(amount)) return "—";

    return `${amount.toLocaleString("vi-VN")}đ`;
};

function getCustomerCancelPenaltyInfo(booking, nowMs = Date.now()) {
    const status = String(
        booking?.status || ""
    ).toUpperCase();

    const type = String(
        booking?.bookingType || "INSTANT"
    ).toUpperCase();

    // Đơn đang chờ thanh toán
    if (status === "PENDING_PAYMENT") {
        return {
            penalized: false,
            unknown: false,
            message:
                "Đơn chưa được thanh toán. " +
                "Hủy đơn không bị trừ điểm uy tín.",
        };
    }
    // PENDING: luôn miễn phạt
    if (status === "PENDING") {
        return {
            penalized: false,
            unknown: false,
            message:
                "Đơn đang chờ nhà cung cấp xác nhận. Hủy đơn không bị trừ điểm uy tín.",
        };
    }

    // ON_THE_WAY: luôn trừ 5 điểm
    if (status === "ON_THE_WAY") {
        return {
            penalized: true,
            unknown: false,
            message:
                "Người thực hiện đang di chuyển. Hủy đơn sẽ bị trừ 5 điểm uy tín.",
        };
    }

    // SCHEDULED + CONFIRMED:
    // Kiểm tra thời gian còn lại trước giờ hẹn
    if (
        status === "CONFIRMED" &&
        type === "SCHEDULED"
    ) {
        const appointment = parseBookingScheduledTime(
            booking?.scheduledTime,
            booking?.bookingType
        );

        if (!appointment) {
            return {
                penalized: false,
                unknown: true,
                message:
                    "Không xác định được thời gian hẹn. Vui lòng tải lại thông tin trước khi hủy.",
            };
        }

        const remainingMs =
            appointment.getTime() - nowMs;

        const fourHoursMs =
            3 * 60 * 60 * 1000;

        if (remainingMs <= fourHoursMs) {
            return {
                penalized: true,
                unknown: false,
                message:
                    "Lịch hẹn còn từ 3 giờ trở xuống " +
                    "(hoặc đã qua giờ hẹn). " +
                    "Hủy đơn sẽ bị trừ 5 điểm uy tín.",
            };
        }

        return {
            penalized: false,
            unknown: false,
            message:
                "Lịch hẹn còn trên 3 giờ. " +
                "Hủy đơn không bị trừ điểm uy tín.",
        };
    }

    // INSTANT + CONFIRMED: miễn phạt
    return {
        penalized: false,
        unknown: false,
        message:
            "Hủy đơn này không bị trừ điểm uy tín.",
    };
}


// ============================================================
// PAYMENT DETAIL: use the configured Gateway directly.
// Do not depend on an undeclared `api` variable in BookingApi.
// ============================================================
async function fetchBookingPaymentDetail(bookingId, token, signal) {
    const baseUrl = String(API_BASE_URL || "").replace(/\/$/, "");
    const response = await fetch(
        `${baseUrl}/api/bookings/${encodeURIComponent(bookingId)}/payment`,
        {
            method: "GET",
            signal,
            headers: {
                Accept: "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
        }
    );

    if (!response.ok) {
        let message = "Không thể tải trạng thái thanh toán.";
        try {
            const data = await response.json();
            message = data?.message || data?.error || message;
        } catch {
            // The response is not JSON; keep a safe message.
        }
        const error = new Error(message);
        error.status = response.status;
        throw error;
    }

    return response.json();
}

// Read-only customer refund detail. Never initiate a refund from the browser.
async function fetchBookingRefundDetail(bookingId, token, signal) {
    const baseUrl = String(API_BASE_URL || "").replace(/\/$/, "");
    const response = await fetch(
        `${baseUrl}/api/payment-refunds/booking/${encodeURIComponent(bookingId)}`,
        {
            method: "GET",
            signal,
            headers: {
                Accept: "application/json",
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
        }
    );
    if (response.status === 404 || response.status === 204) return null;
    if (!response.ok) {
        throw new Error(`Không thể lấy thông tin hoàn tiền (HTTP ${response.status}).`);
    }
    const data = await response.json();
    return data?.data ?? data;
}

const REFUND_STATUS_LABELS = {
    PENDING: "Chờ hoàn tiền",
    PROCESSING: "Đang hoàn tiền",
    COMPLETED: "Hoàn tiền thành công",
    REVIEW_REQUIRED: "Cần kiểm tra hoàn tiền",
    FAILED: "Hoàn tiền chưa thành công",
    WAITING_BANK_INFO: "Chờ thông tin nhận tiền",
};

// ============================================================
// STATUS HISTORY HELPERS
// ============================================================

const getHistoryChangedAt = (event) => {
    if (!event) return null;

    return event.changedAt ?? event.changed_at ?? null;
};

const sortHistory = (history) => {
    if (!Array.isArray(history)) return [];

    return [...history]
        .filter(Boolean)
        .sort((a, b) => {
            const first =
                parseDate(getHistoryChangedAt(a))
                    ?.getTime() ?? -1;

            const second =
                parseDate(getHistoryChangedAt(b))
                    ?.getTime() ?? -1;

            return (
                second - first ||
                Number(b.id ?? b.logId ?? 0) -
                Number(a.id ?? a.logId ?? 0)
            );
        });
};

const getBookingCreatedAt = (booking) => {
    if (!booking) return null;

    if (parseDate(booking.createdAt)) {
        return booking.createdAt;
    }

    const history = Array.isArray(booking.statusHistory)
        ? booking.statusHistory
        : [];

    const createdEvents = history
        .filter((event) => (
            event?.eventType === "BOOKING_CREATED" ||
            (
                (event?.oldStatus == null ||
                    event.oldStatus === "") &&
                event?.newStatus === "PENDING"
            )
        ))
        .filter((event) =>
            Boolean(parseDate(getHistoryChangedAt(event)))
        )
        .sort((a, b) =>
            parseDate(getHistoryChangedAt(a)).getTime() -
            parseDate(getHistoryChangedAt(b)).getTime()
        );

    return createdEvents.length > 0
        ? getHistoryChangedAt(createdEvents[0])
        : null;
};

// ============================================================
// PROGRESS HELPERS
// ============================================================

const getProgressIndex = (status) => {
    switch (String(status || "").toUpperCase()) {
        case "PENDING":
            return 0;

        case "CONFIRMED":
        case "ASSIGNED":
            return 1;

        case "ON_THE_WAY":
            return 2;

        case "ARRIVAL_CONFIRMING":
        case "ARRIVED":
        case "START_WORK_CONFIRMING":
            return 3;

        case "IN_PROGRESS":
        case "COMPLETION_CONFIRMING":
            return 4;

        case "COMPLETED":
            return 5;

        default:
            return -1;
    }
};

const getStepTime = (sortedHistory, stepKey) => {
    const events = sortedHistory
        .filter((event) =>
            STEP_EVENTS[stepKey]?.includes(event.eventType)
        )
        .filter((event) =>
            Boolean(parseDate(getHistoryChangedAt(event)))
        );

    return events.length
        ? getHistoryChangedAt(events[events.length - 1])
        : null;
};

// ============================================================
// NEW - IDENTIFY ACTUAL WORKER
// ============================================================

function getBookingWorkerInfo(booking, staffProfile) {
    const providerType = String(
        booking?.providerType || ""
    ).trim().toUpperCase();

    const currentStatus = String(
        booking?.status || ""
    ).trim().toUpperCase();

    const isIndividual =
        providerType === "INDIVIDUAL";

    const isOrganization =
        providerType === "ORGANIZATION";

    const confirmedStatuses = [
        "CONFIRMED",
        "ASSIGNED",
        "ON_THE_WAY",
        "ARRIVAL_CONFIRMING",
        "ARRIVED",
        "START_WORK_CONFIRMING",
        "IN_PROGRESS",
        "COMPLETION_CONFIRMING",
        "COMPLETED",
        "BOOM",
    ];

    // ==================================================
    // 1. NHÀ CUNG CẤP CÁ NHÂN
    // ==================================================

    if (isIndividual) {
        const hasPerformer =
            Boolean(booking?.providerUserId) &&
            confirmedStatuses.includes(currentStatus);

        return {
            type: "INDIVIDUAL",

            status: hasPerformer
                ? "OWNER"
                : "WAITING",

            name: hasPerformer
                ? (
                    staffProfile?.fullName ||
                    booking?.ownerName ||
                    booking?.providerOwnerName ||
                    booking?.providerName ||
                    "Nhà cung cấp cá nhân"
                )
                : "Chưa xác nhận",

            avatar:
                staffProfile?.avatarUrl ||
                staffProfile?.avatar ||
                booking?.ownerAvatar ||
                booking?.providerOwnerAvatar ||
                booking?.providerAvatar ||
                null,

            role: hasPerformer
                ? "Chủ nhà cung cấp trực tiếp thực hiện"
                : "Đang chờ nhà cung cấp xác nhận",

            rating:
                booking?.ownerRating ??
                null,

            reviewCount:
                booking?.ownerReviewCount ??
                null,

            completedCount:
                booking?.ownerCompletedBookings ??
                null,

            identityVerified:
                booking?.ownerIdentityVerified === true,

            hasPerformer,

            canContactStaff: hasPerformer,
        };
    }

    // ==================================================
    // 2. NHÀ CUNG CẤP ĐÃ PHÂN CÔNG NHÂN VIÊN
    // ==================================================

    if (booking?.staffUserId) {
        return {
            type: "ORGANIZATION",

            status: "ASSIGNED",

            name:
                staffProfile?.fullName ||
                booking?.staffName ||
                "Nhân viên được phân công",

            avatar:
                staffProfile?.avatarUrl ||
                staffProfile?.avatar ||
                booking?.staffAvatar ||
                booking?.staffAvatarUrl ||
                null,

            role: "Nhân viên được phân công",

            rating:
                staffProfile?.rating ??
                booking?.staffRating ??
                null,

            reviewCount:
                staffProfile?.reviewCount ??
                booking?.staffReviewCount ??
                null,

            completedCount:
                staffProfile?.completedBookings ??
                booking?.staffCompletedBookings ??
                null,

            identityVerified:
                (
                    staffProfile?.identityVerified ??
                    booking?.staffIdentityVerified
                ) === true,

            hasPerformer: true,

            canContactStaff: true,
        };
    }

    // ==================================================
    // 3. NHÀ CUNG CẤP TỔ CHỨC CHƯA PHÂN CÔNG
    // ==================================================

    if (isOrganization) {
        return {
            type: "ORGANIZATION",

            status: "WAITING",

            name: "Chưa phân công nhân viên",

            avatar: null,

            role: "Đang chờ bố trí người thực hiện",

            rating: null,

            reviewCount: null,

            completedCount: null,

            identityVerified: false,

            hasPerformer: false,

            canContactStaff: false,
        };
    }

    // ==================================================
    // 4. CHƯA XÁC ĐỊNH ĐƯỢC NGƯỜI THỰC HIỆN
    // ==================================================

    return {
        type: "UNKNOWN",

        status: "UNKNOWN",

        name: "Chưa xác định",

        avatar: null,

        role: "Thông tin người thực hiện đang được cập nhật",

        rating: null,

        reviewCount: null,

        completedCount: null,

        identityVerified: false,

        hasPerformer: false,

        canContactStaff: false,
    };
}

// ============================================================
// COMMON UI
// ============================================================

function SectionTitle({ icon: Icon, title, right }) {
    return (
        <div className="flex min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
                {Icon && (
                    <Icon
                        size={17}
                        strokeWidth={2}
                        className="shrink-0 text-[#2F416D]"
                    />
                )}

                <h2 className="truncate text-[13px] font-extrabold text-[#203257]">
                    {title}
                </h2>
            </div>

            {right}
        </div>
    );
}

function OrderInfoRow({
    icon: Icon,
    label,
    value,
    full = false,
}) {
    return (
        <div
            className={`flex min-w-0 items-start gap-2.5 border-b border-[#EEF2F7] py-2 ${full ? "sm:col-span-2" : ""
                }`}
        >
            <Icon
                size={14}
                className="mt-0.5 shrink-0 text-[#8293B1]"
            />

            <span className="w-[105px] shrink-0 text-[10px] text-[#71819E]">
                {label}
            </span>

            <span className="min-w-0 flex-1 break-words text-[10px] font-bold leading-5 text-[#2F416D]">
                {value ?? "—"}
            </span>
        </div>
    );
}

// ============================================================
// FIVE HORIZONTAL STEPS
// ============================================================

function BookingProgressTracker({
    booking,
    onConfirmMet,
    confirmingMet,
    waitingTimeLabel,
    canCancel,
    onCancel,
    cancelling,
}) {
    const status = String(
        booking?.status || ""
    ).toUpperCase();

    const currentIndex = getProgressIndex(status);

    const isTerminal = TERMINAL_STATUSES.includes(status);

    const history = useMemo(
        () => sortHistory(booking?.statusHistory),
        [booking?.statusHistory]
    );

    const reachedSteps = PROGRESS_STEPS.map((step, index) => {
        const hasEvent = Boolean(
            getStepTime(history, step.key)
        );

        return isTerminal
            ? hasEvent
            : hasEvent || index <= currentIndex;
    });

    const isArrivalConfirming =
        status === "ARRIVAL_CONFIRMING";

    // Don huy/tu choi/BOOM: chi hien bieu tuong, khong hien progress ngang.
    if (isTerminal) {
        const terminalTitle = {
            CANCELLED: "Đơn hàng đã bị hủy",
            REJECTED: "Đơn hàng đã bị từ chối",
            BOOM: "Khách không tiếp nhận dịch vụ",
        };

        return (
            <section className={`${CARD_CLASS} px-3 py-4`}>
                <div className="flex flex-col items-center justify-center text-center">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-rose-50">
                        <X size={23} strokeWidth={2.5} className="text-rose-600" />
                    </div>
                    <h3 className="mt-2 text-[12px] font-extrabold text-rose-600">
                        {terminalTitle[status]}
                    </h3>
                </div>
            </section>
        );
    }

    return (
        <section className={`${CARD_CLASS} p-3.5`}>
            <div className="w-full">
                <div className="relative min-w-0 pb-1 pt-1">
                    <div className="absolute left-[8.333%] right-[8.333%] top-[17px] h-[2px] bg-[#DCE5F1]" />

                    <div className="relative z-10 grid grid-cols-6">
                        {PROGRESS_STEPS.map((step, index) => {
                            const reached = reachedSteps[index];

                            const current =
                                !isTerminal &&
                                index === currentIndex;

                            const past = reached && !current;

                            return (
                                <div
                                    key={step.key}
                                    className="relative flex min-w-0 flex-col items-center px-0.5 text-center"
                                >
                                    {index > 0 &&
                                        reached &&
                                        reachedSteps[index - 1] && (
                                            <div className="absolute right-1/2 top-[15px] -z-10 h-[2px] w-full bg-[#2F416D]" />
                                        )}

                                    <div
                                        className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${current
                                            ? "border-[#2F416D] bg-white ring-4 ring-[#DFE8F8]"
                                            : past
                                                ? "border-[#2F416D] bg-[#2F416D] text-white"
                                                : "border-[#D7E0ED] bg-white text-[#CBD5E1]"
                                            }`}
                                    >
                                        {past ? (
                                            <Check
                                                size={15}
                                                strokeWidth={3}
                                            />
                                        ) : current ? (
                                            <span className="h-3.5 w-3.5 rounded-full bg-[#2F416D]" />
                                        ) : (
                                            <span className="h-2 w-2 rounded-full bg-[#E5EAF1]" />
                                        )}
                                    </div>

                                    <span
                                        className={`mt-3 text-[9px] font-bold leading-4 sm:text-[10px] ${reached
                                            ? "text-[#2F416D]"
                                            : "text-[#8D9BB3]"
                                            }`}
                                    >
                                        {step.label}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {isArrivalConfirming && (
                <div className="mt-4 rounded-xl border border-[#DCE8FB] bg-[#F0F5FF] p-3">
                    <div className="flex items-start gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#D6E4FC] bg-white text-blue-600">
                            <MapPin size={19} />
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="text-[12px] font-extrabold text-[#2F416D]">
                                Nhân viên đã đến nơi
                            </p>

                            <p className="mt-1 text-[10px] leading-4 text-[#657895]">
                                Nhân viên đã có mặt tại địa điểm.
                                Vui lòng xác nhận khi bạn đã gặp trực tiếp.
                            </p>
                        </div>
                    </div>

                    {!booking.customerMetConfirmed &&
                        booking.arrivalWaitingDeadline && (
                            <p className="mt-2 text-right text-[10px] font-bold text-amber-700">
                                Thời gian còn lại: {waitingTimeLabel}
                            </p>
                        )}

                    {/* XÁC NHẬN GẶP VÀ HỦY ĐƠN */}

                    <div
                        className={`
                                mt-3 grid gap-2
                                ${booking.customerMetConfirmed
                                ? "grid-cols-1"
                                : "grid-cols-2"
                            }
                            `}
                    >
                        {/* XÁC NHẬN ĐÃ GẶP */}

                        <button
                            type="button"
                            onClick={onConfirmMet}
                            disabled={
                                confirmingMet ||
                                booking.customerMetConfirmed ||
                                Boolean(booking.serviceStartedAt) ||
                                Boolean(booking.noShowProcessedAt)
                            }
                            className="
                                    flex h-10 w-full min-w-0
                                    items-center justify-center gap-1.5
                                    rounded-lg bg-[#2F416D] px-2
                                    text-center text-[10px]
                                    font-bold text-white
                                    transition-colors
                                    hover:bg-[#24365C]
                                    disabled:cursor-not-allowed
                                    disabled:bg-slate-300
                                "
                        >
                            <Check size={14} className="shrink-0" />

                            {confirmingMet
                                ? "Đang xác nhận..."
                                : booking.customerMetConfirmed
                                    ? "Đã xác nhận gặp"
                                    : "Xác nhận đã gặp nhân viên"}
                        </button>

                        {/* HỦY ĐƠN TRONG THỜI GIAN CHỜ */}

                        {!booking.customerMetConfirmed && (
                            <button
                                type="button"
                                onClick={onCancel}
                                disabled={!canCancel || cancelling}
                                className="
                                        flex h-10 w-full min-w-0
                                        items-center justify-center gap-1.5
                                        rounded-lg border border-rose-200
                                        bg-white px-2
                                        text-center text-[10px]
                                        font-bold text-rose-600
                                        transition-colors
                                        hover:border-rose-300
                                        hover:bg-rose-50
                                        disabled:cursor-not-allowed
                                        disabled:border-slate-200
                                        disabled:bg-slate-100
                                        disabled:text-slate-400
                                    "
                            >
                                <X size={14} className="shrink-0" />

                                {cancelling
                                    ? "Đang xử lý hủy..."
                                    : canCancel
                                        ? "Hủy đơn trong thời gian chờ"
                                        : "Không còn đủ điều kiện hủy"}
                            </button>
                        )}
                    </div>
                </div>
            )}
            {isTerminal && (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-rose-100 bg-rose-50 p-3 text-[10px] leading-5 text-rose-700">
                    <AlertTriangle
                        size={15}
                        className="mt-0.5 shrink-0"
                    />

                    {status === "REJECTED"
                        ? "Nhà cung cấp đã từ chối yêu cầu đặt dịch vụ."
                        : status === "BOOM"
                            ? "Đơn kết thúc theo quy trình khách không tiếp nhận dịch vụ."
                            : "Đơn dịch vụ đã bị hủy."}
                </div>
            )}
        </section>
    );
}

// ============================================================
// MOVEMENT HISTORY
// ============================================================


// ============================================================
// UNIFIED TIMELINE: BOOKING STATUS + PAYMENT/REFUND NOTIFICATIONS
// ============================================================

const PAYMENT_EVENT_TITLES = {
    PAYMENT_PENDING: "Chờ thanh toán",
    PAYMENT_SUCCESS: "Thanh toán thành công",
    PAYMENT_EXPIRED: "Hết hạn thanh toán",
    REFUND_PENDING: "Đang xử lý hoàn tiền",
    REFUND_COMPLETED: "Hoàn tiền thành công",
    REFUND_FAILED: "Hoàn tiền không thành công",
};


function buildBookingTimelineEvents(
    history,
    paymentNotifications,
    cancellationReason
) {
    const hasPaymentPendingNotification = (
        Array.isArray(paymentNotifications)
            ? paymentNotifications
            : []
    ).some(
        (event) =>
            String(event?.type || "").toUpperCase() === "PAYMENT_PENDING"
    );

    const statusEvents = sortHistory(history)
        .filter((event) => {
            const eventType = String(
                event?.eventType || ""
            ).toUpperCase();

            const newStatus = String(
                event?.newStatus || ""
            ).toUpperCase();

            const isPendingPaymentEvent =
                eventType !== "BOOKING_CREATED" &&
                (
                    eventType === "PENDING_PAYMENT" ||
                    newStatus === "PENDING_PAYMENT"
                );

            // Chỉ ẩn trạng thái kỹ thuật khi đã có
            // thông báo PAYMENT_PENDING thay thế.
            return !(
                hasPaymentPendingNotification &&
                isPendingPaymentEvent
            );
        })
        .map((event, index) => {
            const isCancelled =
                event.eventType === "BOOKING_CANCELLED" ||
                String(event.newStatus || "").toUpperCase() === "CANCELLED";

            return {
                id: `booking-${event.id ?? event.logId ?? index}`,
                source: "BOOKING",

                title: isCancelled
                    ? getCancellationTimelineTitle(cancellationReason)
                    : (
                        HISTORY_TITLES[event.eventType] ||
                        STATUS_LABELS[event.newStatus] ||
                        event.newStatus ||
                        "Cập nhật trạng thái đơn"
                    ),

                time: getHistoryChangedAt(event),
                status: String(event.newStatus || "").toUpperCase(),
                description: null,
                notificationId: null,
            };
        });

    const paymentEvents = (
        Array.isArray(paymentNotifications)
            ? paymentNotifications
            : []
    ).map((event, index) => {
        const type = String(event.type || "").toUpperCase();

        const metadata =
            event.metadata &&
                typeof event.metadata === "object"
                ? event.metadata
                : {};

        const amount =
            metadata.amount == null
                ? null
                : Number(metadata.amount);

        const description = Number.isFinite(amount)
            ? `${formatVND(amount)}${metadata.paymentMethod
                ? ` · ${metadata.paymentMethod}`
                : ""
            }`
            : (event.content || null);

        return {
            id: `payment-${event.notificationId ?? index}`,
            source: "PAYMENT",
            type,
            title:
                PAYMENT_EVENT_TITLES[type] ||
                event.title ||
                "Cập nhật thanh toán",
            time: event.eventOccurredAt || event.createdAt,
            status: type,
            description,
            notificationId: event.notificationId ?? null,
        };
    });

    return [...statusEvents, ...paymentEvents].sort((a, b) => {
        const ta = parseDate(a.time)?.getTime() ?? 0;
        const tb = parseDate(b.time)?.getTime() ?? 0;

        return tb - ta ||
            String(b.id).localeCompare(String(a.id));
    });
}


function BookingMovementHistory({
    history,
    bookingStatus,
    cancellationReason,
    paymentNotifications = [],
    paymentLoading = false,
    paymentError = "",
    focusNotificationId = null,
    onOpenDetail,
    onRetryPayment,
    showAll = false,
}) {

    const events = useMemo(
        () => buildBookingTimelineEvents(
            history,
            paymentNotifications,
            cancellationReason
        ),
        [history, paymentNotifications, cancellationReason]
    );

    const visibleEvents = showAll ? events : events.slice(0, 2);
    const status = String(bookingStatus || "").toUpperCase();

    return (
        <div className="w-full min-w-0">
            <div className="mb-3.5 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FF] text-[#2F416D]">
                        <MapPinned size={15} />
                    </div>
                    <h3 className="text-[13px] font-extrabold leading-5 text-[#23365C]">
                        {showAll ? "Lịch sử đơn hàng" : "Hoạt động gần đây"}
                    </h3>
                </div>
                {!showAll && (
                    <button
                        type="button"
                        onClick={onOpenDetail}
                        className="inline-flex h-7 shrink-0 items-center justify-center rounded-lg px-2 text-[10px] font-semibold text-blue-600 transition hover:bg-blue-50"
                    >
                        Chi tiết
                    </button>
                )}
            </div>

            {paymentLoading && (
                <p className="mb-2 text-[10px] text-[#8292AB]">
                    Đang cập nhật lịch sử thanh toán...
                </p>
            )}
            {paymentError && (
                <div className="mb-3 text-[10px] text-rose-600">
                    {paymentError}{" "}
                    {onRetryPayment && (
                        <button type="button" onClick={onRetryPayment} className="font-bold underline">
                            Thử lại
                        </button>
                    )}
                </div>
            )}

            <div className="relative">
                {visibleEvents.length === 0 ? (
                    <p className="py-2 pl-5 text-[11px] text-[#8292AB]">
                        Chưa có lịch sử hoạt động.
                    </p>
                ) : (
                    visibleEvents.map((event, index) => {
                        const latest = index === 0;
                        const terminal = TERMINAL_STATUSES.includes(event.status)
                            || ["PAYMENT_EXPIRED", "REFUND_FAILED"].includes(event.status);
                        const completed = [
                            "COMPLETED", "PAYMENT_SUCCESS", "REFUND_COMPLETED"
                        ].includes(event.status);
                        const pending = [
                            "PAYMENT_PENDING", "REFUND_PENDING"
                        ].includes(event.status);
                        const isLast = index === visibleEvents.length - 1;
                        const focused = event.source === "PAYMENT" &&
                            focusNotificationId != null &&
                            String(event.notificationId) === String(focusNotificationId);

                        return (
                            <div
                                key={event.id}
                                data-payment-notification-id={event.notificationId ?? undefined}
                                className={`relative scroll-mt-28 rounded-md pl-7 ${isLast ? "pb-0" : showAll ? "pb-5" : "pb-3.5"
                                    } ${focused ? "bg-emerald-50/70 ring-1 ring-emerald-200" : ""}`}
                            >
                                {!isLast && (
                                    <span className="absolute left-[7px] top-[16px] -bottom-[1px] w-[2px] bg-[#DFE7F2]" />
                                )}
                                <span
                                    className={`absolute left-0 top-[1px] z-10 flex h-[16px] w-[16px] items-center justify-center rounded-full border-2 border-white ${terminal ? "bg-rose-500" :
                                        completed ? "bg-emerald-500" :
                                            pending ? "bg-amber-500" :
                                                event.source === "PAYMENT" ? "bg-sky-500" :
                                                    latest ? "bg-teal-500" : "bg-[#2F416D]"
                                        }`}
                                >
                                    {!latest && <Check size={9} strokeWidth={3} className="text-white" />}
                                </span>
                                <div className="min-w-0">
                                    <p className="break-words text-[12px] font-bold leading-[18px] text-[#23365C]">
                                        {event.title}
                                    </p>
                                    {event.description && (
                                        <p className="mt-0.5 break-words text-[10px] leading-4 text-[#7185A0]">
                                            {event.description}
                                        </p>
                                    )}
                                    <div className={`mt-0.5 flex items-center gap-1.5 text-[10px] font-medium leading-[16px] ${parseDate(event.time) ? "text-[#7185A0]" : "text-amber-600"
                                        }`}>
                                        <Clock size={11} className="shrink-0" />
                                        <span>{formatHistoryDateTime(event.time)}</span>
                                    </div>
                                    {latest && event.source === "BOOKING" && status === "ARRIVAL_CONFIRMING" && (
                                        <span className="mt-1.5 inline-flex rounded-md bg-amber-50 px-2 py-0.5 text-[9px] font-semibold text-amber-700">
                                            Chờ bạn xác nhận
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}

// ============================================================
// MAP PREVIEW
// ============================================================

const destinationIcon = L.divIcon({
    className: "",
    html: `
        <div style="
            width:30px;
            height:30px;
            display:flex;
            align-items:center;
            justify-content:center;
            border-radius:50%;
            background:#2563eb;
            border:3px solid white;
            box-shadow:0 2px 10px rgba(37,99,235,.35);
        ">
            <div style="
                width:10px;
                height:10px;
                background:white;
                border-radius:50%;
            "></div>
        </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
});

const BookingLocationPreview = memo(function BookingLocationPreview({
    booking,
    onOpenMap,
    canTrack,
}) {
    const latitude =
        booking?.customerLatitude == null
            ? NaN
            : Number(booking.customerLatitude);

    const longitude =
        booking?.customerLongitude == null
            ? NaN
            : Number(booking.customerLongitude);

    const hasCoordinates =
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180 &&
        !(latitude === 0 && longitude === 0);

    return (
        <div className="mt-4 border-t border-[#E8EEF6] pt-4">
            <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-[11px] font-extrabold text-[#2F416D]">
                    Vị trí thực hiện dịch vụ
                </h3>

                {canTrack && (
                    <button
                        type="button"
                        onClick={onOpenMap}
                        className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:underline"
                    >
                        Xem bản đồ lớn
                        <ChevronRight size={13} />
                    </button>
                )}
            </div>

            <div className="relative isolate h-[235px] overflow-hidden rounded-xl border border-[#E0E8F3] bg-[#F1F5F9]">
                {hasCoordinates ? (
                    <MapContainer
                        key={`${latitude}-${longitude}`}
                        center={[latitude, longitude]}
                        zoom={14}
                        zoomControl={false}
                        attributionControl={false}
                        scrollWheelZoom={false}
                        dragging={false}
                        doubleClickZoom={false}
                        touchZoom={false}
                        boxZoom={false}
                        keyboard={false}
                        style={{
                            height: "100%",
                            width: "100%",
                            zIndex: 0,
                        }}
                    >
                        <TileLayer
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        <Marker
                            position={[latitude, longitude]}
                            icon={destinationIcon}
                        />
                    </MapContainer>
                ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
                        <MapPinned
                            size={24}
                            className="text-[#8DA3C3]"
                        />

                        <p className="text-[10px] text-[#7184A3]">
                            Chưa có tọa độ địa điểm thực hiện.
                        </p>
                    </div>
                )}

                <button
                    type="button"
                    onClick={onOpenMap}
                    aria-label="Mở bản đồ và lịch sử trạng thái"
                    className="absolute inset-0 z-10 cursor-pointer bg-transparent"
                />

            </div>

            <div className="mt-3 flex items-start gap-2">
                <MapPin
                    size={16}
                    className="mt-0.5 shrink-0 text-emerald-600"
                />

                <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#2F416D]">
                        Địa chỉ
                    </p>

                    <p className="mt-1 text-[10px] leading-5 text-[#7485A2]">
                        {booking.serviceAddress || "Chưa có địa chỉ"}
                    </p>
                </div>
            </div>
        </div>
    );
}, (prev, next) => (
    prev.booking?.customerLatitude === next.booking?.customerLatitude &&
    prev.booking?.customerLongitude === next.booking?.customerLongitude &&
    prev.booking?.serviceAddress === next.booking?.serviceAddress &&
    prev.canTrack === next.canTrack &&
    prev.onOpenMap === next.onOpenMap
));

// ============================================================
// SERVICE INFORMATION AND PAYMENT
// Provider summary has been made smaller.
// ============================================================

function BookingServiceAndPayment({
    booking,
    onOpenProviderChat,
    openingProviderChat,
    totalPrice,
    originalPrice,
    finalPrice,
    discountAmount,
    hasDiscount,
    paymentMethod,
    canOpenPayment,
    paymentRemainingSeconds,
    onOpenPayment,
    paymentAvailabilityMessage,
    paymentChecking,
    onRetryPaymentDetail,
    paymentSectionRef,
    refundDetail,
    refundError,
    isPaymentHighlighted = false,
}) {
    const navigate = useNavigate();
    const providerId = Number(booking.providerId);
    const canOpenProviderStore = Number.isSafeInteger(providerId) && providerId > 0;

    const handleOpenProviderStore = () => {
        if (!canOpenProviderStore) return;

        navigate(`/user/provider-store/${providerId}`);
    };

    const paymentStatus = String(
        booking.paymentStatus || "UNPAID"
    ).toUpperCase();

    const refundStatus = String(refundDetail?.status || "").toUpperCase();
    const showsRefund = paymentMethod === "SEPAY" && (
        Boolean(refundDetail) ||
        ["REFUND_PENDING", "REFUNDED"].includes(paymentStatus)
    );
    const refundCompleted = refundStatus === "COMPLETED" ||
        (!refundDetail && paymentStatus === "REFUNDED");
    const refundCode = refundDetail?.sepayRefundId || null;

    const providerInitial =
        booking.providerName?.charAt(0)?.toUpperCase() || "N";

    return (
        <section className={CARD_CLASS}>
            <div className="p-3.5">
                <SectionTitle
                    icon={BriefcaseBusiness}
                    title="Thông tin dịch vụ"
                />

                {/* PROVIDER - COMPACT */}


                <div className="mt-2.5 flex min-w-0 items-center gap-2 rounded-xl bg-[#F8FAFD] px-2.5 py-1.5">
                    <button
                        type="button"
                        onClick={handleOpenProviderStore}
                        disabled={!canOpenProviderStore}
                        aria-label={`Xem cửa hàng ${booking.providerName || "nhà cung cấp"}`}
                        className="group flex min-w-0 flex-1 items-center gap-2 rounded-lg text-left enabled:cursor-pointer disabled:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#587C8D]"
                    >
                        {/* AVATAR */}

                        <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-orange-400 to-orange-600 text-[10px] font-extrabold text-white">
                            {booking.providerAvatar ||
                                booking.providerAvatarUrl ? (
                                <img
                                    src={resolveApiUrl(
                                        booking.providerAvatar ||
                                        booking.providerAvatarUrl
                                    )}
                                    alt={booking.providerName || "Nhà cung cấp"}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                providerInitial
                            )}
                        </div>

                        {/* TÊN NHÀ CUNG CẤP */}

                        <div className="min-w-0 flex-1">
                            <p className="truncate text-[10px] font-extrabold leading-4 text-[#2F416D] group-enabled:group-hover:underline">
                                {booking.providerName || "Nhà cung cấp"}
                            </p>

                            <p className="text-[9px] leading-3 text-[#8292AB]">
                                Nhà cung cấp dịch vụ
                            </p>
                        </div>
                    </button>

                    {/* LIÊN HỆ */}

                    <button
                        type="button"
                        onClick={onOpenProviderChat}
                        disabled={!booking.providerId || openingProviderChat}
                        className="inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-lg border border-[#DCE5F1] bg-white px-2 text-[10px] font-bold text-[#2F416D] hover:bg-[#EDF3FB] disabled:opacity-40"
                    >
                        <MessageCircle size={13} />
                        {openingProviderChat ? "Đang mở..." : "Liên hệ"}
                    </button>
                </div>


                {/* SERVICE PACKAGE */}

                <div className="mt-3 border-t border-[#E8EEF6] pt-3">
                    <div className="flex min-w-0 items-start gap-3">

                        {/* ẢNH DỊCH VỤ */}

                        <div className="h-[88px] w-[88px] shrink-0 overflow-hidden rounded-xl bg-[#F1F5F9]">
                            {booking.serviceImage ? (
                                <img
                                    src={resolveApiUrl(booking.serviceImage)}
                                    alt={booking.serviceName || "Dịch vụ"}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full w-full items-center justify-center">
                                    <ImageOff
                                        size={23}
                                        className="text-[#A9B8CA]"
                                    />
                                </div>
                            )}
                        </div>

                        {/* THÔNG TIN GÓI */}

                        <div className="min-w-0 flex-1">
                            <p className="text-[12px] font-extrabold leading-5 text-[#2F416D]">
                                {booking.packageName ||
                                    booking.serviceName ||
                                    "Dịch vụ đã đặt"}
                            </p>

                            {booking.packageName &&
                                booking.serviceName && (
                                    <p className="mt-1 text-[10px] leading-4 text-[#8292AB]">
                                        {booking.serviceName}
                                    </p>
                                )}

                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[10px] text-[#7485A2]">

                                {booking.durationMinutes != null && (
                                    <span className="inline-flex items-center gap-1">
                                        <Clock size={13} />
                                        {booking.durationMinutes} phút
                                    </span>
                                )}

                                <span className="inline-flex items-center gap-1">
                                    <CalendarDays size={13} />
                                    {booking.bookingType === "SCHEDULED"
                                        ? "Đặt lịch trước"
                                        : "Đặt ngay"}
                                </span>

                                {hasDiscount && (
                                    <span className="inline-flex items-center gap-1 text-rose-600">
                                        <Tag size={12} />
                                        Có ưu đãi
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* GIÁ TIỀN */}

                        <div className="shrink-0 pl-2 text-right">
                            <p className="whitespace-nowrap text-[13px] font-extrabold text-[#2F416D]">
                                {formatVND(totalPrice)}
                            </p>
                        </div>
                    </div>
                </div>


                {booking.note && (
                    <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2.5 text-[10px] leading-5 text-amber-700">
                        <span className="font-bold">Ghi chú: </span>
                        {booking.note}
                    </div>
                )}

                {/* PAYMENT + REFUND: compact, one unified section */}
                <div
                    ref={paymentSectionRef}
                    id="booking-payment-details"
                    className={`mt-4 scroll-mt-28 rounded-xl border px-3 py-3 transition-all duration-500 ${isPaymentHighlighted
                        ? "border-blue-400 bg-blue-50 ring-2 ring-blue-200"
                        : "border-transparent border-t-[#E8EEF6]"
                        }`}
                >
                    <SectionTitle icon={CreditCard} title="Thanh toán" />

                    <div className="mt-3 space-y-3 border-t border-[#E8EEF6] pt-3">
                        <div className="flex items-start justify-between gap-3 text-[11px]">
                            <span className="shrink-0 text-[#7485A2]">Phương thức</span>
                            <span className="max-w-[65%] text-right font-semibold text-[#2F416D]">
                                {PAYMENT_LABELS[paymentMethod] || paymentMethod}
                            </span>
                        </div>
                        <div className="flex items-center justify-between gap-3 text-[11px]">
                            <span className="text-[#7485A2]">Trạng thái</span>
                            <span className={`text-right font-bold ${["PAID", "SUCCESS", "REFUNDED"].includes(paymentStatus)
                                ? "text-emerald-600"
                                : ["EXPIRED", "FAILED"].includes(paymentStatus)
                                    ? "text-rose-600"
                                    : paymentStatus === "REFUND_PENDING"
                                        ? "text-amber-700"
                                        : "text-[#2F416D]"
                                }`}>
                                {PAYMENT_STATUS_LABELS[paymentStatus] || paymentStatus}
                            </span>
                        </div>

                        {hasDiscount && (
                            <div className="space-y-2 border-t border-dashed border-[#E8EEF6] pt-2 text-[10px]">
                                <div className="flex justify-between gap-3">
                                    <span className="text-[#7485A2]">Giá gốc</span>
                                    <span className="text-[#7485A2] line-through">{formatVND(originalPrice)}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-[#7485A2]">Giảm giá</span>
                                    <span className="font-semibold text-rose-600">-{formatVND(discountAmount)}</span>
                                </div>
                                <div className="flex justify-between gap-3">
                                    <span className="text-[#7485A2]">Giá sau ưu đãi</span>
                                    <span className="font-semibold text-[#2F416D]">{formatVND(finalPrice)}</span>
                                </div>
                            </div>
                        )}
                        <div className="flex items-center justify-between gap-3 pt-1">
                            <span className="text-[11px] font-semibold text-[#2F416D]">Tổng thanh toán</span>
                            <strong className="text-[14px] font-semibold text-[#EF4935] tabular-nums">
                                {formatVND(totalPrice)}
                            </strong>
                        </div>
                    </div>

                    {showsRefund && (
                        <div className="mt-3 space-y-3 border-t border-[#DCE5F1] pt-3">
                            <div className="flex items-center gap-2 text-[11px] font-extrabold text-[#2F416D]">
                                {refundCompleted ? (
                                    <CheckCircle2 size={15} className="text-emerald-600" />
                                ) : (
                                    <Clock size={15} className="text-amber-600" />
                                )}
                                <span>Hoàn tiền</span>
                            </div>

                            {refundCode && (
                                <div className="flex items-center justify-between gap-3 text-[11px]">
                                    <span className="shrink-0 text-[#7485A2]">Mã hoàn tiền SePay</span>
                                    <div className="flex min-w-0 items-center gap-2">
                                        <span className="break-all text-right font-semibold text-[#2F416D]">
                                            {refundCode}
                                        </span>
                                        <button
                                            type="button"
                                            aria-label="Sao chép mã hoàn tiền SePay"
                                            onClick={() => navigator.clipboard?.writeText(refundCode)}
                                            className="shrink-0 text-[#64748B] hover:text-[#2F416D]"
                                        >
                                            <Copy size={14} />
                                        </button>
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center justify-between gap-3 text-[11px]">
                                <span className="text-[#7485A2]">Trạng thái</span>
                                <span className={`text-right font-bold ${refundCompleted
                                    ? "text-emerald-600"
                                    : ["REVIEW_REQUIRED", "FAILED"].includes(refundStatus)
                                        ? "text-rose-600"
                                        : "text-amber-700"
                                    }`}>
                                    {refundStatus
                                        ? REFUND_STATUS_LABELS[refundStatus] || refundStatus
                                        : paymentStatus === "REFUNDED"
                                            ? "Hoàn tiền thành công"
                                            : "Đang xử lý hoàn tiền"}
                                </span>
                            </div>
                            {refundDetail?.amount != null && (
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-[11px] font-semibold text-[#2F416D]">
                                        Số tiền hoàn
                                    </span>
                                    <strong className="text-[14px] font-semibold text-emerald-700 tabular-nums">
                                        {formatVND(refundDetail.amount)}
                                    </strong>
                                </div>
                            )}
                            {refundError && !refundDetail && (
                                <p className="text-[10px] text-amber-700">
                                    Chưa tải được chi tiết hoàn tiền. Trạng thái thanh toán vẫn được cập nhật.
                                </p>
                            )}
                        </div>
                    )}

                    {paymentMethod === "SEPAY" && !showsRefund && (
                        <div className="mt-3">
                            {canOpenPayment ? (
                                <div className="flex flex-wrap items-center gap-3">

                                    {/* Thời gian thanh toán còn lại */}

                                    {paymentRemainingSeconds !== null && (
                                        <div
                                            className={`flex shrink-0 items-center gap-1.5
                                            text-[11px] font-medium
                                            ${paymentRemainingSeconds <= 60
                                                    ? "text-red-600"
                                                    : "text-amber-600"
                                                }
                                        `}
                                        >
                                            <Clock
                                                size={15}
                                                strokeWidth={1.8}
                                            />

                                            <span>Còn</span>

                                            <span className="font-bold tabular-nums">
                                                {String(
                                                    Math.floor(
                                                        paymentRemainingSeconds / 60
                                                    )
                                                ).padStart(2, "0")}
                                                :
                                                {String(
                                                    paymentRemainingSeconds % 60
                                                ).padStart(2, "0")}
                                            </span>
                                        </div>
                                    )}

                                    {/* Nút thanh toán */}

                                    <button
                                        type="button"
                                        onClick={onOpenPayment}
                                        className="
                                        flex flex-1 items-center justify-center
                                        gap-2 rounded-xl bg-[#2F416D]
                                        px-4 py-3 text-[11px] font-bold
                                        text-white hover:bg-[#24365C]
                                    "
                                    >
                                        <CreditCard size={16} />
                                        Thanh toán ngay · Xem mã QR
                                    </button>

                                </div>
                            ) : paymentAvailabilityMessage && !["PAID", "SUCCESS"].includes(paymentStatus) ? (
                                <div className={`rounded-xl border px-3 py-2.5 text-[10px] leading-5 ${paymentStatus === "EXPIRED"
                                    ? "border-rose-200 bg-rose-50 text-rose-700"
                                    : "border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B]"
                                    }`}>
                                    {paymentChecking ? "Đang kiểm tra thanh toán..." : paymentAvailabilityMessage}
                                    {onRetryPaymentDetail && !paymentChecking && paymentStatus !== "EXPIRED" && (
                                        <button type="button" onClick={onRetryPaymentDetail} className="ml-2 font-bold underline">
                                            Kiểm tra lại
                                        </button>
                                    )}
                                </div>
                            ) : null}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}

// ============================================================
// NEW - WORKER CARD
// ============================================================

// ============================================================
// NGƯỜI THỰC HIỆN
// ============================================================

function BookingWorkerCard({
    booking,
    workerInfo,
    currentStatus,
    onOpenChat,
    onOpenProfile,
}) {
    const isTerminal =
        TERMINAL_STATUSES.includes(currentStatus);

    const isWaitingAssignment =
        workerInfo.status === "WAITING";

    const isIndividual =
        workerInfo.type === "INDIVIDUAL";

    const isIndividualConfirmed =
        isIndividual && workerInfo.hasPerformer;

    return (
        <section className={`${CARD_CLASS} p-3.5`}>
            {/* TIÊU ĐỀ - KHÔNG CÓ TAG BÊN PHẢI */}

            <SectionTitle
                icon={UserRound}
                title="Người thực hiện"
                right={
                    isIndividual && !isTerminal ? (
                        <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold ${isIndividualConfirmed
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                                }`}
                        >
                            {isIndividualConfirmed ? (
                                <>
                                    <Check size={12} />
                                    Đã xác nhận
                                </>
                            ) : (
                                <>
                                    <Clock size={12} />
                                    Chưa xác nhận
                                </>
                            )}
                        </span>
                    ) : null
                }
            />

            {/* THÔNG TIN NGƯỜI THỰC HIỆN */}

            <button
                type="button"
                disabled={!workerInfo.hasPerformer}
                onClick={onOpenProfile}
                aria-label="Xem thông tin người thực hiện"
                className="group mt-3 flex w-full min-w-0 items-center gap-2.5 rounded-xl p-1 text-left hover:bg-[#F7F9FC] disabled:cursor-default disabled:hover:bg-transparent"
            >
                {workerInfo.avatar && workerInfo.hasPerformer ? (
                    <img
                        src={resolveApiUrl(workerInfo.avatar)}
                        alt={workerInfo.name}
                        className="h-14 w-14 shrink-0 rounded-full border border-[#DCE5F1] object-cover"
                    />
                ) : (
                    <div
                        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${workerInfo.hasPerformer
                            ? "bg-[#EAF0F9] text-[#2F416D]"
                            : "bg-[#F1F5F9] text-[#94A3B8]"
                            }`}
                    >
                        {workerInfo.hasPerformer ? (
                            <span className="text-[18px] font-black">
                                {workerInfo.name
                                    ?.charAt(0)
                                    ?.toUpperCase() || "N"}
                            </span>
                        ) : (
                            <UserRound
                                size={25}
                                strokeWidth={1.7}
                            />
                        )}
                    </div>
                )}

                <div className="min-w-0 flex-1">
                    <p className="break-words text-[12px] font-extrabold leading-5 text-[#2F416D]">
                        {workerInfo.name}
                    </p>

                    <p className="mt-1 text-[10px] leading-4 text-[#8292AB]">
                        {workerInfo.role}
                    </p>

                    {/* ĐÁNH GIÁ */}

                    {workerInfo.hasPerformer &&
                        workerInfo.rating != null && (
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <Star
                                    size={13}
                                    fill="#FBBF24"
                                    className="text-amber-400"
                                />

                                <span className="text-[11px] font-bold text-[#2F416D]">
                                    {Number(
                                        workerInfo.rating
                                    ).toLocaleString("vi-VN")}
                                </span>

                                {workerInfo.reviewCount != null && (
                                    <span className="text-[10px] text-[#8292AB]">
                                        ({workerInfo.reviewCount} đánh giá)
                                    </span>
                                )}
                            </div>
                        )}
                </div>
                {workerInfo.hasPerformer && (
                    <ChevronRight size={17} className="shrink-0 text-[#8292AB] group-hover:text-[#2F416D]" />
                )}
            </button>

            {/* CHỈ HIỂN THỊ GHI CHÚ KHI TẬP THỂ CHỜ PHÂN CÔNG */}

            {isWaitingAssignment && !isTerminal && (
                <div className="mt-4 rounded-xl border border-[#E2EAF5] bg-[#F7F9FC] p-3">
                    <div className="flex items-start gap-2">
                        <Clock
                            size={15}
                            className="mt-0.5 shrink-0 text-[#7185A8]"
                        />

                        <p className="text-[10px] leading-[18px] text-[#7185A8]">
                            {currentStatus === "PENDING"
                                ? "Nhà cung cấp sẽ tiếp nhận yêu cầu và bố trí nhân viên phù hợp."
                                : "Nhà cung cấp đang bố trí nhân viên. Thông tin người thực hiện sẽ được cập nhật sau khi phân công."}
                        </p>
                    </div>
                </div>
            )}

            {/* GỌI ĐIỆN - NHẮN TIN - LỊCH SỬ */}

            {workerInfo.hasPerformer && (
                <div className="mt-3 grid grid-cols-3 items-start gap-2">

                    {/* GỌI ĐIỆN */}

                    <div
                        className={`
                            min-w-0
                            ${currentStatus === "COMPLETED" ||
                                isTerminal ||
                                !workerInfo.canContactStaff
                                ? "cursor-not-allowed opacity-45"
                                : ""
                            }
                        `}
                        inert={
                            currentStatus === "COMPLETED" ||
                                isTerminal ||
                                !workerInfo.canContactStaff
                                ? true
                                : undefined
                        }
                        aria-disabled={
                            currentStatus === "COMPLETED" ||
                            isTerminal ||
                            !workerInfo.canContactStaff
                        }
                    >
                        <BookingCallButton
                            bookingId={booking.bookingId}
                            bookingStatus={booking.status}
                            fullWidth
                        />
                    </div>

                    {/* NHẮN TIN */}

                    <button
                        type="button"
                        onClick={onOpenChat}
                        disabled={
                            currentStatus === "COMPLETED" ||
                            isTerminal ||
                            !workerInfo.canContactStaff
                        }
                        className="
                            flex h-10 min-h-10 max-h-10
                            w-full min-w-0
                            items-center justify-center gap-1.5
                            rounded-lg border border-blue-200
                            bg-white px-2
                            text-[11px] font-bold text-blue-600
                            transition-colors hover:bg-blue-50
                            disabled:cursor-not-allowed
                            disabled:opacity-45
                        "
                    >
                        <MessageCircle
                            size={15}
                            className="shrink-0"
                        />

                        <span className="whitespace-nowrap">
                            Nhắn tin
                        </span>
                    </button>

                    {/* LỊCH SỬ CUỘC GỌI */}

                    <BookingCallHistory
                        key={booking.bookingId}
                        bookingId={booking.bookingId}
                        viewerId={booking.customerId}
                        compact
                    />

                </div>
            )}
        </section>
    );
}

// ============================================================
// PUBLIC WORKER PROFILE MODAL
// ============================================================
function BookingWorkerModal({ booking, workerInfo, currentStatus, onClose, onOpenChat }) {
    const dialogRef = useRef(null);
    const closeRef = useRef(null);
    const [avatarFailed, setAvatarFailed] = useState(false);
    useEffect(() => {
        setAvatarFailed(false);
    }, [workerInfo.avatar]);

    const canContact =
        workerInfo.hasPerformer &&
        workerInfo.canContactStaff &&
        currentStatus !== "COMPLETED" &&
        !TERMINAL_STATUSES.includes(currentStatus);

    useEffect(() => {
        const previous = document.activeElement;
        closeRef.current?.focus();
        const oldOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const handleKey = (event) => {
            if (event.key === "Escape") onClose();
            if (event.key === "Tab") {
                const nodes = dialogRef.current?.querySelectorAll('button:not([disabled]), [href], [tabindex="0"]');
                if (!nodes?.length) return;
                const first = nodes[0], last = nodes[nodes.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault(); last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault(); first.focus();
                }
            }
        };
        document.addEventListener("keydown", handleKey);
        return () => {
            document.body.style.overflow = oldOverflow;
            document.removeEventListener("keydown", handleKey);
            previous?.focus?.();
        };
    }, [onClose]);

    // Missing statistics remain unknown; zero is a valid confirmed count.
    const formatCount = (value) => {
        if (value == null || value === "") return "—";
        const number = Number(value);
        return Number.isSafeInteger(number) && number >= 0
            ? number.toLocaleString("vi-VN")
            : "—";
    };
    const score = Number(workerInfo.rating);
    const ratingLabel = workerInfo.rating != null &&
        workerInfo.rating !== "" &&
        Number.isFinite(score) && score > 0 && score <= 5 &&
        !(workerInfo.reviewCount != null && Number(workerInfo.reviewCount) === 0)
        ? `${score.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}/5`
        : "—";

    return createPortal(
        <div
            className="fixed inset-0 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
            style={{ position: "fixed", inset: 0, zIndex: 9999 }}
            onClick={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section
                ref={dialogRef}
                role="dialog"
                aria-modal="true"
                aria-labelledby="worker-profile-title"
                className="w-full max-w-[420px] max-h-[calc(100dvh-32px)] overflow-y-auto rounded-2xl bg-white text-[#2F416D] shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-[#E8EEF6] px-4 py-3">
                    <h2 id="worker-profile-title" className="text-sm font-bold">
                        Thông tin người thực hiện
                    </h2>
                    <button
                        ref={closeRef}
                        type="button"
                        onClick={onClose}
                        aria-label="Đóng thông tin người thực hiện"
                        className="rounded-lg p-2 hover:bg-[#EDF3FB]"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="p-5 text-center">
                    {workerInfo.avatar && !avatarFailed ? (
                        <img
                            src={resolveApiUrl(workerInfo.avatar)}
                            alt={workerInfo.name}
                            onError={() => setAvatarFailed(true)}
                            className="mx-auto h-24 w-24 rounded-full border border-[#DCE5F1] object-cover"
                        />
                    ) : (
                        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#EAF0F9]">
                            <UserRound size={38} />
                        </div>
                    )}
                    <h3 className="mt-3 break-words text-base font-bold">
                        {workerInfo.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#71829E]">
                        {workerInfo.role}
                    </p>
                    {workerInfo.identityVerified === true && (
                        <div className="mt-2 flex items-center justify-center gap-1.5 text-xs font-semibold text-emerald-700">
                            <ShieldCheck size={15} />
                            Đã xác minh danh tính
                        </div>
                    )}
                    <div className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold">
                        <BriefcaseBusiness size={15} className="shrink-0 text-[#587C8D]" />
                        <span className="break-words">{booking.providerName || "Nhà cung cấp"}</span>
                    </div>
                </div>

                <div className="grid grid-cols-3 divide-x divide-[#DCE5F1] border-y border-[#E8EEF6] bg-[#F7F9FC] py-4 text-center">
                    <div className="flex min-w-0 flex-col items-center gap-2 px-1">
                        <Star size={19} className="fill-amber-400 text-amber-400" />
                        <strong className="text-lg tabular-nums">{ratingLabel}</strong>
                        <span className="text-[10px] text-[#71829E]">Điểm đánh giá</span>
                    </div>
                    <div className="flex min-w-0 flex-col items-center gap-2 px-1">
                        <MessageCircle size={19} className="text-[#587C8D]" />
                        <strong className="text-lg tabular-nums">{formatCount(workerInfo.reviewCount)}</strong>
                        <span className="text-[10px] text-[#71829E]">Lượt đánh giá</span>
                    </div>
                    <div className="flex min-w-0 flex-col items-center gap-2 px-1">
                        <ClipboardCheck size={19} className="text-[#587C8D]" />
                        <strong className="text-lg tabular-nums">{formatCount(workerInfo.completedCount)}</strong>
                        <span className="text-[10px] text-[#71829E]">Đơn hoàn thành</span>
                    </div>
                </div>

                <div className="p-4">
                    {canContact ? (
                        <div className="grid grid-cols-2 gap-2">
                            <BookingCallButton
                                bookingId={booking.bookingId}
                                bookingStatus={booking.status}
                                fullWidth
                            />
                            <button
                                type="button"
                                onClick={onOpenChat}
                                className="flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#2F416D] px-3 text-xs font-bold text-white hover:bg-[#24365C]"
                            >
                                <MessageCircle size={16} />
                                Nhắn tin
                            </button>
                        </div>
                    ) : (
                        <p className="text-center text-xs text-[#71829E]">
                            Hiện không thể gọi điện hoặc nhắn tin với người thực hiện của đơn này.
                        </p>
                    )}
                    {canContact && (
                        <p className="mt-3 text-center text-[10px] text-[#8292AB]">
                            Liên hệ thông qua hệ thống Ocean
                        </p>
                    )}
                </div>
            </section>
        </div>,
        document.body
    );
}

// ============================================================
// REVIEW IMAGE PREVIEW
// ============================================================

function ReviewImagePreview({
    file,
    index,
    onRemove,
    onPreview,
}) {
    const imageRef = useRef(null);

    useEffect(() => {
        const image = imageRef.current;
        if (!image) return;

        const url = URL.createObjectURL(file);
        image.src = url;

        return () => {
            image.removeAttribute("src");
            URL.revokeObjectURL(url);
        };
    }, [file]);

    return (
        <div className="relative h-20 w-20 overflow-hidden rounded-lg border border-[#DCE5F1] bg-[#F1F5F9]">
            <button
                type="button"
                onClick={() => {
                    const src = imageRef.current?.getAttribute("src");
                    if (src) onPreview(src);
                }}
                className="h-full w-full"
            >
                <img
                    ref={imageRef}
                    alt={`Ảnh đánh giá ${index + 1}`}
                    className="h-full w-full object-cover"
                />
            </button>

            <button
                type="button"
                onClick={onRemove}
                className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white"
            >
                <X size={11} />
            </button>
        </div>
    );
}
// ============================================================
// COMPLAINT HELPERS
// ============================================================

const COMPLAINT_STATUS_LABELS = {
    PENDING: "Chờ xử lý",
    UNDER_REVIEW: "Đang xem xét",
    RESOLVED: "Đã giải quyết",
    REJECTED: "Đã từ chối",
    CANCELLED: "Đã hủy",
    CLOSED: "Đã đóng",
};

async function getComplaintByBookingId(token, bookingId, signal) {
    if (!token || !bookingId) {
        throw new Error("Thiếu thông tin xác thực.");
    }

    const baseUrl = String(API_BASE_URL || "").replace(/\/$/, "");

    const response = await fetch(
        `${baseUrl}/api/complaints/my`,
        {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
            },
            signal,
        }
    );

    if (!response.ok) {
        throw new Error(
            "Không thể tải thông tin khiếu nại."
        );
    }

    const data = await response.json();

    const complaints = Array.isArray(data)
        ? data
        : Array.isArray(data?.content)
            ? data.content
            : [];

    return (
        complaints.find(
            (item) =>
                String(item.bookingId) === String(bookingId)
        ) || null
    );
}
// ============================================================
// BOOKING COMPLAINT SECTION
// ============================================================

function BookingComplaintSection({
    booking,
    complaint,
    loading,
    error,
    now,
    onCreate,
    onView,
    onRetry,
}) {
    const completedEvent = sortHistory(
        booking?.statusHistory
    ).find(
        (event) =>
            event.eventType === "BOOKING_COMPLETED" ||
            event.newStatus === "COMPLETED"
    );

    const completedAt =
        parseDate(booking?.completedAt) ||
        parseDate(getHistoryChangedAt(completedEvent));

    const deadline = completedAt
        ? completedAt.getTime() + 48 * 60 * 60 * 1000
        : null;

    const hasComplaint = complaint?.complaintId != null;

    const expired =
        deadline !== null &&
        now > deadline;

    const canCreate =
        !loading &&
        !error &&
        !hasComplaint &&
        deadline !== null &&
        !expired;

    const status = String(
        complaint?.status || ""
    ).toUpperCase();

    const statusStyle = {
        PENDING: "bg-amber-50 text-amber-700",
        UNDER_REVIEW: "bg-blue-50 text-blue-700",
        RESOLVED: "bg-emerald-50 text-emerald-700",
        REJECTED: "bg-rose-50 text-rose-600",
        CANCELLED: "bg-slate-100 text-slate-600",
        CLOSED: "bg-slate-100 text-slate-600",
    };

    return (
        <section className={`${CARD_CLASS} mt-1 p-3.5`}>
            <SectionTitle
                icon={Headset}
                title="Khiếu nại"
            />

            <div className="mt-3 border-t border-[#E8EEF6] pt-3">
                {loading ? (
                    <p className="py-2 text-[10px] text-[#8292AB]">
                        Đang tải thông tin khiếu nại...
                    </p>
                ) : error ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[10px] text-rose-600">
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={onRetry}
                            className="text-[10px] font-bold text-[#2F416D] hover:underline"
                        >
                            Thử lại
                        </button>
                    </div>
                ) : hasComplaint ? (
                    <button
                        type="button"
                        onClick={onView}
                        className="group flex w-full items-center gap-3 rounded-lg border border-[#E5EBF4] bg-[#FAFBFD] px-3 py-2.5 text-left transition hover:border-[#C4D2E5] hover:bg-[#F4F7FC]"
                    >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EDF3FB] text-[#2F416D]">
                            <FileText size={15} />
                        </div>

                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="min-w-0 truncate text-[11px] font-extrabold text-[#2F416D]">
                                    {complaint.title ||
                                        "Khiếu nại dịch vụ"}
                                </p>

                                <span
                                    className={`rounded-md px-2 py-0.5 text-[9px] font-semibold ${statusStyle[status] ||
                                        "bg-slate-100 text-slate-600"
                                        }`}
                                >
                                    {COMPLAINT_STATUS_LABELS[status] ||
                                        status}
                                </span>
                            </div>

                            <p
                                className="mt-1 overflow-hidden text-[10px] leading-[17px] text-[#7485A2]"
                                style={{
                                    display: "-webkit-box",
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: "vertical",
                                }}
                            >
                                {complaint.description ||
                                    "Nhấn để xem chi tiết khiếu nại."}
                            </p>

                            <p className="mt-1 text-[9px] text-[#94A3B8]">
                                Mã #{complaint.complaintId}
                                {" · "}
                                {formatDateTime(complaint.createdAt)}
                            </p>
                        </div>

                        <ChevronRight
                            size={17}
                            className="shrink-0 text-[#94A3B8] transition group-hover:text-[#2F416D]"
                        />
                    </button>
                ) : (
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold text-[#2F416D]">
                                {expired
                                    ? "Đã hết thời hạn gửi khiếu nại"
                                    : !completedAt
                                        ? "Chưa xác định thời hạn khiếu nại"
                                        : "Bạn cần hỗ trợ về đơn dịch vụ?"}
                            </p>

                            <p className="mt-1 text-[10px] leading-4 text-[#8292AB]">
                                {expired
                                    ? "Thời hạn gửi khiếu nại là 48 giờ kể từ khi hoàn thành dịch vụ."
                                    : "Bạn có thể gửi khiếu nại trong vòng 48 giờ sau khi hoàn thành."}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={onCreate}
                            disabled={!canCreate}
                            className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#2F416D] px-3 text-[10px] font-bold text-white transition hover:bg-[#24365C] disabled:cursor-not-allowed disabled:bg-[#E5E9F0] disabled:text-[#9AA6B8]"
                        >
                            <MessageCircle size={13} />
                            Gửi khiếu nại
                        </button>
                    </div>
                )}
            </div>
        </section>
    );
}
// ============================================================
// MAIN PAGE
// ============================================================

export default function BookingDetailPage() {
    const { bookingId } = useParams();
    const { user } = useAuth();

    return (
        <BookingDetailContent
            key={JSON.stringify([bookingId, user?.authId])}
            bookingId={bookingId}
        />
    );
}

function BookingDetailContent({ bookingId }) {
    const navigate = useNavigate();
    const location = useLocation();
    const timelineSectionRef = useRef(null);
    const paymentSectionRef = useRef(null);
    const arrivalConfirmSectionRef = useRef(null);
    const completionConfirmSectionRef = useRef(null);
    const focusHandledRef = useRef(null);
    // Tham chiếu khu vực phản hồi đánh giá.
    const reviewReplySectionRef = useRef(null);

    // Quản lý hiệu ứng nổi bật khi mở từ thông báo.
    const reviewHighlightTimerRef = useRef(null);

    const [isReviewHighlighted, setIsReviewHighlighted] =
        useState(false);
    const paymentHighlightTimerRef = useRef(null);
    const [isPaymentHighlighted, setIsPaymentHighlighted] = useState(false);

    const [searchParams] = useSearchParams();

    const { user, token } = useAuth();

    const bookingReadRef = useRef(null);
    const paymentReadRef = useRef(null);
    const refundReadRef = useRef(null);
    const notificationReadRef = useRef(null);
    const complaintReadRef = useRef(null);

    const [booking, setBooking] = useState(null);
    const [paymentDetail, setPaymentDetail] = useState(null);
    const [refundDetail, setRefundDetail] = useState(null);
    const [refundError, setRefundError] = useState("");
    const [paymentDetailError, setPaymentDetailError] = useState("");
    const [paymentChecking, setPaymentChecking] = useState(true);
    const [paymentClock, setPaymentClock] = useState(() => Date.now());
    const [paymentQrOpen, setPaymentQrOpen] = useState(false);
    const [paymentNotifications, setPaymentNotifications] = useState([]);
    const [paymentNotificationsLoading, setPaymentNotificationsLoading] = useState(Boolean(bookingId));
    const [paymentNotificationsError, setPaymentNotificationsError] = useState("");
    const [showFullHistoryInline, setShowFullHistoryInline] = useState(false);
    const [staffProfile, setStaffProfile] = useState(null);
    const [workerModalOpen, setWorkerModalOpen] = useState(false);
    const closeWorkerModal = useCallback(() => setWorkerModalOpen(false), []);
    const [openingProviderChat, setOpeningProviderChat] = useState(false);
    const providerChatLock = useRef(false);

    const isIndividualProvider =
        String(booking?.providerType || "")
            .trim()
            .toUpperCase() === "INDIVIDUAL";

    const hasConfirmedIndividualProvider =
        isIndividualProvider &&
        [
            "CONFIRMED",
            "ASSIGNED",
            "ON_THE_WAY",
            "ARRIVAL_CONFIRMING",
            "ARRIVED",
            "START_WORK_CONFIRMING",
            "IN_PROGRESS",
            "COMPLETION_CONFIRMING",
            "COMPLETED",
            "BOOM",
        ].includes(
            String(booking?.status || "").toUpperCase()
        );

    const staffId = isIndividualProvider
        ? (
            hasConfirmedIndividualProvider
                ? booking?.providerUserId
                : null
        )
        : booking?.staffUserId;
    const [previousStaffId, setPreviousStaffId] = useState(staffId);
    if (previousStaffId !== staffId) {
        setPreviousStaffId(staffId);
        setWorkerModalOpen(false);
        setStaffProfile(null);
    }

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [showTrackingMap, setShowTrackingMap] =
        useState(false);

    const [showConfirmModal, setShowConfirmModal] =
        useState(false);

    const [showCancelWaitingModal, setShowCancelWaitingModal] =
        useState(false);

    const [showCancelModal, setShowCancelModal] =
        useState(false);

    const [cancelMode, setCancelMode] =
        useState(null); // "PROVIDER_LATE" | "NORMAL"

    const [checkingCancelOnClick, setCheckingCancelOnClick] =
        useState(false);

    const [cancellingBooking, setCancellingBooking] =
        useState(false);

    const [cancelBookingError, setCancelBookingError] =
        useState("");

    // ======================================================
    // PROVIDER LATE CANCELLATION
    // ======================================================
    const [providerLateEligible, setProviderLateEligible] =
        useState(false);

    const [previewImage, setPreviewImage] =
        useState(null);

    const [confirmingMet, setConfirmingMet] =
        useState(false);

    const [confirmingDone, setConfirmingDone] =
        useState(false);

    const [
        cancellingDuringWaiting,
        setCancellingDuringWaiting,
    ] = useState(false);


    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);

    const [review, setReview] = useState("");
    const [reviewImages, setReviewImages] = useState([]);

    const [submittingReview, setSubmittingReview] =
        useState(false);

    const [existingReview, setExistingReview] =
        useState(null);

    const [reviewEligibility, setReviewEligibility] =
        useState(null);

    const [loadingReview, setLoadingReview] =
        useState(true);

    const [reviewLoadError, setReviewLoadError] =
        useState("");

    const [reviewLookupVersion, setReviewLookupVersion] =
        useState(0);

    const [replyOpen, setReplyOpen] = useState(false);
    // Tải lại đánh giá khi khách hàng mở thông báo phản hồi.
    const reviewNotificationKey =
        String(location.state?.focusSection || "")
            .toUpperCase() === "REVIEW"
            ? location.key
            : null;
    // ========================================================
    // COMPLAINT STATE
    // ========================================================

    const [complaint, setComplaint] = useState(null);

    const [loadingComplaint, setLoadingComplaint] =
        useState(false);

    const [complaintError, setComplaintError] =
        useState(null);

    const [showComplaintModal, setShowComplaintModal] =
        useState(false);

    const [
        showComplaintDetailModal,
        setShowComplaintDetailModal,
    ] = useState(false);

    const [complaintNow, setComplaintNow] =
        useState(() => Date.now());

    // ========================================================
    // REVIEW DEADLINE
    // ========================================================

    const reviewRemainingMs = getReviewRemainingMs(
        reviewEligibility,
        paymentClock
    );

    const reviewExpired =
        !existingReview &&
        (
            reviewEligibility?.reviewExpired === true ||

            (
                reviewRemainingMs !== null &&
                reviewRemainingMs <= 0
            )
        );

    const canSubmitReview =
        !loadingReview &&
        !reviewLoadError &&
        !existingReview &&
        !reviewExpired &&
        reviewRemainingMs !== null &&
        reviewEligibility?.canReview === true;

    const reviewRemainingLabel =
        formatReviewRemaining(
            reviewEligibility,
            paymentClock
        );
    // ========================================================
    // LOAD BOOKING
    // ========================================================

    const loadBookingDetail = useCallback(
        async ({ showLoading = false, polling = false } = {}) => {
            if (!bookingId || (polling && bookingReadRef.current)) return null;

            bookingReadRef.current?.abort();
            const controller = new AbortController();
            bookingReadRef.current = controller;

            try {
                const data = await getBookingDetail(bookingId, {
                    signal: controller.signal,
                });

                if (controller.signal.aborted) return null;
                setError(null);

                setBooking((previous) => {
                    if (previous && JSON.stringify(previous) === JSON.stringify(data)) {
                        return previous;
                    }
                    return data;
                });

                return data;
            } catch (err) {
                if (controller.signal.aborted) return null;
                console.error(
                    "LOAD BOOKING DETAIL ERROR",
                    err
                );

                if (showLoading) {
                    setError(
                        "Không thể tải chi tiết đơn."
                    );
                }

                return null;
            } finally {
                if (bookingReadRef.current === controller) {
                    bookingReadRef.current = null;
                    setLoading(false);
                }
            }
        },
        [bookingId]
    );

    const pollingFinished = FINISHED_BOOKING_STATUSES.includes(
        String(booking?.status || "").toUpperCase()
    );

    // ======================================================
    // CHECK PROVIDER LATE ELIGIBILITY
    // ======================================================
    useEffect(() => {
        if (!bookingId) return undefined;

        // Đơn đã kết thúc thì không còn hủy do trễ hẹn.
        if (pollingFinished) {
            setProviderLateEligible(false);
            return undefined;
        }

        let active = true;
        let busy = false;

        const refresh = () => {
            if (!active || busy || document.visibilityState !== "visible") return;
            busy = true;

            checkProviderLateCancelEligibility(bookingId)
                .then((response) => {
                    if (active) {
                        setProviderLateEligible(response?.eligible === true);
                    }
                })
                .catch((err) => {
                    if (!active) return;
                    console.error("CHECK PROVIDER LATE ERROR:", err);
                    setProviderLateEligible(false);
                })
                .finally(() => {
                    busy = false;
                });
        };

        refresh();
        const interval = window.setInterval(refresh, 15000);
        document.addEventListener("visibilitychange", refresh);

        return () => {
            active = false;
            window.clearInterval(interval);
            document.removeEventListener("visibilitychange", refresh);
        };
    }, [bookingId, pollingFinished]);

    useEffect(() => {
        if (!bookingId) return;

        const controller = new AbortController();
        bookingReadRef.current = controller;

        getBookingDetail(bookingId, { signal: controller.signal })
            .then((data) => {
                if (controller.signal.aborted) return;
                setBooking(data);
                setError(null);
            })
            .catch((err) => {
                if (controller.signal.aborted) return;
                console.error("LOAD BOOKING DETAIL ERROR", err);
                setError("Không thể tải chi tiết đơn.");
            })
            .finally(() => {
                if (bookingReadRef.current === controller) {
                    bookingReadRef.current = null;
                    setLoading(false);
                }
            });

        return () => {
            bookingReadRef.current?.abort();
            bookingReadRef.current = null;
        };
    }, [bookingId]);

    // Payment-Service là nguồn xác thực trạng thái thanh toán thực tế.
    const refreshPaymentDetail = useCallback(async ({ polling = false } = {}) => {
        if (!bookingId) return;
        if (polling && paymentReadRef.current) return;
        paymentReadRef.current?.abort();
        const controller = new AbortController();
        paymentReadRef.current = controller;
        try {
            const detail = await fetchBookingPaymentDetail(bookingId, token, controller.signal);
            if (controller.signal.aborted) return;
            setPaymentDetail((previous) =>
                previous && JSON.stringify(previous) === JSON.stringify(detail)
                    ? previous : detail
            );
            setPaymentDetailError("");
        } catch (err) {
            if (controller.signal.aborted) return;
            console.warn("LOAD PAYMENT DETAIL ERROR:", err);
            // Do not mistake a temporary API failure for an expired payment.
            setPaymentDetailError(
                err?.message || "Không thể kiểm tra trạng thái thanh toán."
            );
        } finally {
            if (paymentReadRef.current === controller) {
                paymentReadRef.current = null;
                setPaymentChecking(false);
            }
        }
    }, [bookingId, token]);

    const [previousPaymentToken, setPreviousPaymentToken] = useState(token);
    if (previousPaymentToken !== token) {
        setPreviousPaymentToken(token);
        setPaymentDetail(null);
        setPaymentDetailError("");
        setPaymentChecking(true);
        setRefundDetail(null);
        setRefundError("");
    }

    useEffect(() => {
        if (!bookingId) return;
        void refreshPaymentDetail();
        return () => {
            paymentReadRef.current?.abort();
            paymentReadRef.current = null;
        };
    }, [bookingId, refreshPaymentDetail]);

    // Tạm dừng khi tab bị ẩn và không gửi chồng request.
    useEffect(() => {
        let busy = false;
        const poll = async () => {
            if (busy || document.visibilityState !== "visible") return;
            busy = true;
            try {
                await refreshPaymentDetail({ polling: true });
            } finally {
                busy = false;
            }
        };
        const timer = window.setInterval(
            poll,
            pollingFinished ? FINISHED_POLL_MS : 4000
        );
        document.addEventListener("visibilitychange", poll);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", poll);
        };
    }, [refreshPaymentDetail, pollingFinished]);

    // Keep refund details read-only. Payment Service remains the source of truth.
    const refreshRefundDetail = useCallback(async ({ polling = false } = {}) => {
        if (!bookingId || !token) return;
        if (polling && refundReadRef.current) return;
        refundReadRef.current?.abort();
        const controller = new AbortController();
        refundReadRef.current = controller;
        try {
            const data = await fetchBookingRefundDetail(bookingId, token, controller.signal);
            if (controller.signal.aborted) return;
            setRefundDetail((previous) =>
                JSON.stringify(previous) === JSON.stringify(data) ? previous : data
            );
            setRefundError("");
        } catch (err) {
            if (controller.signal.aborted) return;
            console.warn("LOAD REFUND DETAIL ERROR:", err);
            setRefundError(err?.message || "Không tải được hoàn tiền.");
        } finally {
            if (refundReadRef.current === controller) refundReadRef.current = null;
        }
    }, [bookingId, token]);

    useEffect(() => {
        if (!bookingId || !token) return;
        const controller = new AbortController();
        refundReadRef.current = controller;

        fetchBookingRefundDetail(bookingId, token, controller.signal)
            .then((data) => {
                if (controller.signal.aborted) return;
                setRefundDetail(data);
                setRefundError("");
            })
            .catch((err) => {
                if (controller.signal.aborted) return;
                console.warn("LOAD REFUND DETAIL ERROR:", err);
                setRefundError(err?.message || "Không tải được hoàn tiền.");
            })
            .finally(() => {
                if (refundReadRef.current === controller) {
                    refundReadRef.current = null;
                }
            });

        return () => {
            refundReadRef.current?.abort();
            refundReadRef.current = null;
        };
    }, [bookingId, token]);

    // Cập nhật điều kiện hết hạn mà không phải reload Booking.
    useEffect(() => {
        const timer = window.setInterval(() => setPaymentClock(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    // Refresh Booking without reloading the page, including Provider updates.
    // Pause while the tab is hidden and prevent overlapping requests.
    useEffect(() => {
        if (!bookingId) return undefined;
        let disposed = false;
        let busy = false;
        const sync = async () => {
            if (disposed || busy || document.visibilityState !== "visible") return;
            busy = true;
            try {
                await loadBookingDetail({ polling: true });
            } finally {
                busy = false;
            }
        };
        const timer = window.setInterval(
            sync,
            pollingFinished ? FINISHED_POLL_MS : 5000
        );
        const onVisible = () => {
            if (document.visibilityState === "visible") void sync();
        };
        document.addEventListener("visibilitychange", onVisible);
        return () => {
            disposed = true;
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", onVisible);
        };
    }, [bookingId, loadBookingDetail, pollingFinished]);

    // ========================================================
    // LOAD PAYMENT NOTIFICATIONS FOR THE CURRENT BOOKING
    // ========================================================

    const loadPaymentNotifications = useCallback(async ({ silent = false } = {}) => {
        if (!bookingId || (silent && notificationReadRef.current)) return;
        const request = {};
        notificationReadRef.current = request;
        // Silent polling avoids inserting/removing a loading line above the map.
        if (!silent) setPaymentNotificationsLoading(true);
        try {
            const events = await getCustomerBookingPaymentNotifications(bookingId);
            if (notificationReadRef.current !== request) return;
            const nextEvents = Array.isArray(events) ? events : [];
            setPaymentNotifications((previous) =>
                JSON.stringify(previous) === JSON.stringify(nextEvents)
                    ? previous : nextEvents
            );
            setPaymentNotificationsError("");
        } catch (err) {
            if (notificationReadRef.current !== request) return;
            console.error("LOAD PAYMENT NOTIFICATION HISTORY ERROR", err);
            // Keep existing data and avoid changing the layout on transient polling errors.
            if (!silent) {
                setPaymentNotificationsError(
                    err?.message || "Không thể tải lịch sử thanh toán."
                );
            }
        } finally {
            if (notificationReadRef.current === request) {
                notificationReadRef.current = null;
                if (!silent) setPaymentNotificationsLoading(false);
            }
        }
    }, [bookingId]);

    useEffect(() => {
        if (!bookingId) return;
        const request = {};
        notificationReadRef.current = request;

        getCustomerBookingPaymentNotifications(bookingId)
            .then((events) => {
                if (notificationReadRef.current !== request) return;
                setPaymentNotifications(Array.isArray(events) ? events : []);
                setPaymentNotificationsError("");
            })
            .catch((err) => {
                if (notificationReadRef.current !== request) return;
                console.error("LOAD PAYMENT NOTIFICATION HISTORY ERROR", err);
                setPaymentNotificationsError(err?.message || "Không thể tải lịch sử thanh toán.");
            })
            .finally(() => {
                if (notificationReadRef.current === request) {
                    notificationReadRef.current = null;
                    setPaymentNotificationsLoading(false);
                }
            });

        return () => {
            notificationReadRef.current = null;
        };
    }, [bookingId]);

    useEffect(() => {
        if (!bookingId) return undefined;
        let busy = false;
        const refresh = async () => {
            if (busy || document.visibilityState !== "visible") return;
            busy = true;
            try {
                await Promise.allSettled([
                    refreshRefundDetail({ polling: true }),
                    loadPaymentNotifications({ silent: true }),
                ]);
            } finally {
                busy = false;
            }
        };
        const timer = window.setInterval(
            refresh,
            pollingFinished ? FINISHED_POLL_MS : 8000
        );
        document.addEventListener("visibilitychange", refresh);
        return () => {
            window.clearInterval(timer);
            document.removeEventListener("visibilitychange", refresh);
        };
    }, [bookingId, pollingFinished, refreshRefundDetail, loadPaymentNotifications]);

    // From payment notification: scroll to the payment block only.
    // Keep the legacy timeline focus for other existing callers.
    useEffect(() => {
        const focusSection = String(location.state?.focusSection || "").toUpperCase();
        if (!booking || !bookingId) return;

        if (["ARRIVAL_CONFIRMATION", "COMPLETION_CONFIRMATION"].includes(focusSection)) {
            const expectedStatus = focusSection === "ARRIVAL_CONFIRMATION"
                ? "ARRIVAL_CONFIRMING" : "COMPLETION_CONFIRMING";
            if (String(booking.status || "").toUpperCase() !== expectedStatus) return;
            const target = focusSection === "ARRIVAL_CONFIRMATION"
                ? arrivalConfirmSectionRef.current : completionConfirmSectionRef.current;
            if (!target) return;
            const key = `${focusSection}:${bookingId}:${location.key}`;
            if (focusHandledRef.current === key) return;
            const frame = window.requestAnimationFrame(() => {
                target.scrollIntoView({ behavior: "smooth", block: "center" });
                focusHandledRef.current = key;
            });
            return () => window.cancelAnimationFrame(frame);
        }

        if (focusSection === "PAYMENT") {
            const key = `PAYMENT:${bookingId}:${location.key}`;
            if (focusHandledRef.current === key) return;
            if (!paymentSectionRef.current) return;

            const frame = window.requestAnimationFrame(() => {
                const target = paymentSectionRef.current;
                if (!target) return;
                target.scrollIntoView({ behavior: "smooth", block: "center" });
                focusHandledRef.current = key;
                setIsPaymentHighlighted(true);
                if (paymentHighlightTimerRef.current) {
                    window.clearTimeout(paymentHighlightTimerRef.current);
                }
                paymentHighlightTimerRef.current = window.setTimeout(() => {
                    setIsPaymentHighlighted(false);
                    paymentHighlightTimerRef.current = null;
                }, 4000);
            });
            return () => window.cancelAnimationFrame(frame);
        }

        if (focusSection !== "PAYMENT_REFUND" || paymentNotificationsLoading) return;
        const focusId = location.state?.focusNotificationId ?? "latest";
        const key = `TIMELINE:${bookingId}:${focusId}:${location.key}`;
        if (focusHandledRef.current === key) return;
        focusHandledRef.current = key;
        setShowFullHistoryInline(true);
        let secondFrame;
        const firstFrame = window.requestAnimationFrame(() => {
            secondFrame = window.requestAnimationFrame(() => {
                const target = focusId !== "latest"
                    ? [...(timelineSectionRef.current?.querySelectorAll("[data-payment-notification-id]") || [])]
                        .find(node => node.getAttribute("data-payment-notification-id") === String(focusId))
                    : null;
                (target || timelineSectionRef.current)?.scrollIntoView({
                    behavior: "smooth", block: "center",
                });
            });
        });
        return () => {
            window.cancelAnimationFrame(firstFrame);
            if (secondFrame != null) window.cancelAnimationFrame(secondFrame);
        };
    }, [location.key, location.state, booking, bookingId, paymentNotificationsLoading]);

    // Clear the highlight timer when leaving Booking Detail.
    useEffect(() => () => {
        if (paymentHighlightTimerRef.current) {
            window.clearTimeout(paymentHighlightTimerRef.current);
        }
    }, []);

    // ========================================================
    // LOAD STAFF PROFILE AND STATISTICS
    // ========================================================

    useEffect(() => {
        if (!staffId || !token) return;

        let active = true;

        const controller = new AbortController();

        const loadStaff = async () => {
            const [
                profileResult,
                reviewResult,
                bookingResult,
            ] = await Promise.allSettled([
                getUserInfoById(staffId, {
                    signal: controller.signal,
                }),

                isIndividualProvider
                    ? Promise.resolve(null)
                    : getStaffReviews(token, staffId),

                isIndividualProvider
                    ? Promise.resolve(null)
                    : getStaffBookings(staffId),
            ]);

            if (!active) return;

            let profile = {};
            let rating = null;
            let reviewCount = null;
            let completedBookings = null;

            // =============================================
            // 1. THÔNG TIN CÁ NHÂN
            // =============================================

            if (profileResult.status === "fulfilled") {
                profile =
                    profileResult.value?.data ??
                    profileResult.value ??
                    {};
            } else {
                console.error(
                    "LOAD STAFF PROFILE ERROR:",
                    profileResult.reason
                );
            }

            // =============================================
            // 2. THỐNG KÊ ĐÁNH GIÁ NHÂN VIÊN
            // =============================================

            if (reviewResult.status === "fulfilled") {
                const data =
                    reviewResult.value?.data ??
                    reviewResult.value;

                const reviews = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.content)
                        ? data.content
                        : null;

                if (reviews !== null) {
                    const validRatings = reviews
                        .filter(
                            (item) =>
                                item?.rating != null &&
                                item.rating !== ""
                        )
                        .map((item) => Number(item.rating))
                        .filter(
                            (value) =>
                                Number.isFinite(value) &&
                                value >= 1 &&
                                value <= 5
                        );

                    const totalReviews = Number(
                        data?.totalElements ?? reviews.length
                    );

                    reviewCount = totalReviews;

                    // Chỉ tính trung bình khi có đầy đủ đánh giá.
                    if (
                        totalReviews === reviews.length &&
                        validRatings.length === reviews.length
                    ) {
                        rating = validRatings.length > 0
                            ? validRatings.reduce(
                                (sum, value) => sum + value,
                                0
                            ) / validRatings.length
                            : null;
                    }
                }

                // Ưu tiên thống kê tổng hợp nếu API cung cấp.
                rating =
                    data?.ratingAvg ??
                    data?.averageRating ??
                    rating;

                reviewCount =
                    data?.ratingCount ??
                    data?.reviewCount ??
                    reviewCount;

            } else {
                console.error(
                    "LOAD STAFF REVIEWS ERROR:",
                    reviewResult.reason
                );
            }

            // =============================================
            // 3. THỐNG KÊ ĐƠN ĐÃ HOÀN THÀNH
            // =============================================

            if (bookingResult.status === "fulfilled") {
                const data =
                    bookingResult.value?.data ??
                    bookingResult.value;

                const bookings = Array.isArray(data)
                    ? data
                    : Array.isArray(data?.content)
                        ? data.content
                        : null;

                if (
                    bookings !== null &&
                    Number(
                        data?.totalElements ?? bookings.length
                    ) === bookings.length
                ) {
                    completedBookings = bookings.filter(
                        (item) =>
                            String(item?.status || "")
                                .toUpperCase() === "COMPLETED"
                    ).length;
                }

            } else {
                console.error(
                    "LOAD STAFF BOOKINGS ERROR:",
                    bookingResult.reason
                );
            }

            // =============================================
            // 4. TỔNG HỢP THÔNG TIN HIỂN THỊ
            // =============================================

            setStaffProfile({
                ...profile,

                avatarUrl:
                    profile.avatarUrl ||
                    profile.avatar ||
                    null,

                rating,

                reviewCount,

                completedBookings,
            });
        };

        void loadStaff();

        return () => {
            active = false;
            controller.abort();
        };

    }, [
        staffId,
        token,
        booking?.status,
        reviewLookupVersion,
    ]);

    // ========================================================
    // LOAD MY REVIEW
    // ========================================================
    const reviewBookingId = booking?.bookingId;
    const reviewBookingStatus = booking?.status;
    const reviewCustomerId = user?.authId;
    const reviewKey = JSON.stringify([
        token,
        reviewCustomerId,
        reviewBookingId,
        reviewBookingStatus,
        reviewLookupVersion,
        reviewNotificationKey,
    ]);
    const [previousReviewKey, setPreviousReviewKey] = useState(reviewKey);
    if (previousReviewKey !== reviewKey) {
        setPreviousReviewKey(reviewKey);
        setExistingReview(null);
        setReviewEligibility(null);
        setReviewLoadError("");
        setLoadingReview(true);

        setRating(0);
        setReview("");
        setReviewImages([]);
        setReplyOpen(false);
    }

    useEffect(() => {
        let active = true;
        const controller = new AbortController();

        const loadReview = async () => {

            if (
                !token ||
                !reviewCustomerId ||
                !reviewBookingId ||
                reviewBookingStatus !== "COMPLETED"
            ) {

                return;
            }

            try {

                // =============================================
                // 1. KIỂM TRA QUYỀN ĐÁNH GIÁ
                // =============================================

                const eligibilityData =
                    await getReviewEligibility(
                        token,
                        reviewBookingId,
                        { signal: controller.signal }
                    );

                if (!active) return;

                const eligibility = {
                    ...eligibilityData,
                    receivedAt: Date.now(),
                };

                setReviewEligibility(eligibility);

                // =============================================
                // 2. CHƯA CÓ ĐÁNH GIÁ
                // =============================================

                if (!eligibility.reviewed) {

                    setExistingReview(null);

                    return;
                }

                // =============================================
                // 3. LẤY ĐÁNH GIÁ HIỆN CÓ
                // =============================================

                const reviewData =
                    await getMyReviewByBookingId(
                        token,
                        reviewBookingId,
                        { signal: controller.signal }
                    );

                if (!active) return;

                if (
                    !reviewData ||
                    String(reviewData.userId) !==
                    String(reviewCustomerId)
                ) {

                    setReviewLoadError(
                        "Dữ liệu đánh giá của đơn dịch vụ không nhất quán."
                    );

                    return;
                }

                setExistingReview(reviewData);

                setRating(
                    reviewData.rating || 0
                );

                setReview(
                    reviewData.comment || ""
                );

            } catch (err) {

                if (!active) return;

                const status = err?.response?.status;

                if (status === 409) {

                    setReviewLoadError(
                        "Dữ liệu đánh giá của đơn dịch vụ không nhất quán. Vui lòng liên hệ hỗ trợ."
                    );

                } else if (status === 403) {

                    setReviewLoadError(
                        "Bạn không có quyền xem đánh giá của đơn này."
                    );

                } else if (status === 401) {

                    setReviewLoadError(
                        "Vui lòng đăng nhập lại để xem đánh giá."
                    );

                } else {

                    setReviewLoadError(
                        "Không thể tải thông tin đánh giá. Vui lòng thử lại."
                    );
                }

            } finally {

                if (active) {
                    setLoadingReview(false);
                }
            }
        };

        void loadReview();

        return () => {
            active = false;
            controller.abort();
        };

    }, [
        token,
        reviewCustomerId,
        reviewBookingId,
        reviewBookingStatus,
        reviewLookupVersion,
        reviewNotificationKey,
    ]);

    // Tự động mở phản hồi khi truy cập từ thông báo.
    useEffect(() => {
        if (!reviewNotificationKey || loadingReview) {
            return;
        }

        if (
            !existingReview?.reply ||
            String(existingReview.bookingId) !== String(bookingId)
        ) {
            return;
        }

        const key =
            `REVIEW:${bookingId}:${reviewNotificationKey}`;

        if (focusHandledRef.current === key) {
            return;
        }

        setReplyOpen(true);

        if (!replyOpen) {
            return;
        }

        const frame = window.requestAnimationFrame(() => {
            const target = reviewReplySectionRef.current;

            if (!target) {
                return;
            }

            focusHandledRef.current = key;

            target.scrollIntoView({
                behavior: "smooth",
                block: "center",
            });

            setIsReviewHighlighted(true);

            if (reviewHighlightTimerRef.current) {
                window.clearTimeout(
                    reviewHighlightTimerRef.current
                );
            }

            reviewHighlightTimerRef.current =
                window.setTimeout(() => {
                    setIsReviewHighlighted(false);
                    reviewHighlightTimerRef.current = null;
                }, 4000);
        });

        return () => {
            window.cancelAnimationFrame(frame);
        };

    }, [
        reviewNotificationKey,
        bookingId,
        existingReview,
        loadingReview,
        replyOpen,
    ]);

    // Dọn dẹp bộ đếm hiệu ứng khi rời trang.
    useEffect(() => {
        return () => {
            if (reviewHighlightTimerRef.current) {
                window.clearTimeout(
                    reviewHighlightTimerRef.current
                );
            }
        };
    }, []);

    // ========================================================
    // LOAD COMPLAINT
    // ========================================================

    const complaintBookingId = booking?.bookingId;
    const complaintStatus = booking?.status;
    const canLoadComplaint = Boolean(token && bookingId && complaintStatus === "COMPLETED");
    const complaintKey = JSON.stringify([token, complaintBookingId, complaintStatus]);
    const [previousComplaintKey, setPreviousComplaintKey] = useState(complaintKey);

    if (previousComplaintKey !== complaintKey) {
        setPreviousComplaintKey(complaintKey);
        setComplaint(null);
        setComplaintError(null);
        setLoadingComplaint(canLoadComplaint);
    }

    const loadComplaint = useCallback(async () => {
        if (!token || !bookingId) return;
        complaintReadRef.current?.abort();
        const controller = new AbortController();
        complaintReadRef.current = controller;
        setLoadingComplaint(true);
        setComplaintError(null);

        try {
            const data = await getComplaintByBookingId(token, bookingId, controller.signal);
            if (!controller.signal.aborted) setComplaint(data);
        } catch (err) {
            if (controller.signal.aborted) return;
            console.error("LOAD COMPLAINT ERROR", err);
            setComplaintError(err?.message || "Không thể tải thông tin khiếu nại.");
        } finally {
            if (complaintReadRef.current === controller) {
                complaintReadRef.current = null;
                setLoadingComplaint(false);
            }
        }
    }, [token, bookingId]);

    useEffect(() => {
        if (!canLoadComplaint) return;
        const controller = new AbortController();
        complaintReadRef.current = controller;

        getComplaintByBookingId(token, bookingId, controller.signal)
            .then((data) => {
                if (!controller.signal.aborted) setComplaint(data);
            })
            .catch((err) => {
                if (controller.signal.aborted) return;
                console.error("LOAD COMPLAINT ERROR", err);
                setComplaintError(err?.message || "Không thể tải thông tin khiếu nại.");
            })
            .finally(() => {
                if (complaintReadRef.current === controller) {
                    complaintReadRef.current = null;
                    setLoadingComplaint(false);
                }
            });

        return () => {
            complaintReadRef.current?.abort();
            complaintReadRef.current = null;
        };
    }, [canLoadComplaint, token, bookingId, complaintBookingId]);

    useEffect(() => {
        if (booking?.status !== "COMPLETED") {
            return undefined;
        }

        const interval = window.setInterval(() => {
            setComplaintNow(Date.now());
        }, 30000);

        return () => window.clearInterval(interval);
    }, [booking?.status]);

    // ========================================================
    // COMPLAINT ACTIONS
    // ========================================================

    const handleOpenCreateComplaint = async () => {
        if (!booking || booking.status !== "COMPLETED") {
            return;
        }

        const completedEvent = sortHistory(
            booking.statusHistory
        ).find(
            (event) =>
                event.eventType === "BOOKING_COMPLETED" ||
                event.newStatus === "COMPLETED"
        );

        const completedAt =
            parseDate(booking.completedAt) ||
            parseDate(getHistoryChangedAt(completedEvent));

        if (
            !completedAt ||
            Date.now() >
            completedAt.getTime() + 48 * 60 * 60 * 1000
        ) {
            return;
        }

        try {
            setLoadingComplaint(true);
            setComplaintError(null);

            const existing = await getComplaintByBookingId(
                token,
                booking.bookingId
            );

            if (existing) {
                setComplaint(existing);
                return;
            }

            setShowComplaintModal(true);
        } catch (err) {
            setComplaintError(
                err?.message ||
                "Không thể kiểm tra khiếu nại."
            );
        } finally {
            setLoadingComplaint(false);
        }
    };

    const handleComplaintCreated = async () => {
        await loadComplaint();
    };

    const handleCloseComplaintDetail = async () => {
        setShowComplaintDetailModal(false);
        await loadComplaint();
    };

    if (booking?.status !== "ARRIVAL_CONFIRMING" && showCancelWaitingModal) {
        setShowCancelWaitingModal(false);
    }

    const trackingQuery = searchParams.toString();
    const [previousTrackingQuery, setPreviousTrackingQuery] = useState(null);
    if (previousTrackingQuery !== trackingQuery) {
        setPreviousTrackingQuery(trackingQuery);
        if (searchParams.get("openTracking") === "true") {
            setShowTrackingMap(true);
        }
    }

    // ========================================================
    // WAITING TIMER
    // ========================================================

    const waitingDeadline = parseDate(booking?.arrivalWaitingDeadline)?.getTime();
    const remainingWaitingSeconds =
        booking?.status === "ARRIVAL_CONFIRMING" && Number.isFinite(waitingDeadline)
            ? Math.max(0, Math.ceil((waitingDeadline - paymentClock) / 1000))
            : 0;

    const waitingTimeLabel = useMemo(() => {
        const minutes = Math.floor(
            remainingWaitingSeconds / 60
        );

        const seconds =
            remainingWaitingSeconds % 60;

        return (
            `${String(minutes).padStart(2, "0")}:` +
            `${String(seconds).padStart(2, "0")}`
        );
    }, [remainingWaitingSeconds]);

    const canCustomerCancelDuringWaiting =
        booking?.status === "ARRIVAL_CONFIRMING" &&
        Boolean(booking.arrivalWaitingDeadline) &&
        remainingWaitingSeconds > 0 &&
        !booking.serviceStartedAt &&
        !booking.noShowProcessedAt;

    // ========================================================
    // CHAT
    // ========================================================

    const handleOpenBookingChat = async () => {

        if (!token || !booking?.bookingId) {
            return;
        }

        const status = String(
            booking?.status || ""
        ).trim().toUpperCase();

        // Không cho liên hệ khi đơn đã kết thúc
        if (
            [
                "COMPLETED",
                "CANCELLED",
                "REJECTED",
                "BOOM",
            ].includes(status)
        ) {
            return;
        }

        // ==================================================
        // NHÀ CUNG CẤP CÁ NHÂN
        // ==================================================

        if (isIndividualProvider) {

            if (!hasConfirmedIndividualProvider) {
                return;
            }

            await handleOpenProviderChat();

            return;
        }

        // ==================================================
        // NHÀ CUNG CẤP TẬP THỂ
        // ==================================================

        if (!booking.staffUserId) {
            alert("Đơn chưa được phân công người thực hiện.");
            return;
        }

        try {

            const response =
                await createBookingStaffCustomerRoom(
                    token,
                    {
                        bookingId: booking.bookingId,
                    }
                );

            const room =
                response?.data || response;

            if (!room?.roomId) {
                throw new Error(
                    "Không nhận được mã phòng chat."
                );
            }

            navigate("/user/chat", {
                state: {
                    openedRoomId: room.roomId,
                },
            });

        } catch (err) {

            console.error(
                "OPEN BOOKING CHAT ERROR",
                err
            );

            alert(
                err?.response?.data?.message ||
                err?.message ||
                "Không thể mở cuộc trò chuyện."
            );
        }
    };

    const handleOpenProviderChat = async () => {
        if (!token || !user?.authId || !booking?.providerId || providerChatLock.current) return;
        providerChatLock.current = true;
        setOpeningProviderChat(true);
        try {
            const response = await createStoreCustomerRoom(token, {
                providerId: Number(booking.providerId),
                customerId: user.authId,
            });
            const room = response?.data || response;
            if (!room?.roomId) throw new Error("Không nhận được mã phòng chat.");
            navigate("/user/chat", { state: { openedRoomId: room.roomId } });
        } catch (err) {
            alert(err?.response?.data?.message || err?.message || "Không thể mở cuộc trò chuyện với nhà cung cấp.");
        } finally {
            providerChatLock.current = false;
            setOpeningProviderChat(false);
        }
    };

    // ========================================================
    // CONFIRM MET
    // ========================================================

    const handleConfirmMet = async () => {
        if (!booking?.bookingId) return;

        try {
            setConfirmingMet(true);

            const response =
                await customerConfirmMet(
                    booking.bookingId
                );

            setBooking((previous) => ({
                ...previous,

                status:
                    response?.status ||
                    response?.bookingStatus ||
                    "ARRIVAL_CONFIRMING",

                customerMetConfirmed: true,

                customerMetConfirmedAt:
                    response?.customerMetConfirmedAt ||
                    response?.confirmedAt ||
                    previous.customerMetConfirmedAt,
            }));

            await loadBookingDetail();

            alert(
                response?.message ||
                "Bạn đã xác nhận gặp người thực hiện."
            );
        } catch (err) {
            console.error(
                "CUSTOMER CONFIRM MET ERROR",
                err
            );

            alert(
                err?.response?.data?.message ||
                err?.message ||
                "Xác nhận gặp thất bại."
            );

            await loadBookingDetail();
        } finally {
            setConfirmingMet(false);
        }
    };


    const handleCancelBooking = async () => {
        if (
            !booking?.bookingId ||
            cancellingBooking ||
            !cancelMode
        ) {
            return;
        }

        try {
            setCancellingBooking(true);
            setCancelBookingError("");

            // Kiểm tra lại ngay trước khi hủy.
            const result =
                await checkProviderLateCancelEligibility(
                    booking.bookingId
                );

            const eligible = result?.eligible === true;

            if (cancelMode === "PROVIDER_LATE") {
                if (!eligible) {
                    setCancelBookingError(
                        "Điều kiện hủy miễn phạt đã thay đổi. " +
                        "Vui lòng đóng thông báo và kiểm tra lại."
                    );

                    await loadBookingDetail();
                    return;
                }

                await cancelBookingBecauseProviderLate(
                    booking.bookingId
                );
            } else {
                // Nếu vừa đủ điều kiện miễn phạt,
                // không hủy theo chính sách thông thường.
                if (eligible) {
                    setCancelBookingError(
                        "Bạn hiện đã đủ điều kiện hủy miễn phạt. " +
                        "Vui lòng đóng thông báo và bấm hủy lại."
                    );

                    setProviderLateEligible(true);
                    return;
                }

                const latestStatus = String(
                    booking.status || ""
                ).toUpperCase();

                if (
                    !CUSTOMER_CANCELLABLE_STATUSES.includes(
                        latestStatus
                    )
                ) {
                    setCancelBookingError(
                        "Đơn hàng không còn đủ điều kiện " +
                        "hủy thông thường."
                    );
                    return;
                }

                if (cancelPenaltyInfo.unknown) {
                    setCancelBookingError(
                        "Chưa xác định được chính sách phạt. " +
                        "Vui lòng thử lại."
                    );
                    return;
                }

                await cancelBooking(booking.bookingId);
            }

            setShowCancelModal(false);
            setCancelMode(null);
            setProviderLateEligible(false);

            await Promise.allSettled([
                loadBookingDetail(),
                refreshPaymentDetail(),
                refreshRefundDetail(),
                loadPaymentNotifications(),
            ]);

            alert(
                cancelMode === "PROVIDER_LATE"
                    ? "Đã hủy đơn miễn phạt thành công."
                    : "Đã hủy đơn hàng thành công."
            );
        } catch (err) {
            console.error("CANCEL BOOKING ERROR:", err);

            setCancelBookingError(
                err?.response?.data?.message ||
                err?.response?.data?.detail ||
                err?.message ||
                "Không thể hủy đơn hàng."
            );

            await loadBookingDetail();
        } finally {
            setCancellingBooking(false);
        }
    };



    const handleOpenCancelModal = async () => {
        if (
            !booking?.bookingId ||
            checkingCancelOnClick ||
            cancellingBooking
        ) {
            return;
        }

        try {
            setCheckingCancelOnClick(true);
            setCancelBookingError("");
            setCancelMode(null);

            const result =
                await checkProviderLateCancelEligibility(
                    booking.bookingId
                );

            const isLate = result?.eligible === true;

            setProviderLateEligible(isLate);
            setCancelMode(
                isLate ? "PROVIDER_LATE" : "NORMAL"
            );

            setShowCancelModal(true);
        } catch (err) {
            console.error("CHECK CANCEL ERROR:", err);

            setCancelBookingError(
                "Không thể kiểm tra điều kiện hủy. " +
                "Vui lòng thử lại."
            );

            // Không mở modal hủy thường khi kiểm tra lỗi.
            setShowCancelModal(false);
        } finally {
            setCheckingCancelOnClick(false);
        }
    };


    // ========================================================
    // CANCEL DURING WAITING
    // ========================================================

    const handleCustomerCancelDuringWaiting = async () => {
        if (
            !booking?.bookingId ||
            !canCustomerCancelDuringWaiting
        ) {
            alert("Đơn không còn đủ điều kiện hủy.");
            return;
        }

        try {
            setCancellingDuringWaiting(true);

            // Luôn kiểm tra miễn phạt trước khi gọi API hủy trong thời gian chờ.
            // Nếu kiểm tra lỗi, dừng hủy thay vì tiếp tục theo luồng có phạt.
            const lateResult =
                await checkProviderLateCancelEligibility(
                    booking.bookingId
                );

            if (lateResult?.eligible === true) {
                setProviderLateEligible(true);
                setCancelMode("PROVIDER_LATE");
                setCancelBookingError("");
                setShowCancelWaitingModal(false);
                setShowCancelModal(true);
                return;
            }

            const response =
                await customerCancelDuringWaiting(
                    booking.bookingId
                );

            setShowCancelWaitingModal(false);

            setBooking((previous) => ({
                ...previous,

                status:
                    response?.status ||
                    response?.bookingStatus ||
                    "CANCELLED",

                customerCancelReported: true,
                customerCancelConfirmed: true,

                customerCancelReportedBy:
                    user?.authId ||
                    previous.customerId,
            }));

            await loadBookingDetail();

            alert(
                response?.message ||
                "Đơn đã được hủy."
            );
        } catch (err) {
            console.error(
                "CUSTOMER CANCEL ERROR",
                err
            );

            alert(
                err?.response?.data?.message ||
                err?.message ||
                "Không thể hủy đơn."
            );

            await loadBookingDetail();
        } finally {
            setCancellingDuringWaiting(false);
        }
    };

    // ========================================================
    // CONFIRM COMPLETE
    // ========================================================

    const handleConfirmDone = async () => {
        if (!booking?.bookingId) return;

        if (
            booking.status !== "COMPLETION_CONFIRMING" ||
            !booking.proofImageUrls?.length
        ) {
            alert(
                "Chỉ có thể xác nhận sau khi nhận ảnh nghiệm thu."
            );
            return;
        }

        try {
            setConfirmingDone(true);

            const response =
                await customerConfirmComplete(
                    booking.bookingId
                );

            setShowConfirmModal(false);

            setBooking((previous) => ({
                ...previous,

                status:
                    response?.status ||
                    response?.bookingStatus ||
                    "COMPLETED",

                completedAt:
                    response?.completedAt ||
                    previous.completedAt,
            }));

            await loadBookingDetail();
        } catch (err) {
            console.error(
                "CUSTOMER CONFIRM COMPLETE ERROR",
                err
            );

            alert(
                err?.response?.data?.message ||
                err?.message ||
                "Xác nhận hoàn thành thất bại."
            );

            await loadBookingDetail();
        } finally {
            setConfirmingDone(false);
        }
    };

    // ========================================================
    // REVIEW
    // ========================================================

    const removeReviewImage = (index) => {
        setReviewImages((previous) =>
            previous.filter((_, i) => i !== index)
        );
    };

    const handleSubmitReview = async () => {

        if (submittingReview) {
            return;
        }

        const remainingMs = getReviewRemainingMs(
            reviewEligibility,
            Date.now()
        );

        if (
            reviewExpired ||
            (
                remainingMs !== null &&
                remainingMs <= 0
            )
        ) {

            alert("Đã hết thời hạn đánh giá dịch vụ.");

            return;
        }

        if (!canSubmitReview || remainingMs === null) {

            alert("Đơn dịch vụ không đủ điều kiện đánh giá.");

            return;
        }

        if (!token || !user?.authId) {

            alert("Vui lòng đăng nhập lại.");
            return;
        }

        if (
            !booking?.bookingId ||
            booking?.status !== "COMPLETED"
        ) {

            alert(
                "Chỉ được đánh giá đơn dịch vụ đã hoàn thành."
            );

            return;
        }

        if (
            String(booking.customerId) !==
            String(user.authId)
        ) {

            alert("Bạn không có quyền đánh giá đơn này.");
            return;
        }

        if (!rating || rating < 1 || rating > 5) {

            alert("Vui lòng chọn số sao đánh giá.");
            return;
        }

        try {

            setSubmittingReview(true);

            const result = await createReview(token, {

                bookingId: booking.bookingId,

                rating,
                comment: review,
                images: reviewImages,
            });

            setExistingReview(result);
            setReviewEligibility((previous) =>
                previous
                    ? {
                        ...previous,
                        reviewed: true,
                        canReview: false,
                        reviewExpired: false,
                        reason: "ALREADY_REVIEWED",
                    }
                    : previous
            );
            setReviewImages([]);
            setReviewLoadError("");

            alert("Gửi đánh giá thành công!");

        } catch (err) {

            console.error(
                "CREATE REVIEW ERROR",
                err
            );

            if (err?.response?.status === 409) {

                setReviewLookupVersion(
                    (previous) => previous + 1
                );
            }

            alert(
                err?.response?.data?.message ||
                err?.response?.data?.detail ||
                "Gửi đánh giá thất bại."
            );

        } finally {

            setSubmittingReview(false);
        }
    };

    // Avoid recreating the map callback on every payment/booking refresh.
    const handleOpenTrackingMap = useCallback(() => {
        setShowTrackingMap(true);
    }, []);

    // ========================================================
    // LOADING
    // ========================================================

    const proofImageUrls = booking?.proofImageUrls;
    const proofImages = useMemo(() =>
        proofImageUrls?.length > 0
            ? proofImageUrls.map(resolveApiUrl)
            : [],
        [proofImageUrls]
    );

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F5F8FC] p-6 text-center text-xs text-[#2F416D]">
                Đang tải chi tiết đơn...
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-[#F5F8FC] p-6 text-center text-xs text-rose-600">
                {error}
            </div>
        );
    }

    if (!booking) {
        return (
            <div className="min-h-screen bg-[#F5F8FC] p-6 text-center text-xs text-rose-600">
                Không tìm thấy đơn dịch vụ.
            </div>
        );
    }

    // ========================================================
    // DERIVED DATA
    // ========================================================

    const currentStatus = String(
        booking.status || ""
    ).toUpperCase();

    // ========================================================
    // ĐIỀU KIỆN HỦY ĐƠN CỦA KHÁCH HÀNG
    // ========================================================

    const canCancelBooking =
        CUSTOMER_CANCELLABLE_STATUSES.includes(currentStatus);

    const cancelPenaltyInfo =
        getCustomerCancelPenaltyInfo(
            booking,
            paymentClock
        );
    const paymentMethod = String(
        booking.paymentMethod || "CASH"
    )
        .trim()
        .toUpperCase();

    const originalPrice =
        Number(booking.basePrice ?? 0);

    const finalPrice = Number(
        booking.finalPrice ??
        booking.totalPrice ??
        originalPrice
    );

    const extraFee =
        Number(booking.extraFee ?? 0);

    const totalPrice = Number(
        booking.totalPrice ??
        finalPrice + extraFee
    );

    const discountAmount = Number(
        booking.discountAmount ??
        Math.max(0, originalPrice - finalPrice)
    );

    const hasDiscount =
        Boolean(booking.hasDiscount) &&
        discountAmount > 0 &&
        originalPrice > finalPrice;



    const canConfirmComplete =
        currentStatus === "COMPLETION_CONFIRMING" &&
        proofImages.length > 0;

    const isCompleted =
        currentStatus === "COMPLETED";

    const isTerminal =
        TERMINAL_STATUSES.includes(currentStatus);

    const effectivePaymentStatus = String(
        paymentDetail?.status || booking.paymentStatus || ""
    ).toUpperCase();

    const paymentExpiration = parsePaymentTimestamp(paymentDetail?.expiredAt);

    const paymentRemainingSeconds =
        Number.isFinite(paymentExpiration)
            ? Math.max(
                0,
                Math.ceil(
                    (paymentExpiration - paymentClock) / 1000
                )
            )
            : null;

    const isSepay = paymentMethod === "SEPAY";
    const paymentConfirmedPending =
        String(paymentDetail?.status || "").toUpperCase() === "PENDING";
    const hasValidExpiration = Number.isFinite(paymentExpiration);
    const isPaymentWithinDeadline =
        hasValidExpiration && paymentExpiration > paymentClock;
    const canOpenPayment = Boolean(
        isSepay &&
        !isTerminal &&
        !paymentChecking &&
        !paymentDetailError &&
        paymentConfirmedPending &&
        String(paymentDetail?.paymentMethod || "").toUpperCase() === "SEPAY" &&
        isPaymentWithinDeadline
    );

    let paymentAvailabilityMessage = "";
    if (isSepay && !canOpenPayment) {
        if (paymentChecking) {
            paymentAvailabilityMessage = "Đang kiểm tra thông tin giao dịch.";
        } else if (effectivePaymentStatus === "EXPIRED") {
            paymentAvailabilityMessage = isTerminal
                ? "Đơn đã tự động hủy vì hết thời hạn thanh toán SePay."
                : "Đã hết thời hạn thanh toán SePay. Hệ thống đang cập nhật trạng thái đơn.";
        } else if (["REFUNDED", "REFUND_PENDING"].includes(effectivePaymentStatus)) {
            paymentAvailabilityMessage = "";
        } else if (isTerminal) {
            paymentAvailabilityMessage = "Đơn đã kết thúc, không thể thanh toán bằng QR.";
        } else if (["PAID", "SUCCESS"].includes(effectivePaymentStatus)) {
            // Đã thanh toán: chỉ hiển thị trạng thái, không còn nút.
            paymentAvailabilityMessage = "";
        } else if (effectivePaymentStatus === "FAILED") {
            paymentAvailabilityMessage = "Giao dịch thanh toán thất bại, không thể sử dụng mã QR cũ.";
        } else if (paymentDetailError) {
            paymentAvailabilityMessage = `Không thể kiểm tra thanh toán: ${paymentDetailError}`;
        } else if (!paymentDetail) {
            paymentAvailabilityMessage = "Chưa lấy được giao dịch SePay. Vui lòng kiểm tra lại.";
        } else if (!hasValidExpiration) {
            paymentAvailabilityMessage = "Chưa xác định được thời hạn QR từ Payment Service.";
        } else if (!isPaymentWithinDeadline) {
            paymentAvailabilityMessage = "QR đã hết thời hạn thanh toán. Vui lòng không chuyển khoản.";
        } else {
            paymentAvailabilityMessage = "Giao dịch hiện không ở trạng thái có thể thanh toán.";
        }
    }

    const canTrack = [
        "ON_THE_WAY",
        "ARRIVAL_CONFIRMING",
    ].includes(currentStatus);

    // New worker identification logic.
    const workerInfo = getBookingWorkerInfo(
        booking,
        staffProfile
    );

    // Kiểm tra đơn đã kết thúc trước khi có người thực hiện.
    const hideWorkerSection =
        currentStatus === "PENDING" ||
        currentStatus === "REJECTED" ||
        (
            currentStatus === "CANCELLED" &&
            !workerInfo.hasPerformer
        );
    const createdAt = getBookingCreatedAt(booking);

    // ========================================================
    // RENDER
    // ========================================================

    return (
        <div className="min-h-screen bg-[#F5F8FC] pb-10 text-[#2F416D]">
            <main className="mx-auto max-w-[1300px] px-3 py-3 sm:px-4">
                {/* HEADER */}

                <div className="mb-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E0E8F3] bg-white text-[#2F416D] shadow-sm hover:bg-[#EDF3FB]"
                        >
                            <ArrowLeft size={17} />
                        </button>

                        <h1 className="text-[18px] font-bold tracking-tight text-[#203257] sm:text-[18px]">
                            Chi tiết đơn
                        </h1>
                    </div>

                </div>

                {/* TWO COLUMNS */}

                <div className="
                    grid grid-cols-1
                    items-start gap-1
                    lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]
                ">
                    {/* LEFT COLUMN */}

                    <div className="flex min-w-0 flex-col gap-1">
                        <div ref={arrivalConfirmSectionRef} className="scroll-mt-28">
                            <BookingProgressTracker
                                booking={booking}
                                onConfirmMet={handleConfirmMet}
                                confirmingMet={confirmingMet}
                                waitingTimeLabel={waitingTimeLabel}
                                canCancel={
                                    canCustomerCancelDuringWaiting
                                }
                                onCancel={() =>
                                    setShowCancelWaitingModal(true)
                                }
                                cancelling={
                                    cancellingDuringWaiting
                                }
                            />
                        </div>

                        {/* ORDER INFORMATION */}

                        <section className={`${CARD_CLASS} p-3.5`}>
                            <SectionTitle
                                icon={FileText}
                                title="Thông tin đơn đặt"
                            />

                            <div className="mt-3 grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                                <OrderInfoRow
                                    icon={FileText}
                                    label="Mã đơn"
                                    value={`${booking.bookingId}`}
                                />

                                <OrderInfoRow
                                    icon={CalendarDays}
                                    label="Thời gian đặt"
                                    value={formatDateTime(createdAt)}
                                />

                                <OrderInfoRow
                                    icon={UserRound}
                                    label="Khách hàng"
                                    value={booking.customerName}
                                />

                                <OrderInfoRow
                                    icon={Phone}
                                    label="Số điện thoại"
                                    value={booking.customerPhone}
                                />

                                <OrderInfoRow
                                    icon={Clock}
                                    label="Thời gian thực hiện"
                                    value={
                                        booking.scheduledTime
                                            ? formatBookingScheduledTime(
                                                booking.scheduledTime,
                                                booking.bookingType
                                            )
                                            : booking.bookingType === "INSTANT"
                                                ? "Đặt ngay"
                                                : "Chưa xác định"
                                    }
                                />

                                <OrderInfoRow
                                    icon={CalendarDays}
                                    label="Loại đơn"
                                    value={
                                        booking.bookingType === "SCHEDULED"
                                            ? "Đặt lịch trước"
                                            : "Đặt ngay"
                                    }
                                />

                                <OrderInfoRow
                                    icon={MapPin}
                                    label="Địa điểm"
                                    value={booking.serviceAddress}
                                    full
                                />

                                {booking.addressNote && (
                                    <OrderInfoRow
                                        icon={FileText}
                                        label="Ghi chú vị trí"
                                        value={booking.addressNote}
                                        full
                                    />
                                )}
                            </div>
                        </section>

                        {/* SERVICE + PAYMENT */}

                        <div className="flex min-w-0 flex-col">
                            <BookingServiceAndPayment
                                booking={{ ...booking, paymentStatus: effectivePaymentStatus || booking.paymentStatus }}
                                onOpenProviderChat={handleOpenProviderChat}
                                openingProviderChat={openingProviderChat}
                                totalPrice={totalPrice}
                                originalPrice={originalPrice}
                                finalPrice={finalPrice}
                                discountAmount={discountAmount}
                                hasDiscount={hasDiscount}
                                paymentMethod={paymentMethod}
                                canOpenPayment={canOpenPayment}
                                paymentRemainingSeconds={paymentRemainingSeconds}
                                onOpenPayment={() => setPaymentQrOpen(true)}
                                paymentAvailabilityMessage={paymentAvailabilityMessage}
                                paymentChecking={paymentChecking}
                                paymentSectionRef={paymentSectionRef}
                                refundDetail={refundDetail}
                                refundError={refundError}
                                isPaymentHighlighted={isPaymentHighlighted}
                                onRetryPaymentDetail={
                                    !isTerminal && effectivePaymentStatus !== "EXPIRED" && paymentDetailError
                                        ? refreshPaymentDetail
                                        : null
                                }
                            />
                        </div>

                        {/* COMPLETION PROOFS */}
                        <div
                            ref={completionConfirmSectionRef}
                            className={`scroll-mt-28 space-y-1 ${canConfirmComplete ? "" : "hidden"
                                }`}
                        >

                            {currentStatus === "COMPLETION_CONFIRMING" && proofImages.length > 0 && (
                                <section className={`${CARD_CLASS} p-3.5`}>
                                    <SectionTitle
                                        icon={CheckCircle2}
                                        title="Ảnh nghiệm thu"
                                        right={
                                            currentStatus ===
                                            "COMPLETION_CONFIRMING" && (
                                                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[9px] font-bold text-amber-700">
                                                    Chờ xác nhận
                                                </span>
                                            )
                                        }
                                    />

                                    <p className="mt-2 text-[10px] leading-5 text-[#71829E]">
                                        Kiểm tra ảnh do người thực hiện gửi
                                        trước khi xác nhận hoàn thành.
                                    </p>

                                    {proofImages.length === 0 && (
                                        <p className="mt-3 text-[10px] text-[#8292AB]">
                                            Chưa có ảnh nghiệm thu.
                                        </p>
                                    )}

                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {proofImages.map((src, index) => (
                                            <button
                                                key={index}
                                                type="button"
                                                onClick={() =>
                                                    setPreviewImage(src)
                                                }
                                                className="group relative h-24 w-24 overflow-hidden rounded-xl border border-[#DCE5F1]"
                                            >
                                                <img
                                                    src={src}
                                                    alt={`Ảnh nghiệm thu ${index + 1}`}
                                                    className="h-full w-full object-cover"
                                                />

                                                <div className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-0 group-hover:opacity-100">
                                                    <ZoomIn
                                                        size={18}
                                                        className="text-white"
                                                    />
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </section>
                            )}

                            {canConfirmComplete && (
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowConfirmModal(true)
                                    }
                                    className="w-full rounded-xl bg-[#2F416D] py-3 text-[12px] font-bold text-white hover:bg-[#24365C]"
                                >
                                    Xác nhận hoàn thành dịch vụ
                                </button>
                            )}
                        </div>

                    </div>

                    {/* RIGHT COLUMN */}

                    <div className="
                        flex min-w-0 flex-col gap-1
                        lg:sticky lg:top-24 lg:self-start
                    ">
                        {/* MOVEMENT HISTORY + MAP */}
                        <section
                            ref={timelineSectionRef}
                            id="booking-order-timeline"
                            className={`${CARD_CLASS} scroll-mt-24 p-3.5`}
                        >
                            <BookingMovementHistory
                                history={booking.statusHistory || []}
                                bookingStatus={currentStatus}
                                cancellationReason={booking.cancellationReason}
                                paymentNotifications={paymentNotifications}
                                paymentLoading={paymentNotificationsLoading}
                                paymentError={paymentNotificationsError}
                                onRetryPayment={loadPaymentNotifications}
                                focusNotificationId={
                                    String(location.state?.focusSection || "").toUpperCase() === "PAYMENT_REFUND"
                                        ? location.state?.focusNotificationId
                                        : null
                                }
                                showAll={showFullHistoryInline}
                                onOpenDetail={() => setShowTrackingMap(true)}
                            />
                            {showFullHistoryInline && (
                                <button type="button" onClick={() => setShowFullHistoryInline(false)}
                                    className="mt-3 text-[10px] font-semibold text-blue-600 hover:underline">
                                    Thu gọn lịch sử
                                </button>
                            )}

                            {/* BẢN ĐỒ CŨ - KHÔNG THAY ĐỔI */}

                            <BookingLocationPreview
                                booking={booking}
                                canTrack={canTrack}
                                onOpenMap={handleOpenTrackingMap}
                            />
                        </section>
                        {/* NGƯỜI THỰC HIỆN */}

                        {!hideWorkerSection && (
                            <BookingWorkerCard
                                booking={booking}
                                workerInfo={workerInfo}
                                currentStatus={currentStatus}
                                onOpenProfile={() => setWorkerModalOpen(true)}
                                onOpenChat={handleOpenBookingChat}
                            />
                        )}
                    </div>
                </div>

                {/* ==================================================
                    NGHIEM THU VA DANH GIA - NGANG TOAN CHIEU RONG
                    Chi hien sau khi booking COMPLETED.
                    Khong thay doi ty le 1.65:1 phia tren.
                ================================================== */}
                {isCompleted && (
                    <section className={`${CARD_CLASS} mt-2 p-4`}>
                        <div className="flex items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                                <Check size={19} strokeWidth={2.5} />
                            </div>
                            <div className="min-w-0">
                                <h2 className="text-[13px] font-extrabold text-[#2F416D]">
                                    Nghiệm thu và đánh giá
                                </h2>
                                <p className="mt-0.5 text-[10px] text-[#8292AB]">
                                    Cảm ơn bạn đã sử dụng Ocean.
                                </p>
                            </div>
                        </div>

                        <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
                            {/* ANH NGHIEM THU - NUA BEN TRAI */}
                            <div className="min-w-0 lg:border-r lg:border-[#E8EEF6] lg:pr-5">
                                <h3 className="text-[11px] font-bold text-[#2F416D]">
                                    Ảnh nghiệm thu
                                </h3>
                                <p className="mt-0.5 text-[10px] leading-4 text-[#8292AB]">
                                    Ảnh do người thực hiện cung cấp.
                                </p>
                                {proofImages.length > 0 ? (
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                        {proofImages.map((src, index) => (
                                            <button
                                                key={`${src}-${index}`}
                                                type="button"
                                                onClick={() => setPreviewImage(src)}
                                                aria-label={`Xem ảnh nghiệm thu ${index + 1}`}
                                                className="
                                                    group relative
                                                    h-20 w-20 shrink-0
                                                    overflow-hidden rounded-lg
                                                    border border-[#DCE5F1]
                                                    bg-[#F1F5F9]
                                                    transition-colors
                                                    hover:border-[#2F416D]
                                            "
                                            >
                                                <img
                                                    src={src}
                                                    alt={`Ảnh nghiệm thu ${index + 1}`}
                                                    loading="lazy"
                                                    className="
                                                        h-full w-full object-cover
                                                        transition-transform duration-200
                                                        group-hover:scale-105
                                                    "
                                                />

                                                <div
                                                    className="
                                                        absolute inset-0
                                                        flex items-center justify-center
                                                        bg-black/30 opacity-0
                                                        transition-opacity duration-200
                                                        group-hover:opacity-100
                                                    "
                                                >
                                                    <ZoomIn
                                                        size={14}
                                                        className="text-white"
                                                    />
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="mt-2 rounded-lg border border-dashed border-[#DCE5F1] bg-[#F8FAFD] px-3 py-3 text-[10px] text-[#8292AB]">
                                        Chưa có ảnh nghiệm thu.
                                    </div>
                                )}
                            </div>

                            {/* FORM DANH GIA - NUA BEN PHAI */}
                            <div className="min-w-0">
                                {loadingReview ? (

                                    <p className="mt-4 text-[11px] text-[#8292AB]">
                                        Đang tải đánh giá...
                                    </p>

                                ) : reviewLoadError ? (

                                    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">

                                        <div className="flex items-start gap-2">

                                            <AlertTriangle
                                                size={16}
                                                className="mt-0.5 shrink-0 text-amber-600"
                                            />

                                            <div className="min-w-0 flex-1">

                                                <p className="text-[11px] font-semibold text-amber-700">
                                                    Không thể hiển thị đánh giá
                                                </p>

                                                <p className="mt-1 text-[10px] leading-5 text-amber-700">
                                                    {reviewLoadError}
                                                </p>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setReviewLookupVersion(
                                                            (previous) => previous + 1
                                                        )
                                                    }
                                                    className="mt-2 text-[10px] font-bold text-[#2F416D] hover:underline"
                                                >
                                                    Thử lại
                                                </button>

                                            </div>

                                        </div>

                                    </div>

                                ) : existingReview ? (

                                    <div className="mt-2 space-y-2">

                                        {/* =========================================
                                                THÔNG TIN NGƯỜI ĐÁNH GIÁ
                                            ========================================= */}

                                        <div className="flex items-center gap-2.5">

                                            {/* Avatar người đánh giá */}
                                            <div
                                                className="
                                                        flex h-10 w-10 shrink-0
                                                        items-center justify-center
                                                        overflow-hidden rounded-full
                                                        bg-[#EAF0F9]
                                                        text-[14px] font-bold
                                                        text-[#2F416D]
                                                    "
                                            >
                                                {(
                                                    existingReview.userName ||
                                                    existingReview.customerName ||
                                                    booking.customerName ||
                                                    "K"
                                                )
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>

                                            {/* Tên và thời gian đánh giá */}
                                            <div className="min-w-0 flex-1">

                                                <p className="text-[12px] font-bold text-[#2F416D]">
                                                    {existingReview.userName ||
                                                        existingReview.customerName ||
                                                        booking.customerName ||
                                                        "Khách hàng"}
                                                </p>

                                                <p className="mt-0.5 text-[10px] text-[#8292AB]">
                                                    Đã đánh giá vào{" "}
                                                    {formatDateTime(existingReview.createdAt)}
                                                </p>

                                            </div>

                                            {/* Trạng thái đã đánh giá */}
                                            <span
                                                className="
                                                        shrink-0 rounded-full
                                                        bg-emerald-50
                                                        px-2.5 py-1
                                                        text-[10px] font-semibold
                                                        text-emerald-700
                                                    "
                                            >
                                                Đã đánh giá
                                            </span>

                                        </div>

                                        {/* =========================================
                                                SỐ SAO ĐÁNH GIÁ
                                            ========================================= */}

                                        <div className="flex items-center gap-2">

                                            <div className="flex items-center gap-1">
                                                {[1, 2, 3, 4, 5].map((i) => (
                                                    <Star
                                                        key={i}
                                                        size={18}
                                                        fill={
                                                            Number(existingReview.rating) >= i
                                                                ? "#FBBF24"
                                                                : "none"
                                                        }
                                                        className={
                                                            Number(existingReview.rating) >= i
                                                                ? "text-amber-400"
                                                                : "text-slate-300"
                                                        }
                                                    />
                                                ))}
                                            </div>

                                            <span className="text-[11px] font-semibold text-[#2F416D]">
                                                {existingReview.rating}/5
                                            </span>

                                        </div>

                                        {/* =========================================
                                                NỘI DUNG ĐÁNH GIÁ
                                            ========================================= */}

                                        <div
                                            className="
                                                    rounded-xl border border-[#E8EEF6]
                                                    bg-[#F7F9FC] p-3
                                                "
                                        >
                                            <p className="whitespace-pre-wrap break-words text-[11px] leading-[18px] text-[#64748B]">
                                                <span className="font-bold text-[#2F416D]">
                                                    Nội dung đánh giá:{" "}
                                                </span>
                                                {existingReview.comment?.trim() ||
                                                    "Khách hàng không để lại nhận xét."}
                                            </p>

                                        </div>

                                        {/* =========================================
                                                ẢNH ĐÁNH GIÁ
                                            ========================================= */}

                                        {existingReview.imageUrls?.length > 0 && (

                                            <div>
                                                <p className="mb-2 text-[10px] font-bold text-[#2F416D]">
                                                    Ảnh đánh giá ({existingReview.imageUrls.length})
                                                </p>

                                                <div className="flex flex-wrap gap-2">

                                                    {existingReview.imageUrls.map((url, index) => {

                                                        const src = resolveApiUrl(url);

                                                        return (
                                                            <button
                                                                key={`${url}-${index}`}
                                                                type="button"
                                                                onClick={() => setPreviewImage(src)}
                                                                className="
                                                                        group relative
                                                                        h-16 w-16 shrink-0
                                                                        overflow-hidden rounded-lg
                                                                        border border-[#DCE5F1]
                                                                        transition
                                                                        hover:border-[#2F416D]
                                                                    "
                                                            >
                                                                <img
                                                                    src={src}
                                                                    alt={`Ảnh đánh giá ${index + 1}`}
                                                                    className="
                                                                            h-full w-full object-cover
                                                                            transition-transform
                                                                            group-hover:scale-105
                                                                        "
                                                                />

                                                                <div
                                                                    className="
                                                                            absolute inset-0
                                                                            flex items-center justify-center
                                                                            bg-black/30 opacity-0
                                                                            transition-opacity
                                                                            group-hover:opacity-100
                                                                        "
                                                                >
                                                                    <ZoomIn
                                                                        size={17}
                                                                        className="text-white"
                                                                    />
                                                                </div>
                                                            </button>
                                                        );
                                                    })}

                                                </div>
                                            </div>
                                        )}
                                        {/* =========================================
                                                PHẢN HỒI NHÀ CUNG CẤP
                                                Mặc định thu gọn, bấm để xem
                                            ========================================= */}

                                        {existingReview.reply && (
                                            <div
                                                ref={reviewReplySectionRef}
                                                id="booking-review-reply"
                                                className={`
                                                    scroll-mt-28
                                                    overflow-hidden rounded-lg
                                                    border transition-all duration-500
                                                    ${isReviewHighlighted
                                                        ? "border-blue-400 bg-blue-50 ring-2 ring-blue-200"
                                                        : "border-[#DCE5F1] bg-white"
                                                    }
                                                `}
                                            >
                                                {/* Thanh mở / đóng phản hồi */}
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setReplyOpen((previous) => !previous);
                                                    }}
                                                    aria-expanded={replyOpen}
                                                    className="
                                                            flex w-full items-center
                                                            justify-between gap-2
                                                            bg-[#F7F9FC]
                                                            px-2.5 py-2
                                                            text-left
                                                            transition-colors
                                                            hover:bg-[#EDF3FB]
                                                        "
                                                >
                                                    <div className="flex min-w-0 items-center gap-1.5">
                                                        <MessageCircle
                                                            size={13}
                                                            className="shrink-0 text-[#64748B]"
                                                        />

                                                        <span
                                                            className="
                                                                    text-[10px] font-semibold
                                                                    text-[#2F416D]
                                                                "
                                                        >
                                                            Phản hồi từ nhà cung cấp
                                                        </span>
                                                    </div>

                                                    <ChevronDown
                                                        size={14}
                                                        className={`
                                                                shrink-0 text-[#64748B]
                                                                transition-transform duration-200
                                                                ${replyOpen ? "rotate-180" : ""}
                                                            `}
                                                    />
                                                </button>

                                                {/* Nội dung chỉ xuất hiện khi mở */}
                                                {replyOpen && (
                                                    <div className="border-t border-[#E8EEF6] px-2.5 py-2.5">
                                                        <div className="flex items-start gap-2">

                                                            {/* Avatar nhà cung cấp */}
                                                            <div
                                                                className="
                                                                        flex h-7 w-7 shrink-0
                                                                        items-center justify-center
                                                                        overflow-hidden rounded-full
                                                                        bg-[#EDF3FB]
                                                                        text-[10px] font-bold
                                                                        text-[#2F416D]
                                                                    "
                                                            >
                                                                {(booking.providerName || "N")
                                                                    .charAt(0)
                                                                    .toUpperCase()}
                                                            </div>

                                                            <div className="min-w-0 flex-1">

                                                                {/* Tên nhà cung cấp */}
                                                                <p className="text-[10px] font-bold text-[#2F416D]">
                                                                    {booking.providerName || "Nhà cung cấp"}
                                                                </p>

                                                                {/* Thời gian phản hồi */}
                                                                {existingReview.replyAt && (
                                                                    <p className="mt-0.5 text-[9px] text-[#8292AB]">
                                                                        {formatDateTime(existingReview.replyAt)}
                                                                    </p>
                                                                )}

                                                                {/* Nội dung phản hồi đầy đủ */}
                                                                <p
                                                                    className="
                                                                            mt-1.5 whitespace-pre-wrap
                                                                            break-words
                                                                            text-[10px]
                                                                            leading-[18px]
                                                                            text-[#64748B]
                                                                        "
                                                                >
                                                                    {existingReview.reply}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        )}

                                    </div>
                                ) : reviewExpired ? (

                                    <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#E5EAF1] bg-[#F8FAFC] px-3 py-2.5">

                                        <Clock
                                            size={16}
                                            className="shrink-0 text-[#94A3B8]"
                                        />

                                        <div className="min-w-0 flex-1">

                                            <p className="text-[11px] font-semibold text-[#64748B]">
                                                Đã hết thời hạn đánh giá
                                            </p>

                                            {reviewEligibility?.reviewDeadline && (
                                                <p className="mt-0.5 text-[10px] text-[#94A3B8]">
                                                    Hạn đánh giá: {
                                                        formatDateTime(
                                                            reviewEligibility.reviewDeadline
                                                        )
                                                    }
                                                </p>
                                            )}

                                        </div>
                                    </div>

                                ) : !canSubmitReview ? (

                                    <div className="mt-3 rounded-lg bg-[#F8FAFC] px-3 py-2.5 text-[11px] text-[#71829E]">

                                        {reviewEligibility?.reason === "COMPLETION_TIME_MISSING"
                                            ? "Chưa xác định được thời hạn đánh giá."
                                            : "Đơn dịch vụ hiện không đủ điều kiện đánh giá."}

                                    </div>

                                ) : (

                                    <div className="mt-3 space-y-2.5">

                                        <div className="flex flex-wrap items-center justify-between gap-1.5">

                                            <p className="text-[11px] text-[#71829E]">
                                                Đánh giá trải nghiệm của bạn
                                            </p>

                                            <span
                                                className={`
                                                        inline-flex items-center gap-1
                                                        text-[10px] font-medium
                                                        ${reviewRemainingMs !== null &&
                                                        reviewRemainingMs <= 86400000
                                                        ? "text-amber-600"
                                                        : "text-[#71829E]"
                                                    }
                                                    `}
                                            >
                                                <Clock size={12} />

                                                {reviewRemainingLabel}
                                            </span>

                                        </div>

                                        <div className="flex gap-2">
                                            {[1, 2, 3, 4, 5].map((i) => (
                                                <button
                                                    key={i}
                                                    type="button"
                                                    onMouseEnter={() =>
                                                        setHoverRating(i)
                                                    }
                                                    onMouseLeave={() =>
                                                        setHoverRating(0)
                                                    }
                                                    onClick={() =>
                                                        setRating(i)
                                                    }
                                                >
                                                    <Star
                                                        size={23}
                                                        fill={
                                                            (hoverRating || rating) >= i
                                                                ? "#FBBF24"
                                                                : "none"
                                                        }
                                                        className={
                                                            (hoverRating || rating) >= i
                                                                ? "text-amber-400"
                                                                : "text-slate-300"
                                                        }
                                                    />
                                                </button>
                                            ))}
                                        </div>

                                        <textarea
                                            value={review}
                                            onChange={(event) =>
                                                setReview(event.target.value)
                                            }
                                            rows={3}
                                            placeholder="Chia sẻ trải nghiệm của bạn..."
                                            className="w-full resize-none rounded-lg border border-[#DCE5F1] px-3 py-2 text-[11px] outline-none focus:border-[#2F416D]"
                                        />

                                        <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                                            <label className="inline-flex min-h-9 flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#EDF3FB] px-3 py-2 text-[10px] font-semibold text-[#2F416D] sm:flex-none">
                                                <ZoomIn size={14} />
                                                Chọn ảnh đánh giá

                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    multiple
                                                    className="hidden"
                                                    onChange={(event) => {
                                                        const files =
                                                            Array.from(
                                                                event.target.files || []
                                                            );

                                                        setReviewImages(
                                                            (previous) => [
                                                                ...previous,
                                                                ...files,
                                                            ]
                                                        );

                                                        event.target.value = "";
                                                    }}
                                                />
                                            </label>
                                            <button
                                                type="button"
                                                onClick={handleSubmitReview}
                                                disabled={
                                                    rating === 0 ||
                                                    submittingReview ||
                                                    !canSubmitReview
                                                }
                                                className="min-h-9 flex-1 rounded-lg bg-[#2F416D] px-4 py-2 text-[11px] font-bold text-white disabled:opacity-40"
                                            >
                                                {submittingReview
                                                    ? "Đang gửi..."
                                                    : "Gửi đánh giá"}
                                            </button>
                                        </div>
                                        {reviewImages.length > 0 && (
                                            <div className="flex flex-wrap gap-2">
                                                {reviewImages.map(
                                                    (file, index) => (
                                                        <ReviewImagePreview
                                                            key={`${file.name}-${index}`}
                                                            file={file}
                                                            index={index}
                                                            onRemove={() =>
                                                                removeReviewImage(index)
                                                            }
                                                            onPreview={
                                                                setPreviewImage
                                                            }
                                                        />
                                                    )
                                                )}
                                            </div>
                                        )}
                                    </div>
                                )}

                            </div>
                        </div>
                    </section>
                )}

                {/* ==========================================
                    KHIẾU NẠI
                    Chỉ hiện khi đơn đã hoàn thành
                ========================================== */}

                {isCompleted && (
                    <BookingComplaintSection
                        booking={booking}
                        complaint={complaint}
                        loading={loadingComplaint}
                        error={complaintError}
                        now={complaintNow}
                        onRetry={loadComplaint}
                        onCreate={handleOpenCreateComplaint}
                        onView={() =>
                            setShowComplaintDetailModal(true)
                        }
                    />
                )}

                {/* CUSTOMER CANCEL BOOKING - BOTTOM ACTION */}

                {(canCancelBooking || providerLateEligible) && (
                    <div className="mt-4 w-full pb-3">
                        {providerLateEligible && (
                            <div role="status" className="mb-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-3 text-[11px] leading-5 text-emerald-800">
                                <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
                                <div>
                                    <p className="font-bold">Bạn có thể hủy đơn miễn phạt</p>
                                    <p className="mt-1">Nhà cung cấp đã trễ quá thời gian cho phép. Bạn có thể hủy đơn mà không bị trừ điểm uy tín.</p>
                                </div>
                            </div>
                        )}
                        <button
                            type="button"
                            onClick={handleOpenCancelModal}
                            disabled={
                                checkingCancelOnClick ||
                                cancellingBooking
                            }
                            className="flex min-h-11 w-full items-center
                                justify-center rounded-xl bg-rose-600
                                px-4 py-3 text-[12px] font-bold text-white
                                hover:bg-rose-700 disabled:opacity-50"
                        >
                            {checkingCancelOnClick
                                ? "Đang kiểm tra điều kiện hủy..."
                                : cancellingBooking
                                    ? "Đang hủy đơn..."
                                    : "Hủy đơn hàng"}
                        </button>

                        {cancelBookingError && !showCancelModal && (
                            <p
                                role="alert"
                                className="mt-2 text-[12px] text-rose-600"
                            >
                                {cancelBookingError}
                            </p>
                        )}
                    </div>
                )}
            </main>
            {/* ==================================================
                CREATE COMPLAINT MODAL
            ================================================== */}

            {showComplaintModal && (
                <ComplaintModal
                    booking={booking}
                    onSuccess={handleComplaintCreated}
                    onClose={() => {
                        setShowComplaintModal(false);
                        loadComplaint();
                    }}
                />
            )}

            {/* ==================================================
                COMPLAINT DETAIL MODAL
            ================================================== */}

            {showComplaintDetailModal &&
                complaint?.complaintId != null && (
                    <ComplaintDetailModal
                        complaintId={complaint.complaintId}
                        onClose={handleCloseComplaintDetail}
                    />
                )}

            {workerModalOpen && !hideWorkerSection && workerInfo.hasPerformer && (
                <BookingWorkerModal
                    booking={booking}
                    workerInfo={workerInfo}
                    currentStatus={currentStatus}
                    onClose={closeWorkerModal}
                    onOpenChat={handleOpenBookingChat}
                />
            )}

            <PaymentQrModal
                open={paymentQrOpen}
                bookingId={booking.bookingId}
                onClose={() => setPaymentQrOpen(false)}
                onPaid={async () => {
                    await Promise.allSettled([
                        refreshPaymentDetail(),
                        refreshRefundDetail(),
                        loadBookingDetail(),
                        loadPaymentNotifications(),
                    ]);
                }}
            />
            {/* CUSTOMER CANCEL MODAL - normal cancellation */}
            {showCancelModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
                    <div role="dialog" aria-modal="true" aria-labelledby="cancel-booking-title"
                        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                            <AlertTriangle size={23} />
                        </div>
                        <h3
                            id="cancel-booking-title"
                            className="mt-3 text-center text-[15px] font-extrabold text-[#2F416D]"
                        >
                            {cancelMode === "PROVIDER_LATE"
                                ? "Xác nhận hủy miễn phạt?"
                                : "Xác nhận hủy đơn?"}
                        </h3>
                        <p className="mt-2 text-center text-[11px] leading-5 text-[#71829E]">
                            {cancelMode === "PROVIDER_LATE"
                                ? "Nhà cung cấp đã trễ quá thời gian cho phép. Bạn có thể hủy đơn mà không bị trừ điểm uy tín. Thao tác không thể hoàn tác."
                                : "Bạn có chắc chắn muốn hủy đơn dịch vụ này? Thao tác không thể hoàn tác."}
                        </p>

                        {cancelMode === "PROVIDER_LATE" ? (
                            <div role="status" className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11px] leading-5 text-emerald-800">
                                <p className="font-bold">Hủy miễn phạt — không trừ điểm uy tín</p>
                                <p className="mt-1">Hệ thống sẽ kiểm tra lại điều kiện với máy chủ ngay trước khi hủy.</p>
                            </div>
                        ) : (
                            <div
                                role={cancelPenaltyInfo.penalized || cancelPenaltyInfo.unknown ? "alert" : "status"}
                                className={`mt-3 rounded-lg border px-3 py-2.5 text-[11px] leading-5 ${cancelPenaltyInfo.penalized || cancelPenaltyInfo.unknown
                                    ? "border-amber-200 bg-amber-50 text-amber-800"
                                    : "border-emerald-200 bg-emerald-50 text-emerald-700"
                                    }`}
                            >
                                {cancelPenaltyInfo.message}
                            </div>
                        )}

                        <div className="mt-4 space-y-2 rounded-xl bg-[#F7F9FC] p-3 text-[11px]">
                            <div className="flex justify-between gap-3">
                                <span className="text-[#71829E]">Mã đơn</span>
                                <span className="font-bold text-[#2F416D]">#{booking.bookingId}</span>
                            </div>
                            <div className="flex justify-between gap-3">
                                <span className="text-[#71829E]">Tổng thanh toán</span>
                                <span className="font-bold text-[#2F416D]">{formatVND(totalPrice)}</span>
                            </div>
                            <div className="flex justify-between gap-3">
                                <span className="text-[#71829E]">Phương thức</span>
                                <span className="text-right font-bold text-[#2F416D]">
                                    {PAYMENT_LABELS[paymentMethod] || paymentMethod}
                                </span>
                            </div>
                        </div>
                        {paymentMethod === "SEPAY" && ["PAID", "SUCCESS"].includes(effectivePaymentStatus) && (
                            <p className="mt-3 rounded-lg bg-[#EFF4F9] p-3 text-[10px] leading-5 text-[#587C8D]">
                                Hệ thống sẽ xử lý hoàn tiền sau khi hủy thành công
                            </p>
                        )}
                        {cancelBookingError && (
                            <p role="alert" className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-[11px] text-rose-700">
                                {cancelBookingError}
                            </p>
                        )}
                        <div className="mt-5 grid grid-cols-2 gap-2">
                            <button type="button" disabled={cancellingBooking}
                                onClick={() => { setShowCancelModal(false); setCancelBookingError(""); }}
                                className="rounded-lg border border-[#DCE5F1] py-2.5 text-[11px] font-semibold text-[#71829E] disabled:opacity-50">
                                Quay lại
                            </button>
                            <button
                                type="button"
                                onClick={handleCancelBooking}
                                disabled={
                                    cancellingBooking ||
                                    !cancelMode ||
                                    (
                                        cancelMode === "NORMAL" &&
                                        cancelPenaltyInfo.unknown
                                    )
                                }
                                className="rounded-lg bg-rose-600 py-2.5 text-[11px] font-bold text-white disabled:opacity-50">
                                {cancellingBooking ? "Đang hủy..." : "Xác nhận hủy"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* CANCEL MODAL - arrival waiting */}

            {showCancelWaitingModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
                    <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
                            <AlertTriangle size={23} />
                        </div>

                        <h3 className="mt-3 text-center text-[15px] font-extrabold text-[#2F416D]">
                            Xác nhận hủy đơn?
                        </h3>

                        <p className="mt-2 text-center text-[11px] leading-5 text-[#71829E]">
                            Người thực hiện đã đến địa điểm.
                            Nếu hủy trong giai đoạn này,
                            bạn sẽ bị trừ 5 điểm uy tín.
                        </p>

                        <div className="mt-5 grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setShowCancelWaitingModal(false)
                                }
                                disabled={cancellingDuringWaiting}
                                className="rounded-lg border border-[#DCE5F1] py-2.5 text-[11px] font-semibold text-[#71829E]"
                            >
                                Quay lại
                            </button>

                            <button
                                type="button"
                                onClick={
                                    handleCustomerCancelDuringWaiting
                                }
                                disabled={cancellingDuringWaiting}
                                className="rounded-lg bg-rose-600 py-2.5 text-[11px] font-bold text-white disabled:opacity-40"
                            >
                                {cancellingDuringWaiting
                                    ? "Đang xử lý..."
                                    : "Xác nhận hủy"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* COMPLETE MODAL */}

            {showConfirmModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 backdrop-blur-sm">
                    <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl">
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-[#2F416D]">
                            <CheckCircle2 size={24} />
                        </div>

                        <h3 className="mt-3 text-center text-[15px] font-extrabold text-[#2F416D]">
                            Xác nhận hoàn thành?
                        </h3>

                        <p className="mt-2 text-center text-[11px] leading-5 text-[#71829E]">
                            Bạn xác nhận người thực hiện đã hoàn tất dịch vụ?
                            Thao tác này không thể hoàn tác.
                        </p>

                        <div className="mt-4 space-y-2 border-t border-[#E8EEF6] pt-3">
                            <div className="flex justify-between gap-3 text-[11px]">
                                <span className="text-[#71829E]">
                                    Tổng thanh toán
                                </span>

                                <span className="font-black text-rose-600">
                                    {formatVND(totalPrice)}
                                </span>
                            </div>

                            <div className="flex justify-between gap-3 text-[11px]">
                                <span className="text-[#71829E]">
                                    Phương thức
                                </span>

                                <span className="text-right font-bold text-[#2F416D]">
                                    {PAYMENT_LABELS[paymentMethod] ||
                                        paymentMethod}
                                </span>
                            </div>
                        </div>

                        <div className="mt-5 grid grid-cols-2 gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setShowConfirmModal(false)
                                }
                                disabled={confirmingDone}
                                className="rounded-lg border border-[#DCE5F1] py-2.5 text-[11px] font-semibold text-[#71829E]"
                            >
                                Quay lại
                            </button>

                            <button
                                type="button"
                                onClick={handleConfirmDone}
                                disabled={confirmingDone}
                                className="rounded-lg bg-[#2F416D] py-2.5 text-[11px] font-bold text-white disabled:opacity-40"
                            >
                                {confirmingDone
                                    ? "Đang xác nhận..."
                                    : "Xác nhận"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* IMAGE PREVIEW */}

            {previewImage && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4"
                    onClick={() =>
                        setPreviewImage(null)
                    }
                >
                    <div
                        className="relative w-full max-w-3xl"
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    >
                        <button
                            type="button"
                            onClick={() =>
                                setPreviewImage(null)
                            }
                            className="absolute -right-3 -top-3 rounded-full bg-white p-2 text-[#2F416D]"
                        >
                            <X size={17} />
                        </button>

                        <img
                            src={previewImage}
                            alt="Xem ảnh"
                            className="mx-auto max-h-[85vh] max-w-full rounded-xl object-contain"
                        />
                    </div>
                </div>
            )}


            {/* ==================================================
                LIVE TRACKING MODAL
            ================================================== */}

            {showTrackingMap &&
                createPortal(
                    <div className="relative z-[9999]">
                        <CustomerTrackingMap
                            booking={booking}
                            bookingId={booking.bookingId}
                            onClose={() => {
                                setShowTrackingMap(false);
                            }}
                            timelineContent={
                                <BookingMovementHistory
                                    history={booking.statusHistory || []}
                                    bookingStatus={currentStatus}
                                    cancellationReason={booking.cancellationReason}
                                    paymentNotifications={paymentNotifications}
                                    paymentLoading={paymentNotificationsLoading}
                                    paymentError={paymentNotificationsError}
                                    onRetryPayment={loadPaymentNotifications}
                                    showAll
                                />
                            }
                        />
                    </div>,
                    document.body
                )}

        </div>
    );
}
