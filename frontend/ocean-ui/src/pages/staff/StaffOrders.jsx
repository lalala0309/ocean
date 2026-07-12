import {
    CheckCircle2,
    ChevronDown,
    Clock,
    Compass,
    History,
    ImageOff,
    Info,
    MessageSquare,
    Phone,
    Play,
    Star,
    Tag,
    User,
    X,
    ZoomIn
} from "lucide-react";

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    confirmArrival,
    getStaffBookings,
    markArrived,
    requestCompleteBooking,
    startBooking
} from "../../api/BookingApi";
import { createBookingStaffCustomerRoom } from "../../api/ChatApi";
import { getReviewByBookingId } from "../../api/ReviewApi";
import LiveTrackingMap from "../../components/map/LiveTrackingMap";
import { useAuth } from "../../context/AuthContext";

const IMAGE_BASE_URL = "http://localhost:8080";

const resolveImageUrl = (path) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    return `${IMAGE_BASE_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};

const fmt = (n) =>
    n?.toLocaleString("vi-VN", { style: "currency", currency: "VND" }) ?? "—";

const fmtDate = (iso) => {
    if (!iso) return "—";
    const d = new Date(iso);
    return d.toLocaleString("vi-VN", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
    });
};

// ─── MapModal ───────────────────────────────────────────────────────────────


function MapModal({ order, onClose, onArrive }) {
    if (!order) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm animate-fade-in">
            <div className="flex h-[90vh] w-[94vw] max-w-[1200px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">

                {/* Header Panel - Tone xanh đậm được tối ưu hiện đại */}
                <div className="flex shrink-0 items-center justify-between bg-[#2F416D] px-5 py-3.5 text-white shadow-md">
                    <div className="flex flex-col gap-1.5">
                        {/* Tên dịch vụ & Mã đơn */}
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-semibold tracking-tight text-white">
                                {order.serviceName}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-md bg-white/15 px-2 py-0.5 text-[10px] font-semibold text-blue-100 border border-white/10 font-mono">
                                <Tag size={10} />
                                #{order.bookingId}
                            </span>
                        </div>

                        {/* Thông tin khách hàng dạng Tag mờ sang trọng */}
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-white/80">
                            <div className="flex items-center gap-1 font-medium">
                                <User size={12} className="text-white/60" />
                                <span>{order.customerName}</span>
                            </div>
                            <span className="h-2.5 w-px bg-white/20 hidden sm:inline" /> {/* Vạch chia mờ */}
                            <div className="flex items-center gap-1 font-mono">
                                <Phone size={12} className="text-white/60" />
                                <span>{order.customerPhone}</span>
                            </div>
                        </div>
                    </div>

                    {/* Nút Đóng (X) góc trên */}
                    <button
                        onClick={onClose}
                        className="rounded-xl p-2 text-white/70 transition-all duration-200 hover:bg-white/10 hover:text-white active:scale-95"
                    >
                        <X size={18} strokeWidth={2.5} />
                    </button>
                </div>

                {/* Map Content - Vùng hiển thị bản đồ */}
                <div className="min-h-0 flex-1 overflow-hidden p-3 bg-slate-50/30">
                    <div className="h-full min-h-0 rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-white">
                        <LiveTrackingMap bookingId={order.bookingId} role="STAFF" />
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

// ─── ActiveOrderCard (KHÔNG THAY ĐỔI GÌ) ────────────────────────────────────
function ActiveOrderCard({
    order,
    isActive,
    onArrive,
    onConfirmArrived,
    onStart,
    onComplete,
    onViewRoute,
    onOpenChat
}) {
    const [previewSrc, setPreviewSrc] = useState(null);

    const statusLabel = {
        ON_THE_WAY: "Đang di chuyển",
        ARRIVAL_CONFIRMING: "Đang xác nhận đến nơi",
        ARRIVED: "Đã đến nơi",
        IN_PROGRESS: "Đang thực hiện",
        COMPLETION_CONFIRMING: "Chờ khách xác nhận hoàn thành",
    }[order.status] || order.status;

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
                    <div className="flex items-center gap-1 text-[10px] text-[#587C8D] font-medium"><Clock size={11} />{fmtDate(order.scheduledAt)}</div>
                </div>
                <div className="p-3.5 grid sm:grid-cols-2 gap-3">
                    <div className="rounded border border-[#CBD9E6]/70 bg-[#F5EFEB]/50 p-3 space-y-2.5">
                        <p className="text-[10px] uppercase font-extrabold text-[#587C8D]">Thông tin đơn</p>
                        <InfoRow icon={<User size={11} />} label="Người đặt" value={order.customerName} />
                        <InfoRow icon={<Phone size={11} />} label="Điện thoại" value={order.customerPhone} />
                        <InfoRow icon={<Clock size={11} />} label="Giờ hẹn" value={fmtDate(order.scheduledAt)} />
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
                            <MiniStat label="Giá gói" value={fmt(order.packagePrice)} />
                            <MiniStat label="Tổng tiền" value={fmt(order.totalPrice)} highlight />
                            <MiniStat label="Thời lượng" value={`${order.durationMinutes} phút`} />
                            <MiniStat label="Nhà cung cấp" value={order.providerName} />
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
                            <>
                                <button
                                    onClick={() => onViewRoute(order)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD9E6] bg-white px-3 py-1.5 text-xs font-bold text-[#2F416D] hover:bg-[#F5EFEB] transition"
                                >
                                    <Compass size={12} className="text-[#587C8D]" />
                                    Chỉ đường
                                </button>

                                <button
                                    onClick={() => onArrive(order.id)}
                                    className="rounded-lg bg-[#2F416D] hover:bg-[#2F416D]/90 px-3 py-1.5 text-xs font-bold text-white transition shadow-sm"
                                >
                                    Báo đã đến nơi
                                </button>
                            </>
                        )}

                        {order.status === "ARRIVAL_CONFIRMING" && (
                            <button
                                onClick={() => onConfirmArrived(order.id)}
                                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-blue-700"
                            >
                                Xác nhận đã tới nơi
                            </button>
                        )}

                        {order.status === "ARRIVED" && (
                            <button
                                onClick={() => onStart(order.id)}
                                className="rounded-lg bg-[#2F416D] hover:bg-[#2F416D]/90 px-3 py-1.5 text-xs font-bold text-white transition shadow-sm"
                            >
                                Bắt đầu thực hiện
                            </button>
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

                        <button
                            onClick={() => onOpenChat(order)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD9E6] bg-white px-3 py-1.5 text-xs font-bold text-[#2F416D] hover:bg-[#F5EFEB] transition"
                        >
                            <MessageSquare size={12} />
                            Chat khách
                        </button>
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
function CompletedOrderListItem({ order, isSelected, onClick }) {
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
                    <span className="inline-flex items-center gap-0.5 text-[8px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-full">
                        <CheckCircle2 size={8} /> Hoàn thành
                    </span>
                </div>
                <p className="text-[11px] font-extrabold text-[#2F416D] truncate">{order.serviceName}</p>
                <p className="text-[10px] text-[#587C8D] truncate">{order.packageName}</p>
                <div className="flex items-center gap-1 mt-0.5 text-[9px] text-[#587C8D]">
                    <Clock size={9} />{fmtDate(order.completedAt)}
                </div>
            </div>
            <ChevronDown size={13} className={`shrink-0 -rotate-90 transition-colors ${isSelected ? "text-[#2F416D]" : "text-[#CBD9E6]"}`} />
        </button>
    );
}

// ─── CompletedOrderDetail ─────────────────────────────────────────────────────
function CompletedOrderDetail({ order }) {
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
                            <p className="text-[9px] uppercase tracking-widest font-bold opacity-60">Chi tiết đơn hoàn thành</p>

                        </div>
                        <span className="text-[9px] font-bold px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Hoàn thành</span>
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
                            <InfoRow icon={<Clock size={10} />} label="Giờ hẹn" value={fmtDate(order.scheduledAt)} />
                            <InfoRow icon={<CheckCircle2 size={10} />} label="Hoàn thành" value={fmtDate(order.completedAt)} />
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
                            <MiniStat label="Giá gói" value={fmt(order.packagePrice)} />
                            <MiniStat label="Tổng tiền" value={fmt(order.totalPrice)} highlight />
                            <MiniStat label="Thời lượng" value={`${order.durationMinutes} phút`} />
                            <MiniStat label="Nhà cung cấp" value={order.providerName} />
                        </div>
                    </div>
                </div>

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

            </div>
        </>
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
    const navigate = useNavigate();
    const { user, token } = useAuth();
    const [activeTab, setActiveTab] = useState("current");
    const [mapOrder, setMapOrder] = useState(null);
    const [completionOrder, setCompletionOrder] = useState(null);
    const [completionFiles, setCompletionFiles] = useState([]);
    const [completionPreviews, setCompletionPreviews] = useState([]);
    const [selectedCompletedId, setSelectedCompletedId] = useState(null);

    const ACTIVE_STATUSES = [
        "ON_THE_WAY",
        "ARRIVAL_CONFIRMING",
        "ARRIVED",
        "IN_PROGRESS",
        "COMPLETION_CONFIRMING",
    ];

    const activeOrders = orders.filter((order) =>
        ACTIVE_STATUSES.includes(order.status)
    );

    const completedOrders = orders.filter(
        (order) => order.status === "COMPLETED"
    );
    const selectedCompleted = completedOrders.find((o) => o.id === selectedCompletedId);

    useEffect(() => {
        if (activeTab === "history" && completedOrders.length > 0 && !selectedCompletedId) {
            setSelectedCompletedId(completedOrders[0].id);
        }
    }, [activeTab, completedOrders.length]);

    const handleArrive = async (id) => {
        try {
            const order = orders.find((o) => o.id === id);
            if (!order?.bookingId) return;
            await confirmArrival(order.bookingId);

            setOrders((prev) =>
                prev.map((o) =>
                    o.id === id
                        ? { ...o, status: "ARRIVAL_CONFIRMING" }
                        : o
                )
            );
        } catch (error) {
            console.error("CONFIRM ARRIVAL ERROR", error);
            alert("Xác nhận đến nơi thất bại");
        }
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
        try {
            const order = orders.find((o) => o.id === id);

            if (!order?.bookingId) {
                return;
            }

            await startBooking(order.bookingId);

            setOrders((prev) =>
                prev.map((o) =>
                    o.id === id
                        ? { ...o, status: "IN_PROGRESS" }
                        : o
                )
            );
        } catch (error) {
            console.error("START BOOKING ERROR", error);
            alert(
                error.response?.data?.message ||
                "Bắt đầu thực hiện dịch vụ thất bại"
            );
        }
    };

    const handleConfirmArrived = async (id) => {
        try {
            const order = orders.find((o) => o.id === id);

            if (!order?.bookingId) {
                return;
            }

            await markArrived(order.bookingId);

            setOrders((prev) =>
                prev.map((o) =>
                    o.id === id
                        ? { ...o, status: "ARRIVED" }
                        : o
                )
            );
        } catch (error) {
            console.error("MARK ARRIVED ERROR", error);

            alert(
                error.response?.data?.message ||
                "Xác nhận đã đến nơi thất bại"
            );
        }
    };



    const handleSubmitCompletion = async () => {
        try {
            if (!completionOrder?.bookingId) return;
            if (completionFiles.length === 0) { alert("Vui lòng tải ít nhất 1 ảnh nghiệm thu"); return; }
            const staffId = user?.authId || localStorage.getItem("authId");
            await requestCompleteBooking(completionOrder.bookingId, staffId, completionFiles);
            setOrders((prev) =>
                prev.map((o) =>
                    o.bookingId === completionOrder.bookingId
                        ? { ...o, status: "COMPLETION_CONFIRMING", proofImages: completionPreviews }
                        : o
                )
            );
            setCompletionOrder(null);
            setCompletionFiles([]);
            setCompletionPreviews([]);
            alert("Đã gửi nghiệm thu, đang chờ khách hàng xác nhận");
        } catch (error) {
            console.error("REQUEST COMPLETE BOOKING ERROR", error);
            alert("Gửi nghiệm thu thất bại");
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
        try {
            const authId = user?.authId || localStorage.getItem("authId");

            if (!authId) return;

            const data = await getStaffBookings(authId);

            const mapped = data.map((booking) => ({
                id: `SO-${booking.bookingId}`,
                bookingId: booking.bookingId,
                status: booking.status,

                customerName: booking.customerName || "Chưa có tên khách",
                customerPhone: booking.customerPhone || "Chưa có SĐT",

                serviceName: booking.serviceName,
                serviceImage: resolveImageUrl(booking.serviceImage),
                packageName: booking.packageName,
                packagePrice: booking.basePrice,
                totalPrice: booking.totalPrice,
                durationMinutes: booking.durationMinutes,
                providerName: booking.providerName,

                scheduledAt: booking.scheduledTime,
                completedAt: booking.completedAt || null,
                notes: booking.note,

                proofImages: booking.proofImageUrls?.length > 0
                    ? booking.proofImageUrls.map(resolveImageUrl)
                    : [],

                rating: null,
                reviewComment: null,
                reviewImages: [],
                hasReview: false,

                reviewLoaded: false,
            }));

            setOrders(mapped);
        } catch (error) {
            console.error("LOAD STAFF BOOKINGS ERROR", error);
        }
    };

    const handleSelectCompletedOrder = async (order) => {
        setSelectedCompletedId(order.id);

        if (order.reviewLoaded) return;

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

    return (
        <>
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
                                Lịch sử ({completedOrders.length})
                            </button>
                        </div>
                    </div>

                    {/* ── TAB: Đang thực hiện — GIỮ NGUYÊN ── */}
                    {activeTab === "current" && (
                        activeOrders.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-[#CBD9E6] bg-white p-10 text-center flex flex-col items-center justify-center">
                                <CheckCircle2 size={36} className="text-[#CBD9E6] mb-2" />
                                <h3 className="text-sm font-extrabold text-[#2F416D]">Không có đơn</h3>
                                <p className="text-[11px] text-[#587C8D] mt-1 max-w-xs">Tất cả đơn đã hoàn thành</p>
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
                                        onArrive={handleArrive}
                                        onConfirmArrived={handleConfirmArrived}
                                        onStart={handleStart}
                                        onComplete={handleComplete}
                                        onViewRoute={setMapOrder}
                                        onOpenChat={handleOpenCustomerChat}
                                    />
                                ))}
                            </div>
                        )
                    )}

                    {/* ── TAB: Lịch sử — LAYOUT 2 CỘT MỚI ── */}
                    {activeTab === "history" && (
                        completedOrders.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-[#CBD9E6] bg-white p-10 text-center flex flex-col items-center justify-center">
                                <History size={36} className="text-[#CBD9E6] mb-2" />
                                <h3 className="text-sm font-extrabold text-[#2F416D]">Lịch sử trống</h3>
                                <p className="text-[11px] text-[#587C8D] mt-1">Chưa có đơn nào hoàn thành trong ca hôm nay.</p>
                            </div>
                        ) : (
                            <div className="flex gap-3" style={{ height: "calc(100vh - 130px)" }}>
                                {/* Trái: danh sách đơn */}
                                <div className="w-64 shrink-0 flex flex-col gap-1.5 hist-list overflow-y-auto pr-0.5">
                                    <p className="text-[10px] font-bold text-[#587C8D] px-0.5 shrink-0 pb-0.5">
                                        {completedOrders.length} đơn hoàn thành
                                    </p>
                                    {completedOrders.map((order) => (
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
