import {
    Image as ImageIcon,
    MessageSquare,
    Package,
    ShieldAlert,
    Star,
    Store
} from "lucide-react";

import { useEffect, useState } from "react";

import { API_BASE_URL } from "../../api/apiClient";
import { getStaffReviews } from "../../api/ReviewApi";
import { useAuth } from "../../context/AuthContext";

const resolveImageUrl = (path) => {
    if (!path) return "";

    if (
        path.startsWith("http://") ||
        path.startsWith("https://")
    ) {
        return path;
    }

    return `${API_BASE_URL}${path.startsWith("/") ? "" : "/"
        }${path}`;
};

export default function StaffReviews() {
    const { user } = useAuth();

    const [reviews, setReviews] =
        useState([]);

    const totalReviews =
        reviews.length;

    const formatReviewDate = (
        date
    ) => {
        if (!date) return "";

        return new Date(
            date
        ).toLocaleDateString(
            "vi-VN",
            {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
            }
        );
    };

    useEffect(() => {
        const loadStaffReviews =
            async () => {
                try {
                    const token =
                        localStorage.getItem(
                            "token"
                        );

                    const staffUserId =
                        user?.authId ||
                        localStorage.getItem(
                            "authId"
                        );

                    if (
                        !staffUserId
                    ) {
                        return;
                    }

                    const data =
                        await getStaffReviews(
                            token,
                            staffUserId
                        );

                    setReviews(
                        data || []
                    );
                } catch (
                error
                ) {
                    console.error(
                        "LOAD STAFF REVIEWS ERROR",
                        error
                    );

                    setReviews(
                        []
                    );
                }
            };

        loadStaffReviews();
    }, [user?.authId]);

    // Quản lý trạng thái bộ lọc sao và trạng thái phản hồi

    const [
        selectedStars,
        setSelectedStars,
    ] = useState("all");

    // "all", "5", "4", "3", "2", "1"

    const [
        selectedStatus,
        setSelectedStatus,
    ] = useState("all");

    // "all", "replied", "unreplied"

    // Xử lý lọc dữ liệu theo điều kiện

    const filteredReviews =
        reviews.filter(
            (review) => {
                const matchesStars =
                    selectedStars ===
                    "all" ||
                    review.rating.toString() ===
                    selectedStars;

                const matchesStatus =
                    selectedStatus ===
                    "all" ||
                    (selectedStatus ===
                        "replied" &&
                        review.reply) ||
                    (selectedStatus ===
                        "unreplied" &&
                        !review.reply);

                return (
                    matchesStars &&
                    matchesStatus
                );
            }
        );

    const averageRating =
        reviews.length === 0
            ? 0
            : (
                reviews.reduce(
                    (
                        sum,
                        review
                    ) =>
                        sum +
                        review.rating,
                    0
                ) /
                reviews.length
            ).toFixed(1);

    return (
        <div className="space-y-2 max-w-7xl mx-auto px-4 bg-[#F5EFEB]/30 rounded-2xl select-none animate-in fade-in duration-300">
            {/* TIÊU ĐỀ TRANG (COMPACT HEADER) */}

            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between pb-2 border-b border-[#CBD9E6]/40">
                <div>
                    <div className="flex items-center gap-2">
                        <h1 className="text-base font-black text-[#2F416D] uppercase tracking-tight">
                            Đánh giá phục vụ
                        </h1>
                    </div>

                    <p className="text-xs text-[#587C8D] font-bold mt-0.5">
                        Danh sách phản hồi thực tế từ khách hàng kèm hình ảnh nghiệm thu dịch vụ.
                    </p>
                </div>

                {/* Thanh trạng thái tổng điểm */}

                <div className="flex items-center gap-3 bg-white border border-[#CBD9E6]/60 rounded-xl px-3 py-1.5 shadow-sm shrink-0">
                    <div className="text-right">
                        <span className="text-[9px] font-extrabold uppercase text-[#587C8D] block">
                            Điểm trung bình
                        </span>

                        <span className="text-sm font-black text-[#2F416D]">
                            {averageRating} / 5.0
                        </span>
                    </div>

                    <div className="rounded-lg p-2 text-amber-600">
                        <Star
                            size={16}
                            fill="currentColor"
                            className="stroke-amber-600"
                        />
                    </div>
                </div>
            </div>

            {/* KHU VỰC HỢP NHẤT KHOA HỌC: QUY ĐỊNH PHÁN QUYỀN ĐẶT TRÊN & BỘ LỌC ĐA NĂNG ĐẶT DƯỚI */}

            <div className="bg-white p-4 rounded-xl border border-[#CBD9E6]/60 shadow-sm shrink-0 space-y-4">
                {/* A. THÔNG BÁO QUY ĐỊNH PHẢN HỒI (NẰM Ở TẦNG TRÊN) */}

                <div className="w-full bg-[#2F416D]/10 border border-[#CBD9E6] p-3 rounded-xl flex items-start gap-2.5 text-[11px] font-bold text-[#2F416D]">
                    <ShieldAlert
                        size={18}
                        className="text-[#2F416D] shrink-0 mt-0.5"
                    />

                    <div className="space-y-0.5">
                        <span className="text-[10px] font-black uppercase tracking-wider block text-[#2F416D]">
                            Lưu ý
                        </span>

                        <p className="text-[#587C8D] font-semibold leading-relaxed">
                            Để bảo đảm tính chuyên nghiệp và đồng bộ của, chỉ quản lý của cung cấp dịch vụ có thể trả lời chính thức tới khách hàng. Tài khoản của bạn chỉ được xem để tự cải thiện chất lượng phục vụ.
                        </p>
                    </div>
                </div>

                {/* B. CÁC BỘ LỌC CHUYÊN NGHIỆP DẠNG NÚT BẤM (NẰM Ở TẦNG DƯỚI) */}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                    {/* Bộ lọc theo số sao */}

                    <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-extrabold text-[#587C8D] uppercase flex items-center gap-1">
                            <Star
                                size={11}
                                className="text-amber-500 fill-amber-500"
                            />

                            Lọc theo số sao đánh giá
                        </label>

                        <div className="flex flex-wrap gap-1.5">
                            {[
                                {
                                    id: "all",
                                    label: "Tất cả sao",
                                },

                                {
                                    id: "5",
                                    label: "5",
                                },

                                {
                                    id: "4",
                                    label: "4",
                                },

                                {
                                    id: "3",
                                    label: "3",
                                },

                                {
                                    id: "2",
                                    label: "2",
                                },

                                {
                                    id: "1",
                                    label: "1",
                                },
                            ].map(
                                (
                                    starTab
                                ) => {
                                    const isActive =
                                        selectedStars ===
                                        starTab.id;

                                    return (
                                        <button
                                            key={
                                                starTab.id
                                            }
                                            onClick={() =>
                                                setSelectedStars(
                                                    starTab.id
                                                )
                                            }
                                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition-all duration-200 ${isActive
                                                ? "bg-[#2F416D] text-white shadow-sm scale-[1.02]"
                                                : "bg-[#F5EFEB] text-[#587C8D] hover:bg-[#CBD9E6]/40"
                                                }`}
                                        >
                                            <span>
                                                {
                                                    starTab.label
                                                }
                                            </span>

                                            {starTab.id !==
                                                "all" && (
                                                    <Star
                                                        size={
                                                            11
                                                        }
                                                        className={`transition-colors ${isActive
                                                            ? "fill-yellow-400 text-yellow-400"
                                                            : "text-[#587C8D]"
                                                            }`}
                                                    />
                                                )}
                                        </button>
                                    );
                                }
                            )}
                        </div>
                    </div>

                    {/* Bộ lọc theo trạng thái phản hồi */}

                    <div className="flex flex-col gap-2">
                        <label className="text-[10px] font-extrabold text-[#587C8D] uppercase flex items-center gap-1">
                            <MessageSquare
                                size={
                                    11
                                }
                                className="text-[#587C8D]"
                            />

                            Trạng thái phản hồi của Shop
                        </label>

                        <div className="flex flex-wrap gap-1.5">
                            {[
                                {
                                    id: "all",
                                    label: "Tất cả trạng thái",
                                },

                                {
                                    id: "replied",
                                    label: "Cửa hàng đã phản hồi",
                                },

                                {
                                    id: "unreplied",
                                    label: "Chưa có phản hồi",
                                },
                            ].map(
                                (
                                    statusTab
                                ) => (
                                    <button
                                        key={
                                            statusTab.id
                                        }
                                        onClick={() =>
                                            setSelectedStatus(
                                                statusTab.id
                                            )
                                        }
                                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-200 ${selectedStatus ===
                                            statusTab.id
                                            ? "bg-[#2F416D] text-white shadow-sm scale-[1.02]"
                                            : "bg-[#F5EFEB] text-[#587C8D] hover:bg-[#CBD9E6]/40"
                                            }`}
                                    >
                                        {
                                            statusTab.label
                                        }
                                    </button>
                                )
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* DANH SÁCH ĐÁNH GIÁ CHI TIẾT (BỐ CỤC ĐỐI XỨNG CÂN ĐỐI) */}

            <div className="grid gap-2">
                {filteredReviews.length ===
                    0 ? (
                    <div className="bg-white rounded-2xl border border-[#CBD9E6]/60 p-10 text-center text-[#587C8D]">
                        <div className="p-3 bg-[#F5EFEB] rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-3">
                            <Star
                                size={
                                    22
                                }
                                className="text-[#2F416D]"
                            />
                        </div>

                        <h3 className="font-extrabold text-xs sm:text-sm text-[#2F416D]">
                            Không tìm thấy kết quả
                        </h3>

                        <p className="text-[10px] mt-1">
                            Không có đánh giá nào thỏa mãn điều kiện lọc hiện hành.
                        </p>
                    </div>
                ) : (
                    filteredReviews.map(
                        (
                            review
                        ) => (
                            <div
                                key={
                                    review.reviewId
                                }
                                className="rounded-2xl border border-[#CBD9E6]/60 bg-white p-4.5 shadow-sm hover:shadow-md transition-shadow"
                            >
                                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                                    {/* CỘT TRÁI (LG: 7 PHẦN): THÔNG TIN KHÁCH HÀNG & NỘI DUNG ĐÁNH GIÁ */}

                                    <div className="lg:col-span-6 flex flex-col justify-between space-y-3">
                                        <div className="space-y-3">
                                            {/* 1. Người gửi & số sao */}

                                            <div className="flex items-center justify-between gap-2">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="w-9 h-9 rounded-full bg-[#2F416D] text-white flex items-center justify-center font-black text-sm shrink-0">
                                                        {(
                                                            review.customerName ||
                                                            "K"
                                                        )
                                                            .charAt(
                                                                0
                                                            )
                                                            .toUpperCase()}
                                                    </div>

                                                    <div>
                                                        <div className="flex items-center gap-1.5">
                                                            <h3 className="font-extrabold text-xs sm:text-sm text-[#2F416D]">
                                                                {
                                                                    review.customerName
                                                                }
                                                            </h3>

                                                            <span className="text-[9px] font-bold uppercase text-[#587C8D] bg-[#F5EFEB] px-1.5 py-0.5 rounded">
                                                                Mã đơn: #SO
                                                                {
                                                                    review.bookingId
                                                                }
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Số sao nhận được */}

                                                <div className="inline-flex items-center gap-1 rounded-xl px-2.5 py-0.5 text-xs font-black text-amber-600 shrink-0">
                                                    <Star
                                                        size={
                                                            11
                                                        }
                                                        fill="currentColor"
                                                        className="stroke-amber-600"
                                                    />

                                                    {
                                                        review.rating
                                                    }
                                                    .0
                                                </div>
                                            </div>

                                            {/* 2. Nội dung bình luận */}

                                            <div className="text-[12px] font-semibold text-slate-600 bg-slate-50/60 border border-slate-100 p-3 rounded-xl leading-relaxed">
                                                "
                                                {
                                                    review.comment
                                                }
                                                "
                                            </div>

                                            {/* 3. KHUNG HIỂN THỊ PHẢN HỒI CHÍNH THỨC CỦA CỬA HÀNG */}

                                            {review.reply ? (
                                                <div className="bg-[#CBD9E6]/25 border border-[#CBD9E6]/50 p-3 rounded-xl text-[11px] space-y-1 animate-in fade-in duration-200">
                                                    <div className="flex items-center justify-between gap-1 flex-wrap">
                                                        <div className="flex items-center gap-1.5 font-extrabold text-xs text-[#2F416D]">
                                                            <Store
                                                                size={
                                                                    12
                                                                }
                                                                className="text-[#587C8D]"
                                                            />

                                                            <span>
                                                                Phản hồi từ Nhà cung cấp:
                                                            </span>
                                                        </div>
                                                    </div>

                                                    <p className="text-slate-600 font-bold leading-relaxed">
                                                        {
                                                            review.reply
                                                        }
                                                    </p>
                                                </div>
                                            ) : (
                                                <div className="text-[10px] font-semibold text-slate-400 flex items-center gap-1 bg-[#F5EFEB]/20 border border-dashed border-[#CBD9E6]/40 p-2.5 rounded-lg">
                                                    <Store
                                                        size={
                                                            12
                                                        }
                                                        className="text-slate-400 shrink-0"
                                                    />

                                                    <span>
                                                        Đang chờ câu trả lời chính thức từ nhà cung cấp dịch vụ...
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Mốc thời gian đặt bên dưới cùng cột trái */}

                                        <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 pt-1.5 border-t border-slate-100/60">
                                            {formatReviewDate(
                                                review.createdAt
                                            )}
                                        </div>
                                    </div>

                                    {/* CỘT PHẢI (LG: 5 PHẦN): HÌNH ẢNH ĐỐI XỨNG (GÓI DỊCH VỤ & NGHIỆM THU THỰC TẾ) */}

                                    <div className="lg:col-span-6 flex flex-col gap-3 justify-between border-t lg:border-t-0 lg:border-l border-slate-100 pt-3 lg:pt-0 lg:pl-4">
                                        {/* A. THÔNG TIN GÓI DỊCH VỤ GỐC (Ảnh minh họa chi tiết) */}

                                        <div className="space-y-1.5">
                                            <div className="flex items-center gap-1 text-[10px] font-bold text-[#587C8D] uppercase">
                                                <Package
                                                    size={
                                                        12
                                                    }
                                                />

                                                <span>
                                                    Gói dịch vụ đã đặt:
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2.5 bg-[#F5EFEB]/50 border border-[#CBD9E6]/40 p-2 rounded-xl">
                                                <div className="w-14 h-14 rounded-lg overflow-hidden border border-[#CBD9E6] bg-slate-100 shrink-0">
                                                    <img
                                                        src={resolveImageUrl(
                                                            review.serviceImage
                                                        )}
                                                        alt="Gói dịch vụ"
                                                        className="w-full h-full object-cover"
                                                    />
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <p className="text-[11px] font-extrabold text-[#2F416D] leading-tight">
                                                        {
                                                            review.serviceName
                                                        }
                                                    </p>

                                                    <p className="text-[10px] text-[#587C8D] font-bold mt-0.5">
                                                        {
                                                            review.packageName
                                                        }
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {/* B. HÌNH ẢNH NGHIỆM THU THỰC TẾ (Nếu khách hàng đăng tải) */}

                                        <div className="space-y-1.5">
                                            <div className="flex items-center gap-1 text-[10px] font-bold text-[#587C8D] uppercase tracking-wider">
                                                <ImageIcon
                                                    size={
                                                        12
                                                    }
                                                />

                                                <span>
                                                    Ảnh nghiệm thu của khách:
                                                </span>
                                            </div>

                                            {review.reviewImages &&
                                                review
                                                    .reviewImages
                                                    .length >
                                                0 ? (
                                                <div className="grid grid-cols-5 gap-2">
                                                    {review.reviewImages.map(
                                                        (
                                                            imgUrl,
                                                            idx
                                                        ) => (
                                                            <div
                                                                key={
                                                                    idx
                                                                }
                                                                className="aspect-square rounded-lg overflow-hidden border border-[#CBD9E6] bg-slate-50 relative group"
                                                            >
                                                                <img
                                                                    src={resolveImageUrl(
                                                                        imgUrl
                                                                    )}
                                                                    alt={`Ảnh đánh giá ${idx +
                                                                        1
                                                                        }`}
                                                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                                />
                                                            </div>
                                                        )
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="text-[10px] font-extrabold text-slate-400 bg-slate-50 border border-dashed border-[#CBD9E6] rounded-xl py-3 text-center">
                                                    Khách hàng không đính kèm hình ảnh
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    )
                )}
            </div>
        </div>
    );
}
