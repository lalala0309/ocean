import {
    DISPLAY_TIME_ZONE,
    formatApiDateTime,
    formatBookingScheduledTime,
    getBusinessDateParts,
    parseApiTimestamp,
    parseBookingScheduledTime,
    parseBookingScheduledTimestamp,
} from "../../utils/dateTime";

import {
    AlertTriangle,
    CalendarClock,
    CheckCircle2,
    ChevronDown,
    Clock,
    Compass,
    History,
    ImageOff,
    Info,
    MessageCircle,
    Phone,
    Play,
    Star,
    User,
    X,
    ZoomIn
} from "lucide-react";

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    confirmArrival,
    getStaffBookings,
    markArriving,
    requestCompleteBooking,
    resolveArrivalNoShow,
    startBooking,
} from "../../api/BookingApi";
import { API_BASE_URL } from "../../api/apiClient";
import NoShowResolutionModal from "../../components/booking/NoShowResolutionModal";

import { createBookingStaffCustomerRoom } from "../../api/ChatApi";
import { getReviewByBookingId } from "../../api/ReviewApi";
import BookingCallButton from "../../components/call/BookingCallButton";
import BookingCallHistory from "../../components/call/BookingCallHistory";
import LiveTrackingMap from "../../components/map/LiveTrackingMap";
import { useAuth } from "../../context/AuthContext";

const resolveImageUrl = (path) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const fmt = (value) => {
    if (
        value === null
        || value === undefined
        || value === ""
    ) {
        return "0đ";
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return "0đ";
    }

    return number.toLocaleString(
        "vi-VN"
    ) + "đ";
};

// Hiển thị các mốc thời gian hệ thống theo giờ Việt Nam.
const fmtDate = (iso) => formatApiDateTime(iso);

// Đọc lịch hẹn theo loại đơn, không chuyển đổi giờ đặt trước hai lần.
const formatOrderScheduledTime = (order) =>
    formatBookingScheduledTime(order.scheduledAt, order.bookingType);

// Tách ngày lịch hẹn để hiển thị trên thẻ lịch sắp tới.
const getScheduledDateParts = (order) =>
    getBusinessDateParts(
        parseBookingScheduledTime(order.scheduledAt, order.bookingType)
    );

// Hiển thị thứ trong tuần theo lịch nghiệp vụ.
const formatScheduledWeekday = (order) => {
    const date = parseBookingScheduledTime(
        order.scheduledAt,
        order.bookingType
    );

    return date
        ? date.toLocaleDateString("vi-VN", {
            timeZone: DISPLAY_TIME_ZONE,
            weekday: "long",
        })
        : "Ngày hẹn";
};



// ─── MapModal ───────────────────────────────────────────────────────────────


function MapModal({
    order,
    onClose,
    onArrive,
}) {
    const [arrivalInfo, setArrivalInfo] =
        useState({
            allowed: false,
            distanceMeters: null,
            accuracy: null,
        });

    const [submitting, setSubmitting] =
        useState(false);

    if (!order) return null;

    const handleReportArrival =
        async () => {
            if (!arrivalInfo.allowed) {
                alert(
                    "Bạn chưa đủ điều kiện báo đã đến"
                );

                return;
            }

            try {
                setSubmitting(true);

                await onArrive(
                    order.bookingId
                );

                /*
                * Chỉ đóng modal khi backend thành công.
                */
                onClose();
            } catch (error) {
                /*
                * handleArrive đã hiển thị thông báo.
                * Giữ modal mở để người dùng thử lại.
                */
                console.error(
                    "REPORT ARRIVAL FAILED",
                    error
                );
            } finally {
                setSubmitting(false);
            }
        };


    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm">
            <div className="flex h-[90vh] w-[94vw] max-w-[1200px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">

                <div className="flex shrink-0 items-center justify-between bg-[#2F416D] px-5 py-3.5 text-white">
                    <div>
                        <h3 className="text-sm font-semibold">
                            {order.serviceName}
                        </h3>

                        <p className="text-[11px] text-white/70">
                            Đơn #{order.bookingId}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 hover:bg-white/10"
                    >
                        <X size={18} />
                    </button>
                </div>

                <div className="min-h-0 flex-1 p-3">
                    <LiveTrackingMap
                        bookingId={order.bookingId}
                        role="STAFF"
                        onArrivalEligibilityChange={
                            setArrivalInfo
                        }
                    />
                </div>

                <div className="shrink-0 border-t border-slate-200 bg-white px-4 py-3">
                    <div className="flex items-center justify-between gap-3">
                        <div>
                            <p
                                className={`text-xs font-semibold ${arrivalInfo.allowed
                                    ? "text-emerald-600"
                                    : "text-slate-700"
                                    }`}
                            >
                                {arrivalInfo.allowed
                                    ? "Đến nơi"
                                    : arrivalInfo.distanceMeters != null
                                        ? "Chưa nằm trong phạm vi di chuyển đến gần hơn"
                                        : "Đang xác định vị trí"}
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
                            disabled={
                                !arrivalInfo.allowed ||
                                submitting
                            }
                            className="rounded-lg bg-[#2F416D] px-4 py-2 text-xs font-bold text-white hover:bg-[#24365c] disabled:cursor-not-allowed disabled:opacity-40">
                            {submitting
                                ? "Đang kiểm tra..."
                                : "Xác nhận đến nơi"}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─── ImagePreviewModal ────────────────────────────────────────────────────────
function ImagePreviewModal({ src, onClose }) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
            <div className="relative max-w-2xl w-full" onClick={(e) => e.stopPropagation()}>
                <button onClick={onClose} className="absolute -top-3 -right-3 bg-white rounded-full p-1.5 shadow-lg text-[#2F416D] hover:bg-[#F5EFEB] transition z-10"><X size={16} /></button>
                <img src={src} alt="Ảnh nghiệm thu" className="max-h-[85vh] w-auto max-w-full rounded-xl object-contain shadow-2xl mx-auto" />
            </div>
        </div>
    );
}

// ─── Shared small components ──────────────────────────────────────────────────
function InfoRow({ icon, label, value }) {
    return (
        <div className="flex items-start gap-1.5 text-[10px]">
            <span className="text-[#587C8D] mt-0.5 shrink-0">{icon}</span>
            <div>
                <span className="text-[#587C8D]">{label}: </span>
                <span className="font-bold text-[#2F416D]">{value}</span>
            </div>
        </div>
    );
}

function MiniStat({ label, value, highlight }) {
    return (
        <div className={`rounded-md p-1.5 border ${highlight ? "bg-[#2F416D]/5 border-[#2F416D]/20" : "bg-white border-[#CBD9E6]/60"}`}>
            <p className="text-[8px] text-[#587C8D] font-medium">{label}</p>
            <p className="font-extrabold mt-0.5 text-[#2F416D] text-[11px]">{value}</p>
        </div>
    );
}

// ─── ActiveOrderCard ─────────────────────────────────────────────────────────
function ActiveOrderCard({
    order,
    isActive,
    onStart,
    onComplete,
    onViewRoute,
    onOpenChat,
    onOpenNoShow,
}) {
    const [previewSrc, setPreviewSrc] = useState(null);
    const isDeadlineExpired = () => {
        if (!order.arrivalWaitingDeadline) {
            return false;
        }

        const deadlineTime =
            parseApiTimestamp(order.arrivalWaitingDeadline);

        return Number.isFinite(deadlineTime)
            && deadlineTime <= Date.now();
    };

    const [arrivalExpired, setArrivalExpired] =
        useState(isDeadlineExpired);

    useEffect(() => {
        setArrivalExpired(
            isDeadlineExpired()
        );
    }, [
        order.arrivalWaitingDeadline,
        order.status,
    ]);

    const statusLabel = {
        ON_THE_WAY: "Đang di chuyển",
        ARRIVAL_CONFIRMING: "Đang xác nhận đến nơi",
        ARRIVED: "Đã đến nơi",
        IN_PROGRESS: "Đang thực hiện",
        COMPLETION_CONFIRMING: "Chờ khách xác nhận hoàn thành",
    }[order.status] || order.status;

    const handleArrivalExpired =
        useCallback(() => {
            setArrivalExpired(true);
        }, []);
    return (
        <>
            {previewSrc && <ImagePreviewModal src={previewSrc} onClose={() => setPreviewSrc(null)} />}
            <div className={`rounded border transition-all duration-300 bg-white overflow-hidden ${isActive ? "border-[#587C8D] shadow-md ring-1 ring-[#CBD9E6]/70" : "border-[#CBD9E6] opacity-60"}`}>
                <div className="flex items-center justify-between px-4 py-2.5 bg-[#F5EFEB] border-b border-[#CBD9E6]">
                    <div className="flex items-center gap-2">
                        <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#2F416D] bg-white px-2 py-0.5 rounded-full border border-[#CBD9E6]">{order.id}</span>
                        <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full border ${isActive ? "bg-[#2F416D] text-white border-[#2F416D]" : "bg-white text-[#587C8D] border-[#CBD9E6]"}`}>{isActive ? "Đang thực hiện" : "Đang chờ"}</span>
                        <span className="text-[8px] font-medium text-[#587C8D] bg-white px-2 py-0.5 rounded-full border border-[#CBD9E6]">{statusLabel}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-[#587C8D] font-medium"><Clock size={11} />{formatOrderScheduledTime(order)}</div>
                </div>
                <div className="p-3.5 grid sm:grid-cols-2 gap-3">
                    <div className="rounded border border-[#CBD9E6]/70 bg-[#F5EFEB]/50 p-3 space-y-2.5">
                        <p className="text-[10px] uppercase font-extrabold text-[#587C8D]">Thông tin đơn</p>
                        <InfoRow icon={<User size={11} />} label="Người đặt" value={order.customerName} />
                        <InfoRow icon={<Phone size={11} />} label="Điện thoại" value={order.customerPhone} />
                        <InfoRow icon={<Clock size={11} />} label="Giờ hẹn" value={formatOrderScheduledTime(order)} />
                        {order.notes && (
                            <div className="text-[10px] bg-white p-2 rounded-lg border border-[#CBD9E6]/60 border-l-2 border-l-[#2F416D]">
                                <span className="font-bold text-[#2F416D]">Ghi chú: </span>
                                <span className="text-[#587C8D]">{order.notes}</span>
                            </div>
                        )}
                        <div className="pt-0.5">
                            <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-bold border ${order.status === "ON_THE_WAY"
                                    ? "bg-white text-[#2F416D] border-[#CBD9E6]"
                                    : "bg-[#2F416D]/10 text-[#2F416D] border-[#2F416D]/30"
                                    }`}
                            >
                                <span
                                    className={`w-1.5 h-1.5 rounded-full ${order.status === "ON_THE_WAY"
                                        ? "bg-[#587C8D]"
                                        : "bg-[#2F416D]"
                                        }`}
                                />

                                {statusLabel}
                            </span>
                        </div>
                    </div>
                    <div className="rounded border border-[#CBD9E6]/70 bg-[#F5EFEB]/50 p-3 space-y-2.5">
                        <p className="text-[10px] uppercase font-extrabold text-[#587C8D]">Thông tin dịch vụ</p>
                        <div className="flex gap-2.5 items-start">
                            <img src={order.serviceImage} alt={order.serviceName} className="w-12 h-12 rounded-lg object-cover border border-[#CBD9E6] shrink-0" />
                            <div>
                                <p className="text-xs font-extrabold text-[#2F416D]">{order.serviceName}</p>
                                <p className="text-[10px] text-[#587C8D] mt-0.5">{order.packageName}</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                            <MiniStat
                                label="Giá gốc"
                                value={fmt(
                                    order.basePrice
                                )}
                            />

                            <MiniStat
                                label="Tổng thanh toán"
                                value={fmt(
                                    order.totalPrice
                                )}
                                highlight
                            />

                            <MiniStat
                                label="Thời lượng"
                                value={
                                    `${order.durationMinutes} phút`
                                }
                            />

                            <MiniStat
                                label="Nhà cung cấp"
                                value={order.providerName}
                            />
                        </div>

                        {order.hasDiscount && (
                            <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 p-2 text-[10px]">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-rose-600">
                                        Ưu đãi
                                    </span>

                                    <span className="font-bold text-rose-700">
                                        {order.discountType ===
                                            "PERCENT"
                                            ? `Giảm ${Number(
                                                order.discountValue
                                                ?? 0
                                            ).toLocaleString(
                                                "vi-VN"
                                            )}%`
                                            : order.discountType ===
                                                "FIXED_AMOUNT"
                                                ? "Giảm theo số tiền"
                                                : "Ưu đãi dịch vụ"}
                                    </span>
                                </div>

                                <div className="mt-1 flex items-center justify-between gap-3">
                                    <span className="text-rose-600">
                                        Số tiền giảm
                                    </span>

                                    <span className="font-bold text-rose-700">
                                        -{fmt(
                                            order.discountAmount
                                        )}
                                    </span>
                                </div>

                                <div className="mt-1 flex items-center justify-between gap-3 border-t border-rose-200 pt-1">
                                    <span className="text-rose-600">
                                        Giá sau ưu đãi
                                    </span>

                                    <span className="font-extrabold text-rose-700">
                                        {fmt(
                                            order.finalPrice
                                        )}
                                    </span>
                                </div>
                            </div>
                        )}
                        <div className="mt-2 rounded-lg border border-[#CBD9E6] bg-white p-2 text-[10px]">
                            <div className="flex items-center justify-between gap-3">
                                <span className="text-[#587C8D]">
                                    Giá gốc dịch vụ
                                </span>

                                <span className="font-bold text-[#2F416D]">
                                    {fmt(order.basePrice)}
                                </span>
                            </div>

                            {order.hasDiscount && (
                                <div className="mt-1 flex items-center justify-between gap-3">
                                    <span className="text-[#587C8D]">
                                        Giảm giá
                                    </span>

                                    <span className="font-bold text-rose-600">
                                        -{fmt(
                                            order.discountAmount
                                        )}
                                    </span>
                                </div>
                            )}

                            <div className="mt-1 flex items-center justify-between gap-3">
                                <span className="text-[#587C8D]">
                                    Giá sau ưu đãi
                                </span>

                                <span className="font-bold text-[#2F416D]">
                                    {fmt(
                                        order.finalPrice
                                    )}
                                </span>
                            </div>

                            <div className="mt-1 flex items-center justify-between gap-3">
                                <span className="text-[#587C8D]">
                                    Phí phát sinh
                                </span>

                                <span
                                    className={
                                        order.extraFee > 0
                                            ? "font-bold text-orange-600"
                                            : "font-bold text-emerald-600"
                                    }
                                >
                                    {order.extraFee > 0
                                        ? `+${fmt(
                                            order.extraFee
                                        )}`
                                        : "0đ"}
                                </span>
                            </div>

                            <div className="mt-1.5 flex items-center justify-between gap-3 border-t border-[#CBD9E6] pt-1.5">
                                <span className="font-extrabold text-[#2F416D]">
                                    Tổng thanh toán
                                </span>

                                <span className="text-xs font-extrabold text-red-500">
                                    {fmt(
                                        order.totalPrice
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
                {order.status === "COMPLETION_CONFIRMING" && (
                    <div className="px-3.5 pb-3">
                        <div className="rounded border border-[#CBD9E6]/70 bg-[#F5EFEB]/50 p-2.5">
                            <div className="flex items-center justify-between mb-2">
                                <p className="text-[10px] uppercase font-extrabold text-[#587C8D]">Ảnh nghiệm thu</p>
                                <span className="text-[8px] font-bold text-[#2F416D] bg-white border border-[#CBD9E6] rounded-full px-2 py-0.5">Chờ khách xác nhận</span>
                            </div>
                            {order.proofImages?.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {order.proofImages.map((src, index) => (
                                        <button key={index} type="button" onClick={() => setPreviewSrc(src)} className="relative h-14 w-14 overflow-hidden rounded-md border border-[#CBD9E6] bg-white group">
                                            <img src={src} alt={`Ảnh nghiệm thu ${index + 1}`} className="h-full w-full object-cover" />
                                            <div className="absolute inset-0 bg-[#2F416D]/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center"><ZoomIn size={14} className="text-white" /></div>
                                            <span className="absolute left-0.5 top-0.5 rounded bg-[#2F416D] px-1 py-0.5 text-[7px] font-bold text-white">{index + 1}</span>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 text-[10px] text-[#587C8D] bg-white rounded-lg p-2 border border-dashed border-[#CBD9E6]"><ImageOff size={13} />Chưa có ảnh nghiệm thu.</div>
                            )}
                        </div>
                    </div>
                )}
                {isActive && (
                    <div className="px-3.5 pb-3.5 flex flex-wrap gap-2 justify-end border-t border-[#CBD9E6]/50 pt-3">

                        {order.status === "ON_THE_WAY" && (
                            <button
                                onClick={() => onViewRoute(order)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2F416D] bg-[#2F416D] px-3 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#243456] hover:border-[#243456]"
                            >
                                <Compass size={12} />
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
                                {/* CỘT TRÁI: THAO TÁC NHÂN VIÊN */}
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

                                    {/* Đẩy các nút xuống đáy khung */}
                                    <div className="mt-auto space-y-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <BookingCallButton
                                                bookingId={order.bookingId}
                                                bookingStatus={order.status}
                                                compact
                                            />

                                            <button
                                                type="button"
                                                onClick={() => onOpenChat(order)}
                                                className="flex items-center gap-1 rounded-lg border border-[#CBD9E6] px-3 py-1.5 text-[10px] font-semibold text-[#587C8D] transition-all hover:border-[#587C8D] hover:bg-[#F5EFEB]"
                                            >
                                                <MessageCircle size={11} />
                                                Chat
                                            </button>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                onStart(order.id)
                                            }
                                            disabled={
                                                !order.customerMetConfirmed
                                                || order.serviceStartedAt
                                                || order.customerCancelReported
                                                || order.customerCancelConfirmed
                                                || order.status !== "ARRIVAL_CONFIRMING"
                                            }
                                            className="
                                                flex h-10 w-full
                                                items-center
                                                justify-center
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
                                            {order.customerMetConfirmed
                                                ? "Bắt đầu dịch vụ"
                                                : "Chờ khách xác nhận gặp"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                onOpenNoShow(order)
                                            }
                                            disabled={
                                                !arrivalExpired
                                                || order.serviceStartedAt
                                                || order.customerCancelReported
                                                || order.customerCancelConfirmed
                                            }
                                            className="
                                                flex h-10 w-full
                                                items-center
                                                justify-center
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
                                            {arrivalExpired
                                                ? "Kết thúc đơn"
                                                : "Chưa hết thời gian chờ"}
                                        </button>
                                    </div>
                                </section>

                                {/* CỘT PHẢI: LỊCH SỬ CUỘC GỌI */}
                                <div className="min-w-0">
                                    <BookingCallHistory
                                        bookingId={order.bookingId}
                                        className="h-[290px]"
                                    />
                                </div>
                            </div>
                        )}

                        {order.status === "IN_PROGRESS" && (
                            <button
                                onClick={() => onComplete(order.id)}
                                className="rounded-lg border border-[#2F416D] px-3 py-1.5 text-xs font-bold text-[#2F416D] hover:bg-[#2F416D]/5 transition"
                            >
                                Gửi yêu cầu hoàn thành
                            </button>
                        )}

                        {order.status === "COMPLETION_CONFIRMING" && (
                            <div className="rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-1.5 text-xs font-bold text-yellow-600">
                                Đang chờ khách xác nhận hoàn thành
                            </div>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

// ─── StarRating ───────────────────────────────────────────────────────────────
function StarRating({ rating = 5 }) {
    return (
        <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} size={11} className={s <= rating ? "fill-amber-400 text-amber-400" : "fill-[#CBD9E6] text-[#CBD9E6]"} />
            ))}
        </div>
    );
}

// ─── CompletedOrderListItem ───────────────────────────────────────────────────
const HISTORY_STATUS = {
    COMPLETED: { label: "Hoàn thành", title: "Chi tiết đơn hoàn thành", timeLabel: "Hoàn thành", icon: CheckCircle2, style: "border-emerald-100 bg-emerald-50 text-emerald-700" },
    CANCELLED: { label: "Đã hủy", title: "Chi tiết đơn đã hủy", timeLabel: "Hủy lúc", icon: X, style: "border-rose-200 bg-rose-50 text-rose-700" },
    REJECTED: { label: "Đã từ chối", title: "Chi tiết đơn đã từ chối", timeLabel: "Từ chối lúc", icon: X, style: "border-rose-200 bg-rose-50 text-rose-700" },
    BOOM: { label: "BOOM", title: "Chi tiết đơn BOOM", timeLabel: "Kết thúc", icon: AlertTriangle, style: "border-rose-200 bg-rose-50 text-rose-700" },
};

const getHistoryStatus = (status) => HISTORY_STATUS[status] || {
    label: status || "Chưa xác định",
    title: "Chi tiết đơn dịch vụ",
    timeLabel: "Thời điểm kết thúc",
    icon: Info,
    style: "border-slate-200 bg-slate-50 text-slate-600",
};

const getHistoryTime = (order) => {
    switch (order.status) {
        case "COMPLETED": return order.completedAt;
        case "BOOM": return order.noShowProcessedAt;
        case "CANCELLED": return order.cancelledAt || order.customerCancelConfirmedAt;
        case "REJECTED": return order.rejectedAt;
        default: return null;
    }
};

function CompletedOrderListItem({ order, isSelected, onClick }) {
    const status = getHistoryStatus(order.status);
    const StatusIcon = status.icon;
    return (
        <button
            onClick={onClick}
            className={`w-full text-left rounded-lg border transition-all duration-200 p-3 flex items-center gap-3 ${isSelected ? "border-[#2F416D] bg-[#2F416D]/5 shadow-sm" : "border-[#CBD9E6] bg-white hover:border-[#587C8D] hover:bg-[#F5EFEB]/60"
                }`}
        >
            <img src={order.serviceImage} alt={order.serviceName} className="w-11 h-11 rounded-lg object-cover border border-[#CBD9E6] shrink-0" />
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-[9px] font-extrabold text-[#587C8D] bg-[#CBD9E6]/40 px-1.5 py-0.5 rounded border border-[#CBD9E6]/60">{order.id}</span>
                    <span className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[8px] font-bold ${status.style}`}>
                        <StatusIcon size={8} />
                        {status.label}
                    </span>
                </div>
                <p className="text-[11px] font-extrabold text-[#2F416D] truncate">{order.serviceName}</p>
                <p className="text-[10px] text-[#587C8D] truncate">{order.packageName}</p>
                <div className="flex items-center gap-1 mt-0.5 text-[9px] text-[#587C8D]">
                    <Clock size={9} />

                    {fmtDate(getHistoryTime(order))}
                </div>
            </div>
            <ChevronDown size={13} className={`shrink-0 -rotate-90 transition-colors ${isSelected ? "text-[#2F416D]" : "text-[#CBD9E6]"}`} />
        </button>
    );
}

// ─── CompletedOrderDetail ─────────────────────────────────────────────────────
function CompletedOrderDetail({ order }) {
    const status = getHistoryStatus(order.status);
    const StatusIcon = status.icon;
    const [previewSrc, setPreviewSrc] = useState(null);

    const review = {
        hasReview: order.hasReview,
        rating: order.rating,
        comment: order.reviewComment,
        reviewImages: order.reviewImages ?? [],
    };
    return (
        <>
            {previewSrc && <ImagePreviewModal src={previewSrc} onClose={() => setPreviewSrc(null)} />}
            <div className="flex flex-col h-full overflow-y-auto">

                {/* Header */}
                <div className="px-4 py-2 bg-[#2F416D] text-white shrink-0">
                    <div className="flex items-center justify-between">
                        <div>
                            <p className="text-[9px] uppercase tracking-widest font-bold opacity-60">
                                {status.title}
                            </p>

                        </div>
                        <span className={`text-[9px] font-bold px-2 py-1 rounded-full border ${status.style}`}>
                            {status.label}
                        </span>
                    </div>
                </div>

                {/* Hàng trên: Thông tin khách + Thông tin gói — cùng 1 dòng */}
                <div className="grid grid-cols-2 border-b border-[#CBD9E6] shrink-0">

                    {/* Trái: Thông tin khách hàng */}
                    <div className="p-3.5 border-r border-[#CBD9E6] space-y-2.5">
                        <p className="text-[9px] uppercase font-extrabold text-[#587C8D]">Thông tin khách hàng</p>
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-full bg-[#2F416D]/10 border border-[#CBD9E6] flex items-center justify-center shrink-0">
                                <span className="text-[13px] font-extrabold text-[#2F416D]">{order.customerName?.charAt(0) ?? "K"}</span>
                            </div>
                            <div>
                                <p className="text-[11px] font-extrabold text-[#2F416D]">{order.customerName}</p>
                                <p className="text-[10px] text-[#587C8D] flex items-center gap-1 mt-0.5"><Phone size={9} />{order.customerPhone}</p>
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <InfoRow icon={<Clock size={10} />} label="Giờ hẹn" value={formatOrderScheduledTime(order)} />
                            <InfoRow
                                icon={<StatusIcon size={10} />}
                                label={status.timeLabel}
                                value={fmtDate(getHistoryTime(order))}
                            />
                        </div>
                        {order.notes && (
                            <div className="text-[10px] bg-[#F5EFEB] p-2 rounded-lg border border-[#CBD9E6]/60 border-l-2 border-l-[#2F416D]">
                                <span className="font-bold text-[#2F416D]">Ghi chú: </span>
                                <span className="text-[#587C8D]">{order.notes}</span>
                            </div>
                        )}
                    </div>

                    {/* Phải: Thông tin gói dịch vụ */}
                    <div className="p-3.5 space-y-2.5">
                        <p className="text-[9px] uppercase font-extrabold text-[#587C8D]">Thông tin gói dịch vụ</p>
                        <div className="flex items-start gap-2">
                            <img src={order.serviceImage} alt={order.serviceName} className="w-10 h-10 rounded-lg object-cover border border-[#CBD9E6] shrink-0" />
                            <div>
                                <p className="text-[11px] font-extrabold text-[#2F416D]">{order.serviceName}</p>
                                <p className="text-[10px] text-[#587C8D] mt-0.5">{order.packageName}</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                            <MiniStat
                                label="Giá gốc"
                                value={fmt(
                                    order.basePrice
                                )}
                            />

                            <MiniStat
                                label="Tổng thanh toán"
                                value={fmt(
                                    order.totalPrice
                                )}
                                highlight
                            />

                            <MiniStat
                                label="Thời lượng"
                                value={
                                    `${order.durationMinutes} phút`
                                }
                            />

                            <MiniStat
                                label="Nhà cung cấp"
                                value={order.providerName}
                            />
                        </div>

                        {order.hasDiscount && (
                            <div className="rounded-lg border border-rose-200 bg-rose-50 p-2 text-[10px]">
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-rose-600">
                                        Ưu đãi
                                    </span>

                                    <span className="font-bold text-rose-700">
                                        {order.discountType ===
                                            "PERCENT"
                                            ? `Giảm ${Number(
                                                order.discountValue
                                                ?? 0
                                            ).toLocaleString(
                                                "vi-VN"
                                            )}%`
                                            : order.discountType ===
                                                "FIXED_AMOUNT"
                                                ? "Giảm theo số tiền"
                                                : "Ưu đãi dịch vụ"}
                                    </span>
                                </div>

                                <div className="mt-1 flex items-center justify-between gap-3">
                                    <span className="text-rose-600">
                                        Số tiền giảm
                                    </span>

                                    <span className="font-bold text-rose-700">
                                        -{fmt(
                                            order.discountAmount
                                        )}
                                    </span>
                                </div>
                            </div>
                        )}

                        <div className="rounded-lg border border-[#CBD9E6] bg-[#F5EFEB]/40 p-2 text-[10px]">
                            <div className="flex items-center justify-between">
                                <span className="text-[#587C8D]">
                                    Giá gốc
                                </span>

                                <span className="font-bold text-[#2F416D]">
                                    {fmt(order.basePrice)}
                                </span>
                            </div>

                            {order.hasDiscount && (
                                <div className="mt-1 flex items-center justify-between">
                                    <span className="text-[#587C8D]">
                                        Giảm giá
                                    </span>

                                    <span className="font-bold text-rose-600">
                                        -{fmt(
                                            order.discountAmount
                                        )}
                                    </span>
                                </div>
                            )}

                            <div className="mt-1 flex items-center justify-between">
                                <span className="text-[#587C8D]">
                                    Giá sau ưu đãi
                                </span>

                                <span className="font-bold text-[#2F416D]">
                                    {fmt(
                                        order.finalPrice
                                    )}
                                </span>
                            </div>

                            <div className="mt-1 flex items-center justify-between">
                                <span className="text-[#587C8D]">
                                    Phí phát sinh
                                </span>

                                <span className="font-bold text-[#2F416D]">
                                    {order.extraFee > 0
                                        ? `+${fmt(
                                            order.extraFee
                                        )}`
                                        : "0đ"}
                                </span>
                            </div>

                            <div className="mt-1.5 flex items-center justify-between border-t border-[#CBD9E6] pt-1.5">
                                <span className="font-extrabold text-[#2F416D]">
                                    Tổng thanh toán
                                </span>

                                <span className="text-xs font-extrabold text-red-500">
                                    {fmt(
                                        order.totalPrice
                                    )}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {order.status === "BOOM" && (
                    <div className="border-b border-[#CBD9E6] p-3.5">
                        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                            <p className="text-sm font-bold text-rose-700">
                                Khách không tiếp nhận dịch vụ
                            </p>

                            <p className="mt-2 text-xs text-rose-600">
                                {order.noShowResult ===
                                    "CUSTOMER_UNREACHABLE"
                                    ? "Không liên hệ được khách (đủ điều kiện 3 cuộc gọi nhỡ hợp lệ)."
                                    : "Khách đã nghe điện thoại nhưng không xuất hiện tại điểm hẹn."}
                            </p>

                            {order.noShowProcessedAt && (
                                <p className="mt-2 text-[10px] text-rose-500">
                                    Xử lý lúc:{" "}
                                    {fmtDate(
                                        order.noShowProcessedAt
                                    )}
                                </p>
                            )}

                            <p className="mt-2 text-[10px] text-slate-500">
                                Đơn kết thúc do khách không tiếp nhận dịch vụ.
                            </p>
                        </div>
                    </div>
                )}
                {["CANCELLED", "REJECTED"].includes(order.status) && (
                    <div className="border-b border-[#CBD9E6] p-3.5">
                        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                            <p className="text-sm font-bold text-rose-700">
                                {status.label}
                            </p>
                            <p className="mt-2 text-xs text-rose-600">
                                {order.status === "CANCELLED"
                                    ? "Đơn dịch vụ đã bị hủy. Không tiếp tục di chuyển hoặc thực hiện dịch vụ."
                                    : "Đơn dịch vụ đã bị từ chối."}
                            </p>
                        </div>
                    </div>
                )}
                {order.status === "COMPLETED" && (
                    <>
                        {/* Ảnh nghiệm thu */}
                        <div className="p-3.5 border-b border-[#CBD9E6]">
                            <p className="text-[9px] uppercase font-extrabold text-[#587C8D] mb-2">Ảnh nghiệm thu</p>
                            {order.proofImages?.length > 0 ? (
                                <div className="flex flex-wrap gap-2">
                                    {order.proofImages.map((src, i) => (
                                        <button key={i} onClick={() => setPreviewSrc(src)} className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#CBD9E6] group hover:border-[#2F416D] transition">
                                            <img src={src} alt={`Nghiệm thu ${i + 1}`} className="w-full h-full object-cover" />
                                            <div className="absolute inset-0 bg-[#2F416D]/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center"><ZoomIn size={14} className="text-white" /></div>
                                            <span className="absolute left-1 top-1 bg-[#2F416D] text-white text-[7px] font-bold px-1 py-0.5 rounded">{i + 1}</span>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 text-[10px] text-[#587C8D] bg-[#F5EFEB] rounded-lg p-2.5 border border-dashed border-[#CBD9E6]">
                                    <ImageOff size={13} />Chưa có ảnh nghiệm thu.
                                </div>
                            )}
                        </div>

                        {/* Đánh giá của khách hàng */}
                        {review.hasReview && (
                            <div className="p-3.5">
                                <p className="text-[9px] uppercase font-extrabold text-[#587C8D] mb-2">
                                    Đánh giá của khách hàng
                                </p>

                                <div className="rounded-lg border border-[#CBD9E6] bg-[#F5EFEB]/50 p-3 space-y-2.5">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-9 h-9 rounded-full bg-[#2F416D] flex items-center justify-center shrink-0">
                                            <span className="text-[12px] font-extrabold text-white">
                                                {order.customerName?.charAt(0) ?? "K"}
                                            </span>
                                        </div>

                                        <div className="flex-1">
                                            <p className="text-[11px] font-extrabold text-[#2F416D]">
                                                {order.customerName}
                                            </p>

                                            <div className="flex items-center gap-1.5 mt-0.5">
                                                <StarRating rating={review.rating} />
                                                <span className="text-[9px] font-extrabold text-amber-600">
                                                    {review.rating}/5
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {review.comment && (
                                        <p className="text-[11px] text-[#587C8D] leading-relaxed border-t border-[#CBD9E6]/60 pt-2">
                                            {review.comment}
                                        </p>
                                    )}

                                    {review.reviewImages?.length > 0 && (
                                        <div className="border-t border-[#CBD9E6]/60 pt-2">
                                            <p className="text-[9px] text-[#587C8D] font-bold mb-1.5">
                                                Ảnh từ khách hàng
                                            </p>

                                            <div className="flex flex-wrap gap-2">
                                                {review.reviewImages.map((src, i) => (
                                                    <button
                                                        key={i}
                                                        onClick={() => setPreviewSrc(src)}
                                                        className="relative w-14 h-14 rounded-lg overflow-hidden border border-[#CBD9E6] group hover:border-amber-400 transition"
                                                    >
                                                        <img
                                                            src={src}
                                                            alt={`Ảnh KH ${i + 1}`}
                                                            className="w-full h-full object-cover"
                                                        />
                                                        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                                            <ZoomIn size={12} className="text-white" />
                                                        </div>
                                                    </button>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </>
                )}

            </div>
        </>
    );
}

function ArrivalCountdown({
    deadline,
    onExpired,
}) {
    const calculateRemainingSeconds = () => {
        if (!deadline) {
            return 0;
        }

        const deadlineTime =
            parseApiTimestamp(deadline);

        if (!Number.isFinite(deadlineTime)) {
            return 0;
        }

        return Math.max(
            0,
            Math.ceil(
                (
                    deadlineTime
                    - Date.now()
                ) / 1000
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
                <div className="flex items-center justify-between gap-3">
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
                    {String(minutes).padStart(
                        2,
                        "0"
                    )}
                    :
                    {String(seconds).padStart(
                        2,
                        "0"
                    )}
                </span>
            </div>
        </div>
    );
}

// ─── EmptyCompletedDetail ─────────────────────────────────────────────────────
function EmptyCompletedDetail() {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center p-8">
            <div className="w-14 h-14 rounded-2xl bg-[#CBD9E6]/30 flex items-center justify-center mb-3">
                <History size={24} className="text-[#CBD9E6]" />
            </div>
            <p className="text-sm font-extrabold text-[#2F416D]">Chọn một đơn</p>
            <p className="text-[11px] text-[#587C8D] mt-1">Bấm vào đơn bên trái để xem chi tiết</p>
        </div>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function StaffOrders() {
    const [orders, setOrders] = useState([]);
    const requestSequence = useRef(0);
    const previousOrders = useRef([]);
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const [activeTab, setActiveTab] = useState("current");
    const [mapOrder, setMapOrder] = useState(null);
    const [completionOrder, setCompletionOrder] = useState(null);
    const [completionFiles, setCompletionFiles] = useState([]);
    const [completionPreviews, setCompletionPreviews] = useState([]);
    const [selectedCompletedId, setSelectedCompletedId] = useState(null);
    const [toast, setToast] = useState(null);
    const [noShowWarning, setNoShowWarning] = useState("");

    const ACTIVE_STATUSES = [
        "ON_THE_WAY",
        "ARRIVAL_CONFIRMING",
        "ARRIVED",
        "IN_PROGRESS",
        "COMPLETION_CONFIRMING",
    ];

    const upcomingOrders = orders
        .filter((order) =>
            order.bookingType === "SCHEDULED"
            && order.status === "CONFIRMED"
        )
        .sort((a, b) =>
            (parseBookingScheduledTimestamp(a.scheduledAt, a.bookingType) || 0) -
            (parseBookingScheduledTimestamp(b.scheduledAt, b.bookingType) || 0)
        );

    const [noShowOrder, setNoShowOrder] = useState(null);
    const [resolvingNoShow, setResolvingNoShow] = useState(false);

    const historyOrders = orders.filter(
        (order) =>
            [
                "COMPLETED",
                "CANCELLED",
                "REJECTED",
                "BOOM",
            ].includes(order.status)
    );
    const activeOrders = orders.filter((order) =>
        ACTIVE_STATUSES.includes(order.status)
    );
    const selectedCompleted = historyOrders.find((o) => o.id === selectedCompletedId);

    useEffect(() => {
        if (activeTab === "history" && historyOrders.length > 0 && !selectedCompletedId) {
            setSelectedCompletedId(historyOrders[0].id);
        }
    }, [activeTab, historyOrders.length]);

    const handleArrive = async (
        bookingId
    ) => {
        if (!bookingId) {
            throw new Error(
                "Thiếu bookingId"
            );
        }

        try {
            const response =
                await confirmArrival(
                    bookingId
                );

            setOrders((previous) =>
                previous.map((order) =>
                    Number(order.bookingId)
                        === Number(bookingId)
                        ? {
                            ...order,

                            status:
                                response?.status
                                || response?.bookingStatus
                                || "ARRIVAL_CONFIRMING",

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

            await loadStaffBookings();

            return response;
        } catch (error) {
            console.error(
                "CONFIRM ARRIVAL ERROR",
                {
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
                || "Xác nhận đến nơi thất bại"
            );

            await loadStaffBookings();
            throw error;
        }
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

    const handleComplete = (id) => {
        const order = orders.find((o) => o.id === id);

        if (!order) {
            return;
        }

        if (order.status !== "IN_PROGRESS") {
            alert("Chỉ đơn đang thực hiện mới được gửi nghiệm thu");
            return;
        }

        setCompletionOrder(order);
        setCompletionFiles([]);
        setCompletionPreviews([]);
    };

    const handleStart = async (id) => {
        const order =
            orders.find(
                (item) => item.id === id
            );

        if (!order?.bookingId) {
            showToast(
                "Không tìm thấy đơn cần bắt đầu.",
                "error"
            );
            return;
        }

        if (order.status !== "ARRIVAL_CONFIRMING") {
            showToast(
                "Đơn không còn ở trạng thái chờ bắt đầu.",
                "error"
            );
            return;
        }

        if (!order.customerMetConfirmed) {
            showToast(
                "Khách chưa xác nhận đã gặp người thực hiện.",
                "error"
            );
            return;
        }

        try {
            const response =
                await startBooking(
                    order.bookingId
                );

            setOrders((previous) =>
                previous.map((item) =>
                    item.id === id
                        ? {
                            ...item,
                            status:
                                response?.status
                                || response?.bookingStatus
                                || "IN_PROGRESS",

                            serviceStartedAt:
                                response?.serviceStartedAt
                                || item.serviceStartedAt,
                        }
                        : item
                )
            );

            await loadStaffBookings();

            showToast(
                response?.message
                || "Đã bắt đầu thực hiện dịch vụ.",
                "success"
            );
        } catch (error) {
            console.error(
                "START BOOKING ERROR",
                error
            );

            showToast(
                error?.response?.data?.message
                || error?.response?.data?.error
                || "Bắt đầu thực hiện dịch vụ thất bại.",
                "error"
            );
        }
    };


    const handleSubmitCompletion = async () => {
        if (!completionOrder?.bookingId) {
            showToast(
                "Không tìm thấy đơn nghiệm thu.",
                "error"
            );
            return;
        }

        if (completionFiles.length === 0) {
            showToast(
                "Vui lòng tải ít nhất một ảnh nghiệm thu.",
                "error"
            );
            return;
        }

        try {
            const staffId =
                user?.authId
                || localStorage.getItem("authId");

            const response =
                await requestCompleteBooking(
                    completionOrder.bookingId,
                    staffId,
                    completionFiles
                );

            setOrders((previous) =>
                previous.map((item) =>
                    Number(item.bookingId)
                        === Number(completionOrder.bookingId)
                        ? {
                            ...item,
                            status:
                                response?.status
                                || response?.bookingStatus
                                || "COMPLETION_CONFIRMING",

                            proofImages:
                                response?.proofImageUrls?.length
                                    ? response.proofImageUrls.map(
                                        resolveImageUrl
                                    )
                                    : completionPreviews,
                        }
                        : item
                )
            );

            setCompletionOrder(null);
            setCompletionFiles([]);
            setCompletionPreviews([]);

            await loadStaffBookings();

            showToast(
                response?.message
                || "Đã gửi nghiệm thu, đang chờ khách xác nhận.",
                "success"
            );
        } catch (error) {
            console.error(
                "REQUEST COMPLETE BOOKING ERROR",
                error
            );

            showToast(
                error?.response?.data?.message
                || error?.response?.data?.error
                || "Gửi nghiệm thu thất bại.",
                "error"
            );
        }
    };

    const handleOpenCustomerChat = async (order) => {
        try {
            if (!order?.bookingId) return;

            const res = await createBookingStaffCustomerRoom(token, {
                bookingId: order.bookingId,
            });

            const room = res.data;

            navigate("/staff/messages", {
                state: {
                    openedRoomId: room.roomId,
                },
            });
        } catch (error) {
            console.error("OPEN CUSTOMER CHAT ERROR:", error);
            alert(
                error.response?.data?.message ||
                "Không thể mở cuộc trò chuyện với khách hàng."
            );
        }
    };

    const handleSelectProofImages = (e) => {
        const files = Array.from(e.target.files || []);

        setCompletionFiles((prev) => [...prev, ...files]);

        setCompletionPreviews((prev) => [
            ...prev,
            ...files.map((file) => URL.createObjectURL(file)),
        ]);

        e.target.value = "";
    };

    const handleViewRoute = (order) => setMapOrder(order);


    const loadStaffBookings = async () => {
        const requestId = ++requestSequence.current;
        try {
            const authId = user?.authId || localStorage.getItem("authId");

            if (!authId) return;

            const data = await getStaffBookings(authId);

            const mapped = data.map((booking) => ({
                id: `#${booking.bookingId}`,
                bookingId: booking.bookingId,
                status: booking.status,
                bookingType: booking.bookingType || "INSTANT",

                customerName: booking.customerName || "Chưa có tên khách",
                customerPhone: booking.customerPhone || "Chưa có SĐT",

                serviceName: booking.serviceName,
                serviceImage: resolveImageUrl(booking.serviceImage),
                packageName:
                    booking.packageName,

                basePrice:
                    Number(
                        booking.basePrice ?? 0
                    ),

                hasDiscount:
                    booking.hasDiscount === true,

                discountScope:
                    booking.discountScope || null,

                discountType:
                    booking.discountType || null,

                discountValue:
                    Number(
                        booking.discountValue ?? 0
                    ),

                discountAmount:
                    Number(
                        booking.discountAmount ?? 0
                    ),

                finalPrice:
                    Number(
                        booking.finalPrice ?? 0
                    ),

                extraFee:
                    Number(
                        booking.extraFee ?? 0
                    ),

                totalPrice:
                    Number(
                        booking.totalPrice ?? 0
                    ),

                durationMinutes:
                    booking.durationMinutes,

                providerName:
                    booking.providerName,

                scheduledAt: booking.scheduledTime,
                completedAt: booking.completedAt || null,
                cancelledAt: booking.cancelledAt || booking.canceledAt || null,
                rejectedAt: booking.rejectedAt || null,
                notes: booking.note,
                customerMetConfirmed:
                    booking.customerMetConfirmed === true,

                customerMetConfirmedAt: booking.customerMetConfirmedAt || null,

                serviceStartedAt: booking.serviceStartedAt || null,
                arrivalReportedAt:
                    booking.arrivalReportedAt || null,

                arrivalWaitingDeadline:
                    booking.arrivalWaitingDeadline || null,

                staffReportedNotMet:
                    booking.staffReportedNotMet === true,

                staffReportedNotMetAt:
                    booking.staffReportedNotMetAt || null,

                noShowResult:
                    booking.noShowResult || null,

                noShowProcessedAt:
                    booking.noShowProcessedAt || null,

                customerCancelReported:
                    booking.customerCancelReported === true,

                customerCancelReportedAt:
                    booking.customerCancelReportedAt || null,

                customerCancelConfirmed:
                    booking.customerCancelConfirmed === true,

                customerCancelConfirmedAt:
                    booking.customerCancelConfirmedAt || null,

                proofImages: booking.proofImageUrls?.length > 0
                    ? booking.proofImageUrls.map(resolveImageUrl)
                    : [],

                rating: null,
                reviewComment: null,
                reviewImages: [],
                hasReview: false,

                reviewLoaded: false,
            }));

            if (requestId !== requestSequence.current) return;

            setOrders((previous) => mapped.map((order) => {
                const old = previous.find((item) => item.id === order.id);
                if (order.status === "COMPLETED" && old?.reviewLoaded) {
                    return {
                        ...order,
                        rating: old.rating,
                        reviewComment: old.reviewComment,
                        reviewImages: old.reviewImages,
                        hasReview: old.hasReview,
                        reviewLoaded: true,
                    };
                }
                return order;
            }));
        } catch (error) {
            console.error("LOAD STAFF BOOKINGS ERROR", error);
        }
    };

    const [departingId, setDepartingId] = useState(null);

    const handleStartMoving = async (bookingId) => {
        if (departingId !== null) return;

        const confirmed = window.confirm(
            "Bạn xác nhận bắt đầu di chuyển đến địa điểm của khách hàng?"
        );

        if (!confirmed) return;

        try {
            setDepartingId(bookingId);

            await markArriving(bookingId);

            await loadStaffBookings();

            setActiveTab("current");
        } catch (error) {
            console.error("START MOVING ERROR:", error);

            alert(
                error?.response?.data?.message ||
                "Không thể bắt đầu di chuyển. Vui lòng thử lại."
            );
        } finally {
            setDepartingId(null);
        }
    };

    const shouldRefreshOrders = orders.some((order) =>
        ACTIVE_STATUSES.includes(order.status) || order.status === "CONFIRMED"
    );

    useEffect(() => {
        if (!shouldRefreshOrders) return;
        const intervalId = window.setInterval(loadStaffBookings, 5000);
        return () => window.clearInterval(intervalId);
    }, [shouldRefreshOrders, user?.authId]);

    useEffect(() => {
        const cancelled = orders.find((order) =>
            order.status === "CANCELLED" && previousOrders.current.some((old) =>
                old.id === order.id && (
                    ACTIVE_STATUSES.includes(old.status) || old.status === "CONFIRMED"
                )
            )
        );
        previousOrders.current = orders;
        if (!cancelled) return;
        setActiveTab("history");
        setSelectedCompletedId(cancelled.id);
        showToast(`Đơn ${cancelled.id} đã bị hủy.`, "info");
    }, [orders]);

    useEffect(() => {
        const hasStatus = (order, status) => orders.some((item) =>
            item.id === order?.id && item.status === status
        );
        if (mapOrder && !hasStatus(mapOrder, "ON_THE_WAY")) {
            setMapOrder(null);
        }
        if (completionOrder && !hasStatus(completionOrder, "IN_PROGRESS")) {
            setCompletionOrder(null);
            setCompletionFiles([]);
            setCompletionPreviews([]);
        }
        if (noShowOrder && !hasStatus(noShowOrder, "ARRIVAL_CONFIRMING")) {
            setNoShowOrder(null);
            setNoShowWarning("");
        }
    }, [orders, mapOrder, completionOrder, noShowOrder]);

    const handleSelectCompletedOrder = async (order) => {
        setSelectedCompletedId(order.id);
        if (order.status !== "COMPLETED" || order.reviewLoaded) return;
        try {
            const token = localStorage.getItem("token");
            const review = await getReviewByBookingId(token, order.bookingId);

            setOrders((prev) =>
                prev.map((o) =>
                    o.id === order.id
                        ? {
                            ...o,
                            rating: review?.rating ?? null,
                            reviewComment: review?.comment ?? null,
                            reviewImages: review?.imageUrls?.map(resolveImageUrl) ?? [],
                            hasReview: !!review?.reviewId,
                            reviewLoaded: true,
                        }
                        : o
                )
            );
        } catch (err) {
            setOrders((prev) =>
                prev.map((o) =>
                    o.id === order.id
                        ? {
                            ...o,
                            rating: null,
                            reviewComment: null,
                            reviewImages: [],
                            hasReview: false,
                            reviewLoaded: true,
                        }
                        : o
                )
            );
        }
    };

    useEffect(() => {
        if (user?.authId) { loadStaffBookings(); }
    }, [user?.authId]);

    // Có thông báo đơn hàng mới (vd khách xác nhận hoàn thành) thì tải lại danh sách
    useEffect(() => {
        const handler = () => {
            loadStaffBookings();
        };

        window.addEventListener("ocean:order-notification", handler);

        return () => {
            window.removeEventListener("ocean:order-notification", handler);
        };
    }, [user?.authId]);

    const handleResolveNoShow = async (
        order,
        resolutionType
    ) => {
        if (!order?.bookingId) {
            showToast(
                "Không tìm thấy mã đơn.",
                "error"
            );
            return;
        }

        const currentOrder =
            orders.find(
                (item) =>
                    Number(item.bookingId)
                    === Number(order.bookingId)
            );

        if (!currentOrder) {
            showToast(
                "Không tìm thấy dữ liệu đơn hiện tại.",
                "error"
            );
            return;
        }

        if (
            currentOrder.status
            !== "ARRIVAL_CONFIRMING"
        ) {
            showToast(
                "Đơn không còn trong trạng thái chờ khách.",
                "error"
            );
            await loadStaffBookings();
            return;
        }

        if (
            currentOrder.serviceStartedAt
            || currentOrder.customerCancelReported
            || currentOrder.customerCancelConfirmed
        ) {
            showToast(
                "Trạng thái đơn đã thay đổi. Không thể xử lý BOOM.",
                "error"
            );

            await loadStaffBookings();
            return;
        }

        try {
            setResolvingNoShow(true);

            const response =
                await resolveArrivalNoShow(
                    currentOrder.bookingId,
                    resolutionType
                );

            setOrders((previous) =>
                previous.map((item) =>
                    Number(item.bookingId)
                        === Number(currentOrder.bookingId)
                        ? {
                            ...item,

                            status:
                                response?.bookingStatus
                                || response?.status
                                || "BOOM",

                            noShowResult:
                                response?.noShowResult
                                || resolutionType,

                            noShowProcessedAt:
                                response?.processedAt
                                || response?.noShowProcessedAt
                                || item.noShowProcessedAt,
                        }
                        : item
                )
            );

            setActiveTab("history");

            setSelectedCompletedId(
                currentOrder.id
            );

            setNoShowOrder(null);

            await loadStaffBookings();

            showToast(
                response?.message
                || "Đơn đã kết thúc do khách không tiếp nhận dịch vụ.",
                "success"
            );
        } catch (error) {
            console.error(
                "RESOLVE NO SHOW ERROR",
                error
            );

            const message =
                error?.response?.data?.message
                || error?.response?.data?.error
                || error?.message
                || "Không thể xử lý BOOM.";

            if (
                message.includes("Chưa đủ bằng chứng")
                || message.includes("Cần ít nhất")
                || message.includes("không đủ bằng chứng")
            ) {
                setNoShowWarning(message);
                return;
            }

            showToast(
                message,
                "error"
            );
        } finally {
            setResolvingNoShow(false);
        }
    };


    const handleOpenNoShow = (order) => {
        if (!order?.bookingId) {
            showToast(
                "Không tìm thấy mã đơn.",
                "error"
            );
            return;
        }

        if (order.status !== "ARRIVAL_CONFIRMING") {
            showToast(
                "Đơn không còn trong trạng thái chờ khách.",
                "error"
            );
            return;
        }

        const deadlineTime =
            parseApiTimestamp(order.arrivalWaitingDeadline);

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

        if (order.serviceStartedAt) {
            showToast(
                "Dịch vụ đã bắt đầu.",
                "error"
            );
            return;
        }

        if (order.customerCancelReported) {
            showToast(
                "Đang chờ khách xác nhận yêu cầu hủy.",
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
        setNoShowWarning("");
        setNoShowOrder(order);
    };
    const handleCloseNoShow = () => {
        if (resolvingNoShow) {
            return;
        }
        setNoShowWarning("");
        setNoShowOrder(null);
    };
    return (
        <>
            {toast && (
                <div className="fixed right-4 top-4 z-[100] w-[320px] max-w-[calc(100vw-2rem)]">
                    <div
                        className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-xl ${toast.type === "success"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                            : toast.type === "error"
                                ? "border-rose-200 bg-rose-50 text-rose-800"
                                : "border-blue-200 bg-blue-50 text-blue-800"
                            }`}
                    >
                        <div
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${toast.type === "success"
                                ? "bg-emerald-100"
                                : toast.type === "error"
                                    ? "bg-rose-100"
                                    : "bg-blue-100"
                                }`}
                        >
                            {toast.type === "success" ? (
                                <CheckCircle2 size={14} />
                            ) : (
                                <Info size={14} />
                            )}
                        </div>

                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold">
                                {toast.type === "success"
                                    ? "Thành công"
                                    : toast.type === "error"
                                        ? "Có lỗi xảy ra"
                                        : "Thông báo"}
                            </p>

                            <p className="mt-1 text-[11px] leading-relaxed">
                                {toast.message}
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={() => setToast(null)}
                            className="shrink-0 rounded-md p-1 opacity-60 hover:bg-black/5 hover:opacity-100"
                        >
                            <X size={14} />
                        </button>
                    </div>
                </div>
            )}
            {mapOrder && <MapModal order={mapOrder} onClose={() => setMapOrder(null)} onArrive={handleArrive} />}

            {completionOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm">
                    <div className="w-full max-w-lg rounded-2xl bg-white border border-[#CBD9E6] shadow-2xl overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3 bg-[#2F416D] text-white">
                            <div>
                                <p className="text-[9px] uppercase tracking-widest font-bold opacity-70">Nghiệm thu hoàn thành</p>
                                <h3 className="text-sm font-extrabold">{completionOrder.serviceName}</h3>
                            </div>
                            <button onClick={() => setCompletionOrder(null)} className="p-1.5 rounded-lg hover:bg-white/20 transition"><X size={16} /></button>
                        </div>
                        <div className="p-4 space-y-3">
                            <div className="rounded-lg border border-[#CBD9E6] bg-[#F5EFEB]/50 p-3 text-[11px]">
                                <p><b>Đơn:</b> {completionOrder.id}</p>
                                <p><b>Khách:</b> {completionOrder.customerName} · {completionOrder.customerPhone}</p>
                                <p><b>Gói:</b> {completionOrder.packageName}</p>
                            </div>
                            <label className="block">
                                <span className="text-[11px] font-bold text-[#2F416D]">Tải ảnh nghiệm thu</span>
                                <input type="file" accept="image/*" multiple onChange={handleSelectProofImages}
                                    className="mt-1 block w-full text-xs text-[#587C8D] file:mr-3 file:rounded-lg file:border-0 file:bg-[#2F416D] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-white" />
                            </label>
                            {completionPreviews.length > 0 ? (
                                <div className="grid grid-cols-3 gap-2">
                                    {completionPreviews.map((src, index) => (
                                        <div key={index} className="relative aspect-square overflow-hidden rounded-lg border border-[#CBD9E6]">
                                            <img src={src} alt={`Ảnh nghiệm thu ${index + 1}`} className="h-full w-full object-cover" />
                                            <span className="absolute left-1 top-1 rounded bg-[#2F416D] px-1.5 py-0.5 text-[8px] font-bold text-white">
                                                {completionOrder.bookingId}_{user?.authId || localStorage.getItem("authId")}_{index + 1}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 rounded-lg border border-dashed border-[#CBD9E6] bg-[#F5EFEB] p-4 text-[11px] text-[#587C8D]">
                                    <ImageOff size={16} />Chưa chọn ảnh nghiệm thu.
                                </div>
                            )}
                        </div>
                        <div className="flex justify-end gap-2 border-t border-[#CBD9E6] px-4 py-3">
                            <button onClick={() => setCompletionOrder(null)} className="rounded-lg border border-[#CBD9E6] px-3 py-1.5 text-xs font-bold text-[#587C8D] hover:bg-[#F5EFEB]">Hủy</button>
                            <button onClick={handleSubmitCompletion} className="rounded-lg bg-[#2F416D] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#2F416D]/90">Xác nhận gửi nghiệm thu</button>
                        </div>

                    </div>
                </div>
            )}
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

            <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        .fi-root { font-family: 'Inter', sans-serif; }
        .hist-list::-webkit-scrollbar { width: 3px; }
        .hist-list::-webkit-scrollbar-thumb { background: #CBD9E6; border-radius: 4px; }
        .hist-detail::-webkit-scrollbar { width: 3px; }
        .hist-detail::-webkit-scrollbar-thumb { background: #CBD9E6; border-radius: 4px; }
      `}</style>

            <div className="fi-root min-h-screen bg-[#F5EFEB] p-2 sm:p-2 text-[#2F416D]">
                <div className="max-w-7xl mx-auto space-y-2">

                    {/* Header */}
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between pb-3 border-b border-[#CBD9E6]">
                        <div>
                            <h1 className="text-sm font-extrabold text-[#2F416D] tracking-tight uppercase">Quản lý đơn</h1>
                            <p className="text-[10px] text-[#587C8D] mt-0.5">Theo dõi và cập nhật trạng thái đơn dịch vụ</p>
                        </div>
                        <div className="flex bg-white p-0.5 rounded-xl border border-[#CBD9E6] self-start sm:self-auto shadow-sm">
                            <button
                                onClick={() => setActiveTab("upcoming")}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all duration-200 ${activeTab === "upcoming"
                                    ? "bg-[#2F416D] text-white shadow-sm"
                                    : "text-[#587C8D] hover:text-[#2F416D]"
                                    }`}
                            >
                                <CalendarClock size={11} />
                                Lịch sắp tới
                                {upcomingOrders.length > 0 && (
                                    <span
                                        className={`text-[9px] px-1.5 py-0.5 rounded-full font-extrabold ${activeTab === "upcoming"
                                            ? "bg-white text-[#2F416D]"
                                            : "bg-[#2F416D] text-white"
                                            }`}
                                    >
                                        {upcomingOrders.length}
                                    </span>
                                )}
                            </button>

                            <button
                                onClick={() => setActiveTab("current")}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all duration-200 ${activeTab === "current" ? "bg-[#2F416D] text-white shadow-sm" : "text-[#587C8D] hover:text-[#2F416D]"}`}
                            >
                                <Play size={11} />
                                Đang thực hiện
                                {activeOrders.length > 0 && (
                                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-extrabold ${activeTab === "current" ? "bg-white text-[#2F416D]" : "bg-[#2F416D] text-white"}`}>{activeOrders.length}</span>
                                )}
                            </button>
                            <button
                                onClick={() => setActiveTab("history")}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all duration-200 ${activeTab === "history" ? "bg-[#2F416D] text-white shadow-sm" : "text-[#587C8D] hover:text-[#2F416D]"}`}
                            >
                                <History size={11} />
                                Lịch sử ({historyOrders.length})
                            </button>
                        </div>
                    </div>

                    {/* TAB: Lịch sắp tới */}
                    {activeTab === "upcoming" && (
                        <div className="space-y-2.5">
                            {upcomingOrders.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-[#CBD9E6] bg-white px-5 py-10 text-center">
                                    <CalendarClock
                                        size={28}
                                        className="mx-auto mb-2 text-[#CBD9E6]"
                                    />
                                    <p className="text-[12px] font-bold text-[#2F416D]">
                                        Chưa có lịch hẹn sắp tới
                                    </p>
                                    <p className="mt-1 text-[10px] text-[#587C8D]">
                                        Các đơn đặt lịch trước được phân công sẽ xuất hiện tại đây.
                                    </p>
                                </div>
                            ) : (
                                upcomingOrders.map((order) => (
                                    <div
                                        key={order.bookingId}
                                        className="overflow-hidden rounded-xl border border-[#D9E6F2] bg-white shadow-[0_2px_8px_rgba(47,65,109,0.05)] transition-shadow hover:shadow-[0_4px_14px_rgba(47,65,109,0.08)]"
                                    >
                                        {/* HEADER */}
                                        <div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-3 pb-2">
                                            <div className="flex min-w-0 items-center gap-2.5">
                                                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EDF2F8]">
                                                    <CalendarClock
                                                        size={15}
                                                        className="text-[#2F416D]"
                                                    />
                                                </div>

                                                <div className="min-w-0">
                                                    <p className="truncate text-[12px] font-extrabold text-[#2F416D]">
                                                        {order.id} – {order.serviceName}
                                                    </p>
                                                    <p className="mt-0.5 truncate text-[10px] text-[#587C8D]">
                                                        {order.packageName}
                                                    </p>
                                                </div>
                                            </div>

                                            <span className="shrink-0 rounded-full border border-blue-100 bg-[#F0F5FF] px-2.5 py-1 text-[9px] font-bold text-[#4169A6]">
                                                Đặt lịch trước
                                            </span>
                                        </div>

                                        {/* THÔNG TIN LỊCH HẸN */}
                                        <div className="mx-4 mt-1 flex flex-col gap-3 rounded-lg bg-[#F8F6F4] p-3 sm:flex-row sm:items-center">

                                            {/* Ô NGÀY HẸN */}
                                            <div className="flex w-full shrink-0 flex-col items-center justify-center rounded-xl bg-[#F0EBE7] px-3 py-2.5 sm:w-[95px]">
                                                <span className="text-[9px] font-bold uppercase text-[#587C8D]">
                                                    {formatScheduledWeekday(order)}
                                                </span>

                                                <span className="mt-1 text-[25px] font-extrabold leading-none text-[#2F416D]">
                                                    {getScheduledDateParts(order)?.day ?? "--"}
                                                </span>

                                                <span className="mt-1 text-[10px] text-[#587C8D]">
                                                    {`${getScheduledDateParts(order)?.month ?? "--"}/${getScheduledDateParts(order)?.year ?? "----"}`}
                                                </span>
                                            </div>

                                            {/* THÔNG TIN BÊN PHẢI */}
                                            <div className="grid min-w-0 flex-1 grid-cols-1 gap-x-5 gap-y-2 sm:grid-cols-2">
                                                <InfoRow
                                                    icon={<CalendarClock size={12} />}
                                                    label="Giờ hẹn"
                                                    value={formatOrderScheduledTime(order)}
                                                />
                                                <InfoRow
                                                    icon={<Clock size={12} />}
                                                    label="Thời lượng"
                                                    value={`${order.durationMinutes} phút`}
                                                />
                                                <InfoRow
                                                    icon={<User size={12} />}
                                                    label="Khách hàng"
                                                    value={order.customerName}
                                                />
                                                <InfoRow
                                                    icon={<Phone size={12} />}
                                                    label="Điện thoại"
                                                    value={order.customerPhone}
                                                />
                                            </div>
                                        </div>

                                        {/* TRẠNG THÁI CHỜ */}
                                        <div className="flex items-center justify-end px-4 py-2.5">
                                            <button
                                                type="button"
                                                onClick={() => handleStartMoving(order.bookingId)}
                                                disabled={departingId !== null}
                                                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2F416D] px-3 py-1.5 text-[10px] font-bold text-white transition-colors hover:bg-[#24365C] disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <Compass size={12} />
                                                {departingId === order.bookingId
                                                    ? "Đang xử lý..."
                                                    : "Bắt đầu di chuyển"}
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}


                    {/* ── TAB: Đang thực hiện ── */}
                    {activeTab === "current" && (
                        activeOrders.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-[#CBD9E6] bg-white p-10 text-center flex flex-col items-center justify-center">
                                <CheckCircle2 size={36} className="text-[#CBD9E6] mb-2" />
                                <h3 className="text-sm font-extrabold text-[#2F416D]">Không có đơn</h3>
                                <p className="text-[11px] text-[#587C8D] mt-1 max-w-xs">Không có đơn dịch vụ đang thực hiện.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="rounded-md border border-[#CBD9E6] bg-white px-3 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                                    <Info size={12} className="text-[#587C8D] shrink-0" />
                                    {["Bấm Chỉ đường để xem bản đồ.", "Xác nhận đến nơi khi có mặt tại địa chỉ.", "Xác nhận hoàn thành sau khi kết thúc dịch vụ."].map((t, i) => (
                                        <span key={i} className="text-[10px] text-[#587C8D]"><strong className="text-[#2F416D]">{i + 1}.</strong> {t}</span>
                                    ))}
                                </div>
                                {activeOrders.map((order, idx) => (
                                    <ActiveOrderCard
                                        key={order.id}
                                        order={order}
                                        isActive={idx === 0}
                                        onStart={handleStart}
                                        onComplete={handleComplete}
                                        onViewRoute={setMapOrder}
                                        onOpenChat={handleOpenCustomerChat}
                                        onOpenNoShow={handleOpenNoShow}
                                    />
                                ))}
                            </div>
                        )
                    )}

                    {/* ── TAB: Lịch sử ── */}
                    {activeTab === "history" && (
                        historyOrders.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-[#CBD9E6] bg-white p-10 text-center flex flex-col items-center justify-center">
                                <History size={36} className="text-[#CBD9E6] mb-2" />
                                <h3 className="text-sm font-extrabold text-[#2F416D]">Lịch sử trống</h3>
                                <p className="text-[11px] text-[#587C8D] mt-1">Chưa có đơn dịch vụ nào kết thúc.</p>
                            </div>
                        ) : (
                            <div className="flex gap-3" style={{ height: "calc(100vh - 130px)" }}>
                                {/* Trái: danh sách đơn */}
                                <div className="w-64 shrink-0 flex flex-col gap-1.5 hist-list overflow-y-auto pr-0.5">
                                    <p className="text-[10px] font-bold text-[#587C8D] px-0.5 shrink-0 pb-0.5">
                                        {historyOrders.length} đơn đã kết thúc
                                    </p>
                                    {historyOrders.map((order) => (
                                        <CompletedOrderListItem
                                            key={order.id}
                                            order={order}
                                            isSelected={selectedCompletedId === order.id}
                                            onClick={() => handleSelectCompletedOrder(order)}
                                        />
                                    ))}
                                </div>

                                {/* Phải: chi tiết */}
                                <div className="flex-1 min-w-0 bg-white rounded-xl border border-[#CBD9E6] overflow-hidden shadow-sm hist-detail">
                                    {selectedCompleted ? (
                                        <CompletedOrderDetail order={selectedCompleted} />
                                    ) : (
                                        <EmptyCompletedDetail />
                                    )}
                                </div>
                            </div>
                        )
                    )}

                </div>
            </div>
        </>
    );
}
