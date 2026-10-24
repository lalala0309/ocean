import {
    AlertTriangle,
    ArrowLeft,
    BriefcaseBusiness,
    CalendarDays,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    ChevronUp,
    Clock,
    CreditCard,
    FileText,
    ImageOff,
    MapPin,
    MapPinned,
    MessageCircle,
    Phone,
    Star,
    Tag,
    UserRound,
    X,
    ZoomIn,
    Headset,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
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
    customerCancelDuringWaiting,
    customerConfirmComplete,
    customerConfirmMet,
    getBookingDetail,
} from "../../api/BookingApi";

import {
    createBookingStaffCustomerRoom,
} from "../../api/ChatApi";

import {
    createReview,
    getReviewByBookingId,
} from "../../api/ReviewApi";

import {
    getUserInfoById,
} from "../../api/UserApi";

import BookingCallButton from "../../components/call/BookingCallButton";
import BookingCallHistory from "../../components/call/BookingCallHistory";
import CustomerTrackingMap from "../../components/map/CustomerTrackingMap";

import { useAuth } from "../../context/AuthContext";
import { resolveApiUrl } from "../../utils/apiUrl";
import ComplaintModal from "../../components/complaint/ComplaintModal";
import ComplaintDetailModal from "../../components/complaint/ComplaintDetailModal";

import { API_BASE_URL } from "../../api/apiClient";
// ============================================================
// CONSTANTS
// ============================================================

const CARD_CLASS =
    "min-w-0 overflow-hidden rounded-[17px] border border-[#DCE5F1] bg-white shadow-[0_4px_18px_rgba(47,65,109,0.045)]";

const PROGRESS_STEPS = [
    { key: "CONFIRMED", label: "Xác nhận" },
    { key: "ON_THE_WAY", label: "Đang đến" },
    { key: "ARRIVED", label: "Đã đến" },
    { key: "IN_PROGRESS", label: "Thực hiện" },
    { key: "COMPLETED", label: "Hoàn tất" },
];

const STATUS_LABELS = {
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
    PAID: "Đã thanh toán",
    SUCCESS: "Đã thanh toán",
    FAILED: "Thanh toán thất bại",
    REFUNDED: "Đã hoàn tiền",
};

const TERMINAL_STATUSES = [
    "CANCELLED",
    "REJECTED",
    "BOOM",
];

const STEP_EVENTS = {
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

const parseDate = (value) => {
    if (!value) return null;

    if (value instanceof Date) {
        return Number.isNaN(value.getTime())
            ? null
            : value;
    }

    if (typeof value === "number") {
        const date = new Date(value);

        return Number.isNaN(date.getTime())
            ? null
            : date;
    }

    const normalized = String(value).trim().replace(" ", "T");

    if (!normalized) return null;

    const date = new Date(normalized);

    return Number.isNaN(date.getTime())
        ? null
        : date;
};

const formatDateTime = (value) => {
    const date = parseDate(value);

    if (!date) return "—";

    return new Intl.DateTimeFormat("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).format(date);
};

const formatHistoryDateTime = (value) => {
    const date = parseDate(value);

    if (!date) return "Chưa ghi nhận thời gian";

    const hour = new Intl.DateTimeFormat("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).format(date);

    const day = new Intl.DateTimeFormat("vi-VN", {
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
        case "CONFIRMED":
        case "ASSIGNED":
            return 0;

        case "ON_THE_WAY":
            return 1;

        case "ARRIVAL_CONFIRMING":
        case "ARRIVED":
        case "START_WORK_CONFIRMING":
            return 2;

        case "IN_PROGRESS":
        case "COMPLETION_CONFIRMING":
            return 3;

        case "COMPLETED":
            return 4;

        default:
            return -1;
    }
};

const getStepTime = (history, stepKey) => {
    const events = sortHistory(history)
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

const getStatusColor = (status) => {
    if (TERMINAL_STATUSES.includes(status)) {
        return "bg-rose-50 text-rose-600";
    }

    if (status === "COMPLETED") {
        return "bg-emerald-50 text-emerald-700";
    }

    if ([
        "PENDING",
        "ARRIVAL_CONFIRMING",
        "COMPLETION_CONFIRMING",
    ].includes(status)) {
        return "bg-amber-50 text-amber-700";
    }

    return "bg-blue-50 text-blue-700";
};

const getPaymentColor = (status) => {
    if (["PAID", "SUCCESS", "REFUNDED"].includes(status)) {
        return "bg-emerald-50 text-emerald-700";
    }

    if (status === "FAILED") {
        return "bg-rose-50 text-rose-600";
    }

    return "bg-amber-50 text-amber-700";
};

// ============================================================
// NEW - IDENTIFY ACTUAL WORKER
// ============================================================

function getBookingWorkerInfo(booking, staffProfile) {
    const providerType = String(
        booking?.providerType || ""
    ).toUpperCase();

    const isIndividual = providerType === "INDIVIDUAL";
    const isOrganization = providerType === "ORGANIZATION";

    const hasAssignedStaff = Boolean(
        booking?.staffUserId &&
        String(booking?.staffName || "").trim()
    );

    // Individual provider:
    // Display the real owner, not the shop's brand name.
    if (isIndividual) {
        const ownerName =
            booking?.ownerName ||
            booking?.providerOwnerName ||
            null;

        const ownerAvatar =
            booking?.ownerAvatar ||
            booking?.providerOwnerAvatar ||
            null;

        return {
            type: "INDIVIDUAL",
            status: ownerName ? "OWNER" : "UNKNOWN",
            name:
                ownerName ||
                "Chưa có thông tin chủ nhà cung cấp",
            avatar: ownerAvatar,
            role: "Chủ nhà cung cấp trực tiếp thực hiện",
            rating: booking?.ownerRating ?? null,
            reviewCount: booking?.ownerReviewCount ?? null,
            hasPerformer: Boolean(ownerName),
            canContactStaff: Boolean(booking?.staffUserId),
        };
    }

    // Organization with an assigned staff member.
    // Also works when staff exists but providerType is missing.
    if (hasAssignedStaff) {
        return {
            type: isOrganization
                ? "ORGANIZATION"
                : "UNKNOWN",
            status: "ASSIGNED",
            name: booking.staffName,
            avatar:
                staffProfile?.avatarUrl ||
                booking.staffAvatar ||
                null,
            role: "Nhân viên được phân công",
            rating:
                staffProfile?.rating ??
                booking.staffRating ??
                null,
            reviewCount:
                staffProfile?.reviewCount ??
                booking.staffReviewCount ??
                null,
            hasPerformer: true,
            canContactStaff: true,
        };
    }

    // Organization without staff assignment.
    if (isOrganization) {
        return {
            type: "ORGANIZATION",
            status: "WAITING",
            name: "Chưa phân công nhân viên",
            avatar: null,
            role: "Đang chờ bố trí người thực hiện",
            rating: null,
            reviewCount: null,
            hasPerformer: false,
            canContactStaff: false,
        };
    }

    // Missing provider type:
    // Never pretend that providerName is the actual person.
    return {
        type: "UNKNOWN",
        status: "UNKNOWN",
        name: "Chưa xác định",
        avatar: null,
        role: "Thông tin người thực hiện đang được cập nhật",
        rating: null,
        reviewCount: null,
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
            className={`flex min-w-0 items-start gap-2.5 border-b border-[#EEF2F7] py-2 ${
                full ? "sm:col-span-2" : ""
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
    onOpenChat,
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

    const history = sortHistory(booking?.statusHistory);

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
                    <div className="absolute left-[10%] right-[10%] top-[17px] h-[2px] bg-[#DCE5F1]" />

                    <div className="relative z-10 grid grid-cols-5">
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
                                        className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                                            current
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
                                        className={`mt-3 text-[9px] font-bold leading-4 sm:text-[10px] ${
                                            reached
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

                    <div className="mt-3 grid grid-cols-2 gap-2">
                        <button
                            type="button"
                            onClick={onConfirmMet}
                            disabled={
                                confirmingMet ||
                                booking.customerMetConfirmed ||
                                Boolean(booking.serviceStartedAt) ||
                                Boolean(booking.noShowProcessedAt)
                            }
                            className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-[#2F416D] px-2 text-center text-[10px] font-bold text-white hover:bg-[#24365C] disabled:cursor-not-allowed disabled:bg-slate-300"
                        >
                            <Check size={14} />

                            {confirmingMet
                                ? "Đang xác nhận..."
                                : booking.customerMetConfirmed
                                  ? "Đã xác nhận gặp"
                                  : "Xác nhận đã gặp nhân viên"}
                        </button>

                        <button
                            type="button"
                            onClick={onOpenChat}
                            disabled={!booking.staffUserId}
                            className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-[#2F416D] bg-white px-2 text-[10px] font-bold text-[#2F416D] hover:bg-blue-50 disabled:opacity-40"
                        >
                            <MessageCircle size={14} />
                            Liên hệ nhân viên
                        </button>
                    </div>

                    {!booking.customerMetConfirmed && (
                        <div className="mt-3 text-right">
                            <button
                                type="button"
                                onClick={onCancel}
                                disabled={!canCancel || cancelling}
                                className="text-[10px] font-semibold text-rose-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
                            >
                                {cancelling
                                    ? "Đang xử lý hủy..."
                                    : canCancel
                                      ? "Hủy đơn trong thời gian chờ"
                                      : "Không còn đủ điều kiện hủy"}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {status === "PENDING" && (
                <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2.5 text-center text-[10px] font-medium text-amber-700">
                    Đơn đang chờ nhà cung cấp xác nhận.
                </p>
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


function BookingMovementHistory({
    history,
    bookingStatus,
    onOpenDetail,
    showAll = false,
}) {
    const events = sortHistory(history);

    const visibleEvents = showAll
        ? events
        : events.slice(0, 2);

    const status = String(
        bookingStatus || ""
    ).toUpperCase();

    return (
        <div className="w-full min-w-0">
            {/* =====================================
                HEADER
            ===================================== */}

            <div className="mb-3.5 flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EEF4FF] text-[#2F416D]">
                        <MapPinned size={15} />
                    </div>

                    <h3 className="text-[13px] font-extrabold leading-5 text-[#23365C]">
                        {showAll
                            ? "Lịch sử trạng thái"
                            : "Thông tin di chuyển"}
                    </h3>
                </div>

                {!showAll && (
                    <button
                        type="button"
                        onClick={onOpenDetail}
                        aria-label="Xem lịch sử trạng thái chi tiết"
                        className="inline-flex h-7 shrink-0 items-center justify-center rounded-lg px-2 text-[10px] font-semibold text-blue-600 transition hover:bg-blue-50"
                    >
                        Chi tiết
                    </button>
                )}
            </div>

            {/* =====================================
                TIMELINE
            ===================================== */}

            <div className="relative">
                {visibleEvents.length === 0 ? (
                    <p className="py-2 pl-5 text-[11px] text-[#8292AB]">
                        Chưa có lịch sử hoạt động.
                    </p>
                ) : (
                    visibleEvents.map((event, index) => {
                        const latest = index === 0;

                        const eventStatus = String(
                            event.newStatus || ""
                        ).toUpperCase();

                        const terminal =
                            TERMINAL_STATUSES.includes(
                                eventStatus
                            );

                        const completed =
                            eventStatus === "COMPLETED";

                        const changedAt =
                            getHistoryChangedAt(event);

                        const title =
                            HISTORY_TITLES[event.eventType] ||
                            STATUS_LABELS[event.newStatus] ||
                            event.newStatus ||
                            "Cập nhật trạng thái";

                        const isLast =
                            index === visibleEvents.length - 1;

                        return (
                            <div
                                key={
                                    event.id ??
                                    event.logId ??
                                    index
                                }
                                className={`relative pl-7 ${
                                    isLast
                                        ? "pb-0"
                                        : showAll
                                          ? "pb-5"
                                          : "pb-3.5"
                                }`}
                            >
                                {/* ĐƯỜNG NỐI GIỮA CÁC MỐC (không kéo thừa ở mốc cuối) */}

                                {!isLast && (
                                    <span className="absolute left-[7px] top-[16px] -bottom-[1px] w-[2px] bg-[#DFE7F2]" />
                                )}

                                {/* =================================
                                    CHẤM TRẠNG THÁI
                                ================================= */}

                                <span
                                    className={`absolute left-0 top-[1px] z-10 flex h-[16px] w-[16px] items-center justify-center rounded-full border-2 border-white ${
                                        terminal
                                            ? "bg-rose-500"
                                            : completed
                                              ? "bg-emerald-500"
                                              : latest
                                                ? "bg-teal-500"
                                                : "bg-[#2F416D]"
                                    }`}
                                >
                                    {!latest && (
                                        <Check
                                            size={9}
                                            strokeWidth={3}
                                            className="text-white"
                                        />
                                    )}
                                </span>

                                {/* =================================
                                    NỘI DUNG TRẠNG THÁI
                                ================================= */}

                                <div className="min-w-0">
                                    {/* TÊN TRẠNG THÁI */}

                                    <p className="break-words text-[12px] font-bold leading-[18px] text-[#23365C]">
                                        {title}
                                    </p>

                                    {/* THỜI GIAN */}

                                    <div
                                        className={`mt-0.5 flex items-center gap-1.5 text-[10px] font-medium leading-[16px] ${
                                            parseDate(changedAt)
                                                ? "text-[#7185A0]"
                                                : "text-amber-600"
                                        }`}
                                    >
                                        <Clock
                                            size={11}
                                            className="shrink-0"
                                        />

                                        <span>
                                            {formatHistoryDateTime(
                                                changedAt
                                            )}
                                        </span>
                                    </div>

                                    {/* CHỜ XÁC NHẬN */}

                                    {latest &&
                                        status ===
                                            "ARRIVAL_CONFIRMING" && (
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

function BookingLocationPreview({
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

            <div className="relative h-[235px] overflow-hidden rounded-xl border border-[#E0E8F3] bg-[#F1F5F9]">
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
                    className="absolute inset-0 z-[500] cursor-pointer bg-transparent"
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

            {canTrack && (
                <button
                    type="button"
                    onClick={onOpenMap}
                    className="mt-3 w-full rounded-lg border border-[#DCE5F1] bg-[#F8FAFE] px-3 py-2 text-[10px] font-semibold text-[#2F416D] hover:bg-[#EEF4FF]"
                >
                    Theo dõi GPS nhân viên trực tiếp
                </button>
            )}
        </div>
    );
}

// ============================================================
// SERVICE INFORMATION AND PAYMENT
// Provider summary has been made smaller.
// ============================================================

function BookingServiceAndPayment({
    booking,
    totalPrice,
    originalPrice,
    finalPrice,
    extraFee,
    discountAmount,
    hasDiscount,
    paymentMethod,
}) {
    const paymentStatus = String(
        booking.paymentStatus || "UNPAID"
    ).toUpperCase();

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
                        <p className="truncate text-[10px] font-extrabold leading-4 text-[#2F416D]">
                            {booking.providerName || "Nhà cung cấp"}
                        </p>

                        <p className="text-[9px] leading-3 text-[#8292AB]">
                            Nhà cung cấp dịch vụ
                        </p>
                    </div>

                    {/* LIÊN HỆ */}

                    {booking.providerPhone && (
                        <a
                            href={`tel:${booking.providerPhone}`}
                            className="inline-flex h-7 shrink-0 items-center justify-center gap-1 rounded-lg border border-orange-200 bg-white px-2 text-[9px] font-bold text-orange-600 transition hover:bg-orange-50"
                        >
                            Liên hệ
                        </a>
                    )}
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

                {/* PAYMENT */}

                <div className="mt-4 border-t border-[#E8EEF6] pt-4">
                    <SectionTitle
                        icon={CreditCard}
                        title="Thanh toán"
                    />

                    <div className="mt-3 space-y-2.5">
                        <div className="flex items-start justify-between gap-3 text-[10px]">
                            <span className="text-[#7485A2]">
                                Phương thức
                            </span>

                            <span className="max-w-[60%] text-right font-semibold text-[#2F416D]">
                                {PAYMENT_LABELS[paymentMethod] ||
                                    paymentMethod}
                            </span>
                        </div>

                        <div className="flex justify-between gap-3 text-[10px]">
                            <span className="text-[#7485A2]">
                                Trạng thái
                            </span>

                            <span className="font-semibold text-[#2F416D]">
                                {PAYMENT_STATUS_LABELS[paymentStatus] ||
                                    paymentStatus}
                            </span>
                        </div>

                        {hasDiscount && (
                            <>
                                <div className="flex justify-between gap-3 text-[10px]">
                                    <span className="text-[#7485A2]">
                                        Giá gốc
                                    </span>

                                    <span className="text-[#7485A2] line-through">
                                        {formatVND(originalPrice)}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-3 text-[10px]">
                                    <span className="text-[#7485A2]">
                                        Giảm giá
                                    </span>

                                    <span className="font-semibold text-rose-600">
                                        -{formatVND(discountAmount)}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-3 text-[10px]">
                                    <span className="text-[#7485A2]">
                                        Giá sau ưu đãi
                                    </span>

                                    <span className="font-semibold text-[#2F416D]">
                                        {formatVND(finalPrice)}
                                    </span>
                                </div>
                            </>
                        )}

                        {extraFee > 0 && (
                            <div className="flex justify-between gap-3 text-[10px]">
                                <span className="text-[#7485A2]">
                                    Phí phát sinh
                                </span>

                                <span className="font-semibold text-[#2F416D]">
                                    {formatVND(extraFee)}
                                </span>
                            </div>
                        )}

                        <div className="flex items-center justify-between gap-3 border-t border-dashed border-[#DCE5F1] pt-3">
                            <span className="text-[11px] font-extrabold text-[#2F416D]">
                                Tổng tiền
                            </span>

                            <span className="text-[19px] font-black text-[#EF4935]">
                                {formatVND(totalPrice)}
                            </span>
                        </div>
                    </div>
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
}) {
    const isTerminal =
        TERMINAL_STATUSES.includes(currentStatus);

    const isWaitingAssignment =
        workerInfo.status === "WAITING";

    return (
        <section className={`${CARD_CLASS} p-3.5`}>
            {/* TIÊU ĐỀ - KHÔNG CÓ TAG BÊN PHẢI */}

            <SectionTitle
                icon={UserRound}
                title="Người thực hiện"
            />

            {/* THÔNG TIN NGƯỜI THỰC HIỆN */}

            <div className="mt-3 flex min-w-0 items-center gap-2.5">
                {workerInfo.avatar && workerInfo.hasPerformer ? (
                    <img
                        src={resolveApiUrl(workerInfo.avatar)}
                        alt={workerInfo.name}
                        className="h-14 w-14 shrink-0 rounded-full border border-[#DCE5F1] object-cover"
                    />
                ) : (
                    <div
                        className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${
                            workerInfo.hasPerformer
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
            </div>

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

            {/* NÚT GỌI ĐIỆN VÀ NHẮN TIN */}

            {workerInfo.hasPerformer &&
                workerInfo.canContactStaff &&
                !isTerminal && (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                        {/* Giữ nút gọi nhưng vô hiệu hóa hoàn toàn sau khi hoàn thành. */}
                        <div
                            aria-disabled={currentStatus === "COMPLETED"}
                            inert={currentStatus === "COMPLETED" ? true : undefined}
                            title={currentStatus === "COMPLETED" ? "Đơn đã hoàn thành, không thể gọi điện." : undefined}
                            className={`flex min-w-0 items-center justify-center rounded-lg border border-emerald-200 bg-white ${
                                currentStatus === "COMPLETED"
                                    ? "cursor-not-allowed opacity-45 [&_*]:pointer-events-none"
                                    : ""
                            }`}
                        >
                            <BookingCallButton
                                bookingId={booking.bookingId}
                                bookingStatus={booking.status}
                                compact
                            />
                        </div>

                        <button
                            type="button"
                            onClick={onOpenChat}
                            disabled={currentStatus === "COMPLETED" || !booking.staffUserId}
                            title={currentStatus === "COMPLETED" ? "Đơn đã hoàn thành, không thể nhắn tin." : undefined}
                            className="flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 text-[11px] font-bold text-blue-600 transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-45"
                        >
                            <MessageCircle size={15} />
                            Nhắn tin
                        </button>
                    </div>
                )}
        </section>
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
    const [src, setSrc] = useState("");

    useEffect(() => {
        const url = URL.createObjectURL(file);
        setSrc(url);

        return () => URL.revokeObjectURL(url);
    }, [file]);

    return (
        <div className="relative h-20 w-20 overflow-hidden rounded-lg border border-[#DCE5F1] bg-[#F1F5F9]">
            {src && (
                <button
                    type="button"
                    onClick={() => onPreview(src)}
                    className="h-full w-full"
                >
                    <img
                        src={src}
                        alt={`Ảnh đánh giá ${index + 1}`}
                        className="h-full w-full object-cover"
                    />
                </button>
            )}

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

async function getComplaintByBookingId(token, bookingId) {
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
                                    className={`rounded-md px-2 py-0.5 text-[9px] font-semibold ${
                                        statusStyle[status] ||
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

    const navigate = useNavigate();

    const [searchParams] = useSearchParams();

    const { user, token } = useAuth();

    const [booking, setBooking] = useState(null);
    const [staffProfile, setStaffProfile] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const [showTrackingMap, setShowTrackingMap] =
        useState(false);

    const [showConfirmModal, setShowConfirmModal] =
        useState(false);

    const [showCancelWaitingModal, setShowCancelWaitingModal] =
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

    const [
        remainingWaitingSeconds,
        setRemainingWaitingSeconds,
    ] = useState(0);

    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);

    const [review, setReview] = useState("");
    const [reviewImages, setReviewImages] = useState([]);

    const [submittingReview, setSubmittingReview] =
        useState(false);

    const [existingReview, setExistingReview] =
        useState(null);

    const [loadingReview, setLoadingReview] =
        useState(false);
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
    // LOAD BOOKING
    // ========================================================

    const loadBookingDetail = useCallback(
        async ({ showLoading = false } = {}) => {
            if (!bookingId) return null;

            try {
                if (showLoading) {
                    setLoading(true);
                }

                setError(null);

                const data =
                    await getBookingDetail(bookingId);

                setBooking(data);

                return data;
            } catch (err) {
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
                if (showLoading) {
                    setLoading(false);
                }
            }
        },
        [bookingId]
    );

    useEffect(() => {
        loadBookingDetail({
            showLoading: true,
        });
    }, [loadBookingDetail]);

    // ========================================================
    // LOAD STAFF PROFILE
    // ========================================================

    useEffect(() => {
        let active = true;

        const loadStaff = async () => {
            if (!booking?.staffUserId) {
                setStaffProfile(null);
                return;
            }

            try {
                const profile =
                    await getUserInfoById(
                        booking.staffUserId
                    );

                if (active) {
                    setStaffProfile(profile);
                }
            } catch (err) {
                console.error(
                    "LOAD STAFF PROFILE ERROR",
                    err
                );

                if (active) {
                    setStaffProfile(null);
                }
            }
        };

        loadStaff();

        return () => {
            active = false;
        };
    }, [booking?.staffUserId]);

    // ========================================================
    // LOAD REVIEW
    // ========================================================

    useEffect(() => {
        let active = true;

        const loadReview = async () => {
            if (
                !token ||
                booking?.status !== "COMPLETED"
            ) {
                return;
            }

            try {
                setLoadingReview(true);

                const reviewData =
                    await getReviewByBookingId(
                        token,
                        booking.bookingId
                    );

                if (!active) return;

                setExistingReview(reviewData);
                setRating(reviewData?.rating || 0);
                setReview(reviewData?.comment || "");
            } catch {
                if (active) {
                    setExistingReview(null);
                }
            } finally {
                if (active) {
                    setLoadingReview(false);
                }
            }
        };

        loadReview();

        return () => {
            active = false;
        };
    }, [
        token,
        booking?.bookingId,
        booking?.status,
    ]);

    // ========================================================
    // LOAD COMPLAINT
    // ========================================================

    const loadComplaint = useCallback(async () => {
        if (!token || !bookingId) return;

        try {
            setLoadingComplaint(true);
            setComplaintError(null);

            const data = await getComplaintByBookingId(
                token,
                bookingId
            );

            setComplaint(data);
        } catch (err) {
            console.error("LOAD COMPLAINT ERROR", err);

            setComplaintError(
                err?.message ||
                "Không thể tải thông tin khiếu nại."
            );
        } finally {
            setLoadingComplaint(false);
        }
    }, [token, bookingId]);

    useEffect(() => {
        if (booking?.status !== "COMPLETED") {
            setComplaint(null);
            return;
        }

        loadComplaint();
    }, [
        booking?.status,
        booking?.bookingId,
        loadComplaint,
    ]);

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

    // ========================================================
    // POLLING ARRIVAL
    // ========================================================

    useEffect(() => {
        if (
            !booking?.bookingId ||
            booking.status !== "ARRIVAL_CONFIRMING"
        ) {
            return undefined;
        }

        const interval = window.setInterval(() => {
            loadBookingDetail({
                showLoading: false,
            });
        }, 5000);

        return () => {
            window.clearInterval(interval);
        };
    }, [
        booking?.bookingId,
        booking?.status,
        loadBookingDetail,
    ]);

    useEffect(() => {
        if (
            booking?.status !== "ARRIVAL_CONFIRMING"
        ) {
            setShowCancelWaitingModal(false);
        }
    }, [booking?.status]);

    useEffect(() => {
        if (
            searchParams.get("openTracking") === "true"
        ) {
            setShowTrackingMap(true);
        }
    }, [searchParams]);

    // ========================================================
    // WAITING TIMER
    // ========================================================

    useEffect(() => {
        if (
            booking?.status !== "ARRIVAL_CONFIRMING" ||
            !booking?.arrivalWaitingDeadline
        ) {
            setRemainingWaitingSeconds(0);
            return undefined;
        }

        const update = () => {
            const deadline = parseDate(
                booking.arrivalWaitingDeadline
            )?.getTime();

            if (!Number.isFinite(deadline)) {
                setRemainingWaitingSeconds(0);
                return;
            }

            setRemainingWaitingSeconds(
                Math.max(
                    0,
                    Math.ceil(
                        (deadline - Date.now()) / 1000
                    )
                )
            );
        };

        update();

        const interval = window.setInterval(
            update,
            1000
        );

        return () => {
            window.clearInterval(interval);
        };
    }, [
        booking?.status,
        booking?.arrivalWaitingDeadline,
    ]);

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
        try {
            if (!booking?.bookingId) return;

            const response =
                await createBookingStaffCustomerRoom(
                    token,
                    {
                        bookingId: booking.bookingId,
                    }
                );

            const room = response?.data || response;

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
                "Không thể mở cuộc trò chuyện."
            );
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
        if (!rating) {
            alert("Vui lòng chọn số sao đánh giá.");
            return;
        }

        if (!user?.authId) {
            alert("Không tìm thấy thông tin người dùng.");
            return;
        }

        try {
            setSubmittingReview(true);

            const result =
                await createReview(token, {
                    userId:
                        booking.customerId ||
                        user.authId,

                    bookingId: booking.bookingId,

                    rating,
                    comment: review,
                    images: reviewImages,
                });

            setExistingReview(result);

            alert("Gửi đánh giá thành công!");
        } catch (err) {
            console.error(
                "CREATE REVIEW ERROR",
                err
            );

            alert(
                err?.response?.data?.message ||
                "Gửi đánh giá thất bại."
            );
        } finally {
            setSubmittingReview(false);
        }
    };

    // ========================================================
    // LOADING
    // ========================================================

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

    const proofImages =
        booking.proofImageUrls?.length > 0
            ? booking.proofImageUrls.map(resolveApiUrl)
            : [];

    const canConfirmComplete =
        currentStatus === "COMPLETION_CONFIRMING" &&
        proofImages.length > 0;

    const isCompleted =
        currentStatus === "COMPLETED";

    const isTerminal =
        TERMINAL_STATUSES.includes(currentStatus);

    const canTrack = [
        "ON_THE_WAY",
        "ARRIVAL_CONFIRMING",
    ].includes(currentStatus);

    // New worker identification logic.
    const workerInfo = getBookingWorkerInfo(
        booking,
        staffProfile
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

                <div className="grid grid-cols-1 items-start gap-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
                    {/* LEFT COLUMN */}

                    <div className="min-w-0 space-y-1">
                        <BookingProgressTracker
                            booking={booking}
                            onConfirmMet={handleConfirmMet}
                            onOpenChat={handleOpenBookingChat}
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
                                            ? formatDateTime(
                                                  booking.scheduledTime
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

                        <BookingServiceAndPayment
                            booking={booking}
                            totalPrice={totalPrice}
                            originalPrice={originalPrice}
                            finalPrice={finalPrice}
                            extraFee={extraFee}
                            discountAmount={discountAmount}
                            hasDiscount={hasDiscount}
                            paymentMethod={paymentMethod}
                        />

                        {/* COMPLETION PROOFS */}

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

                    {/* RIGHT COLUMN */}

                    <div className="min-w-0 space-y-1">
                        {/* MOVEMENT HISTORY + MAP */}
                        <section className={`${CARD_CLASS} p-3.5`}>
                            {/* 2 SỰ KIỆN MỚI NHẤT */}

                            <BookingMovementHistory
                                history={booking.statusHistory || []}
                                bookingStatus={currentStatus}
                                onOpenDetail={() => {
                                    setShowTrackingMap(true);
                                }}
                            />

                            {/* BẢN ĐỒ CŨ - KHÔNG THAY ĐỔI */}

                            <BookingLocationPreview
                                booking={booking}
                                canTrack={canTrack}
                                onOpenMap={() => {
                                    setShowTrackingMap(true);
                                }}
                            />
                        </section>

                        {/* NEW WORKER CARD */}

                        <BookingWorkerCard
                            booking={booking}
                            workerInfo={workerInfo}
                            currentStatus={currentStatus}
                            onOpenChat={handleOpenBookingChat}
                        />

                        {currentStatus === "ARRIVAL_CONFIRMING" && (
                            <section className={`${CARD_CLASS} p-3`}>
                                <BookingCallHistory
                                    bookingId={booking.bookingId}
                                    className="h-[250px]"
                                />
                            </section>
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
                                <p className="mt-1 text-[10px] leading-4 text-[#8292AB]">
                                    Kiểm tra ảnh do người thực hiện gửi trước khi xác nhận hoàn thành.
                                </p>
                                {proofImages.length ? (
                                    <div className="mt-3 grid grid-cols-3 gap-2">
                                        {proofImages.slice(0, 3).map((src, index) => {
                                            const remaining = proofImages.length - 3;
                                            return (
                                                <button
                                                    key={`${src}-${index}`}
                                                    type="button"
                                                    onClick={() => setPreviewImage(src)}
                                                    className="group relative aspect-square min-w-0 overflow-hidden rounded-xl border border-[#DCE5F1] bg-[#F1F5F9]"
                                                    aria-label={`Xem ảnh nghiệm thu ${index + 1}`}
                                                >
                                                    <img
                                                        src={src}
                                                        alt={`Ảnh nghiệm thu ${index + 1}`}
                                                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                                    />
                                                    {index === 2 && remaining > 0 && (
                                                        <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-[17px] font-extrabold text-white">
                                                            +{remaining}
                                                        </span>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="mt-3 flex min-h-24 items-center justify-center rounded-xl border border-dashed border-[#DCE5F1] bg-[#F8FAFD] text-[11px] text-[#8292AB]">
                                        Chưa có ảnh nghiệm thu.
                                    </div>
                                )}
                                {proofImages.length > 3 && (
                                    <div className="mt-2 flex flex-wrap gap-1.5">
                                        {proofImages.slice(3).map((src, index) => (
                                            <button
                                                key={`${src}-${index + 3}`}
                                                type="button"
                                                onClick={() => setPreviewImage(src)}
                                                className="text-[10px] font-semibold text-blue-600 hover:underline"
                                            >
                                                Ảnh {index + 4}{index < proofImages.length - 4 ? "," : ""}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* FORM DANH GIA - NUA BEN PHAI */}
                            <div className="min-w-0">
                                    {loadingReview ? (
                                        <p className="mt-4 text-[11px] text-[#8292AB]">
                                            Đang tải đánh giá...
                                        </p>
                                    ) : existingReview ? (
                                        <div className="mt-3 space-y-2.5">
                                            <p className="text-[11px] font-semibold text-emerald-700">
                                                Bạn đã đánh giá đơn hàng này.
                                            </p>

                                            <div className="flex gap-1.5">
                                                {[1, 2, 3, 4, 5].map((i) => (
                                                    <Star
                                                        key={i}
                                                        size={20}
                                                        fill={
                                                            existingReview.rating >= i
                                                                ? "#FBBF24"
                                                                : "none"
                                                        }
                                                        className={
                                                            existingReview.rating >= i
                                                                ? "text-amber-400"
                                                                : "text-slate-300"
                                                        }
                                                    />
                                                ))}
                                            </div>

                                            {existingReview.comment && (
                                                <p className="rounded-lg bg-[#F7F9FC] p-3 text-[11px] leading-5 text-[#71829E]">
                                                    {existingReview.comment}
                                                </p>
                                            )}

                                            {existingReview.imageUrls?.length > 0 && (
                                                <div className="flex flex-wrap gap-2">
                                                    {existingReview.imageUrls.map(
                                                        (url, index) => {
                                                            const src =
                                                                resolveApiUrl(url);

                                                            return (
                                                                <button
                                                                    key={index}
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setPreviewImage(src)
                                                                    }
                                                                    className="h-20 w-20 overflow-hidden rounded-lg border border-[#DCE5F1]"
                                                                >
                                                                    <img
                                                                        src={src}
                                                                        alt={`Ảnh đánh giá ${index + 1}`}
                                                                        className="h-full w-full object-cover"
                                                                    />
                                                                </button>
                                                            );
                                                        }
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="mt-3 space-y-2.5">
                                            <p className="text-[11px] text-[#71829E]">
                                                Đánh giá trải nghiệm của bạn
                                            </p>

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
                                                        submittingReview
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

            {/* CANCEL MODAL */}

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

            {/* LIVE TRACKING MODAL */}

            {showTrackingMap && (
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
                            showAll
                        />
                    }
                />
            )}
        </div>
    );
}