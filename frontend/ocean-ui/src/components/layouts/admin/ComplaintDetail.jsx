import {
    AlertCircle,
    Ban,
    Calendar,
    CheckCircle2,
    Hash,
    Image as ImageIcon,
    MessageSquare,
    Reply,
    ShieldCheck,
    Store,
    X,
    ZoomIn
} from "lucide-react";

import { resolveApiUrl } from "../../../api/apiClient";


const resolveImageUrl = (url) => {
    if (!url) return "";

    return resolveApiUrl(url);
};


const EvidenceThumbs = ({ images, onOpen }) => (
    <div
        onClick={onOpen}
        className="grid grid-cols-2 gap-1.5 w-full cursor-pointer select-none"
    >
        {images.slice(0, 4).map((imgUrl, idx) => {
            const isLast =
                idx === 3 && images.length > 4;

            return (
                <div
                    key={idx}
                    className="relative h-[76px] rounded border border-sky/15 overflow-hidden bg-white group"
                >
                    <img
                        src={resolveImageUrl(imgUrl)}
                        alt="Thumbnail"
                        className="w-full h-full object-cover"
                    />

                    {isLast ? (
                        <div className="absolute inset-0 bg-navy/70 backdrop-blur-3xs flex items-center justify-center text-white text-xs font-bold">
                            +{images.length - 4}
                        </div>
                    ) : (
                        <div className="absolute inset-0 bg-navy/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <ZoomIn
                                size={12}
                                className="text-white"
                            />
                        </div>
                    )}
                </div>
            );
        })}
    </div>
);


export const GalleryModal = ({
    images,
    onClose,
    onZoom
}) => {
    if (!images || images.length === 0) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-40 bg-navy/70 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
            onClick={onClose}
        >
            <div
                className="bg-white border border-sky/30 rounded-xl w-full max-w-xl shadow-xl overflow-hidden flex flex-col max-h-[80vh]"
                onClick={(e) =>
                    e.stopPropagation()
                }
            >
                <div className="p-3 border-b border-sky/15 bg-beige/20 flex items-center justify-between">
                    <span className="text-xs font-bold text-navy flex items-center gap-1.5">
                        <ImageIcon
                            size={14}
                            className="text-teal"
                        />

                        Tất cả ảnh minh chứng ({images.length})
                    </span>

                    <button
                        onClick={onClose}
                        className="text-teal/60 hover:text-navy p-1 rounded-lg hover:bg-sky/10 transition-colors cursor-pointer"
                    >
                        <X size={16} />
                    </button>
                </div>

                <div className="p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 overflow-y-auto max-h-[calc(80vh-45px)]">
                    {images.map((imgUrl, idx) => (
                        <div
                            key={idx}
                            onClick={() =>
                                onZoom(
                                    resolveImageUrl(
                                        imgUrl
                                    )
                                )
                            }
                            className="relative aspect-square rounded-lg border border-sky/20 overflow-hidden bg-white shadow-3xs cursor-pointer group select-none"
                        >
                            <img
                                src={resolveImageUrl(
                                    imgUrl
                                )}
                                alt={`Evidence ${idx + 1}`}
                                className="w-full h-full object-cover group-hover:scale-102 transition-transform duration-200"
                            />

                            <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <span className="text-[10px] text-white font-medium bg-navy/80 px-2 py-0.5 rounded-md flex items-center gap-1">
                                    <ZoomIn size={11} />
                                    Phóng to
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};


export const ZoomModal = ({
    imageUrl,
    onClose
}) => {
    if (!imageUrl) {
        return null;
    }

    return (
        <div
            className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 animate-fade-in"
            onClick={onClose}
        >
            <div className="relative max-w-3xl w-full max-h-[85vh] flex items-center justify-center">
                <button
                    onClick={onClose}
                    className="absolute -top-10 right-0 text-white bg-white/10 hover:bg-white/20 p-1.5 rounded-full transition-colors cursor-pointer"
                >
                    <X size={18} />
                </button>

                <img
                    src={imageUrl}
                    alt="Bằng chứng khiếu nại phóng đại"
                    className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-2xl border border-white/5 bg-neutral-900 select-none"
                    onClick={(e) =>
                        e.stopPropagation()
                    }
                />
            </div>
        </div>
    );
};


const ComplaintDetail = ({
    complaint,
    onBack,
    onResolve,
    onOpenGallery,
    renderStatusBadge,

    decision,
    setDecision,

    action,
    setAction,

    adminNote,
    setAdminNote,
}) => {
    const paymentMethodMap = {
        COD: "Tiền mặt",
        MOMO: "Ví MoMo",
        BANK: "Chuyển khoản",
    };

    const {
        id,
        orderId,
        status,
        avatar,
        customer,
        provider,
        providerType,
        received,
        level,
        reason,
        evidence,
        providerResponse,
        staffResponse,
        adminDecision,
        booking,
    } = complaint;

    console.log(
        "Complaint:",
        complaint
    );

    console.log(
        "Admin Decision:",
        adminDecision
    );


    const renderPenaltyBadge = (action) => {
        switch (action) {
            case "WARNING":
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-blue-200 bg-blue-50 text-blue-700 text-[11px] font-semibold">
                        <AlertCircle size={13} />
                        Hình phạt: Ghi nhận vi phạm
                    </span>
                );

            case "TEMPORARY_SUSPENSION":
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-amber-200 bg-amber-50 text-amber-700 text-[11px] font-semibold">
                        <Ban size={13} />
                        Hình phạt: Tạm khóa nhà cung cấp
                    </span>
                );

            case "PERMANENT_BAN":
                return (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-rose-200 bg-rose-50 text-rose-700 text-[11px] font-semibold">
                        <Ban size={13} />
                        Hình phạt: Khóa tài khoản vĩnh viễn
                    </span>
                );

            default:
                return null;
        }
    };


    return (
        <div className="w-full border border-sky/40 rounded-xl bg-white overflow-hidden shadow-2xs animate-fade-in">

            {/* HEADER BAR */}
            <div className="bg-beige/20 border-b border-sky/20 p-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="text-[11px] bg-navy text-white font-mono font-bold px-1.5 py-0.5 rounded">
                        ID: {id}
                    </span>

                    <span className="text-xs font-semibold text-navy/60">
                        •
                    </span>

                    <span className="text-[11px] font-medium text-navy/80 flex items-center gap-1">
                        <Hash
                            size={12}
                            className="text-teal/60"
                        />

                        Đơn hàng:{" "}
                        <strong className="font-mono text-navy">
                            {orderId}
                        </strong>
                    </span>
                </div>

                {renderStatusBadge(status)}
            </div>


            <div className="p-3.5 space-y-3.5">

                {/* THÔNG TIN 3 CỘT */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-2.5 rounded-lg border border-sky/20 bg-white flex items-center gap-2.5">
                        <img
                            src={avatar}
                            alt={customer}
                            className="w-8 h-8 rounded-full object-cover border border-sky/15 flex-shrink-0"
                        />

                        <div className="min-w-0">
                            <span className="text-[9px] font-bold text-teal/60 uppercase block tracking-wider">
                                Khách hàng
                            </span>

                            <span className="text-xs font-bold text-navy truncate block">
                                {customer}
                            </span>
                        </div>
                    </div>


                    <div className="p-2.5 rounded-lg border border-sky/20 bg-white flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-md bg-sky/5 border border-sky/20 flex items-center justify-center text-teal flex-shrink-0">
                            <Store size={15} />
                        </div>

                        <div className="min-w-0">
                            <span className="text-[9px] font-bold text-teal/60 uppercase block tracking-wider">
                                Đối tác bị phản ánh
                            </span>

                            <span className="text-xs font-bold text-navy truncate block">
                                {provider}
                            </span>
                        </div>
                    </div>


                    <div className="p-2.5 rounded-lg border border-sky/20 bg-sky/5 flex flex-col justify-center px-3">
                        <div className="text-[10px] text-navy/70 space-y-0.5">
                            <div className="flex items-center gap-1">
                                <Calendar
                                    size={11}
                                    className="text-teal/60"
                                />

                                <span>
                                    Tiếp nhận:{" "}
                                    <strong className="text-navy">
                                        {received}
                                    </strong>
                                </span>
                            </div>

                            <div className="flex items-center gap-1">
                                <AlertCircle
                                    size={11}
                                    className="text-teal/60"
                                />

                                <span>
                                    Mức độ:{" "}
                                    <strong className="text-navy">
                                        {level}
                                    </strong>
                                </span>
                            </div>
                        </div>
                    </div>
                </div>


                {/* THÔNG TIN ĐƠN ĐẶT */}
                <div className="rounded-xl border border-sky/20 bg-white overflow-hidden">
                    <div className="px-3.5 py-2 bg-sky/5 border-b border-sky/20 flex items-center gap-2">
                        <Hash
                            size={12}
                            className="text-teal/70"
                        />

                        <span className="text-[10px] font-bold text-navy uppercase tracking-wider">
                            Thông tin đơn đặt
                        </span>
                    </div>


                    <div className="grid grid-cols-1 lg:grid-cols-3">

                        {/* THÔNG TIN ĐƠN */}
                        <div className="lg:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-2.5 p-3.5 text-[11px]">
                            <div>
                                <div className="text-teal/60 font-semibold">
                                    Mã đơn
                                </div>

                                <div className="font-bold text-navy">
                                    #
                                    {booking?.bookingId || "-"}
                                </div>
                            </div>


                            <div>
                                <div className="text-teal/60 font-semibold">
                                    Dịch vụ
                                </div>

                                <div className="font-bold text-navy">
                                    {booking?.serviceName || "-"}
                                </div>
                            </div>


                            <div>
                                <div className="text-teal/60 font-semibold">
                                    Gói dịch vụ
                                </div>

                                <div className="font-bold text-navy">
                                    {booking?.packageName || "-"}
                                </div>
                            </div>


                            <div>
                                <div className="text-teal/60 font-semibold">
                                    Tổng tiền
                                </div>

                                <div className="font-bold text-rose-600">
                                    {booking?.totalPrice != null
                                        ? Number(
                                            booking.totalPrice
                                        ).toLocaleString(
                                            "vi-VN"
                                        ) + "đ"
                                        : "-"}
                                </div>
                            </div>


                            <div>
                                <div className="text-teal/60 font-semibold">
                                    Ngày thực hiện
                                </div>

                                <div className="font-bold text-navy">
                                    {booking?.scheduledTime
                                        ? new Date(
                                            booking.scheduledTime
                                        ).toLocaleString(
                                            "vi-VN",
                                            {
                                                day: "2-digit",
                                                month: "2-digit",
                                                year: "numeric",
                                                hour: "2-digit",
                                                minute: "2-digit",
                                            }
                                        )
                                        : "-"}
                                </div>
                            </div>


                            <div>
                                <div className="text-teal/60 font-semibold">
                                    Phương thức thanh toán
                                </div>

                                <div className="font-bold text-navy">
                                    {paymentMethodMap[
                                        booking
                                            ?.paymentMethod
                                            ?.toUpperCase()
                                    ]
                                        ||
                                        booking?.paymentMethod
                                        ||
                                        "-"}
                                </div>
                            </div>


                            <div>
                                <div className="text-teal/60 font-semibold">
                                    Trạng thái đơn
                                </div>

                                <div className="font-bold text-navy">
                                    {booking?.status || "-"}
                                </div>
                            </div>


                            <div>
                                <div className="text-teal/60 font-semibold">
                                    Ghi chú
                                </div>

                                <div className="font-bold text-navy line-clamp-2">
                                    {booking?.note || "Không có"}
                                </div>
                            </div>
                        </div>


                        {/* ẢNH NGHIỆM THU */}
                        <div className="border-t lg:border-t-0 lg:border-l border-sky/20 p-3.5 bg-sky/5">
                            <div className="flex items-center gap-1.5 text-[10px] font-bold text-navy uppercase tracking-wider mb-2">
                                <ImageIcon
                                    size={12}
                                    className="text-teal/70"
                                />

                                Ảnh nghiệm thu (
                                {booking?.proofImageUrls?.length || 0}
                                )
                            </div>

                            {booking?.proofImageUrls
                                &&
                                booking.proofImageUrls.length > 0
                                ? (
                                    <EvidenceThumbs
                                        images={
                                            booking.proofImageUrls
                                        }
                                        onOpen={() =>
                                            onOpenGallery(
                                                booking.proofImageUrls
                                            )
                                        }
                                    />
                                )
                                : (
                                    <div className="h-[90px] rounded-lg border border-dashed border-sky/30 bg-white flex items-center justify-center text-[10px] text-teal/40 font-medium">
                                        Chưa có ảnh nghiệm thu
                                    </div>
                                )}
                        </div>
                    </div>
                </div>


                {/* BLOCK PHẢN ÁNH TỪ KHÁCH HÀNG */}
                <div className="rounded-xl border-2 border-amber-200 overflow-hidden">
                    <div className="flex items-center gap-2 px-3.5 py-2 bg-amber-50 border-b border-amber-100">
                        <MessageSquare
                            size={13}
                            className="text-amber-700"
                        />

                        <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider">
                            Phản ánh từ khách hàng
                        </span>

                        <span className="ml-auto text-[9px] font-mono text-amber-600/70">
                            {received}
                        </span>
                    </div>

                    <div className="grid grid-cols-3 bg-white">
                        <div className="col-span-2 p-3 border-r border-amber-100">
                            <div className="text-xs text-navy/90 leading-relaxed font-medium h-[96px] overflow-y-auto">
                                {reason}
                            </div>
                        </div>

                        <div className="p-2 flex items-start">
                            {evidence
                                &&
                                evidence.length > 0
                                ? (
                                    <div className="w-full">
                                        <div className="flex items-center gap-1 text-[9px] font-bold text-amber-700/60 uppercase tracking-wider mb-1.5">
                                            <ImageIcon size={10} />
                                            Ảnh ({evidence.length})
                                        </div>

                                        <EvidenceThumbs
                                            images={evidence}
                                            onOpen={() =>
                                                onOpenGallery(
                                                    evidence
                                                )
                                            }
                                        />
                                    </div>
                                )
                                : (
                                    <div className="w-full h-full flex items-center justify-center text-center text-[10px] text-amber-700/30 font-medium">
                                        Không có tệp đính kèm
                                    </div>
                                )}
                        </div>
                    </div>
                </div>


                {/* BLOCK PHẢN HỒI TỪ NHÀ CUNG CẤP */}
                {providerResponse ? (
                    <div className="rounded-xl border-2 border-emerald-200 overflow-hidden">
                        <div className="flex items-center gap-2 px-3.5 py-2 bg-emerald-50 border-b border-emerald-100">
                            <Reply
                                size={13}
                                className="text-emerald-700 scale-x-[-1]"
                            />

                            <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                                Phản hồi từ nhà cung cấp dịch vụ
                            </span>

                            <span className="ml-auto text-[9px] font-mono text-emerald-600/70">
                                {providerResponse.date}
                            </span>
                        </div>

                        <div className="grid grid-cols-3 bg-white">
                            <div className="col-span-2 p-3 border-r border-emerald-100">
                                <div className="text-xs text-navy/90 leading-relaxed font-medium h-[96px] overflow-y-auto">
                                    {providerResponse.content}
                                </div>
                            </div>

                            <div className="p-2 flex items-start">
                                <div className="w-full">
                                    <div className="flex items-center gap-1 text-[9px] font-bold text-emerald-700/60 uppercase tracking-wider mb-1.5">
                                        <ImageIcon size={10} />

                                        Ảnh (
                                        {providerResponse
                                            .evidence
                                            ?.length || 0}
                                        )
                                    </div>

                                    {providerResponse.evidence
                                        &&
                                        providerResponse
                                            .evidence
                                            .length > 0
                                        ? (
                                            <EvidenceThumbs
                                                images={
                                                    providerResponse
                                                        .evidence
                                                }
                                                onOpen={() =>
                                                    onOpenGallery(
                                                        providerResponse
                                                            .evidence
                                                    )
                                                }
                                            />
                                        )
                                        : (
                                            <div className="h-[76px] rounded border border-dashed border-emerald-200 bg-emerald-50/40 flex items-center justify-center text-[10px] text-emerald-700/30 font-medium">
                                                Không có tệp đính kèm
                                            </div>
                                        )}
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="rounded-xl border-2 border-dashed border-sky/30 overflow-hidden">
                        <div className="flex items-center gap-2 px-3.5 py-2 bg-slate-50 border-b border-dashed border-sky/20">
                            <Reply
                                size={13}
                                className="text-teal/40 scale-x-[-1]"
                            />

                            <span className="text-[10px] font-bold text-teal/50 uppercase tracking-wider">
                                Phản hồi từ nhà cung cấp dịch vụ
                            </span>
                        </div>

                        <div className="p-4 flex flex-col items-center justify-center gap-1.5 bg-white">
                            <MessageSquare
                                size={16}
                                className="text-teal/25"
                            />

                            <span className="text-[11px] text-teal/50">
                                Chưa ghi nhận phản hồi chính thức từ đối tác
                            </span>
                        </div>
                    </div>
                )}


                {/* BLOCK PHẢN HỒI TỪ NHÂN VIÊN */}
                {providerType === "ORGANIZATION" && (
                    staffResponse ? (
                        <div className="rounded-xl border-2 border-blue-200 overflow-hidden">
                            <div className="flex items-center gap-2 px-3.5 py-2 bg-blue-50 border-b border-blue-100">
                                <Reply
                                    size={13}
                                    className="text-blue-700 scale-x-[-1]"
                                />

                                <span className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">
                                    Phản hồi từ nhân viên phụ trách
                                </span>

                                <span className="ml-auto text-[9px] font-mono text-blue-600/70">
                                    {staffResponse.date}
                                </span>
                            </div>

                            <div className="grid grid-cols-3 bg-white">
                                <div className="col-span-2 p-3 border-r border-blue-100">
                                    <div className="text-xs text-navy/90 leading-relaxed font-medium h-[96px] overflow-y-auto">
                                        {staffResponse.content}
                                    </div>
                                </div>

                                <div className="p-2 flex items-start">
                                    <div className="w-full">
                                        <div className="flex items-center gap-1 text-[9px] font-bold text-blue-700/60 uppercase tracking-wider mb-1.5">
                                            <ImageIcon size={10} />

                                            Ảnh (
                                            {staffResponse
                                                .evidence
                                                ?.length || 0}
                                            )
                                        </div>

                                        {staffResponse.evidence
                                            &&
                                            staffResponse
                                                .evidence
                                                .length > 0
                                            ? (
                                                <EvidenceThumbs
                                                    images={
                                                        staffResponse
                                                            .evidence
                                                    }
                                                    onOpen={() =>
                                                        onOpenGallery(
                                                            staffResponse
                                                                .evidence
                                                        )
                                                    }
                                                />
                                            )
                                            : (
                                                <div className="h-[76px] rounded border border-dashed border-blue-200 bg-blue-50/40 flex items-center justify-center text-[10px] text-blue-700/30 font-medium">
                                                    Không có tệp đính kèm
                                                </div>
                                            )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="rounded-xl border-2 border-dashed border-sky/30 overflow-hidden">
                            <div className="flex items-center gap-2 px-3.5 py-2 bg-slate-50 border-b border-dashed border-sky/20">
                                <Reply
                                    size={13}
                                    className="text-teal/40 scale-x-[-1]"
                                />

                                <span className="text-[10px] font-bold text-teal/50 uppercase tracking-wider">
                                    Phản hồi từ nhân viên phụ trách
                                </span>
                            </div>

                            <div className="p-4 flex flex-col items-center justify-center gap-1.5 bg-white">
                                <MessageSquare
                                    size={16}
                                    className="text-teal/25"
                                />

                                <span className="text-[11px] text-teal/50">
                                    Chưa ghi nhận phản hồi từ nhân viên
                                </span>
                            </div>
                        </div>
                    )
                )}


                {/* THANH TÁC VỤ */}
                <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-sky/15">
                    <button
                        onClick={onBack}
                        className="px-3 py-1.5 rounded-md border border-sky/30 bg-white text-teal/80 text-[11px] font-semibold hover:bg-sky/10 hover:text-navy transition-all cursor-pointer"
                    >
                        Quay lại danh sách
                    </button>

                    <div className="flex items-center gap-1.5">
                        {status !== "Đã giải quyết"
                            && status !== "Đã từ chối"
                            ? (
                                <>
                                    {!providerResponse && (
                                        <button className="px-3 py-1.5 rounded-md border border-amber-200 bg-amber-50/50 text-amber-800 text-[11px] font-bold hover:bg-amber-50 transition-all cursor-pointer">
                                            Yêu cầu giải trình
                                        </button>
                                    )}

                                    <button
                                        onClick={() =>
                                            onResolve(
                                                id,
                                                "REJECTED_COMPLAINT"
                                            )
                                        }
                                        className="px-3 py-1.5 rounded-md border border-rose-200 bg-rose-50 text-rose-700 text-[11px] font-bold hover:bg-rose-100 transition-all cursor-pointer"
                                    >
                                        Từ chối khiếu nại
                                    </button>

                                    <button
                                        onClick={() =>
                                            onResolve(
                                                id,
                                                "APPROVED_COMPLAINT"
                                            )
                                        }
                                        className="px-3 py-1.5 rounded-md bg-navy text-white text-[11px] font-bold hover:bg-navy/90 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
                                    >
                                        <CheckCircle2 size={12} />
                                        Chấp nhận khiếu nại
                                    </button>
                                </>
                            )
                            : (
                                <>
                                    {adminDecision?.decision
                                        !== "REJECTED_COMPLAINT"
                                        &&
                                        renderPenaltyBadge(
                                            complaint?.penaltyType
                                        )}

                                    <div
                                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold ${adminDecision?.decision
                                            === "REJECTED_COMPLAINT"
                                            ? "bg-rose-50 border-rose-200 text-rose-700"
                                            : "bg-emerald-50 border-emerald-200 text-emerald-800"
                                            }`}
                                    >
                                        {adminDecision?.decision
                                            === "REJECTED_COMPLAINT"
                                            ? (
                                                <>
                                                    <Ban
                                                        size={13}
                                                        className="text-rose-600"
                                                    />
                                                    Đã từ chối
                                                </>
                                            )
                                            : (
                                                <>
                                                    <ShieldCheck
                                                        size={13}
                                                        className="text-emerald-600"
                                                    />
                                                    Đã xử lý
                                                </>
                                            )}
                                    </div>
                                </>
                            )}
                    </div>
                </div>

            </div>
        </div>
    );
};


export default ComplaintDetail;
