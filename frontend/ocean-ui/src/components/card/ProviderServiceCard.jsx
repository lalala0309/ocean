import { Star, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const getValidNumber = (value) => {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return null;
    }

    const number = Number(value);

    return Number.isFinite(number) && number >= 0
        ? number
        : null;
};

export default function ProviderServiceCard({ provider }) {
    const navigate = useNavigate();

    const [imageFailed, setImageFailed] = useState(false);

    // ==========================================
    // THÔNG TIN NHÀ CUNG CẤP
    // ==========================================

    const profileId =
        provider?.profileId ??
        provider?.providerId;

    const name =
        provider?.shopName ||
        provider?.name ||
        "Nhà cung cấp";

    const avatar =
        provider?.avatarUrl ||
        provider?.avatar ||
        "";

    // ==========================================
    // ĐÁNH GIÁ VÀ LƯỢT ĐẶT THỰC TẾ
    // ==========================================

    const rating = getValidNumber(
        provider?.ratingAvg
    );

    const ratingCount = getValidNumber(
        provider?.ratingCount
    );

    const bookingCount = getValidNumber(
        provider?.bookingCount
    );

    // ==========================================
    // TRẠNG THÁI HOẠT ĐỘNG
    // ==========================================

    const currentOpen =
        provider?.currentOpen ??
        provider?.isOpen;

    const isSuspended =
        provider?.status === "SUSPENDED" ||
        provider?.accountStatus === "SUSPENDED" ||
        provider?.providerAccountStatus === "SUSPENDED";

    const status = isSuspended
        ? {
            label: "Tạm ngừng",
            color: "bg-red-50 text-red-600",
            dot: "bg-red-500",
        }
        : currentOpen === true
            ? {
                label: "Đang mở cửa",
                color: "bg-emerald-50 text-emerald-700",
                dot: "bg-emerald-500",
            }
            : currentOpen === false
                ? {
                    label: "Đã đóng cửa",
                    color: "bg-gray-100 text-gray-500",
                    dot: "bg-gray-400",
                }
                : {
                    label: "Chưa cập nhật",
                    color: "bg-slate-50 text-slate-400",
                    dot: "bg-slate-300",
                };

    useEffect(() => {
        setImageFailed(false);
    }, [avatar]);

    // ==========================================
    // ĐIỀU HƯỚNG CỬA HÀNG
    // ==========================================

    const handleOpenProvider = () => {
        if (profileId == null) return;

        navigate(`/user/provider-store/${profileId}`);
    };

    // ==========================================
    // GIAO DIỆN
    // ==========================================

    return (
        <button
            type="button"
            onClick={handleOpenProvider}
            disabled={profileId == null}
            className="
                group flex h-[96px] w-full min-w-0
                items-center gap-2.5
                overflow-hidden
                rounded-xl
                border border-[#DDE5EC]
                bg-white px-3 py-2
                text-left shadow-sm
                transition-all duration-300
                hover:-translate-y-0.5
                hover:border-[#587C8D]/40
                hover:shadow-[0_6px_18px_rgba(47,65,109,0.10)]
                disabled:cursor-default
            "
        >
            {/* AVATAR */}

            <div
                className="
                    flex h-[58px] w-[58px]
                    shrink-0 items-center
                    justify-center overflow-hidden
                    rounded-full
                    border border-[#DDE5EC]
                    bg-[#E9F4F3]
                    text-[#587C8D]
                "
            >
                {avatar && !imageFailed ? (
                    <img
                        src={avatar}
                        alt={name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                        onError={() => setImageFailed(true)}
                    />
                ) : (
                    <Store size={25} strokeWidth={1.7} />
                )}
            </div>

            {/* THÔNG TIN NHÀ CUNG CẤP */}

            <div
                className="
                    flex min-w-0 flex-1 flex-col
                    items-start justify-center
                "
            >
                {/* TÊN CỬA HÀNG */}

                <h3
                    title={name}
                    className="
                        h-5 w-full truncate
                        text-[13px] font-bold leading-5
                        text-[#2F416D]
                        transition-colors
                        group-hover:text-[#587C8D]
                    "
                >
                    {name}
                </h3>

                {/* ĐÁNH GIÁ VÀ LƯỢT ĐẶT */}

                <div
                    className="
                        mt-0.5 flex h-[18px]
                        w-full min-w-0
                        items-center gap-1
                        whitespace-nowrap
                        text-[10px]
                        text-[#587C8D]
                    "
                >
                    <Star
                        size={12}
                        className="
                            shrink-0
                            fill-amber-400
                            text-amber-400
                        "
                    />

                    <span className="shrink-0 font-semibold text-[#2F416D]">
                        {rating !== null && rating <= 5
                            ? rating.toFixed(1)
                            : "—"}
                    </span>

                    {ratingCount !== null && (
                        <span className="shrink-0">
                            ({ratingCount.toLocaleString("vi-VN")})
                        </span>
                    )}

                    <span className="shrink-0 text-[#CBD9E6]">
                        ·
                    </span>

                    <span
                        className="min-w-0 truncate"
                        title={
                            bookingCount !== null
                                ? `${bookingCount.toLocaleString("vi-VN")} lượt đặt`
                                : "Chưa có dữ liệu lượt đặt"
                        }
                    >
                        {bookingCount !== null
                            ? `${bookingCount.toLocaleString("vi-VN")} lượt đặt`
                            : "— lượt đặt"}
                    </span>
                </div>

                {/* TRẠNG THÁI HOẠT ĐỘNG */}

                <div className="mt-1 flex h-[22px] items-center">
                    <span
                        className={`
                            inline-flex h-[22px] w-[105px]
                            shrink-0 items-center
                            justify-center gap-1.5
                            rounded-full whitespace-nowrap
                            text-[10px] font-semibold
                            ${status.color}
                        `}
                    >
                        <span
                            className={`
                                h-1.5 w-1.5 shrink-0
                                rounded-full
                                ${status.dot}
                            `}
                        />

                        {status.label}
                    </span>
                </div>
            </div>
        </button>
    );
}