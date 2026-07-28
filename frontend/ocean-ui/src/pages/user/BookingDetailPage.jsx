import {
    AlertTriangle,
    ArrowLeft,
    Check,
    CheckCircle2,
    Clock,
    CreditCard,
    ImageOff,
    MapPinned,
    MessageCircle,
    Star,
    Wallet,
    X,
    ZoomIn
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
    customerCancelDuringWaiting,
    customerConfirmComplete,
    customerConfirmMet,
    getBookingDetail,
} from "../../api/BookingApi";
import { createBookingStaffCustomerRoom } from "../../api/ChatApi";
import {
    createReview,
    getReviewByBookingId,
} from "../../api/ReviewApi";
import { getUserInfoById } from "../../api/UserApi";
import BookingCallButton from "../../components/call/BookingCallButton";
import CustomerTrackingMap from "../../components/map/CustomerTrackingMap";
import BookingCallHistory from "../../components/call/BookingCallHistory";
import { useAuth } from "../../context/AuthContext";

const IMAGE_BASE_URL = "http://localhost:8080";

const resolveImageUrl = (path) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${IMAGE_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const formatVND = (amount) =>
    amount != null ? Number(amount).toLocaleString("vi-VN") + "đ" : "—";

const formatDateTime = (iso) => {
    if (!iso) return "—";
    return new Date(iso).toLocaleString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
};

/**
 * Map BookingStatus enum → 3 UI states:
 *
 * "pending"    → PENDING
 * "confirmed"  → CONFIRMED, ASSIGNED, ON_THE_WAY,
 *                ARRIVAL_CONFIRMING, ARRIVED,
 *                START_WORK_CONFIRMING, IN_PROGRESS,
 *                COMPLETION_CONFIRMING
 * "done"       → COMPLETED
 * "cancelled"  → REJECTED, CANCELLED
 */
const normalizeStatus = (rawStatus = "") => {
    switch (rawStatus?.toUpperCase()) {
        case "PENDING":
            return "pending";

        case "CONFIRMED":
        case "ASSIGNED":
        case "ON_THE_WAY":
        case "ARRIVAL_CONFIRMING":
        case "ARRIVED":
        case "START_WORK_CONFIRMING":
        case "IN_PROGRESS":
        case "COMPLETION_CONFIRMING":
            return "confirmed";

        case "COMPLETED":
            return "done";

        case "REJECTED":
        case "CANCELLED":
        case "BOOM":
            return "cancelled";

        default:
            return "pending";
    }
};

const STATUS_CONFIG = {
    pending: { label: "Chờ xác nhận", color: "amber", step: 0 },
    confirmed: { label: "Đang thực hiện", color: "blue", step: 1 },
    done: { label: "Hoàn thành", color: "green", step: 2 },
    cancelled: { label: "Đã hủy", color: "rose", step: 0 },
};

// 3-step progress bar
const STEPS = ["Chờ xác nhận", "Đang thực hiện", "Hoàn thành"];

const PAY_LABEL = {
    CASH: "Thanh toán khi hoàn thành",
    SEPAY: "Chuyển khoản ngân hàng qua SePay",
};

const PAY_ICON = {
    CASH: Wallet,
    SEPAY: CreditCard,
};

export default function BookingDetailPage() {
    const { bookingId } = useParams();
    const navigate = useNavigate();

    const [booking, setBooking] = useState(null);
    const [staffProfile, setStaffProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const [review, setReview] = useState("");
    const [done, setDone] = useState(false);
    const [error, setError] = useState(null);
    const [previewImage, setPreviewImage] = useState(null);

    const { user, token } = useAuth();

    const [reviewImages, setReviewImages] = useState([]);
    const [submittingReview, setSubmittingReview] = useState(false);
    const [existingReview, setExistingReview] = useState(null);
    const [loadingReview, setLoadingReview] = useState(false);

    const [showTrackingMap, setShowTrackingMap] = useState(false);
    const [searchParams] = useSearchParams();
    const canTrack =
        booking?.status?.trim().toUpperCase() === "ON_THE_WAY";
    const [confirmingMet, setConfirmingMet] = useState(false);
    const [
        cancellingDuringWaiting,
        setCancellingDuringWaiting
    ] = useState(false);

    const [
        showCancelWaitingModal,
        setShowCancelWaitingModal
    ] = useState(false);

    const [
        remainingWaitingSeconds,
        setRemainingWaitingSeconds
    ] = useState(0);
    const loadBookingDetail =
        async ({
            showLoading = false,
        } = {}) => {
            if (!bookingId) {
                return;
            }

            try {
                if (showLoading) {
                    setLoading(true);
                }

                setError(null);

                const data =
                    await getBookingDetail(
                        bookingId
                    );

                setBooking(data);

                if (data.status === "COMPLETED") {
                    try {
                        setLoadingReview(true);

                        const reviewData =
                            await getReviewByBookingId(
                                token,
                                data.bookingId
                            );

                        setExistingReview(
                            reviewData
                        );

                        setRating(
                            reviewData.rating || 0
                        );

                        setReview(
                            reviewData.comment || ""
                        );
                    } catch {
                        setExistingReview(null);
                    } finally {
                        setLoadingReview(false);
                    }
                }

                if (data.staffUserId) {
                    try {
                        const staff =
                            await getUserInfoById(
                                data.staffUserId
                            );

                        setStaffProfile(staff);
                    } catch (staffError) {
                        console.error(
                            "LOAD STAFF PROFILE ERROR",
                            staffError
                        );

                        setStaffProfile(null);
                    }
                } else {
                    setStaffProfile(null);
                }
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
            } finally {
                if (showLoading) {
                    setLoading(false);
                }
            }
        };

    useEffect(() => {
        loadBookingDetail({
            showLoading: true,
        });
    }, [bookingId]);

    useEffect(() => {
        if (
            booking?.status
            !== "ARRIVAL_CONFIRMING"
        ) {
            setShowCancelWaitingModal(false);
        }
    }, [booking?.status]);

    useEffect(() => {
        if (
            !booking?.bookingId
            || booking.status
            !== "ARRIVAL_CONFIRMING"
        ) {
            return undefined;
        }

        const intervalId =
            window.setInterval(() => {
                loadBookingDetail({
                    showLoading: false,
                });
            }, 5000);

        return () => {
            window.clearInterval(
                intervalId
            );
        };
    }, [
        booking?.bookingId,
        booking?.status,
    ]);

    useEffect(() => {
        if (searchParams.get("openTracking") === "true") {
            setShowTrackingMap(true);
        }
    }, [searchParams]);


    useEffect(() => {
        if (
            booking?.status !== "ARRIVAL_CONFIRMING"
            || !booking?.arrivalWaitingDeadline
        ) {
            setRemainingWaitingSeconds(0);
            return undefined;
        }

        const calculateRemaining = () => {
            const deadlineTime =
                new Date(
                    booking.arrivalWaitingDeadline
                ).getTime();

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

        const update = () => {
            setRemainingWaitingSeconds(
                calculateRemaining()
            );
        };

        update();

        const intervalId =
            window.setInterval(
                update,
                1000
            );

        return () => {
            window.clearInterval(
                intervalId
            );
        };
    }, [
        booking?.status,
        booking?.arrivalWaitingDeadline,
    ]);

    const waitingExpired =
        remainingWaitingSeconds <= 0;

    const canCustomerCancelDuringWaiting =
        booking?.status === "ARRIVAL_CONFIRMING"
        && Boolean(
            booking?.arrivalWaitingDeadline
        )
        && !waitingExpired
        && !booking?.serviceStartedAt
        && !booking?.noShowProcessedAt;

    const waitingMinutes =
        Math.floor(
            remainingWaitingSeconds / 60
        );

    const waitingSeconds =
        remainingWaitingSeconds % 60;

    const waitingTimeLabel =
        `${String(waitingMinutes).padStart(2, "0")}:`
        + `${String(waitingSeconds).padStart(2, "0")}`;

    const handleCustomerCancelDuringWaiting =
        async () => {
            if (!booking?.bookingId) {
                return;
            }

            if (!canCustomerCancelDuringWaiting) {
                alert(
                    "Đã hết thời gian hủy hoặc đơn không còn đủ điều kiện hủy."
                );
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
                        response?.status
                        || response?.bookingStatus
                        || "CANCELLED",

                    customerCancelReported: true,
                    customerCancelReportedAt:
                        new Date().toISOString(),

                    customerCancelReportedBy:
                        user?.authId
                        || previous.customerId,

                    customerCancelConfirmed: true,
                    customerCancelConfirmedAt:
                        new Date().toISOString(),

                    customerReputationScore:
                        previous.customerReputationScore != null
                            ? Math.max(
                                0,
                                previous.customerReputationScore - 5
                            )
                            : previous.customerReputationScore,
                }));

                await loadBookingDetail({
                    showLoading: false,
                });

                alert(
                    response?.message
                    || "Đơn đã được hủy và bạn bị trừ 5 điểm uy tín."
                );
            } catch (error) {
                console.error(
                    "CUSTOMER CANCEL DURING WAITING ERROR",
                    error
                );

                alert(
                    error?.response?.data?.message
                    || error?.response?.data?.error
                    || error?.message
                    || "Không thể hủy đơn."
                );

                await loadBookingDetail({
                    showLoading: false,
                });
            } finally {
                setCancellingDuringWaiting(false);
            }
        };

    const handleOpenBookingChat = async () => {
        try {
            if (!booking?.bookingId) return;

            const res = await createBookingStaffCustomerRoom(token, {
                bookingId: booking.bookingId,
            });

            const room = res.data;

            navigate("/user/chat", {
                state: {
                    openedRoomId: room.roomId,
                },
            });
        } catch (error) {
            console.error("OPEN BOOKING CHAT ERROR:", error);
            alert(
                error.response?.data?.message ||
                "Không thể mở cuộc trò chuyện với nhân viên."
            );
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F5EFEB] p-6 text-sm text-[#2F416D]">
                Đang tải chi tiết đơn...
            </div>
        );
    }

    if (error) {
        return (
            <div className="min-h-screen bg-[#F5EFEB] p-6 text-sm text-red-500">{error}</div>
        );
    }

    if (!booking) {
        return (
            <div className="min-h-screen bg-[#F5EFEB] p-6 text-sm text-red-500">
                Không tìm thấy đơn.
            </div>
        );
    }

    const status = done ? "done" : normalizeStatus(booking.status);
    const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.pending;

    const paymentMethod =
        String(
            booking.paymentMethod || "CASH"
        )
            .trim()
            .toUpperCase();

    const PayIcon = PAY_ICON[paymentMethod] || Wallet;

    const colorMap = {
        amber: { ring: "ring-amber-400" },
        blue: { ring: "ring-blue-400" },
        green: { ring: "ring-green-400" },
        rose: { ring: "ring-rose-400" },
    };
    const c = colorMap[cfg.color] || colorMap.amber;
    const proofImages = booking.proofImageUrls?.length > 0
        ? booking.proofImageUrls.map(resolveImageUrl)
        : [];
    const originalPrice = Number(
        booking.basePrice ?? 0
    );

    const finalPrice = Number(
        booking.finalPrice
        ?? booking.totalPrice
        ?? originalPrice
    );

    const extraFee = Number(
        booking.extraFee ?? 0
    );

    const totalPrice = Number(
        booking.totalPrice
        ?? finalPrice + extraFee
    );

    const discountAmount = Number(
        booking.discountAmount
        ?? Math.max(
            0,
            originalPrice - finalPrice
        )
    );

    const hasDiscount =
        Boolean(booking.hasDiscount)
        && discountAmount > 0
        && originalPrice > finalPrice;

    const isWaitingCustomerConfirm =
        booking.status === "COMPLETION_CONFIRMING";

    const canConfirmComplete =
        isWaitingCustomerConfirm && proofImages.length > 0;


    const handleConfirmDone = async () => {
        if (!booking?.bookingId) {
            alert("Không tìm thấy mã đơn.");
            return;
        }

        if (!canConfirmComplete) {
            alert(
                "Chỉ có thể xác nhận khi người thực hiện đã gửi ảnh nghiệm thu."
            );
            return;
        }

        try {
            const response =
                await customerConfirmComplete(
                    booking.bookingId
                );

            /*
            * Đóng modal trước để tránh người dùng bấm lại.
            */
            setShowConfirmModal(false);

            /*
            * Cập nhật nhanh giao diện.
            */
            setBooking((previous) => ({
                ...previous,

                status:
                    response?.status
                    || response?.bookingStatus
                    || "COMPLETED",

                completedAt:
                    response?.completedAt
                    || previous.completedAt,
            }));

            /*
            * Sau đó tải lại toàn bộ dữ liệu chuẩn.
            */
            await loadBookingDetail({
                showLoading: false,
            });

            setDone(true);
        } catch (error) {
            console.error(
                "CUSTOMER CONFIRM COMPLETE ERROR",
                error
            );

            alert(
                error?.response?.data?.message
                || error?.response?.data?.error
                || error?.message
                || "Xác nhận hoàn thành thất bại."
            );

            /*
            * Có trường hợp backend đã đổi thành COMPLETED
            * nhưng một tác vụ phụ lỗi và frontend nhận HTTP 500.
            * Vì vậy vẫn phải reload để kiểm tra trạng thái thật.
            */
            await loadBookingDetail({
                showLoading: false,
            });
        }
    };
    const removeReviewImage = (index) => {
        setReviewImages((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSubmitReview = async () => {
        try {
            if (!rating) {
                alert("Vui lòng chọn số sao đánh giá.");
                return;
            }

            if (!user?.authId) {
                alert("Không tìm thấy thông tin người dùng.");
                return;
            }

            setSubmittingReview(true);
            console.log("booking.customerId =", booking.customerId);
            console.log("user.authId =", user.authId);
            const result = await createReview(token, {
                userId: booking.customerId || user.authId,
                bookingId: booking.bookingId,
                rating,
                comment: review,
                images: reviewImages,
            });

            setExistingReview(result);
            alert("Gửi đánh giá thành công!");
        } catch (error) {
            console.error("CREATE REVIEW ERROR", error);
            alert(error?.response?.data?.message || "Gửi đánh giá thất bại");
        } finally {
            setSubmittingReview(false);
        }
    };
    // For cancelled orders, step is shown separately
    const isCancelled = status === "cancelled";

    const handleConfirmMet = async () => {
        if (!booking?.bookingId) {
            return;
        }

        try {
            setConfirmingMet(true);

            const response =
                await customerConfirmMet(
                    booking.bookingId
                );

            setBooking((previous) => ({
                ...previous,

                status:
                    response?.status
                    || response?.bookingStatus
                    || "ARRIVAL_CONFIRMING",

                customerMetConfirmed: true,

                customerMetConfirmedAt:
                    response?.customerMetConfirmedAt
                    || response?.confirmedAt
                    || previous.customerMetConfirmedAt,
            }));

            await loadBookingDetail({
                showLoading: false,
            });

            alert(
                response?.message
                || "Bạn đã xác nhận gặp người thực hiện."
            );
        } catch (error) {
            console.error(
                "CUSTOMER CONFIRM MET ERROR",
                error
            );

            alert(
                error?.response?.data?.message
                || error?.response?.data?.error
                || error?.message
                || "Xác nhận gặp người thực hiện thất bại."
            );

            await loadBookingDetail({
                showLoading: false,
            });
        } finally {
            setConfirmingMet(false);
        }
    };


    return (
        <div className="min-h-screen bg-[#F5EFEB] text-[#2F416D] pb-20 select-none">
            {/* Top bar */}
            <div className="bg-white border-b border-[#CBD9E6] sticky top-0 z-30 shadow-sm">
                <div className="max-w-6xl mx-auto h-14 px-4 flex items-center gap-3">
                    <button
                        onClick={() => navigate(-1)}
                        className="p-1.5 hover:bg-[#F5EFEB] rounded-full text-[#587C8D]"
                    >
                        <ArrowLeft size={20} />
                    </button>

                    <span className="text-[#2F416D] font-black text-xl tracking-wider">Ocean</span>
                    <span className="text-[#CBD9E6]">|</span>
                    <span className="font-semibold text-sm text-[#587C8D]">Chi tiết đơn dịch vụ</span>

                    <span className="ml-auto text-[10px] font-mono text-[#587C8D] bg-[#F5EFEB] px-2 py-1 rounded-sm border border-[#CBD9E6]">
                        Mã đơn: #SO{booking.bookingId}
                    </span>
                </div>
            </div>

            <main className="max-w-6xl mx-auto px-4 pt-1 space-y-1">

                {/* ── Progress tracker ───────────────────────────────────── */}
                {!isCancelled && (
                    <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm px-6 py-5">
                        <div className="relative flex items-start justify-between">
                            <div className="absolute top-3.5 left-0 right-0 h-px bg-[#CBD9E6] z-0" />

                            <div
                                className="absolute top-3.5 left-0 h-px bg-[#2F416D] z-0 transition-all duration-700"
                                style={{
                                    width: `${(
                                        cfg.step
                                        / (STEPS.length - 1)
                                    ) * 100}%`,
                                }}
                            />

                            {STEPS.map((s, i) => {
                                const past = i < cfg.step;
                                const current = i === cfg.step;

                                return (
                                    <div
                                        key={i}
                                        className="relative z-10 flex flex-col items-center gap-2"
                                        style={{
                                            width: `${100 / STEPS.length}%`,
                                        }}
                                    >
                                        <div
                                            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[10px] font-black transition-all
                                            ${past
                                                    ? "bg-[#2F416D] border-[#2F416D] text-white"
                                                    : current
                                                        ? `bg-white border-[#2F416D] text-[#2F416D] ring-2 ring-offset-1 ${c.ring}`
                                                        : "bg-white border-[#CBD9E6] text-[#CBD9E6]"
                                                }`}
                                        >
                                            {past
                                                ? (
                                                    <Check
                                                        size={11}
                                                        strokeWidth={3}
                                                    />
                                                )
                                                : i + 1}
                                        </div>

                                        <span
                                            className={`text-[9px] text-center leading-tight font-semibold ${past || current
                                                ? "text-[#2F416D]"
                                                : "text-[#CBD9E6]"
                                                }`}
                                        >
                                            {s}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* ── Service info ───────────────────────────────────────── */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm">
                    <div className="px-6 py-3 border-b border-[#F5EFEB] flex items-center">
                        <h3 className="text-xs font-bold text-[#2F416D] uppercase">Dịch vụ đã đặt</h3>
                    </div>

                    <div className="px-6 py-5 flex gap-4 items-start">
                        <img
                            src={resolveImageUrl(booking.serviceImage)}
                            alt={booking.serviceName}
                            className="w-20 h-20 rounded-sm object-cover border border-[#CBD9E6] shrink-0"
                        />

                        <div className="flex-1">
                            <p className="text-sm font-bold text-[#2F416D] leading-snug">
                                {booking.serviceName || "—"}
                            </p>
                            <p className="text-[10px] text-[#587C8D]">{booking.providerName || "—"}</p>

                            <div className="flex flex-wrap gap-1.5 mt-2">
                                {booking.packageName && (
                                    <span className="text-[10px] px-2 py-0.5 bg-[#F5EFEB] border border-[#CBD9E6] rounded-sm text-[#2F416D] font-semibold">
                                        {booking.packageName}
                                    </span>
                                )}
                                {hasDiscount && (
                                    <span
                                        className="
            rounded-sm
            border border-red-200
            bg-red-50
            px-2 py-0.5
            text-[10px]
            font-bold
            text-red-600
        "
                                    >
                                        Đã áp dụng ưu đãi
                                    </span>
                                )}
                                {booking.serviceCategoryName && (
                                    <span className="text-[10px] px-2 py-0.5 bg-[#F5EFEB] border border-[#CBD9E6] rounded-sm text-[#587C8D]">
                                        {booking.serviceCategoryName}
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-3 pt-1">
                                <span className="flex items-center gap-1 text-[10px] text-[#587C8D]">
                                    <Clock size={11} /> {booking.durationMinutes || "—"} phút
                                </span>
                                <span className="text-[#CBD9E6]">·</span>
                                <span className="text-[10px] text-[#587C8D]">
                                    {formatDateTime(booking.scheduledTime)}
                                </span>
                            </div>
                        </div>
                    </div>

                    {booking.note && (
                        <div className="mx-6 mb-5 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-sm">
                            <p className="text-[11px] text-amber-700">
                                <span className="font-bold">Ghi chú: </span>
                                {booking.note}
                            </p>
                        </div>
                    )}
                </div>

                {/* ── Customer & Staff ───────────────────────────────────── */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm">
                    <div className="grid grid-cols-2 divide-x divide-[#F5EFEB]">
                        {/* Customer */}
                        <div className="px-5 py-4 space-y-2">
                            <p className="text-[11px] font-bold text-[#2F416D] uppercase tracking-wide mb-3">
                                Thông tin khách hàng
                            </p>
                            {[
                                ["Họ và tên:", booking.customerName || "—"],
                                ["SĐT:", booking.customerPhone || "—"],
                                ["Email:", "—"],
                            ].map(([k, v]) => (
                                <div
                                    key={k}
                                    className="grid grid-cols-[100px_1fr] gap-2 border-b border-[#F5EFEB] pb-2"
                                >
                                    <span className="text-[11px] text-[#587C8D] font-medium">{k}</span>
                                    <span className="text-xs font-semibold text-[#2F416D]">{v}</span>
                                </div>
                            ))}
                        </div>

                        {/* Người thực hiện */}
                        <div className="px-5 py-4">
                            <p className="mb-3 text-[11px] font-bold uppercase tracking-wide text-[#2F416D]">
                                Người thực hiện
                            </p>

                            {booking.staffName ? (
                                <div className="mb-3 flex items-center gap-3">
                                    {staffProfile?.avatarUrl ? (
                                        <img
                                            src={resolveImageUrl(
                                                staffProfile.avatarUrl
                                            )}
                                            alt={
                                                staffProfile.fullName
                                                || booking.staffName
                                            }
                                            className="h-11 w-11 shrink-0 rounded-full border-2 border-[#CBD9E6] object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#CBD9E6] bg-[#F5EFEB] text-xs font-bold text-[#2F416D]">
                                            {booking.staffName
                                                ?.charAt(0)
                                                ?.toUpperCase()
                                                || "N"}
                                        </div>
                                    )}

                                    <div className="min-w-0 space-y-0.5">
                                        <p className="truncate text-xs font-bold text-[#2F416D]">
                                            {booking.staffName}
                                        </p>

                                        <p className="text-[10px] text-[#587C8D]">
                                            Kỹ thuật viên
                                        </p>
                                    </div>
                                </div>
                            ) : (
                                <div className="mb-3 flex items-center gap-3">
                                    {booking.providerAvatarUrl ? (
                                        <img
                                            src={resolveImageUrl(
                                                booking.providerAvatarUrl
                                            )}
                                            alt={
                                                booking.providerName
                                                || "Nhà cung cấp dịch vụ"
                                            }
                                            className="h-11 w-11 shrink-0 rounded-full border-2 border-[#CBD9E6] object-cover"
                                        />
                                    ) : (
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#CBD9E6] bg-[#F5EFEB] text-xs font-bold text-[#2F416D]">
                                            {booking.providerName
                                                ?.charAt(0)
                                                ?.toUpperCase()
                                                || "N"}
                                        </div>
                                    )}

                                    <div className="min-w-0 space-y-0.5">
                                        <p className="truncate text-xs font-bold text-[#2F416D]">
                                            {booking.providerName
                                                || "Nhà cung cấp dịch vụ"}
                                        </p>

                                        <p className="text-[10px] text-[#587C8D]">
                                            Nhà cung cấp cá nhân
                                        </p>
                                    </div>
                                </div>
                            )}

                            <div className="mt-4 border-t border-[#E8EEF5] pt-3">
                                <p className="mb-2 text-[11px] font-semibold text-[#587C8D]">
                                    Liên hệ
                                </p>

                                <div className="flex flex-wrap items-center gap-2">
                                    <BookingCallButton
                                        bookingId={
                                            booking.bookingId
                                        }
                                        bookingStatus={
                                            booking.status
                                        }
                                        compact
                                    />

                                    {booking.staffUserId && (
                                        <button
                                            type="button"
                                            onClick={
                                                handleOpenBookingChat
                                            }
                                            className="flex items-center gap-1 rounded-lg border border-[#CBD9E6] px-3 py-1.5 text-[10px] font-semibold text-[#587C8D] transition-all hover:border-[#587C8D] hover:bg-[#F5EFEB]"
                                        >
                                            <MessageCircle size={11} />
                                            Chat
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {booking.status === "ARRIVAL_CONFIRMING" && (
                            <div
                                className="
                                    col-span-full
                                    grid w-full
                                    grid-cols-1
                                    items-start
                                    gap-4
                                    border-t border-slate-200
                                    bg-slate-50/40
                                    p-4
                                    lg:grid-cols-2
                                "
                            >
                                {/* =========================
                                    CỘT TRÁI: CÁC NÚT
                                ========================== */}
                                <section
                                    className="
                                        flex
                                        h-[290px]
                                        min-w-0
                                        flex-col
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
                                                Người thực hiện đã đến
                                            </h3>

                                            <p
                                                className="
                                                    mt-1
                                                    max-w-md
                                                    text-[11px]
                                                    leading-5
                                                    text-[#587C8D]
                                                "
                                            >
                                                Chỉ xác nhận khi bạn đã gặp
                                                người thực hiện trực tiếp.
                                            </p>
                                        </div>

                                        <div
                                            className="
                                                w-[126px]
                                                shrink-0
                                                rounded-lg
                                                border border-blue-200
                                                bg-white
                                                px-3 py-2
                                                text-center
                                            "
                                        >
                                            <p
                                                className="
                                                    text-[9px]
                                                    font-bold
                                                    uppercase
                                                    text-[#587C8D]
                                                "
                                            >
                                                Thời gian còn lại
                                            </p>

                                            <p
                                                className="
                                                    mt-1
                                                    font-mono
                                                    text-sm
                                                    font-extrabold
                                                    text-rose-600
                                                "
                                            >
                                                {waitingTimeLabel}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-5 space-y-2">
                                        <button
                                            type="button"
                                            onClick={handleConfirmMet}
                                            disabled={
                                                confirmingMet
                                                || booking.customerMetConfirmed
                                                || booking.serviceStartedAt
                                                || booking.noShowProcessedAt
                                            }
                                            className="
                                                flex h-11
                                                w-full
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
                                            {confirmingMet
                                                ? "Đang xác nhận..."
                                                : booking.customerMetConfirmed
                                                    ? "Đã xác nhận gặp"
                                                    : "Xác nhận đã gặp người thực hiện"}
                                        </button>

                                        <button
                                            type="button"
                                            onClick={() =>
                                                setShowCancelWaitingModal(true)
                                            }
                                            disabled={
                                                !canCustomerCancelDuringWaiting
                                                || cancellingDuringWaiting
                                            }
                                            className="flex h-11 w-full items-center justify-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-bold text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400">
                                            {cancellingDuringWaiting
                                                ? "Đang hủy đơn..."
                                                : waitingExpired
                                                    ? "Đã hết thời gian hủy đơn"
                                                    : "Hủy đơn"}
                                        </button>
                                    </div>
                                </section>

                                {/* =========================
                                    CỘT PHẢI: LỊCH SỬ
                                ========================== */}
                                <div className="min-w-0">
                                    <BookingCallHistory
                                        bookingId={booking.bookingId}
                                        className="h-[290px]"
                                    />
                                </div>
                            </div>
                        )}
                    </div >
                </div >

                {/* ── Proof images ───────────────────────────────────────── */}
                {
                    proofImages.length > 0 && (
                        <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm px-6 py-5">
                            <div className="flex items-center justify-between mb-3">
                                <div>
                                    <p className="text-xs font-bold text-[#2F416D] uppercase">
                                        Ảnh nghiệm thu
                                    </p>
                                    <p className="text-[10px] text-[#587C8D] mt-0.5">
                                        Nhân viên đã gửi ảnh nghiệm thu. Vui lòng kiểm tra trước khi xác nhận hoàn thành.
                                    </p>
                                </div>

                                <span className="text-[10px] font-bold text-[#2F416D] bg-[#F5EFEB] border border-[#CBD9E6] rounded-sm px-2 py-1">
                                    Chờ bạn xác nhận
                                </span>
                            </div>

                            {proofImages.length > 0 ? (
                                <div className="grid grid-cols-4 md:grid-cols-8 gap-3 mt-3">
                                    {proofImages.map((src, index) => (
                                        <button
                                            key={index}
                                            type="button"
                                            onClick={() => setPreviewImage(src)}
                                            className="relative w-32 h-32 rounded-sm overflow-hidden border border-[#CBD9E6] bg-[#F5EFEB] group"
                                        >
                                            <img
                                                src={src}
                                                alt={`Ảnh nghiệm thu ${index + 1}`}
                                                className="w-full h-full object-cover"
                                            />

                                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                                <ZoomIn size={20} className="text-white" />
                                            </div>

                                            <span className="absolute top-1 left-1 text-[8px] font-bold bg-[#2F416D] text-white rounded-sm px-1">
                                                {index + 1}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 text-[11px] text-[#587C8D] bg-[#F5EFEB] rounded-sm p-3 border border-dashed border-[#CBD9E6]">
                                    <ImageOff size={15} />
                                    Chưa có ảnh nghiệm thu. Bạn chưa thể xác nhận hoàn thành.
                                </div>
                            )}
                        </div>
                    )
                }
                {
                    canTrack && (
                        <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm px-6 py-4">
                            <div className="flex items-center justify-between gap-3">
                                <div>
                                    <p className="text-xs font-bold uppercase text-[#2F416D]">
                                        Theo dõi đơn
                                    </p>

                                    <p className="text-[11px] text-[#587C8D] mt-1">
                                        Xem vị trí hiện tại của nhân vin thực hiện đơn.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() => setShowTrackingMap(true)}
                                    className="flex items-center gap-2 rounded-sm bg-[#2F416D] px-4 py-2 text-xs font-bold text-white hover:bg-[#24365c]"
                                >
                                    <MapPinned size={14} />
                                </button>
                            </div>
                        </div>
                    )
                }

                {/* ── Payment ────────────────────────────────────────────── */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm px-6 py-5">
                    <div className="mb-4 flex items-start justify-between gap-4">
                        <div>
                            <p className="text-xs font-bold text-[#2F416D]">
                                Thanh toán
                            </p>

                            <div className="mt-2 flex items-center gap-2 text-xs text-[#587C8D]">
                                <PayIcon size={14} />

                                <span>
                                    {PAY_LABEL[paymentMethod]
                                        || "Chưa xác định"}
                                </span>
                            </div>
                        </div>

                        {hasDiscount && (
                            <span
                                className="
                    shrink-0
                    rounded-sm
                    border border-red-200
                    bg-red-50
                    px-2.5 py-1
                    text-[10px]
                    font-bold
                    text-red-600
                "
                            >
                                Đã giảm {formatVND(discountAmount)}
                            </span>
                        )}
                    </div>

                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between gap-4">
                            <span className="text-[#587C8D]">
                                Giá gốc dịch vụ
                            </span>

                            <span
                                className={
                                    hasDiscount
                                        ? "font-semibold text-gray-400 line-through"
                                        : "font-semibold text-[#2F416D]"
                                }
                            >
                                {formatVND(originalPrice)}
                            </span>
                        </div>

                        {hasDiscount && (
                            <>
                                <div className="flex justify-between gap-4">
                                    <span className="text-[#587C8D]">
                                        Loại ưu đãi
                                    </span>

                                    <span className="font-semibold text-[#2F416D]">
                                        {booking.discountType === "PERCENT"
                                            ? `Giảm ${Number(
                                                booking.discountValue ?? 0
                                            ).toLocaleString("vi-VN")}%`
                                            : booking.discountType === "FIXED_AMOUNT"
                                                ? "Giảm theo số tiền"
                                                : "Ưu đãi từ nhà cung cấp"}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-4">
                                    <span className="text-[#587C8D]">
                                        Số tiền được giảm
                                    </span>

                                    <span className="font-bold text-red-500">
                                        -{formatVND(discountAmount)}
                                    </span>
                                </div>

                                <div className="flex justify-between gap-4">
                                    <span className="text-[#587C8D]">
                                        Giá sau ưu đãi
                                    </span>

                                    <span className="font-bold text-[#2F416D]">
                                        {formatVND(finalPrice)}
                                    </span>
                                </div>
                            </>
                        )}

                        <div className="flex justify-between gap-4">
                            <span className="text-[#587C8D]">
                                Phí phát sinh
                            </span>

                            <span className="font-semibold text-[#2F416D]">
                                {formatVND(extraFee)}
                            </span>
                        </div>

                        <div className="border-t border-[#F5EFEB] pt-3 flex justify-between items-baseline gap-4">
                            <span className="font-semibold text-[#587C8D]">
                                Tổng thanh toán
                            </span>

                            <span className="text-2xl font-black text-red-500">
                                {formatVND(totalPrice)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* ── CTA: confirm done (only when status = confirmed & not done yet) */}
                {
                    booking.status === "COMPLETION_CONFIRMING"
                    && !done
                    && (
                        <button
                            onClick={() =>
                                setShowConfirmModal(true)
                            }
                            disabled={!canConfirmComplete}
                            className="
                                w-full
                                rounded-sm
                                border border-[#2F416D]
                                bg-[#2F416D]
                                py-3.5
                                text-sm font-bold
                                text-white
                                shadow-sm
                                transition-all
                                hover:bg-[#24365c]
                                disabled:cursor-not-allowed
                                disabled:opacity-40
                            "
                        >

                            Xác nhận hoàn thành dịch vụ
                        </button>
                    )
                }

                {/* ── Rating panel (when booking completed) ───────────────── */}
                {
                    status === "done" && (
                        <div className="bg-white rounded-sm border border-green-300 shadow-sm px-6 py-6 text-center space-y-2">
                            <div className="w-14 h-14 rounded-full bg-green-100 border-2 border-green-400 flex items-center justify-center mx-auto">
                                <CheckCircle2 size={28} className="text-green-500" />
                            </div>

                            <p className="font-black text-[#2F416D] text-base">Dịch vụ đã hoàn thành!</p>

                            {loadingReview ? (
                                <p className="text-xs text-[#587C8D]">Đang kiểm tra đánh giá...</p>
                            ) : existingReview ? (
                                <>
                                    <p className="text-[11px] text-[#587C8D]">
                                        Bạn đã đánh giá đơn hàng này.
                                    </p>

                                    <div className="flex justify-center gap-2">
                                        {[1, 2, 3, 4, 5].map((i) => (
                                            <Star
                                                key={i}
                                                size={28}
                                                fill={existingReview.rating >= i ? "#FBBF24" : "none"}
                                                className={
                                                    existingReview.rating >= i
                                                        ? "text-amber-400"
                                                        : "text-[#CBD9E6]"
                                                }
                                            />
                                        ))}
                                    </div>

                                    {existingReview.comment && (
                                        <div className="text-left bg-[#F5EFEB] border border-[#CBD9E6] rounded-sm px-3 py-2">
                                            <p className="text-[11px] font-bold text-[#2F416D] mb-1">
                                                Nội dung đánh giá
                                            </p>
                                            <p className="text-sm text-[#587C8D] leading-relaxed">
                                                {existingReview.comment}
                                            </p>
                                        </div>
                                    )}

                                    {existingReview.imageUrls?.length > 0 && (
                                        <div className="text-left space-y-2">
                                            <p className="text-[11px] font-bold text-[#2F416D]">
                                                Ảnh đã đánh giá
                                            </p>

                                            <div className="grid grid-cols-3 md:grid-cols-8">
                                                {existingReview.imageUrls.map((url, index) => {
                                                    const src = resolveImageUrl(url);

                                                    return (
                                                        <button
                                                            key={index}
                                                            type="button"
                                                            onClick={() => setPreviewImage(src)}
                                                            className="relative w-32 h-32 rounded-md overflow-hidden border border-[#CBD9E6] bg-[#F5EFEB] group shadow-sm"
                                                        >
                                                            <img
                                                                src={src}
                                                                alt={`Ảnh đánh giá ${index + 1}`}
                                                                className="w-full h-full object-cover transition duration-300 group-hover:scale-110"
                                                            />

                                                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                                                <ZoomIn size={18} className="text-white" />
                                                            </div>

                                                            <span className="absolute bottom-1 left-1 text-[8px] font-bold bg-white/90 text-[#2F416D] rounded-sm px-1">
                                                                {index + 1}
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    )}
                                </>
                            ) : (
                                <>
                                    <p className="text-[11px] text-[#587C8D]">
                                        Cảm ơn bạn đã tin dùng Ocean. Hãy để lại đánh giá cho dịch vụ nhé.
                                    </p>

                                    <div className="flex justify-center gap-2">
                                        {[1, 2, 3, 4, 5].map((i) => (
                                            <button
                                                key={i}
                                                type="button"
                                                onMouseEnter={() => setHoverRating(i)}
                                                onMouseLeave={() => setHoverRating(0)}
                                                onClick={() => setRating(i)}
                                                className="transition-transform hover:scale-125"
                                            >
                                                <Star
                                                    size={28}
                                                    fill={(hoverRating || rating) >= i ? "#FBBF24" : "none"}
                                                    className={
                                                        (hoverRating || rating) >= i
                                                            ? "text-amber-400"
                                                            : "text-[#CBD9E6]"
                                                    }
                                                />
                                            </button>
                                        ))}
                                    </div>

                                    <textarea
                                        value={review}
                                        onChange={(e) => setReview(e.target.value)}
                                        placeholder="Chia sẻ trải nghiệm của bạn... (không bắt buộc)"
                                        rows={3}
                                        className="w-full px-3 py-2 border border-[#CBD9E6] rounded-sm text-xs focus:outline-none focus:border-[#2F416D] text-[#2F416D] placeholder-[#CBD9E6] resize-none"
                                    />

                                    <div className="space-y-3">
                                        <label className="block text-[11px] font-bold text-[#2F416D]">
                                            Ảnh đánh giá
                                        </label>

                                        <div className="flex items-center gap-3">
                                            <label className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-md cursor-pointer transition-all shadow-sm">
                                                <ZoomIn size={14} />
                                                Chọn ảnh

                                                <input
                                                    type="file"
                                                    multiple
                                                    accept="image/*"
                                                    onChange={(e) => {
                                                        const files = Array.from(e.target.files || []);
                                                        setReviewImages(prev => [...prev, ...files]);
                                                        e.target.value = "";
                                                    }}
                                                    className="hidden"
                                                />
                                            </label>

                                            <span className="text-[11px] text-[#587C8D]">
                                                Có thể chọn nhiều ảnh
                                            </span>
                                        </div>
                                        {reviewImages.length > 0 && (
                                            <div className="flex flex-wrap gap-2 pt-1">
                                                {reviewImages.map((file, index) => {
                                                    const src = URL.createObjectURL(file);

                                                    return (
                                                        <div
                                                            key={`${file.name}-${index}`}
                                                            className="relative w-35 h-35 rounded-sm overflow-hidden border border-[#CBD9E6] bg-[#F5EFEB]"
                                                        >
                                                            <img
                                                                src={src}
                                                                alt={`Ảnh đánh giá ${index + 1}`}
                                                                className="w-full h-full object-cover transition duration-300 hover:scale-110"
                                                            />

                                                            <button
                                                                type="button"
                                                                onClick={() => removeReviewImage(index)}
                                                                className="
                                                            absolute top-2 right-2
                                                            w-6 h-6
                                                            rounded-full
                                                            bg-red-500 hover:bg-red-600
                                                            text-white
                                                            flex items-center justify-center
                                                            shadow-md
                                                            transition
                                                            "                        >
                                                                <X size={12} />
                                                            </button>

                                                            <span className="absolute bottom-1 left-1 text-[8px] font-bold bg-white/90 text-[#2F416D] rounded-sm px-1">
                                                                {index + 1}
                                                            </span>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        onClick={handleSubmitReview}
                                        disabled={rating === 0 || submittingReview}
                                        className="w-full py-3 bg-[#2F416D] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm rounded-sm transition-all hover:bg-[#2F416D]/90"
                                    >
                                        {submittingReview ? "Đang gửi đánh giá..." : "Gửi đánh giá"}
                                    </button>
                                </>
                            )}
                        </div>
                    )
                }
                {
                    status === "cancelled" && (
                        <div className="bg-white rounded-sm border border-rose-300 shadow-sm px-6 py-6 text-center space-y-2">
                            <div className="w-14 h-14 rounded-full bg-rose-100 border-2 border-rose-400 flex items-center justify-center mx-auto">
                                <X
                                    size={28}
                                    className="text-rose-500"
                                    strokeWidth={3}
                                />
                            </div>

                            <p className="font-black text-[#2F416D] text-base">
                                {booking.status === "BOOM"
                                    ? "Khách không tiếp nhận dịch vụ"
                                    : "Đơn đã bị hủy"}
                            </p>

                            <p className="text-[11px] text-[#587C8D] max-w-xl mx-auto leading-relaxed">
                                {booking.status === "BOOM"
                                    ? booking.noShowResult ===
                                        "CUSTOMER_UNREACHABLE"
                                        ? "Đơn kết thúc vì người thực hiện không thể liên hệ được với khách trong thời gian chờ."
                                        : "Đơn kết thúc vì khách đã nghe điện thoại nhưng không xuất hiện tại địa điểm hẹn."
                                    : "Đơn dịch vụ này đã bị hủy hoặc bị từ chối và không thể tiếp tục thực hiện."}
                            </p>
                        </div>
                    )
                }
            </main >
            {showCancelWaitingModal && (
                <div className="
                    fixed inset-0 z-50
                    flex items-end justify-center
                    bg-black/40 px-4
                    backdrop-blur-sm
                    sm:items-center
                ">
                    <div className="
                        w-full max-w-sm
                        rounded-t-2xl bg-white
                        p-6 shadow-2xl
                        sm:rounded-sm
                    ">
                        <div className="
                            mx-auto flex
                            h-12 w-12
                            items-center justify-center
                            rounded-full
                            bg-rose-100
                            text-rose-600
                        ">
                            <AlertTriangle size={24} />
                        </div>

                        <p className="
                            mt-4 text-center
                            text-base font-black
                            text-[#2F416D]
                        ">
                            Xác nhận hủy đơn?
                        </p>

                        <p className="
                            mt-2 text-center
                            text-[11px]
                            leading-relaxed
                            text-[#587C8D]
                        ">
                            Người thực hiện đã đến địa điểm.
                            Nếu hủy trong giai đoạn này,
                            bạn sẽ bị trừ 5 điểm uy tín.
                        </p>

                        <div className="
                            mt-4 rounded-sm
                            border border-rose-200
                            bg-rose-50
                            px-3 py-2
                            text-[10px]
                            text-rose-700
                        ">
                            Sau khi xác nhận, đơn sẽ chuyển
                            sang trạng thái Đã hủy và không
                            thể tiếp tục thực hiện.
                        </div>

                        <div className="mt-5 flex gap-2">
                            <button
                                type="button"
                                onClick={() =>
                                    setShowCancelWaitingModal(
                                        false
                                    )
                                }
                                disabled={
                                    cancellingDuringWaiting
                                }
                                className="
                                    flex-1 rounded-sm
                                    border border-[#CBD9E6]
                                    py-3 text-sm font-semibold
                                    text-[#587C8D]
                                    disabled:opacity-50
                                "
                            >
                                Quay lại
                            </button>

                            <button
                                type="button"
                                onClick={
                                    handleCustomerCancelDuringWaiting
                                }
                                disabled={
                                    cancellingDuringWaiting
                                }
                                className="
                                    flex-1 rounded-sm
                                    bg-rose-600 py-3
                                    text-sm font-bold
                                    text-white
                                    hover:bg-rose-700
                                    disabled:cursor-not-allowed
                                    disabled:opacity-50
                                "
                            >
                                {cancellingDuringWaiting
                                    ? "Đang xử lý..."
                                    : "Xác nhận hủy"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* ── Confirm modal ──────────────────────────────────────────── */}
            {
                showConfirmModal && (
                    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm px-4">
                        <div className="bg-white w-full max-w-sm rounded-t-2xl sm:rounded-sm p-6 space-y-4 shadow-2xl">
                            <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center mx-auto">
                                <CheckCircle2 size={24} className="text-[#2F416D]" />
                            </div>

                            <p className="text-center font-black text-[#2F416D] text-base">
                                Xác nhận hoàn thành?
                            </p>

                            <p className="text-center text-[11px] text-[#587C8D] leading-relaxed">
                                Bạn xác nhận nhân viên đã hoàn tất dịch vụ?
                                <br />
                                Thao tác này không thể hoàn tác.
                            </p>

                            <div className="border-t border-[#F5EFEB] pt-3 text-xs text-center text-[#587C8D] space-y-1">
                                <div className="flex justify-between">
                                    <span>Tổng thanh toán</span>
                                    <span className="font-black text-red-500 text-base">
                                        {formatVND(totalPrice)}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span>Phương thức</span>
                                    <span className="font-semibold text-[#2F416D]">
                                        {PAY_LABEL[paymentMethod] || paymentMethod || "—"}
                                    </span>
                                </div>
                            </div>

                            <div className="flex gap-2 pt-1">
                                <button
                                    onClick={() => setShowConfirmModal(false)}
                                    className="flex-1 py-3 border border-[#CBD9E6] text-[#587C8D] font-semibold text-sm rounded-sm hover:border-[#587C8D] transition-all"
                                >
                                    Hủy
                                </button>
                                <button
                                    onClick={handleConfirmDone}
                                    className="flex-1 py-3 bg-[#2F416D] hover:bg-[#24365c] text-white font-bold text-sm rounded-sm transition-all"
                                >
                                    Xác nhận
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
            {
                previewImage && (
                    <div
                        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
                        onClick={() => setPreviewImage(null)}
                    >
                        <div
                            className="relative max-w-3xl w-full"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                onClick={() => setPreviewImage(null)}
                                className="absolute -top-3 -right-3 bg-white rounded-full p-1.5 shadow-lg text-[#2F416D]"
                            >
                                <X size={16} />
                            </button>

                            <img
                                src={previewImage}
                                alt="Ảnh nghiệm thu"
                                className="max-h-[85vh] w-auto max-w-full rounded-xl object-contain shadow-2xl mx-auto"
                            />
                        </div>
                    </div>
                )
            }
            {
                showTrackingMap && (
                    <CustomerTrackingMap
                        booking={booking}
                        onClose={() => setShowTrackingMap(false)}
                    />
                )
            }
        </div >
    );
}
