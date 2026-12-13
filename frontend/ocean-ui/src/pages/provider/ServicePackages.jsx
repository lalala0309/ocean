import { formatApiDate, formatApiDateTime, parseApiTimestamp, BOOKING_SCHEDULE_OFFSET } from "../../utils/dateTime";
import {
    AlignLeft,
    ArrowLeft,
    BadgePercent,
    CheckCircle2,
    ClipboardList,
    FileText,
    Filter,
    FolderPlus,
    Image as ImageIcon,
    Info,
    Layers,
    MessageSquare,
    Pencil,
    Plus,
    Reply,
    ShieldCheck,
    Star,
    Tag,
    ThumbsUp,
    Trash2,
    UploadCloud,
    User,
    X
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "../../api/apiClient";
import { getProviderProfile } from "../../api/ProviderApi";
import {
    createPackageDiscount,
    createProviderServiceCategory,
    createService,
    createServicePackage,
    deletePackageDiscount,
    deleteProviderServiceCategory,
    deleteService,
    deleteServiceImage,
    deleteServicePackage,
    getCategoriesByProvider,
    getPackagesByService,
    getServiceById,
    getServiceDiscounts,
    updatePackageDiscount,
    updatePackageDiscountStatus,
    updateProviderServiceCategory,
    updateService,
    updateServicePackage,
    uploadServiceImages,
    uploadServiceThumbnail
} from "../../api/ServiceApi";

import {
    getReviewsByServiceId,
    replyReview
} from "../../api/ReviewApi";

import {
    formatDiscountBadge,
    formatLocalDateTime,
    formatVnd
} from "../../utils/discountPrice";

// ─── AUTO RESIZE TEXTAREA ─────────────────────────────────────────────────────
function AutoResizeTextarea({ value, onChange, placeholder, rows = 2, className = "" }) {
    const textareaRef = useRef(null);
    const adjustHeight = () => {
        const t = textareaRef.current;
        if (t) { t.style.height = "auto"; t.style.height = `${t.scrollHeight}px`; }
    };
    useEffect(() => { adjustHeight(); }, [value]);
    return (
        <textarea ref={textareaRef} rows={rows} placeholder={placeholder}
            value={value} onChange={onChange} onInput={adjustHeight}
            className={`w-full px-2.5 py-1.5 rounded-lg border border-sky bg-white text-[11px] font-medium outline-none resize-none focus:border-navy transition-all duration-100 ${className}`}
        />
    );
}

// ─── CONSTANTS ────────────────────────────────────────────────────────────────
const emptyService = {
    serviceId: null, categoryId: "", name: "", shortDescription: "",
    description: "", steps: "", notes: "", policy: "", condition: "", isActive: true
};

const emptyPackage = {
    packageId: null, name: "", description: "",
    basePrice: "", durationMinutes: "", unit: "", isActive: true
};

const emptyDiscount = {
    packageDiscountId: null,
    scope: "SERVICE",
    packageId: "",
    discountType: "PERCENT",
    value: "",
    startAt: "",
    endAt: "",
    isActive: true,
};

const SERVER_URL = API_BASE_URL;
const REVIEW_SERVER_URL = API_BASE_URL;

const resolveUrl = (url) =>
    url?.startsWith("http") ? url : `${SERVER_URL}${url}`;

const resolveReviewImageUrl = (url) =>
    url?.startsWith("http") ? url : `${REVIEW_SERVER_URL}${url}`;
// ─── STAR DISPLAY ─────────────────────────────────────────────────────────────
function StarDisplay({ rating, size = 12 }) {
    return (
        <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map(i => (
                <Star key={i} size={size}
                    className={i <= rating ? "text-amber-400 fill-amber-400" : "text-slate-200 fill-slate-200"} />
            ))}
        </div>
    );
}

// ─── FAKE REVIEW DATA ─────────────────────────────────────────────────────────
const FAKE_REVIEWS = [
    {
        reviewId: 1,
        customerName: "Nguyễn Thị Hoa",
        customerAvatar: null,
        rating: 5,
        packageName: "Gói Premium",
        content: "Dịch vụ rất tuyệt vời! Nhân viên chuyên nghiệp, tận tình. Kết quả vượt ngoài mong đợi của tôi. Tôi rất hài lòng và sẽ quay lại lần sau.",
        images: [
            "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=300&h=300&fit=crop",
            "https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?w=300&h=300&fit=crop",
        ],
        likes: 12,
        createdAt: "2025-06-15T10:30:00",
        reply: "Cảm ơn chị Hoa đã tin tưởng và sử dụng dịch vụ của chúng tôi! Rất vui khi chị hài lòng. Hẹn gặp lại chị!"
    },
    {
        reviewId: 2,
        customerName: "Trần Văn Minh",
        customerAvatar: null,
        rating: 4,
        packageName: "Gói Cơ Bản",
        content: "Dịch vụ ổn, thái độ nhân viên tốt. Thời gian thực hiện hơi lâu so với dự kiến nhưng chất lượng khá tốt.",
        images: [],
        likes: 5,
        createdAt: "2025-06-12T14:00:00",
        reply: null
    },
    {
        reviewId: 3,
        customerName: "Lê Thị Mai",
        customerAvatar: null,
        rating: 5,
        packageName: "Gói Nâng Cao",
        content: "Tuyệt vời! Đây là lần thứ 3 tôi sử dụng dịch vụ ở đây. Luôn hài lòng với kết quả. Đặc biệt gói nâng cao rất xứng đáng với giá tiền.",
        images: [
            "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=300&h=300&fit=crop",
        ],
        likes: 20,
        createdAt: "2025-06-10T09:15:00",
        reply: "Cảm ơn chị Mai! Sự ủng hộ của chị là động lực lớn cho đội ngũ chúng tôi. Hẹn gặp lại!"
    },
    {
        reviewId: 4,
        customerName: "Phạm Quỳnh Anh",
        customerAvatar: null,
        rating: 3,
        packageName: "Gói Cơ Bản",
        content: "Dịch vụ bình thường, không có gì đặc biệt. Nhân viên thân thiện nhưng kỹ năng cần cải thiện thêm.",
        images: [],
        likes: 2,
        createdAt: "2025-06-08T16:45:00",
        reply: null
    },
    {
        reviewId: 5,
        customerName: "Hoàng Thị Lan",
        customerAvatar: null,
        rating: 5,
        packageName: "Gói Premium",
        content: "Hoàn toàn hài lòng! Dịch vụ chuyên nghiệp, cơ sở vật chất sạch sẽ, hiện đại. Kết quả như mong đợi.",
        images: [
            "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=300&h=300&fit=crop",
            "https://images.unsplash.com/photo-1596755389378-c31d21fd1273?w=300&h=300&fit=crop",
            "https://images.unsplash.com/photo-1519415510236-718bdfcd89c8?w=300&h=300&fit=crop",
        ],
        likes: 18,
        createdAt: "2025-06-05T11:00:00",
        reply: null
    },
];

// ─── 4. VIEW: ĐÁNH GIÁ DỊCH VỤ ───────────────────────────────────────────────
function ReviewView({ service, onBack }) {
    const [reviews, setReviews] = useState([]);
    const [loadingReviews, setLoadingReviews] = useState(false);
    const [filterStar, setFilterStar] = useState("all");
    const [filterHasImage, setFilterHasImage] = useState(false);
    const [filterHasContent, setFilterHasContent] = useState(false);
    const [filterReplied, setFilterReplied] = useState("all"); // all | replied | unreplied
    const [replyingId, setReplyingId] = useState(null);
    const [replyText, setReplyText] = useState("");
    const [lightboxImg, setLightboxImg] = useState(null);

    useEffect(() => {
        if (service?.serviceId) {
            loadReviews();
        }
    }, [service?.serviceId]);

    const loadReviews = async () => {
        try {
            setLoadingReviews(true);

            const token = localStorage.getItem("token");
            const user = JSON.parse(localStorage.getItem("user"));
            const userId = user?.authId;

            const data = await getReviewsByServiceId(
                token,
                service.serviceId,
                userId
            );

            const mapped = data.map((item) => ({
                reviewId: item.reviewId,
                customerName: item.displayName || `Khách hàng #${item.userId}`,
                customerAvatar: null,
                rating: item.rating,
                packageName: item.variant || item.packageName || "Gói dịch vụ",
                content: item.comment,
                images: item.imageUrls || [],
                likes: item.helpfulCount || 0,
                liked: item.helpfulByCurrentUser || false,
                createdAt: item.createdAt,
                reply: item.reply,
            }));

            setReviews(mapped);
        } catch (err) {
            console.error("Lỗi tải đánh giá:", err);
            setReviews([]);
        } finally {
            setLoadingReviews(false);
        }
    };

    const avgRating = reviews.length
        ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
        : 0;

    const starCounts = [5, 4, 3, 2, 1].map(s => ({
        star: s,
        count: reviews.filter(r => r.rating === s).length,
    }));

    const filtered = reviews.filter(r => {
        if (filterStar !== "all" && r.rating !== Number(filterStar)) return false;
        if (filterHasImage && r.images.length === 0) return false;
        if (filterHasContent && !r.content?.trim()) return false;
        if (filterReplied === "replied" && !r.reply) return false;
        if (filterReplied === "unreplied" && r.reply) return false;
        return true;
    });

    const handleReply = async (id) => {
        if (!replyText.trim()) return;

        try {
            const token = localStorage.getItem("token");
            const user = JSON.parse(localStorage.getItem("user"));

            const updated = await replyReview(token, id, {
                providerId: service.providerId || user?.authId,
                replyContent: replyText.trim(),
            });

            setReviews((prev) =>
                prev.map((r) =>
                    r.reviewId === id
                        ? {
                            ...r,
                            reply: updated.reply,
                            replyAt: updated.replyAt,
                        }
                        : r
                )
            );

            setReplyingId(null);
            setReplyText("");
        } catch (err) {
            console.error("Lỗi gửi phản hồi:", err);
            alert(err.response?.data?.message || "Không thể gửi phản hồi.");
        }
    };

    const handleDeleteReply = (id) => {
        setReviews(rs => rs.map(r => r.reviewId === id ? { ...r, reply: null } : r));
    };

    const formatDate = (iso) => {
        return formatApiDate(iso);
    };

    const avatarColor = (name) => {
        const colors = ["bg-teal-500", "bg-indigo-500", "bg-pink-500", "bg-amber-500", "bg-emerald-500"];
        return colors[name.charCodeAt(0) % colors.length];
    };

    return (
        <div className="space-y-3.5 mx-auto w-full max-w-[1440px] px-4 pb-5 pt-3 xl:px-5 select-none animate-in fade-in duration-300">
            {/* HEADER */}
            <div className="flex items-center justify-between border-b border-sky/40 pb-3">
                <div>
                    <h1 className="text-[18px] font-bold text-navy leading-tight">Đánh giá dịch vụ</h1>
                    <p className="text-[11px] text-teal font-bold mt-0.5 truncate max-w-xs">{service?.name || "Dịch vụ"}</p>
                </div>
                <button onClick={onBack}
                    className="flex items-center h-8 gap-1.5 px-3 rounded-lg border border-sky bg-white text-navy text-[11px] font-semibold hover:bg-beige transition shadow-sm">
                    <ArrowLeft size={14} /> Trở lại
                </button>
            </div>

            {/* TỔNG QUAN */}
            <div className="bg-white border border-sky/60 rounded-[14px] p-4 shadow-sm">
                <div className="grid grid-cols-12 gap-3.5 items-center">
                    {/* ĐIỂM TRUNG BÌNH */}
                    <div className="col-span-12 sm:col-span-3 flex flex-col items-center justify-center border-r border-sky/30 pr-6">
                        <div className="text-5xl font-black text-navy leading-none">{avgRating}</div>
                        <StarDisplay rating={Math.round(avgRating)} size={18} />
                        <p className="text-[11px] text-slate-400 font-semibold mt-1.5">{reviews.length} đánh giá</p>
                    </div>
                    {/* PHÂN BỐ SAO */}
                    <div className="col-span-12 sm:col-span-5">
                        {starCounts.map(({ star, count }) => {
                            const pct = reviews.length ? Math.round((count / reviews.length) * 100) : 0;
                            return (
                                <button key={star} onClick={() => setFilterStar(filterStar === String(star) ? "all" : String(star))}
                                    className={`w-full flex items-center gap-2 rounded-lg px-2 py-1 transition ${filterStar === String(star) ? "bg-amber-50 border border-amber-200" : "hover:bg-beige/50"}`}>
                                    <span className="text-[11px] font-bold text-slate-500 w-3">{star}</span>
                                    <Star size={11} className="text-amber-400 fill-amber-400 shrink-0" />
                                    <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                        <div className="h-full bg-amber-400 rounded-full transition-all" style={{ width: `${pct}%` }} />
                                    </div>
                                    <span className="text-[10px] font-semibold text-slate-400 w-5 text-right">{count}</span>
                                </button>
                            );
                        })}
                    </div>

                    {/* FILTER TAGS */}
                    <div className="col-span-12 sm:col-span-4 space-y-2">
                        <p className="text-[11px] font-bold text-navy uppercase tracking-wide flex items-center gap-1">
                            <Filter size={11} /> Bộ lọc
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                            <button onClick={() => setFilterHasImage(v => !v)}
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${filterHasImage ? "bg-navy text-white border-navy" : "bg-white text-navy border-sky hover:bg-beige"}`}>
                                <ImageIcon size={10} /> Có hình ảnh
                            </button>
                            <button onClick={() => setFilterHasContent(v => !v)}
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${filterHasContent ? "bg-navy text-white border-navy" : "bg-white text-navy border-sky hover:bg-beige"}`}>
                                <AlignLeft size={10} /> Có nội dung
                            </button>
                            <button onClick={() => setFilterReplied(v => v === "replied" ? "all" : "replied")}
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${filterReplied === "replied" ? "bg-teal text-white border-teal" : "bg-white text-navy border-sky hover:bg-beige"}`}>
                                <Reply size={10} /> Đã trả lời
                            </button>
                            <button onClick={() => setFilterReplied(v => v === "unreplied" ? "all" : "unreplied")}
                                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${filterReplied === "unreplied" ? "bg-red-500 text-white border-red-500" : "bg-white text-navy border-sky hover:bg-beige"}`}>
                                <Reply size={10} /> Chưa trả lời
                            </button>
                        </div>
                        {(filterStar !== "all" || filterHasImage || filterHasContent || filterReplied !== "all") && (
                            <button onClick={() => { setFilterStar("all"); setFilterHasImage(false); setFilterHasContent(false); setFilterReplied("all"); }}
                                className="text-[10px] font-semibold text-red-500 hover:underline flex items-center gap-0.5">
                                <X size={10} /> Xóa bộ lọc ({filtered.length}/{reviews.length})
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* DANH SÁCH ĐÁNH GIÁ */}
            <div className="space-y-1">
                {loadingReviews && (
                    <>
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="bg-white border border-sky/60 rounded-[14px] p-4 shadow-sm animate-pulse">
                                <div className="grid grid-cols-12 gap-3.5">
                                    <div className="col-span-12 md:col-span-7 space-y-3">
                                        <div className="flex items-start gap-3">
                                            <div className="w-9 h-9 rounded-full bg-slate-200"></div>
                                            <div className="flex-1 space-y-2">
                                                <div className="h-3 w-32 bg-slate-200 rounded"></div>
                                                <div className="h-3 w-24 bg-slate-100 rounded"></div>
                                                <div className="h-4 w-28 bg-slate-100 rounded-full"></div>
                                            </div>
                                        </div>
                                        <div className="pl-12 space-y-2">
                                            <div className="h-3 w-full bg-slate-100 rounded"></div>
                                            <div className="h-3 w-2/3 bg-slate-100 rounded"></div>
                                        </div>
                                    </div>

                                    <div className="col-span-12 md:col-span-5">
                                        <div className="h-28 rounded-lg bg-slate-100 border border-sky/40"></div>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </>
                )}
                {!loadingReviews && filtered.length === 0 && (
                    <div className="py-12 text-center text-[11px] text-slate-400 font-semibold bg-white border border-dashed border-sky rounded-md">
                        Không tìm thấy đánh giá nào phù hợp với bộ lọc.
                    </div>
                )}
                {filtered.map((review) => (
                    <div key={review.reviewId} className="bg-white border border-sky/60 rounded-[14px] p-4 shadow-sm animate-in fade-in duration-200">
                        <div className="grid grid-cols-12 gap-3.5">
                            {/* NỘI DUNG TRÁI */}
                            <div className="col-span-12 md:col-span-7 space-y-3">
                                {/* HEADER REVIEW */}
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-start gap-3">
                                        <div className="w-9 h-9 rounded-full bg-slate-100 border border-sky/50 flex items-center justify-center shrink-0">
                                            <User
                                                size={18}
                                                className="text-slate-500"
                                            />
                                        </div>

                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-[11px] font-bold text-navy">
                                                    {review.customerName}
                                                </span>

                                                <span className="text-[10px] text-slate-400 font-medium">
                                                    {formatDate(review.createdAt)}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2 mt-0.5">
                                                <StarDisplay
                                                    rating={review.rating}
                                                    size={11}
                                                />

                                                <span className="text-[10px] font-bold text-amber-500">
                                                    {review.rating}/5
                                                </span>
                                            </div>

                                            <div className="mt-1">
                                                <span className="inline-flex items-center gap-1 bg-sky/50 text-navy text-[10px] font-bold px-2 py-0.5 rounded-full">
                                                    <Tag size={9} />
                                                    {review.packageName}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Góc phải */}
                                    <div className="flex items-center gap-2 shrink-0">
                                        <div className="flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border border-sky bg-white text-slate-500">
                                            <ThumbsUp size={11} />
                                            {review.likes} Hữu ích
                                        </div>

                                        <button
                                            onClick={() => {
                                                if (replyingId === review.reviewId) {
                                                    setReplyingId(null);
                                                    setReplyText("");
                                                } else {
                                                    setReplyingId(review.reviewId);
                                                    setReplyText(review.reply || "");
                                                }
                                            }}
                                            className={`flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-1 rounded-full border transition ${replyingId === review.reviewId
                                                ? "bg-teal text-white border-teal"
                                                : "bg-white text-slate-500 border-sky hover:bg-beige hover:text-navy"
                                                }`}
                                        >
                                            <MessageSquare size={11} />
                                            Trả lời
                                        </button>
                                    </div>
                                </div>

                                {/* NỘI DUNG */}
                                {review.content && (
                                    <p className="text-[11px] text-slate-600 leading-relaxed font-normal pl-12">
                                        {review.content}
                                    </p>
                                )}


                                {/* KHUNG TRẢ LỜI */}
                                {replyingId === review.reviewId && (
                                    <div className="pl-12 space-y-2 animate-in slide-in-from-bottom duration-150">
                                        <div className="bg-beige/40 border border-sky/60 rounded-lg p-3 space-y-2">
                                            <p className="text-[13px] font-bold text-navy">Trả lời đánh giá</p>
                                            <AutoResizeTextarea
                                                rows={3}
                                                placeholder="Nhập nội dung trả lời..."
                                                value={replyText}
                                                onChange={(e) => setReplyText(e.target.value)}
                                            />
                                            <div className="flex justify-end gap-2">
                                                <button onClick={() => { setReplyingId(null); setReplyText(""); }}
                                                    className="px-3 h-7 rounded-lg border border-sky text-[11px] font-semibold text-teal hover:bg-beige">Hủy</button>
                                                <button onClick={() => handleReply(review.reviewId)}
                                                    className="px-4 h-7 rounded-lg bg-navy text-white text-[11px] font-bold hover:bg-teal transition">
                                                    Gửi
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* PHẦN TRẢ LỜI ĐÃ CÓ */}
                                {review.reply && replyingId !== review.reviewId && (
                                    <div className="pl-12 animate-in fade-in duration-200">
                                        <div className="bg-teal/5 border-l-2 border-teal rounded-r-lg px-3 py-2.5 space-y-1">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[11px] font-bold text-teal  flex items-center gap-1">
                                                    <Reply size={10} /> Phản hồi của bạn
                                                </span>
                                                <div className="flex items-center gap-1">
                                                    <button onClick={() => { setReplyingId(review.reviewId); setReplyText(review.reply); }}
                                                        className="w-5 h-5 rounded border border-sky flex items-center justify-center text-navy hover:bg-beige">
                                                        <Pencil size={9} />
                                                    </button>
                                                    <button onClick={() => handleDeleteReply(review.reviewId)}
                                                        className="w-5 h-5 rounded border border-red-100 text-red-400 flex items-center justify-center hover:bg-red-50">
                                                        <Trash2 size={9} />
                                                    </button>
                                                </div>
                                            </div>
                                            <p className="text-[11px] text-slate-600 leading-relaxed font-normal">{review.reply}</p>
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* ẢNH PHẢI */}
                            <div className="col-span-12 md:col-span-5">
                                {review.images.length === 0 ? (
                                    <div className="h-24 rounded-lg border border-dashed border-sky/50 bg-slate-50 flex items-center justify-center">
                                        <span className="text-[10px] text-slate-300 font-semibold">Không có hình ảnh</span>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-5 gap-1.5">
                                        {review.images.map((src, idx) => (
                                            <div
                                                key={idx}
                                                onClick={() => setLightboxImg(src)}
                                                className="h-24 rounded-lg overflow-hidden border border-sky/40 cursor-pointer hover:opacity-90 transition bg-slate-50"
                                            >
                                                <img
                                                    src={resolveReviewImageUrl(src)}
                                                    alt=""
                                                    className="w-full h-full object-cover"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* BADGE TRẠNG THÁI */}
                                <div className="mt-2 flex justify-end">
                                    {review.reply ? (
                                        <span className="text-[10px] font-bold text-teal bg-teal/10 px-2 py-0.5 rounded-full flex items-center gap-0.5">
                                            <CheckCircle2 size={10} /> Đã trả lời
                                        </span>
                                    ) : (
                                        <span className="text-[10px] font-bold text-amber-500 bg-amber-50 px-2 py-0.5 rounded-full">
                                            Chưa trả lời
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* LIGHTBOX */}
            {lightboxImg && (
                <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4"
                    onClick={() => setLightboxImg(null)}>
                    <div className="relative max-w-2xl w-full" onClick={e => e.stopPropagation()}>
                        <img
                            src={resolveReviewImageUrl(lightboxImg)}
                            alt=""
                            className="w-full max-h-[80vh] object-contain rounded-xl shadow-2xl"
                        />
                        <button onClick={() => setLightboxImg(null)}
                            className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80">
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── 1. VIEW: CẤU HÌNH LOẠI DỊCH VỤ ─────────────────────────────────────────
function CategoryView({ providerProfile, onBack, services }) {
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({ name: "", description: "" });

    useEffect(() => {
        if (providerProfile?.profileId) loadCategories();
    }, [providerProfile]);

    const loadCategories = async () => {
        try {
            setLoading(true);
            const data = await getCategoriesByProvider(providerProfile.profileId);
            setCategories(data);
        } catch (err) {
            console.error("Lỗi tải danh mục:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleResetToAdd = () => {
        setForm({ name: "", description: "" });
        setIsEditing(false);
        setEditingId(null);
    };

    const handleEditClick = (cat) => {
        setForm({ name: cat.name, description: cat.description || "" });
        setIsEditing(true);
        setEditingId(cat.categoryId);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!form.name.trim()) return;
        try {
            setSaving(true);
            if (isEditing) {
                const updated = await updateProviderServiceCategory(editingId, {
                    name: form.name, description: form.description,
                });
                setCategories(prev => prev.map(c => c.categoryId === editingId ? updated : c));
            } else {
                const newCat = await createProviderServiceCategory({
                    name: form.name,
                    description: form.description,
                    providerId: providerProfile.profileId,
                    parentId: providerProfile.serviceCategoryId,
                });
                setCategories(prev => [...prev, newCat]);
            }
            handleResetToAdd();
        } catch (err) {
            console.error("Lỗi lưu danh mục:", err);
            alert("Có lỗi xảy ra khi lưu.");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (cat) => {
        if (!window.confirm(`Xóa loại dịch vụ "${cat.name}"?`)) return;
        try {
            await deleteProviderServiceCategory(cat.categoryId);
            setCategories(prev => prev.filter(c => c.categoryId !== cat.categoryId));
            if (editingId === cat.categoryId) handleResetToAdd();
        } catch (err) {
            console.error("Lỗi xóa:", err);
            alert("Có lỗi xảy ra khi xóa.");
        }
    };

    return (
        <div className="space-y-3.5 mx-auto w-full max-w-[1440px] px-4 pb-5 pt-3 xl:px-5 select-none animate-in fade-in duration-300">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-sky/40 pb-3">
                <div>
                    <h1 className="text-[18px] font-bold text-navy leading-tight">Cấu hình loại dịch vụ</h1>
                    <p className="text-[11px] text-teal font-bold mt-0.5">
                        Hình thức kinh doanh:&nbsp;
                        <span className="text-navy">{providerProfile?.serviceCategoryName || "Đang tải..."}</span>
                    </p>
                </div>
                <button onClick={onBack}
                    className="flex items-center h-8 gap-1.5 px-3 rounded-lg border border-sky bg-white text-navy text-[11px] font-semibold hover:bg-beige transition">
                    <ArrowLeft size={14} />
                </button>
            </div>
            <div className="grid grid-cols-12 gap-3.5 items-start">
                <div className="col-span-12 lg:col-span-4 bg-white border-2 border-navy/20 rounded-[14px] p-4 shadow-sm space-y-3">
                    <div className="flex items-center justify-between border-b border-sky/40 pb-2">
                        <h3 className="text-[11px] font-extrabold text-navy flex items-center gap-2 uppercase">
                            {isEditing ? "Cập nhật loại dịch vụ" : "Tạo loại dịch vụ mới"}
                        </h3>
                        {isEditing && (
                            <button type="button" onClick={handleResetToAdd}
                                className="text-[11px] font-bold text-red-500 hover:underline">Hủy</button>
                        )}
                    </div>
                    {providerProfile?.serviceCategoryName && (
                        <div className="bg-beige/60 border border-sky/40 rounded-lg px-3 py-2 text-[11px]">
                            <span className="font-bold text-navy">Thuộc hình thức: </span>
                            <span className="text-teal font-semibold">{providerProfile.serviceCategoryName}</span>
                        </div>
                    )}
                    <form onSubmit={handleSave} className="space-y-3">
                        <div>
                            <label className="text-[11px] font-bold text-navy block mb-1">
                                Tên loại dịch vụ <span className="text-red-500">*</span>
                            </label>
                            <input type="text" placeholder="Nhập tên loại dịch vụ..."
                                value={form.name}
                                onChange={(e) => setForm({ ...form, name: e.target.value })}
                                className="w-full h-9 px-2.5 rounded-lg border border-sky bg-white text-[11px] font-medium outline-none focus:border-navy"
                                required />
                        </div>
                        <div>
                            <label className="text-[11px] font-bold text-navy block mb-1">Mô tả chi tiết</label>
                            <AutoResizeTextarea rows={3} placeholder="Nhập nội dung mô tả..."
                                value={form.description}
                                onChange={(e) => setForm({ ...form, description: e.target.value })} />
                        </div>
                        <div className="flex justify-end gap-2 pt-2 border-t border-sky/20">
                            <button type="button" onClick={handleResetToAdd}
                                className="px-3 h-8 rounded-lg border border-sky text-teal text-[11px] font-semibold hover:bg-beige">
                                Làm mới
                            </button>
                            <button type="submit" disabled={saving}
                                className="px-8 h-8 rounded-lg bg-navy text-white text-[11px] font-semibold hover:bg-teal transition disabled:opacity-60">
                                {saving ? "Đang lưu..." : "Lưu"}
                            </button>
                        </div>
                    </form>
                </div>
                <div className="col-span-12 lg:col-span-8 bg-white border border-sky/70 rounded-[14px] overflow-hidden shadow-sm">
                    {loading ? (
                        <div className="py-12 text-center text-[11px] text-slate-400 font-semibold">Đang tải danh mục...</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left table-fixed">
                                <thead>
                                    <tr className="bg-beige border-b border-sky text-[13px] font-bold text-navy">
                                        <th className="py-3 px-4 w-1/3">Tên loại dịch vụ</th>
                                        <th className="py-3 px-4">Mô tả chi tiết</th>
                                        <th className="py-3 px-4 w-20 text-center">Số DV</th>
                                        <th className="py-3 px-4 w-24 text-center">Thao tác</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-sky/40 text-[11px] font-medium text-navy">
                                    {categories.length === 0 ? (
                                        <tr>
                                            <td colSpan="4" className="py-8 text-center text-slate-400 font-semibold">
                                                Chưa có loại dịch vụ nào. Hãy tạo mới!
                                            </td>
                                        </tr>
                                    ) : categories.map((cat) => {
                                        const count = services.filter(
                                            s => String(s.categoryId) === String(cat.categoryId)
                                        ).length;
                                        return (
                                            <tr key={cat.categoryId} className="hover:bg-beige/40 transition align-top">
                                                <td className="py-3 px-4 font-bold break-words pr-2 text-navy">{cat.name}</td>
                                                <td className="py-3 px-4 text-slate-500 font-normal whitespace-pre-wrap break-words leading-relaxed">
                                                    {cat.description || "---"}
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    <span className="bg-sky text-navy px-2 py-0.5 rounded-full text-[10px] font-bold inline-block">{count}</span>
                                                </td>
                                                <td className="py-3 px-4 text-center">
                                                    <div className="flex items-center justify-center gap-1.5">
                                                        <button onClick={() => handleEditClick(cat)}
                                                            className="w-7 h-7 rounded-md border border-sky text-navy flex items-center justify-center hover:bg-beige">
                                                            <Pencil size={12} />
                                                        </button>
                                                        <button onClick={() => handleDelete(cat)}
                                                            className="w-7 h-7 rounded-md border border-red-100 text-red-500 flex items-center justify-center hover:bg-red-50">
                                                            <Trash2 size={12} />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function DiscountView({
    service,
    onBack,
}) {
    const [packages, setPackages] =
        useState([]);

    const [discounts, setDiscounts] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [saving, setSaving] =
        useState(false);

    const [formMode, setFormMode] =
        useState(null);

    const [form, setForm] =
        useState(emptyDiscount);

    useEffect(() => {
        if (service?.serviceId) {
            loadData();
        }
    }, [service?.serviceId]);

    const loadData = async () => {
        try {
            setLoading(true);

            const [
                packageData,
                discountData,
            ] = await Promise.all([
                getPackagesByService(
                    service.serviceId
                ),
                getServiceDiscounts(
                    service.serviceId
                ),
            ]);

            setPackages(
                Array.isArray(packageData)
                    ? packageData
                    : []
            );

            setDiscounts(
                Array.isArray(discountData)
                    ? discountData
                    : []
            );
        } catch (error) {
            console.error(
                "Lỗi tải dữ liệu giảm giá:",
                error
            );

            setPackages([]);
            setDiscounts([]);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setFormMode(null);
        setForm(emptyDiscount);
    };

    const openAddForm = () => {
        setForm({
            ...emptyDiscount,
            scope: "SERVICE",
        });

        setFormMode("add");
    };

    const openEditForm = (
        discount
    ) => {
        setForm({
            packageDiscountId:
                discount.packageDiscountId,

            scope:
                discount.scope ||
                "SERVICE",

            packageId:
                discount.packageId ??
                "",

            discountType:
                discount.discountType ||
                "PERCENT",

            value:
                discount.value ??
                "",

            startAt:
                discount.startAt
                    ? discount.startAt.slice(
                        0,
                        16
                    )
                    : "",

            endAt:
                discount.endAt
                    ? discount.endAt.slice(
                        0,
                        16
                    )
                    : "",

            isActive:
                discount.isActive !== false,
        });

        setFormMode("edit");
    };

    const validateForm = () => {
        if (
            form.scope === "PACKAGE" &&
            !form.packageId
        ) {
            alert(
                "Vui lòng chọn gói dịch vụ."
            );

            return false;
        }

        if (
            !form.value ||
            Number(form.value) <= 0
        ) {
            alert(
                "Giá trị giảm phải lớn hơn 0."
            );

            return false;
        }

        if (
            form.discountType === "PERCENT" &&
            Number(form.value) > 100
        ) {
            alert(
                "Phần trăm giảm không được vượt quá 100%."
            );

            return false;
        }

        if (
            !form.startAt ||
            !form.endAt
        ) {
            alert(
                "Vui lòng chọn thời gian bắt đầu và kết thúc."
            );

            return false;
        }

        if (
            parseApiTimestamp(form.endAt, BOOKING_SCHEDULE_OFFSET) <=
            parseApiTimestamp(form.startAt, BOOKING_SCHEDULE_OFFSET)
        ) {
            alert(
                "Thời gian kết thúc phải sau thời gian bắt đầu."
            );

            return false;
        }

        return true;
    };

    const handleSave = async (
        event
    ) => {
        event.preventDefault();

        if (!validateForm()) {
            return;
        }

        try {
            setSaving(true);

            const payload = {
                packageId:
                    form.scope === "PACKAGE"
                        ? Number(
                            form.packageId
                        )
                        : null,

                serviceId:
                    form.scope === "SERVICE"
                        ? Number(
                            service.serviceId
                        )
                        : null,

                scope:
                    form.scope,

                discountType:
                    form.discountType,

                value:
                    Number(form.value),

                /*
                 * Backend dùng LocalDateTime.
                 * Không dùng toISOString() vì sẽ đổi múi giờ.
                 */
                startAt:
                    `${form.startAt}:00`,

                endAt:
                    `${form.endAt}:00`,

                isActive:
                    form.isActive,
            };

            if (formMode === "edit") {
                await updatePackageDiscount(
                    form.packageDiscountId,
                    payload
                );
            } else {
                await createPackageDiscount(
                    payload
                );
            }

            await loadData();
            resetForm();
        } catch (error) {
            console.error(
                "Lỗi lưu giảm giá:",
                error
            );

            alert(
                error.response?.data?.message ||
                "Không thể lưu giảm giá."
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (
        packageDiscountId
    ) => {
        if (
            !window.confirm(
                "Xóa chương trình giảm giá này?"
            )
        ) {
            return;
        }

        try {
            await deletePackageDiscount(
                packageDiscountId
            );

            setDiscounts((previous) =>
                previous.filter(
                    (item) =>
                        item.packageDiscountId !==
                        packageDiscountId
                )
            );

            if (
                form.packageDiscountId ===
                packageDiscountId
            ) {
                resetForm();
            }
        } catch (error) {
            console.error(
                "Lỗi xóa giảm giá:",
                error
            );

            alert(
                error.response?.data?.message ||
                "Không thể xóa giảm giá."
            );
        }
    };

    const handleToggleStatus = async (
        discount
    ) => {
        try {
            const updated =
                await updatePackageDiscountStatus(
                    discount.packageDiscountId,
                    !discount.isActive
                );

            setDiscounts((previous) =>
                previous.map((item) =>
                    item.packageDiscountId ===
                        updated.packageDiscountId
                        ? updated
                        : item
                )
            );
        } catch (error) {
            console.error(
                "Lỗi cập nhật trạng thái:",
                error
            );

            alert(
                error.response?.data?.message ||
                "Không thể cập nhật trạng thái."
            );
        }
    };

    const formatMoney = (
        value
    ) =>
        Number(value || 0)
            .toLocaleString("vi-VN");

    const formatDateTime = (
        value
    ) => {
        if (!value) {
            return "---";
        }

        return formatApiDateTime(value, BOOKING_SCHEDULE_OFFSET);
    };

    const getPackageName = (
        packageId
    ) =>
        packages.find(
            (pkg) =>
                Number(pkg.packageId) ===
                Number(packageId)
        )?.name ||
        `Gói #${packageId}`;

    return (
        <div className="space-y-3.5 mx-auto w-full max-w-[1440px] px-4 pb-5 pt-3 xl:px-5 select-none animate-in fade-in duration-300">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-sky/40 pb-3">
                <div>
                    <h1 className="text-[18px] font-bold text-navy leading-tight flex items-center gap-2">
                        <BadgePercent
                            size={20}
                            className="text-red-500"
                        />

                        Quản lý giảm giá
                    </h1>

                    <p className="text-[11px] text-teal font-bold mt-0.5">
                        {service?.name ||
                            "Dịch vụ"}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {!formMode && (
                        <button
                            type="button"
                            onClick={openAddForm}
                            className="flex items-center h-8 gap-1.5 px-3 rounded-lg bg-navy text-white text-[11px] font-bold hover:bg-teal transition shadow-sm"
                        >
                            <Plus size={14} />
                            Tạo giảm giá
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={onBack}
                        className="flex items-center h-8 gap-1.5 px-3 rounded-lg border border-sky bg-white text-navy text-[11px] font-semibold hover:bg-beige transition shadow-sm"
                    >
                        <ArrowLeft size={14} />
                        Trở lại
                    </button>
                </div>
            </div>

            {/* Form riêng */}
            {formMode && (
                <section className="bg-white border border-sky/60 rounded-[14px] p-4 shadow-sm animate-in slide-in-from-bottom duration-200">
                    <div className="flex items-center justify-between border-b border-sky/30 pb-3 mb-4">
                        <div>
                            <h2 className="text-[13px] font-bold text-navy">
                                {formMode === "add"
                                    ? "Tạo chương trình giảm giá"
                                    : "Chỉnh sửa chương trình giảm giá"}
                            </h2>

                            <p className="text-[11px] text-slate-500 mt-1">
                                Thiết lập phạm vi, mức giảm và thời gian áp dụng.
                            </p>
                        </div>

                        <button
                            type="button"
                            onClick={resetForm}
                            className="w-7 h-7 rounded-lg bg-beige text-navy flex items-center justify-center hover:bg-sky/50"
                        >
                            <X size={14} />
                        </button>
                    </div>

                    <form
                        onSubmit={handleSave}
                        className="grid grid-cols-12 gap-3.5"
                    >
                        {/* Phạm vi */}
                        <div className="col-span-12">
                            <label className="text-[11px] font-bold text-navy block mb-1.5">
                                Phạm vi áp dụng
                            </label>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setForm({
                                            ...form,
                                            scope:
                                                "SERVICE",
                                            packageId: "",
                                        })
                                    }
                                    className={`rounded-lg border p-3 text-left transition ${form.scope ===
                                        "SERVICE"
                                        ? "border-teal bg-teal/10"
                                        : "border-sky bg-white hover:bg-beige"
                                        }`}
                                >
                                    <p className="text-[11px] font-bold text-navy">
                                        Toàn bộ dịch vụ
                                    </p>

                                    <p className="text-[10px] text-slate-500 mt-0.5">
                                        Áp dụng cho tất cả gói thuộc dịch vụ này.
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setForm({
                                            ...form,
                                            scope:
                                                "PACKAGE",
                                        })
                                    }
                                    className={`rounded-lg border p-3 text-left transition ${form.scope ===
                                        "PACKAGE"
                                        ? "border-navy bg-navy/5"
                                        : "border-sky bg-white hover:bg-beige"
                                        }`}
                                >
                                    <p className="text-[11px] font-bold text-navy">
                                        Một gói dịch vụ
                                    </p>

                                    <p className="text-[10px] text-slate-500 mt-0.5">
                                        Chỉ áp dụng cho gói được lựa chọn.
                                    </p>
                                </button>
                            </div>
                        </div>

                        {/* Chọn package */}
                        {form.scope ===
                            "PACKAGE" && (
                                <div className="col-span-12 md:col-span-6">
                                    <label className="text-[11px] font-bold text-navy block mb-1">
                                        Gói dịch vụ
                                        <span className="text-red-500">
                                            {" "}*
                                        </span>
                                    </label>

                                    <select
                                        value={
                                            form.packageId
                                        }
                                        onChange={(event) =>
                                            setForm({
                                                ...form,
                                                packageId:
                                                    event.target
                                                        .value,
                                            })
                                        }
                                        className="w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-semibold text-navy outline-none focus:border-navy"
                                        required
                                    >
                                        <option value="">
                                            -- Chọn gói dịch vụ --
                                        </option>

                                        {packages.map(
                                            (pkg) => (
                                                <option
                                                    key={
                                                        pkg.packageId
                                                    }
                                                    value={
                                                        pkg.packageId
                                                    }
                                                >
                                                    {pkg.name} -{" "}
                                                    {formatMoney(
                                                        pkg.basePrice
                                                    )}
                                                    đ
                                                </option>
                                            )
                                        )}
                                    </select>
                                </div>
                            )}

                        {/* Loại giảm */}
                        <div className="col-span-12 md:col-span-6">
                            <label className="text-[11px] font-bold text-navy block mb-1">
                                Loại giảm giá
                            </label>

                            <select
                                value={
                                    form.discountType
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        discountType:
                                            event.target
                                                .value,
                                    })
                                }
                                className="w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-semibold text-navy outline-none focus:border-navy"
                            >
                                <option value="PERCENT">
                                    Giảm theo phần trăm
                                </option>

                                <option value="FIXED">
                                    Giảm số tiền trực tiếp
                                </option>
                            </select>
                        </div>

                        {/* Giá trị */}
                        <div className="col-span-12 md:col-span-6">
                            <label className="text-[11px] font-bold text-navy block mb-1">
                                Giá trị giảm
                                <span className="text-red-500">
                                    {" "}*
                                </span>
                            </label>

                            <div className="relative">
                                <input
                                    type="number"
                                    min="0.01"
                                    max={
                                        form.discountType ===
                                            "PERCENT"
                                            ? 100
                                            : undefined
                                    }
                                    step="0.01"
                                    value={form.value}
                                    onChange={(event) =>
                                        setForm({
                                            ...form,
                                            value:
                                                event.target
                                                    .value,
                                        })
                                    }
                                    placeholder={
                                        form.discountType ===
                                            "PERCENT"
                                            ? "Ví dụ: 20"
                                            : "Ví dụ: 50000"
                                    }
                                    className="w-full h-9 px-3 pr-12 rounded-lg border border-sky bg-white text-[11px] font-medium outline-none focus:border-navy"
                                    required
                                />

                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold text-teal">
                                    {form.discountType ===
                                        "PERCENT"
                                        ? "%"
                                        : "đ"}
                                </span>
                            </div>
                        </div>

                        {/* Bắt đầu */}
                        <div className="col-span-12 md:col-span-6">
                            <label className="text-[11px] font-bold text-navy block mb-1">
                                Thời gian bắt đầu
                                <span className="text-red-500">
                                    {" "}*
                                </span>
                            </label>

                            <input
                                type="datetime-local"
                                value={form.startAt}
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        startAt:
                                            event.target
                                                .value,
                                    })
                                }
                                className="w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-medium outline-none focus:border-navy"
                                required
                            />
                        </div>

                        {/* Kết thúc */}
                        <div className="col-span-12 md:col-span-6">
                            <label className="text-[11px] font-bold text-navy block mb-1">
                                Thời gian kết thúc
                                <span className="text-red-500">
                                    {" "}*
                                </span>
                            </label>

                            <input
                                type="datetime-local"
                                value={form.endAt}
                                min={
                                    form.startAt ||
                                    undefined
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        endAt:
                                            event.target
                                                .value,
                                    })
                                }
                                className="w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-medium outline-none focus:border-navy"
                                required
                            />
                        </div>

                        {/* Trạng thái */}
                        <div className="col-span-12 md:col-span-6">
                            <label className="text-[11px] font-bold text-navy block mb-1">
                                Trạng thái
                            </label>

                            <select
                                value={
                                    form.isActive
                                        ? "true"
                                        : "false"
                                }
                                onChange={(event) =>
                                    setForm({
                                        ...form,
                                        isActive:
                                            event.target
                                                .value ===
                                            "true",
                                    })
                                }
                                className="w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-semibold text-navy outline-none focus:border-navy"
                            >
                                <option value="true">
                                    Đang hoạt động
                                </option>

                                <option value="false">
                                    Tạm dừng
                                </option>
                            </select>
                        </div>

                        <div className="col-span-12 flex justify-end gap-2 pt-3 border-t border-sky/20">
                            <button
                                type="button"
                                onClick={resetForm}
                                className="px-4 h-9 rounded-lg border border-sky text-teal text-[11px] font-semibold hover:bg-beige"
                            >
                                Hủy bỏ
                            </button>

                            <button
                                type="submit"
                                disabled={saving}
                                className="px-8 h-9 rounded-lg bg-navy text-white text-[11px] font-bold hover:bg-teal disabled:opacity-60"
                            >
                                {saving
                                    ? "Đang lưu..."
                                    : formMode ===
                                        "add"
                                        ? "Tạo giảm giá"
                                        : "Lưu thay đổi"}
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* Danh sách */}
            {!formMode && (
                <section className="bg-white border border-sky/60 rounded-[14px] shadow-sm overflow-hidden">
                    <div className="px-4 py-3 border-b border-sky/40 bg-beige/30">
                        <h2 className="text-[13px] font-bold text-navy">
                            Danh sách chương trình giảm giá
                        </h2>
                    </div>

                    {loading ? (
                        <div className="py-12 text-center text-[11px] text-slate-400 font-semibold">
                            Đang tải chương trình giảm giá...
                        </div>
                    ) : discounts.length ===
                        0 ? (
                        <div className="py-12 text-center">
                            <BadgePercent
                                size={34}
                                className="mx-auto text-slate-200 mb-2"
                            />

                            <p className="text-[11px] text-slate-400 font-semibold">
                                Dịch vụ chưa có chương trình giảm giá.
                            </p>

                            <button
                                type="button"
                                onClick={openAddForm}
                                className="mt-3 px-4 py-2 rounded-lg bg-navy text-white text-[11px] font-bold hover:bg-teal"
                            >
                                Tạo giảm giá đầu tiên
                            </button>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="bg-beige border-b border-sky text-[11px] font-bold text-navy">
                                        <th className="px-4 py-3">
                                            Phạm vi
                                        </th>

                                        <th className="px-4 py-3">
                                            Mức giảm
                                        </th>

                                        <th className="px-4 py-3">
                                            Thời gian
                                        </th>

                                        <th className="px-4 py-3 text-center">
                                            Trạng thái
                                        </th>

                                        <th className="px-4 py-3 text-center">
                                            Thao tác
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-sky/30">
                                    {discounts.map(
                                        (discount) => (
                                            <tr
                                                key={
                                                    discount.packageDiscountId
                                                }
                                                className="text-[11px] hover:bg-beige/30"
                                            >
                                                <td className="px-4 py-3">
                                                    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${discount.scope ===
                                                        "SERVICE"
                                                        ? "bg-teal/10 text-teal"
                                                        : "bg-navy/10 text-navy"
                                                        }`}>
                                                        {discount.scope ===
                                                            "SERVICE"
                                                            ? "Toàn dịch vụ"
                                                            : getPackageName(
                                                                discount.packageId
                                                            )}
                                                    </span>
                                                </td>

                                                <td className="px-4 py-3 font-bold text-red-500">
                                                    {discount.discountType ===
                                                        "PERCENT"
                                                        ? `${discount.value}%`
                                                        : `${formatMoney(
                                                            discount.value
                                                        )}đ`}
                                                </td>

                                                <td className="px-4 py-3 text-[11px] text-slate-500">
                                                    <div>
                                                        Từ:{" "}
                                                        {formatDateTime(
                                                            discount.startAt
                                                        )}
                                                    </div>

                                                    <div>
                                                        Đến:{" "}
                                                        {formatDateTime(
                                                            discount.endAt
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleToggleStatus(
                                                                discount
                                                            )
                                                        }
                                                        className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${discount.isActive
                                                            ? "bg-emerald-50 text-emerald-600"
                                                            : "bg-red-50 text-red-500"
                                                            }`}
                                                    >
                                                        {discount.isActive
                                                            ? "Hoạt động"
                                                            : "Tạm dừng"}
                                                    </button>
                                                </td>

                                                <td className="px-4 py-3">
                                                    <div className="flex justify-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                openEditForm(
                                                                    discount
                                                                )
                                                            }
                                                            className="w-7 h-7 rounded-md border border-sky text-navy flex items-center justify-center hover:bg-beige"
                                                            title="Chỉnh sửa"
                                                        >
                                                            <Pencil
                                                                size={12}
                                                            />
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleDelete(
                                                                    discount.packageDiscountId
                                                                )
                                                            }
                                                            className="w-7 h-7 rounded-md border border-red-100 text-red-500 flex items-center justify-center hover:bg-red-50"
                                                            title="Xóa"
                                                        >
                                                            <Trash2
                                                                size={12}
                                                            />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        )
                                    )}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>
            )}
        </div>
    );
}

function PackagePrice({ pkg }) {
    const basePrice = Number(pkg.originalPrice ?? pkg.basePrice ?? 0);
    const finalPrice = Number(pkg.discountedPrice ?? basePrice);

    // Backend chỉ trả hasDiscount = true khi giảm giá đang bật
    // VÀ đang trong khoảng thời gian áp dụng.
    const showDiscount = pkg.hasDiscount === true && finalPrice < basePrice;

    if (!showDiscount) {
        return (
            <span className="whitespace-nowrap text-[12px] font-bold text-navy">
                {formatVnd(basePrice)}
            </span>
        );
    }

    const endText = pkg.discountEndAt
        ? `Giảm đến ${formatLocalDateTime(pkg.discountEndAt)}`
        : "Đang giảm giá";

    return (
        <div
            title={endText}
            className="flex shrink-0 flex-col items-end gap-0.5 whitespace-nowrap"
        >
            <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-0.5 rounded bg-red-50 px-1.5 py-px text-[9px] font-bold text-red-500">
                    <BadgePercent size={9} />
                    {formatDiscountBadge(pkg.discountType, pkg.discountValue)}
                </span>

                <span className="text-[10px] text-slate-400 line-through">
                    {formatVnd(basePrice)}
                </span>
            </div>

            <span className="text-[13px] font-bold text-red-500">
                {formatVnd(finalPrice)}
            </span>
        </div>
    );
}

// ─── 2. VIEW: QUẢN LÝ DỊCH VỤ ────────────────────────────────────────────────
function MainServiceView({
    categories,
    services,
    setServices,
    providerProfile,
    onGoToCategory,
    onGoToReview,
    onGoToDiscount,
}) {
    const [selectedCategoryId, setSelectedCategoryId] = useState("all");
    const [selectedServiceId, setSelectedServiceId] = useState(null);
    const [activeImage, setActiveImage] = useState("");

    const [thumbnail, setThumbnail] = useState({ file: null, preview: "" });
    const [detailImages, setDetailImages] = useState([]);
    const [deletedImageIds, setDeletedImageIds] = useState([]);

    const [serviceFormMode, setServiceFormMode] = useState(null);
    const [currentService, setCurrentService] = useState(emptyService);
    const [savingService, setSavingService] = useState(false);

    const [packages, setPackages] = useState([]);
    const [packagesLoading, setPackagesLoading] = useState(false);
    const [packageFormMode, setPackageFormMode] = useState(null);
    const [currentPackage, setCurrentPackage] = useState(emptyPackage);
    const [savingPackage, setSavingPackage] = useState(false);
    const filteredServices = selectedCategoryId === "all"
        ? services
        : services.filter(s => String(s.categoryId) === String(selectedCategoryId));

    const activeServiceObj = services.find(s => String(s.serviceId) === String(selectedServiceId));

    useEffect(() => {
        setActiveImage(activeServiceObj?.imageUrl ? resolveUrl(activeServiceObj.imageUrl) : "");
    }, [activeServiceObj]);

    useEffect(() => {
        if (!selectedServiceId) {
            setPackages([]);
            return;
        }
        const load = async () => {
            try {
                setPackagesLoading(true);
                const data = await getPackagesByService(selectedServiceId);
                setPackages(data);
            } catch (err) {
                console.error("Lỗi tải gói:", err);
            } finally {
                setPackagesLoading(false);
            }
        };
        load();
    }, [selectedServiceId]);


    const resetImageState = () => {
        setThumbnail({ file: null, preview: "" });
        setDetailImages([]);
        setDeletedImageIds([]);
    };

    const handleThumbnailSelect = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setThumbnail({ file, preview: URL.createObjectURL(file) });
        e.target.value = "";
    };

    const handleThumbnailRemove = () => setThumbnail({ file: null, preview: "" });

    const handleDetailSelect = (e) => {
        const files = Array.from(e.target.files || []);
        const newItems = files.map(file => ({
            id: `new-${Date.now()}-${Math.random()}`,
            src: URL.createObjectURL(file),
            file,
        }));
        setDetailImages(prev => [...prev, ...newItems]);
        e.target.value = "";
    };

    const handleDetailRemove = (id) => {
        if (id.startsWith("existing-")) {
            const imageId = Number(id.replace("existing-", ""));
            setDeletedImageIds(prev => [...prev, imageId]);
        }
        setDetailImages(prev => prev.filter(img => img.id !== id));
    };

    const openAddServiceForm = () => {
        resetImageState();
        setCurrentService({
            ...emptyService,
            categoryId: selectedCategoryId !== "all" ? selectedCategoryId : categories[0]?.categoryId || "",
        });
        setServiceFormMode("add");
    };

    const openEditServiceForm = (ser, e) => {
        if (e) e.stopPropagation();
        resetImageState();
        setCurrentService({ ...ser });
        if (ser.imageUrl) setThumbnail({ file: null, preview: resolveUrl(ser.imageUrl) });
        if (ser.images?.length) {
            setDetailImages(ser.images.map(img => ({
                id: `existing-${img.imageId}`,
                src: resolveUrl(img.imageUrl),
            })));
        }
        setServiceFormMode("edit");
    };

    const handleSaveService = async (e) => {
        e.preventDefault();
        if (!currentService.name || !currentService.categoryId) return;
        try {
            setSavingService(true);
            const payload = {
                categoryId: Number(currentService.categoryId),
                name: currentService.name,
                shortDescription: currentService.shortDescription,
                description: currentService.description,
                steps: currentService.steps,
                notes: currentService.notes,
                policy: currentService.policy,
                condition: currentService.condition,
                isActive: currentService.isActive !== false,
            };

            let serviceResult = serviceFormMode === "add"
                ? await createService(payload)
                : await updateService(currentService.serviceId, payload);

            if (deletedImageIds.length > 0) {
                await Promise.all(
                    deletedImageIds.map(imageId => deleteServiceImage(serviceResult.serviceId, imageId))
                );
            }

            if (thumbnail.file) {
                const user = JSON.parse(localStorage.getItem("user"));
                await uploadServiceThumbnail(serviceResult.serviceId, thumbnail.file, user.authId);
            }

            const newDetailFiles = detailImages.filter(img => img.file).map(img => img.file);
            if (newDetailFiles.length > 0) {
                const user = JSON.parse(localStorage.getItem("user"));
                await uploadServiceImages(serviceResult.serviceId, newDetailFiles, user.authId);
            }

            const freshService = await getServiceById(serviceResult.serviceId);

            if (serviceFormMode === "add") {
                setServices(prev => [...prev, freshService]);
                setSelectedServiceId(freshService.serviceId);
            } else {
                setServices(prev =>
                    prev.map(s => String(s.serviceId) === String(freshService.serviceId) ? freshService : s)
                );
            }
            setServiceFormMode(null);
        } catch (err) {
            console.error("Lỗi lưu dịch vụ:", err);
            alert("Có lỗi xảy ra khi lưu dịch vụ.");
        } finally {
            setSavingService(false);
        }
    };

    const handleDeleteService = async (serviceId, e) => {
        if (e) e.stopPropagation();
        if (!window.confirm("Xác nhận xóa dịch vụ? Tất cả gói bên trong sẽ bị gỡ bỏ.")) return;
        try {
            await deleteService(serviceId);
            setServices(prev => prev.filter(s => String(s.serviceId) !== String(serviceId)));
            if (String(selectedServiceId) === String(serviceId)) {
                setSelectedServiceId(null);
                setPackages([]);
            }
        } catch (err) {
            console.error("Lỗi xóa dịch vụ:", err);
            alert("Có lỗi xảy ra khi xóa dịch vụ.");
        }
    };

    const resetPackageForm = () => {
        setPackageFormMode(null);
        setCurrentPackage(emptyPackage);
    };

    const openEditPackageForm = (pkg, e) => {
        if (e) e.stopPropagation();
        setCurrentPackage({
            packageId: pkg.packageId,
            name: pkg.name || "",
            description: pkg.description || "",
            basePrice: pkg.basePrice || "",
            durationMinutes: pkg.durationMinutes || "",
            unit: pkg.unit || "",
            isActive: pkg.isActive !== false,
        });
        setPackageFormMode("edit");
    };

    const handleSavePackage = async (e) => {
        e.preventDefault();
        if (!currentPackage.name || !currentPackage.basePrice) return;
        try {
            setSavingPackage(true);
            const payload = {
                serviceId: Number(selectedServiceId),
                name: currentPackage.name,
                description: currentPackage.description,
                basePrice: Number(currentPackage.basePrice),
                durationMinutes: currentPackage.durationMinutes ? Number(currentPackage.durationMinutes) : null,
                unit: currentPackage.unit,
                isActive: currentPackage.isActive !== false,
            };

            if (packageFormMode === "edit") {
                const updated = await updateServicePackage(currentPackage.packageId, payload);
                setPackages(prev => prev.map(p => p.packageId === updated.packageId ? updated : p));
            } else {
                const created = await createServicePackage(payload);
                setPackages(prev => [...prev, created]);
            }
            resetPackageForm();
        } catch (err) {
            console.error("Lỗi lưu gói:", err);
            alert("Có lỗi xảy ra khi lưu gói.");
        } finally {
            setSavingPackage(false);
        }
    };

    const handleDeletePackage = async (packageId, e) => {
        if (e) e.stopPropagation();
        if (!window.confirm("Xóa gói dịch vụ này?")) return;
        try {
            await deleteServicePackage(packageId);
            setPackages(prev => prev.filter(p => p.packageId !== packageId));
            if (currentPackage.packageId === packageId) resetPackageForm();
        } catch (err) {
            console.error("Lỗi xóa gói:", err);
            alert("Có lỗi xảy ra khi xóa gói.");
        }
    };

    return (
        <div className="space-y-3.5 mx-auto w-full max-w-[1440px] px-4 pb-5 pt-3 xl:px-5 select-none animate-in fade-in duration-300">
            {/* HEADER */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-sky/40 pb-3">
                <div>
                    <h1 className="text-[18px] font-bold text-navy leading-tight">
                        {selectedServiceId && !serviceFormMode ? "Chi tiết dịch vụ" : "Quản lý dịch vụ"}
                    </h1>
                    <p className="text-[11px] text-teal font-bold mt-0.5">
                        Hình thức kinh doanh: {providerProfile?.serviceCategoryName || "Đang tải..."}
                    </p>
                </div>
                {!serviceFormMode && (
                    <div className="flex items-center gap-2">
                        {selectedServiceId ? (
                            <button onClick={() => { setSelectedServiceId(null); resetPackageForm(); }}
                                className="flex items-center h-8 gap-1.5 px-3 rounded-lg border border-sky bg-white text-navy text-[11px] font-semibold hover:bg-beige transition shadow-sm">
                                <ArrowLeft size={14} />
                            </button>
                        ) : (
                            <>
                                <button onClick={onGoToCategory}
                                    className="flex items-center h-8 gap-1.5 px-3 rounded-lg border border-sky bg-white text-navy text-[11px] font-semibold hover:bg-beige transition shadow-sm">
                                    <FolderPlus size={14} /> Loại dịch vụ
                                </button>
                                <button onClick={openAddServiceForm}
                                    className="flex items-center h-8 gap-1.5 px-3 rounded-lg bg-navy text-white text-[11px] font-bold hover:bg-teal transition shadow-sm">
                                    <Plus size={14} /> Thêm dịch vụ
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>

            {/* FORM THÊM / CẬP NHẬT DỊCH VỤ */}
            {serviceFormMode && (
                <section className="bg-white border border-sky/60 rounded-[14px] p-4 shadow-sm space-y-4 animate-in slide-in-from-bottom duration-200">
                    <div className="flex items-center justify-between border-b border-sky/30 pb-3">
                        <div className="flex items-center text-navy">
                            <Tag size={15} className="mr-2 text-teal" />
                            <h2 className="text-[11px] font-extrabold uppercase tracking-wider">
                                {serviceFormMode === "add" ? "Tạo mới dịch vụ" : "Chỉnh sửa dịch vụ"}
                            </h2>
                        </div>
                        <button type="button" onClick={() => setServiceFormMode(null)}
                            className="p-1.5 text-[11px] text-navy bg-beige hover:bg-sky/40 rounded-lg transition">
                            <X size={13} />
                        </button>
                    </div>
                    <form onSubmit={handleSaveService} className="grid grid-cols-12 gap-3.5">
                        <div className="col-span-12 md:col-span-4 space-y-4">
                            <div>
                                <label className="text-[11px] font-bold text-navy block mb-1.5">Ảnh đại diện dịch vụ</label>
                                {thumbnail.preview ? (
                                    <div className="relative group h-36 w-full rounded-xl overflow-hidden border border-sky/60 shadow-sm">
                                        <img src={thumbnail.preview} alt="thumbnail" className="w-full h-full object-cover" />
                                        <button type="button" onClick={handleThumbnailRemove}
                                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                            <X size={11} />
                                        </button>
                                        <label className="absolute inset-0 flex items-end justify-center pb-2.5 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity">
                                            <span className="bg-black/55 text-white text-[10px] font-semibold px-2.5 py-0.5 rounded-full">Đổi ảnh</span>
                                            <input type="file" accept="image/*" hidden onChange={handleThumbnailSelect} />
                                        </label>
                                    </div>
                                ) : (
                                    <label className="h-36 rounded-xl border-2 border-dashed border-sky bg-beige/30 flex flex-col items-center justify-center gap-1.5 cursor-pointer hover:border-navy hover:bg-beige/50 transition">
                                        <UploadCloud size={26} className="text-teal" />
                                        <span className="text-[10px] font-bold text-navy">Tải ảnh đại diện lên</span>
                                        <span className="text-[9px] text-slate-400">PNG, JPG, WEBP</span>
                                        <input type="file" accept="image/*" hidden onChange={handleThumbnailSelect} />
                                    </label>
                                )}
                            </div>
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label className="text-[11px] font-bold text-navy">
                                        Ảnh mô tả chi tiết
                                        {detailImages.length > 0 && (
                                            <span className="ml-1.5 text-[10px] font-semibold text-teal bg-teal/10 px-1.5 py-0.5 rounded-full">
                                                {detailImages.length}
                                            </span>
                                        )}
                                    </label>
                                    <label className="flex items-center gap-1 px-2 py-1 rounded-lg border border-sky bg-white text-navy text-[10px] font-semibold hover:bg-beige cursor-pointer transition">
                                        <Plus size={11} /> Thêm ảnh
                                        <input type="file" multiple accept="image/*" hidden onChange={handleDetailSelect} />
                                    </label>
                                </div>
                                {detailImages.length === 0 ? (
                                    <label className="h-20 rounded-xl border-2 border-dashed border-sky/50 bg-beige/20 flex flex-col items-center justify-center gap-1 cursor-pointer hover:border-navy transition">
                                        <UploadCloud size={18} className="text-slate-300" />
                                        <span className="text-[10px] text-slate-400">Chưa có ảnh chi tiết</span>
                                        <input type="file" multiple accept="image/*" hidden onChange={handleDetailSelect} />
                                    </label>
                                ) : (
                                    <div className="grid grid-cols-3 gap-2">
                                        {detailImages.map((img) => (
                                            <div key={img.id} className="relative group aspect-square rounded-lg overflow-hidden border border-sky/60 bg-beige/10">
                                                <img src={img.src} alt="" className="w-full h-full object-cover" />
                                                <button type="button" onClick={() => handleDetailRemove(img.id)}
                                                    className="absolute top-1 right-1 w-5 h-5 rounded-full bg-red-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md z-10">
                                                    <X size={9} />
                                                </button>
                                                {img.file ? (
                                                    <span className="absolute bottom-1 left-1 bg-teal/80 text-white text-[8px] font-bold px-1 rounded">Mới</span>
                                                ) : (
                                                    <span className="absolute bottom-1 left-1 bg-navy/60 text-white text-[8px] font-bold px-1 rounded">Cũ</span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="col-span-12 md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                                <label className="text-[11px] font-bold text-navy">Loại danh mục <span className="text-red-500">*</span></label>
                                <select value={currentService.categoryId}
                                    onChange={(e) => setCurrentService({ ...currentService, categoryId: e.target.value })}
                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-semibold text-navy outline-none focus:border-navy" required>
                                    <option value="" disabled>-- Chọn danh mục --</option>
                                    {categories.map(c => <option key={c.categoryId} value={c.categoryId}>{c.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-navy">Tên dịch vụ <span className="text-red-500">*</span></label>
                                <input type="text" placeholder="Tên gọi dịch vụ..."
                                    value={currentService.name}
                                    onChange={(e) => setCurrentService({ ...currentService, name: e.target.value })}
                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-medium outline-none focus:border-navy" required />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="text-[11px] font-bold text-navy">Mô tả tóm tắt</label>
                                <input type="text" placeholder="Giới thiệu sơ lược..."
                                    value={currentService.shortDescription || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, shortDescription: e.target.value })}
                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-medium outline-none focus:border-navy" />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="text-[11px] font-bold text-navy">Mô tả chi tiết</label>
                                <AutoResizeTextarea placeholder="Nội dung mô tả..."
                                    value={currentService.description || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, description: e.target.value })} />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="text-[11px] font-bold text-navy">Quy trình thực hiện</label>
                                <AutoResizeTextarea placeholder="• Bước 1: ...&#10;• Bước 2: ..."
                                    value={currentService.steps || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, steps: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-navy">Lưu ý sau sử dụng</label>
                                <AutoResizeTextarea placeholder="• Ghi chú..."
                                    value={currentService.notes || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, notes: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-navy">Chính sách bảo hành</label>
                                <AutoResizeTextarea placeholder="• Quy định bảo hành..."
                                    value={currentService.policy || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, policy: e.target.value })} />
                            </div>
                            <div className="sm:col-span-2">
                                <label className="text-[11px] font-bold text-navy">Điều kiện áp dụng</label>
                                <AutoResizeTextarea placeholder="• Các điều khoản..."
                                    value={currentService.condition || ""}
                                    onChange={(e) => setCurrentService({ ...currentService, condition: e.target.value })} />
                            </div>
                            <div>
                                <label className="text-[11px] font-bold text-navy">Trạng thái</label>
                                <select value={currentService.isActive ? "true" : "false"}
                                    onChange={(e) => setCurrentService({ ...currentService, isActive: e.target.value === "true" })}
                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-semibold text-navy outline-none focus:border-navy">
                                    <option value="true">Đang hoạt động</option>
                                    <option value="false">Tạm dừng</option>
                                </select>
                            </div>
                        </div>

                        <div className="col-span-12 flex justify-end gap-2 pt-3 border-t border-sky/20">
                            <button type="button" onClick={() => setServiceFormMode(null)}
                                className="px-4 h-9 rounded-lg border border-sky text-teal text-[11px] font-semibold hover:bg-beige">Hủy bỏ</button>
                            <button type="submit" disabled={savingService}
                                className="px-8 h-9 rounded-lg bg-navy text-white text-[11px] font-bold hover:bg-teal disabled:opacity-60">
                                {savingService ? "Đang lưu..." : "Lưu"}
                            </button>
                        </div>
                    </form>
                </section>
            )}

            {/* DANH SÁCH / CHI TIẾT */}
            {!serviceFormMode && (
                <div>
                    {!selectedServiceId ? (
                        <div className="space-y-4">
                            {/* FILTER */}
                            <div className="flex flex-wrap items-center gap-1.5 border-b border-sky/30 pb-2">
                                <button onClick={() => setSelectedCategoryId("all")}
                                    className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${selectedCategoryId === "all" ? "bg-navy text-white shadow-sm" : "bg-white text-navy border border-sky hover:bg-beige"}`}>
                                    Tất cả ({services.length})
                                </button>
                                {categories.map((cat) => {
                                    const count = services.filter(s => String(s.categoryId) === String(cat.categoryId)).length;
                                    return (
                                        <button key={cat.categoryId} onClick={() => setSelectedCategoryId(cat.categoryId)}
                                            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${String(selectedCategoryId) === String(cat.categoryId) ? "bg-navy text-white shadow-sm" : "bg-white text-navy border border-sky hover:bg-beige"}`}>
                                            {cat.name} ({count})
                                        </button>
                                    );
                                })}
                            </div>

                            {/* GRID CARD */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
                                {filteredServices.length === 0 ? (
                                    <div className="col-span-4 py-12 text-center text-[11px] text-slate-400 font-semibold bg-slate-50 border border-dashed border-sky rounded-lg">
                                        Chưa có dịch vụ nào. Nhấn "Thêm dịch vụ mới" để bắt đầu.
                                    </div>
                                ) : filteredServices.map((ser) => (
                                    <div key={ser.serviceId} onClick={() => setSelectedServiceId(ser.serviceId)}
                                        className="bg-white border border-sky rounded-[14px] p-3 flex flex-col justify-between hover:border-navy hover:shadow-sm transition-all group cursor-pointer">
                                        <div className="space-y-2">
                                            <div className="h-32 w-full rounded overflow-hidden border border-sky/30 bg-beige/20">
                                                {ser.imageUrl ? (
                                                    <img src={resolveUrl(ser.imageUrl)} alt={ser.name}
                                                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center text-slate-300">
                                                        <UploadCloud size={28} />
                                                    </div>
                                                )}
                                            </div>
                                            <h3 className="text-[11px] font-bold text-navy line-clamp-1">{ser.name}</h3>
                                            <p className="text-[11px] text-slate-500 line-clamp-2 leading-tight font-normal">
                                                {ser.shortDescription || "Chưa cập nhật mô tả."}
                                            </p>
                                        </div>
                                        <div className="flex items-center justify-between border-t border-sky/30 pt-2 mt-3 text-[11px]">
                                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${ser.isActive ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}`}>
                                                {ser.isActive ? "Hoạt động" : "Tạm dừng"}
                                            </span>
                                            <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                                                <button
                                                    type="button"
                                                    onClick={(event) => {
                                                        event.stopPropagation();
                                                        onGoToDiscount(ser);
                                                    }}
                                                    className="w-6 h-6 rounded border border-red-200 text-red-500 flex items-center justify-center hover:bg-red-50"
                                                    title="Quản lý giảm giá"
                                                >
                                                    <BadgePercent size={11} />
                                                </button>
                                                <button onClick={(e) => { e.stopPropagation(); onGoToReview(ser); }}
                                                    className="w-6 h-6 rounded border border-amber-200 text-amber-500 flex items-center justify-center hover:bg-amber-50"
                                                    title="Xem đánh giá">
                                                    <Star size={11} />
                                                </button>
                                                <button onClick={(e) => openEditServiceForm(ser, e)}
                                                    className="w-6 h-6 rounded border border-sky flex items-center justify-center text-navy hover:bg-beige">
                                                    <Pencil size={11} />
                                                </button>
                                                <button onClick={(e) => handleDeleteService(ser.serviceId, e)}
                                                    className="w-6 h-6 rounded border border-red-100 text-red-500 flex items-center justify-center hover:bg-red-50">
                                                    <Trash2 size={11} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : activeServiceObj && (
                        <div className="space-y-3.5 animate-in fade-in duration-200">
                            {/* THÔNG TIN CHI TIẾT */}
                            <div className="bg-white border border-sky rounded-[14px] p-4 shadow-xs">
                                <div className="flex items-center justify-between border-b border-sky/30 pb-3 mb-5">
                                    <div className="flex items-center gap-2">
                                        <div className="w-1 h-3.5 bg-navy rounded-full"></div>
                                        <h2 className="text-[13px] font-bold text-navy">Thông Tin Chi Tiết Dịch Vụ</h2>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onGoToDiscount(
                                                    activeServiceObj
                                                )
                                            }
                                            className="px-2.5 py-1 text-[11px] font-semibold border border-red-200 rounded bg-red-50 text-red-500 flex items-center gap-1 hover:bg-red-100 transition"
                                        >
                                            <BadgePercent size={11} />
                                            Giảm giá
                                        </button>
                                        <button onClick={() => onGoToReview(activeServiceObj)}
                                            className="px-2.5 py-1 text-[11px] font-semibold border border-amber-200 rounded bg-amber-50 text-amber-600 flex items-center gap-1 hover:bg-amber-100 transition">
                                            <Star size={11} /> Đánh giá
                                        </button>
                                        <button onClick={(e) => openEditServiceForm(activeServiceObj, e)}
                                            className="px-2.5 py-1 text-[11px] font-semibold border border-sky rounded bg-white text-navy flex items-center gap-1 hover:bg-beige transition">
                                            <Pencil size={11} /> Chỉnh sửa
                                        </button>
                                        <button onClick={(e) => handleDeleteService(activeServiceObj.serviceId, e)}
                                            className="px-2.5 py-1 text-[11px] font-semibold border border-red-100 rounded bg-red-50 text-red-500 flex items-center gap-1 hover:bg-red-100 transition">
                                            <Trash2 size={11} /> Xóa bỏ
                                        </button>
                                    </div>
                                </div>
                                <div className="grid grid-cols-12 gap-3.5 items-start">
                                    <div className="col-span-12 md:col-span-5 space-y-2.5 sticky top-2">
                                        <div className="w-full aspect-square bg-beige/10 rounded-md border border-sky/50 overflow-hidden flex items-center justify-center">
                                            {activeImage
                                                ? <img src={activeImage} alt={activeServiceObj.name} className="w-full h-full object-cover" />
                                                : <UploadCloud size={40} className="text-slate-200" />}
                                        </div>
                                        {activeServiceObj.images?.length > 0 && (
                                            <div className="grid grid-cols-4 gap-2">
                                                {activeServiceObj.images.map((img) => {
                                                    const url = resolveUrl(img.imageUrl);
                                                    return (
                                                        <img key={img.imageId} src={url} alt=""
                                                            onClick={() => setActiveImage(url)}
                                                            className={`h-20 w-full object-cover rounded border cursor-pointer ${activeImage === url ? "border-navy" : "border-sky"}`} />
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                    <div className="col-span-12 md:col-span-7 text-[11px] text-slate-600 space-y-4">
                                        <div>
                                            <h3 className="text-[14px] font-bold text-navy leading-tight">{activeServiceObj.name}</h3>
                                            <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                                                <div>Trạng thái:&nbsp;
                                                    <span className={`font-bold px-1.5 rounded text-[10px] ${activeServiceObj.isActive ? "text-emerald-600 bg-emerald-50" : "text-red-500 bg-red-50"}`}>
                                                        {activeServiceObj.isActive ? "Đang hoạt động" : "Tạm dừng"}
                                                    </span>
                                                </div>
                                                <div className="w-px h-2.5 bg-slate-200"></div>
                                                <div>Danh mục:&nbsp;
                                                    <span className="text-slate-600 font-medium">
                                                        {categories.find(c => String(c.categoryId) === String(activeServiceObj.categoryId))?.name || "---"}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        {activeServiceObj.shortDescription && (
                                            <p className="font-normal text-slate-500 text-[11px] italic border-l-2 border-slate-300 pl-3 py-0.5 leading-relaxed">
                                                {activeServiceObj.shortDescription}
                                            </p>
                                        )}
                                        <div className="space-y-3.5 border-t border-slate-100 pt-3">
                                            {activeServiceObj.description && (
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                        <FileText size={13} className="text-slate-400" /><span>Mô tả dịch vụ</span>
                                                    </div>
                                                    <p className="whitespace-pre-line text-slate-500 pl-4">{activeServiceObj.description}</p>
                                                </div>
                                            )}
                                            {activeServiceObj.steps && (
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                        <ClipboardList size={13} className="text-slate-400" /><span>Quy trình thực hiện</span>
                                                    </div>
                                                    <div className="whitespace-pre-wrap text-slate-500 pl-4">{activeServiceObj.steps}</div>
                                                </div>
                                            )}
                                            {activeServiceObj.notes && (
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                        <Info size={13} className="text-slate-400" /><span>Hướng dẫn & Lưu ý</span>
                                                    </div>
                                                    <p className="whitespace-pre-wrap text-slate-500 pl-4">{activeServiceObj.notes}</p>
                                                </div>
                                            )}
                                            {activeServiceObj.policy && (
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                        <ShieldCheck size={13} className="text-slate-400" /><span>Chính sách bảo hành</span>
                                                    </div>
                                                    <p className="whitespace-pre-wrap text-slate-500 pl-4">{activeServiceObj.policy}</p>
                                                </div>
                                            )}
                                            {activeServiceObj.condition && (
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700 uppercase tracking-wide">
                                                        <CheckCircle2 size={13} className="text-slate-400" /><span>Điều khoản áp dụng</span>
                                                    </div>
                                                    <p className="whitespace-pre-wrap text-slate-400 italic pl-4">{activeServiceObj.condition}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* GÓI PHÂN LOẠI */}
                            <div className="border-t border-sky/30 pt-3">
                                <div className="text-[11px] font-extrabold text-navy uppercase tracking-wider mb-2.5 flex items-center gap-1">
                                    <Layers size={13} className="text-teal" /> Phân loại cấu hình gói dịch vụ
                                </div>
                                <div className="grid grid-cols-12 gap-3.5 items-start">
                                    <div className="col-span-12 lg:col-span-5 bg-white border border-sky rounded-[14px] p-4 shadow-sm space-y-3">
                                        <div className="flex items-center justify-between border-b border-sky/30 pb-2">
                                            <h3 className="text-[11px] font-bold text-navy flex items-center gap-1">
                                                <Plus size={13} className="text-teal" />
                                                {packageFormMode === "edit" ? "Cập nhật gói" : "Thêm gói mới"}
                                            </h3>
                                            {packageFormMode && (
                                                <button type="button" onClick={resetPackageForm}
                                                    className="text-[11px] font-bold text-red-500 hover:underline">Hủy</button>
                                            )}
                                        </div>
                                        <form onSubmit={handleSavePackage} className="space-y-3">
                                            <div>
                                                <label className="text-[11px] font-bold text-navy block">
                                                    Tên gói <span className="text-red-500">*</span>
                                                </label>
                                                <input type="text" placeholder="Gói cơ bản, Gói nâng cao..."
                                                    value={currentPackage.name}
                                                    onChange={(e) => setCurrentPackage({ ...currentPackage, name: e.target.value })}
                                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-medium outline-none focus:border-navy"
                                                    required />
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <label className="text-[11px] font-bold text-navy block">
                                                        Giá (đ) <span className="text-red-500">*</span>
                                                    </label>
                                                    <input type="number" min="0" placeholder="150000"
                                                        value={currentPackage.basePrice}
                                                        onChange={(e) => setCurrentPackage({ ...currentPackage, basePrice: e.target.value })}
                                                        className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-medium outline-none focus:border-navy"
                                                        required />
                                                </div>
                                                <div>
                                                    <label className="text-[11px] font-bold text-navy block">Đơn vị</label>
                                                    <input type="text" placeholder="lần, giờ, buổi, gói..."
                                                        value={currentPackage.unit}
                                                        onChange={(e) => setCurrentPackage({ ...currentPackage, unit: e.target.value })}
                                                        className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-medium outline-none focus:border-navy" />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="text-[11px] font-bold text-navy block">Thời lượng</label>
                                                <input type="number" min="0" placeholder="60"
                                                    value={currentPackage.durationMinutes}
                                                    onChange={(e) => setCurrentPackage({ ...currentPackage, durationMinutes: e.target.value })}
                                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-medium outline-none focus:border-navy" />
                                            </div>
                                            <div>
                                                <label className="text-[11px] font-bold text-navy block">Trạng thái</label>
                                                <select value={currentPackage.isActive ? "true" : "false"}
                                                    onChange={(e) => setCurrentPackage({ ...currentPackage, isActive: e.target.value === "true" })}
                                                    className="mt-1 w-full h-9 px-3 rounded-lg border border-sky bg-white text-[11px] font-semibold text-navy outline-none focus:border-navy">
                                                    <option value="true">Đang hoạt động</option>
                                                    <option value="false">Tạm dừng</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="text-[11px] font-bold text-navy block">Mô tả gói</label>
                                                <AutoResizeTextarea rows={2} placeholder="Quyền lợi, nội dung bao gồm..."
                                                    value={currentPackage.description}
                                                    onChange={(e) => setCurrentPackage({ ...currentPackage, description: e.target.value })} />
                                            </div>
                                            <div className="flex justify-end gap-2 pt-2 border-t border-sky/20">
                                                <button type="button" onClick={resetPackageForm}
                                                    className="px-3 h-8 rounded-lg border border-sky text-teal text-[11px] font-semibold hover:bg-beige">Làm mới</button>
                                                <button type="submit" disabled={savingPackage}
                                                    className="px-5 h-8 rounded-lg bg-navy text-white text-[11px] font-semibold hover:bg-teal transition shadow-sm disabled:opacity-60">
                                                    {savingPackage ? "Đang lưu..." : packageFormMode === "edit" ? "Cập nhật" : "Thêm gói"}
                                                </button>
                                            </div>
                                        </form>
                                    </div>

                                    <div className="col-span-12 lg:col-span-7 bg-white border border-sky rounded-[14px] p-4 shadow-sm">
                                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-2.5">
                                            Danh sách gói ({packages.length})
                                        </div>
                                        {packagesLoading ? (
                                            <div className="text-center py-8 text-[11px] text-slate-400">Đang tải...</div>
                                        ) : packages.length === 0 ? (
                                            <div className="text-center py-8 text-[11px] text-slate-400 bg-slate-50 border border-dashed border-sky rounded-lg">
                                                Chưa cấu hình gói nào cho dịch vụ này.
                                            </div>
                                        ) : (
                                            <div className="divide-y divide-slate-100 max-h-[440px] overflow-y-auto pr-1">
                                                {packages.map((pkg) => {
                                                    const isEditingThis = currentPackage.packageId === pkg.packageId;
                                                    return (
                                                        <div key={pkg.packageId}
                                                            className={`py-3 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${isEditingThis ? "bg-beige/40 px-2 rounded" : ""}`}>
                                                            <div className="space-y-0.5 flex-1">
                                                                <div className="flex items-center gap-2">
                                                                    <h4 className="text-[11px] font-bold text-navy">{pkg.name}</h4>
                                                                    <span className={`px-1.5 rounded text-[9px] font-bold ${pkg.isActive ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}`}>
                                                                        {pkg.isActive ? "Hoạt động" : "Tạm dừng"}
                                                                    </span>
                                                                </div>
                                                                <p className="text-[11px] text-slate-500 font-normal line-clamp-2 leading-tight">
                                                                    {pkg.description || "Không có mô tả."}
                                                                </p>
                                                                <div className="flex items-center gap-2 text-[10px] text-slate-400 font-semibold">
                                                                    {pkg.durationMinutes && <span>⏱ {pkg.durationMinutes} phút</span>}
                                                                    {pkg.unit && <span>• Đơn vị: {pkg.unit}</span>}
                                                                </div>
                                                            </div>
                                                            <div className="flex sm:flex-col items-end justify-between sm:justify-center gap-1.5 w-full sm:w-auto shrink-0 border-t sm:border-0 pt-2 sm:pt-0 border-slate-100">
                                                                <PackagePrice pkg={pkg} />
                                                                <div className="flex items-center gap-1">
                                                                    <button onClick={(e) => openEditPackageForm(pkg, e)}
                                                                        className={`w-6 h-6 rounded border flex items-center justify-center transition ${isEditingThis ? "bg-navy text-white border-navy" : "bg-white border-sky text-navy hover:bg-beige"}`}>
                                                                        <Pencil size={11} />
                                                                    </button>
                                                                    <button onClick={(e) => handleDeletePackage(pkg.packageId, e)}
                                                                        className="w-6 h-6 rounded bg-white border border-sky text-red-500 flex items-center justify-center hover:bg-red-50">
                                                                        <Trash2 size={11} />
                                                                    </button>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// ─── 3. ROOT COMPONENT ───────────────────────────────────────────────────────
export default function ServicePackages() {
    const [categories, setCategories] = useState([]);
    const [services, setServices] = useState([]);
    const [currentView, setCurrentView] = useState("services"); // "services" | "categories" | "reviews"
    const [reviewService, setReviewService] = useState(null);
    const [providerProfile, setProviderProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [
        discountService,
        setDiscountService,
    ] = useState(null);

    useEffect(() => { loadAll(); }, []);

    const loadAll = async () => {
        try {
            setLoading(true);
            const user = JSON.parse(localStorage.getItem("user"));
            const profile = await getProviderProfile(user.authId);
            setProviderProfile(profile);
            if (profile?.profileId) {
                const cats = await getCategoriesByProvider(profile.profileId);
                setCategories(cats);
                if (cats.length > 0) {
                    const { getServicesByCategoryIds } = await import("../../api/ServiceApi");
                    const svcs = await getServicesByCategoryIds(cats.map(c => c.categoryId));
                    setServices(svcs);
                }
            }
        } catch (error) {
            console.error("Load data failed:", error);
        } finally {
            setLoading(false);
        }
    };

    const handleBackFromCategory = async () => {
        if (providerProfile?.profileId) {
            try {
                const cats = await getCategoriesByProvider(providerProfile.profileId);
                setCategories(cats);
                if (cats.length > 0) {
                    const { getServicesByCategoryIds } = await import("../../api/ServiceApi");
                    const svcs = await getServicesByCategoryIds(cats.map(c => c.categoryId));
                    setServices(svcs);
                }
            } catch (err) {
                console.error("Reload failed:", err);
            }
        }
        setCurrentView("services");
    };

    const handleGoToReview = (service) => {
        setReviewService(service);
        setCurrentView("reviews");
    };

    const handleGoToDiscount = (
        service
    ) => {
        setDiscountService(service);
        setCurrentView("discounts");
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-24 text-[11px] text-slate-400 font-semibold">
                Đang tải dữ liệu...
            </div>
        );
    }

    if (currentView === "categories") {
        return (
            <CategoryView
                providerProfile={providerProfile}
                onBack={handleBackFromCategory}
                services={services}
            />
        );
    }

    if (currentView === "reviews") {
        return (
            <ReviewView
                service={reviewService}
                onBack={() => setCurrentView("services")}
            />
        );
    }

    if (currentView === "discounts") {
        return (
            <DiscountView
                service={discountService}
                onBack={() =>
                    setCurrentView(
                        "services"
                    )
                }
            />
        );
    }

    return (
        <MainServiceView
            categories={categories}
            services={services}
            setServices={setServices}
            providerProfile={providerProfile}
            onGoToCategory={() =>
                setCurrentView(
                    "categories"
                )
            }
            onGoToReview={
                handleGoToReview
            }
            onGoToDiscount={
                handleGoToDiscount
            }
        />
    );
}
