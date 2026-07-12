import {
    ArrowLeft,
    Check,
    CheckCircle2,
    Clock,
    CreditCard,
    ImageOff,
    MapPinned,
    MessageCircle,
    Phone,
    Smartphone,
    Star,
    Wallet,
    X,
    ZoomIn,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
    customerConfirmComplete,
    getBookingDetail
} from "../../api/BookingApi";
import { createBookingStaffCustomerRoom } from "../../api/ChatApi";
import {
    createReview,
    getReviewByBookingId,
} from "../../api/ReviewApi";
import { getUserInfoById } from "../../api/UserApi";
import CustomerTrackingMap from "../../components/map/CustomerTrackingMap";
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
    cod: "Thanh toán khi hoàn thành",
    momo: "Ví MoMo",
    bank: "Chuyển khoản ngân hàng",
};

const PAY_ICON = {
    cod: Wallet,
    momo: Smartphone,
    bank: CreditCard,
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
    useEffect(() => {
        const loadDetail = async () => {
            try {
                setLoading(true);
                setError(null);

                const data = await getBookingDetail(bookingId);
                setBooking(data);

                if (data.status === "COMPLETED") {
                    try {
                        setLoadingReview(true);
                        const reviewData = await getReviewByBookingId(token, data.bookingId);
                        setExistingReview(reviewData);
                        setRating(reviewData.rating || 0);
                        setReview(reviewData.comment || "");
                    } catch (reviewErr) {
                        setExistingReview(null);
                    } finally {
                        setLoadingReview(false);
                    }
                }

                if (data.staffUserId) {
                    const staff = await getUserInfoById(data.staffUserId);
                    setStaffProfile(staff);
                }
            } catch (err) {
                console.error("LOAD BOOKING DETAIL ERROR", err);
                setError("Không thể tải chi tiết đơn.");
            } finally {
                setLoading(false);
            }
        };

        if (bookingId) loadDetail();
    }, [bookingId]);

    useEffect(() => {
        if (searchParams.get("openTracking") === "true") {
            setShowTrackingMap(true);
        }
    }, [searchParams]);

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

    const paymentMethod = booking.paymentMethod || "cod";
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


    const isWaitingCustomerConfirm =
        booking.status === "COMPLETION_CONFIRMING";

    const canConfirmComplete =
        isWaitingCustomerConfirm && proofImages.length > 0;
    const handleConfirmDone = async () => {
        try {
            if (!canConfirmComplete) {
                alert("Chỉ có thể xác nhận khi nhân viên đã gửi ảnh nghiệm thu.");
                return;
            }

            await customerConfirmComplete(booking.bookingId);

            setBooking((prev) => ({
                ...prev,
                status: "COMPLETED",
            }));

            setShowConfirmModal(false);
            setDone(true);
        } catch (error) {
            console.error("CUSTOMER CONFIRM COMPLETE ERROR", error);
            alert("Xác nhận hoàn thành thất bại");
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
                        #{booking.bookingId}
                    </span>
                </div>
            </div>

            <main className="max-w-6xl mx-auto px-4 pt-1 space-y-1">

                {/* ── Progress tracker ───────────────────────────────────── */}
                {!isCancelled ? (
                    <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm px-6 py-5">
                        <div className="relative flex items-start justify-between">
                            {/* Background line */}
                            <div className="absolute top-3.5 left-0 right-0 h-px bg-[#CBD9E6] z-0" />
                            {/* Progress line */}
                            <div
                                className="absolute top-3.5 left-0 h-px bg-[#2F416D] z-0 transition-all duration-700"
                                style={{ width: `${(cfg.step / (STEPS.length - 1)) * 100}%` }}
                            />

                            {STEPS.map((s, i) => {
                                const past = i < cfg.step;
                                const current = i === cfg.step;

                                return (
                                    <div
                                        key={i}
                                        className="relative z-10 flex flex-col items-center gap-2"
                                        style={{ width: `${100 / STEPS.length}%` }}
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
                                            {past ? <Check size={11} strokeWidth={3} /> : i + 1}
                                        </div>

                                        <span
                                            className={`text-[9px] text-center leading-tight font-semibold ${past || current ? "text-[#2F416D]" : "text-[#CBD9E6]"
                                                }`}
                                        >
                                            {s}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    /* Cancelled banner */
                    <div className="bg-white rounded-sm border border-rose-200 shadow-sm px-6 py-4 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-rose-100 flex items-center justify-center shrink-0">
                            <span className="text-rose-500 font-black text-sm">✕</span>
                        </div>
                        <div>
                            <p className="text-sm font-black text-rose-500">Đơn đã bị hủy</p>
                            <p className="text-[10px] text-[#587C8D] mt-0.5">
                                Đơn dịch vụ này đã bị hủy hoặc từ chối.
                            </p>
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

                        {/* Staff */}
                        <div className="px-5 py-4">
                            <p className="text-[11px] font-bold text-[#2F416D] uppercase tracking-wide mb-3">
                                Nhân viên thực hiện
                            </p>

                            {booking.staffName ? (
                                <>
                                    <div className="flex items-center gap-3 mb-3">
                                        {staffProfile?.avatarUrl ? (
                                            <img
                                                src={resolveImageUrl(staffProfile.avatarUrl)}
                                                alt={staffProfile.fullName || booking.staffName}
                                                className="w-11 h-11 rounded-full object-cover border-2 border-[#CBD9E6]"
                                            />
                                        ) : (
                                            <div className="w-11 h-11 rounded-full bg-[#F5EFEB] border-2 border-[#CBD9E6] flex items-center justify-center text-xs font-bold">
                                                {booking.staffName?.charAt(0)}
                                            </div>
                                        )}
                                        <div className="space-y-0.5">
                                            <p className="text-xs font-bold text-[#2F416D]">
                                                {booking.staffName}
                                            </p>
                                            <p className="text-[10px] text-[#587C8D]">Kỹ thuật viên</p>
                                        </div>
                                    </div>

                                    <div className="flex gap-1.5">
                                        <a
                                            href={`tel:${booking.staffPhone || ""}`}
                                            className="flex items-center gap-1 px-2.5 py-1.5 bg-[#2F416D] text-white text-[10px] font-bold rounded-sm hover:bg-[#2F416D]/90 transition-all"
                                        >
                                            <Phone size={11} /> Gọi
                                        </a>
                                        <button
                                            onClick={handleOpenBookingChat}
                                            disabled={!booking.staffUserId}
                                            className="flex items-center gap-1 px-2.5 py-1.5 border border-[#CBD9E6] text-[#587C8D] text-[10px] font-semibold rounded-sm hover:border-[#587C8D] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                                        >
                                            <MessageCircle size={11} /> Chat
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <p className="text-xs text-[#587C8D]">Chưa phân công nhân viên.</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* ── Proof images ───────────────────────────────────────── */}
                {proofImages.length > 0 && (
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
                )}
                {canTrack && (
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
                )}

                {/* ── Payment ────────────────────────────────────────────── */}
                <div className="bg-white rounded-sm border border-[#CBD9E6] shadow-sm px-6 py-5">
                    <p className="text-xs font-bold text-[#2F416D] mb-3">Thanh toán</p>

                    <div className="flex items-center gap-2 mb-4 text-xs text-[#587C8D]">
                        <PayIcon size={14} />
                        <span>{PAY_LABEL[paymentMethod] || paymentMethod || "—"}</span>
                    </div>

                    <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                            <span className="text-[#587C8D]">Giá dịch vụ</span>
                            <span className="font-semibold text-[#2F416D]">{formatVND(booking.basePrice)}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-[#587C8D]">Phí phát sinh</span>
                            <span className="font-semibold text-[#2F416D]">{formatVND(booking.extraFee || 0)}</span>
                        </div>
                        <div className="border-t border-[#F5EFEB] pt-2 flex justify-between items-baseline">
                            <span className="text-[#587C8D] font-semibold">Tổng thanh toán</span>
                            <span className="text-2xl font-black text-red-500">
                                {formatVND(booking.totalPrice)}
                            </span>
                        </div>
                    </div>
                </div>

                {/* ── CTA: confirm done (only when status = confirmed & not done yet) */}
                {status === "confirmed" && !done && (
                    <button
                        onClick={() => {
                            if (!canConfirmComplete) {
                                alert("Chỉ xác nhận hoàn thành khi nhân viên đã gửi ảnh nghiệm thu.");
                                return;
                            }
                            setShowConfirmModal(true);
                        }}
                        disabled={!canConfirmComplete}
                        className="w-full py-3.5 bg-[#2F416D] hover:bg-[#24365c] disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-sm rounded-sm transition-all border border-[#2F416D] shadow-sm flex items-center justify-center gap-2"
                    >
                        <CheckCircle2 size={16} />
                        Xác nhận hoàn thành dịch vụ
                    </button>
                )}

                {/* ── Rating panel (after confirmed done) ───────────────── */}
                {/* ── Rating panel (when booking completed) ───────────────── */}
                {status === "done" && (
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
                )}
            </main>

            {/* ── Confirm modal ──────────────────────────────────────────── */}
            {showConfirmModal && (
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
                                    {formatVND(booking.totalPrice)}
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
            )}
            {previewImage && (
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
            )}
            {showTrackingMap && (
                <CustomerTrackingMap
                    booking={booking}
                    onClose={() => setShowTrackingMap(false)}
                />
            )}
        </div>
    );
}
