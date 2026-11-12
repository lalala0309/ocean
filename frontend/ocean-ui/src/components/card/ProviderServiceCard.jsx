
import { Star, Store } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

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

    const rating = Number(provider?.ratingAvg ?? 0);

    const ratingCount = Number(
        provider?.ratingCount ?? 0
    );

    const currentOpen =
        provider?.currentOpen ??
        provider?.isOpen;

    const isSuspended =
        provider?.accountStatus === "SUSPENDED" ||
        provider?.providerAccountStatus === "SUSPENDED";

    // Reset avatar khi chuyển provider
    useEffect(() => {
        setImageFailed(false);
    }, [avatar]);

    // ==========================================
    // ĐIỀU HƯỚNG CỬA HÀNG
    // ==========================================
    const handleOpenProvider = () => {
        if (profileId == null) return;

        navigate(
            `/user/provider-store/${profileId}`
        );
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
                group flex w-full min-w-0
                items-center gap-3
                rounded-xl
                border border-[#DDE5EC]
                bg-white
                px-3.5 py-3
                text-left shadow-sm
                transition-all duration-300
                hover:-translate-y-0.5
                hover:border-[#587C8D]/40
                hover:shadow-[0_6px_18px_rgba(47,65,109,0.10)]
                disabled:cursor-default
            "
        >
            {/* ==================================
                AVATAR NHÀ CUNG CẤP
            ================================== */}
            <div
                className="
                    flex h-[64px] w-[64px]
                    shrink-0 items-center
                    justify-center
                    overflow-hidden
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
                        className="
                            h-full w-full
                            object-cover
                        "
                        onError={() => {
                            setImageFailed(true);
                        }}
                    />
                ) : (
                    <Store
                        size={27}
                        strokeWidth={1.7}
                    />
                )}
            </div>

            {/* ==================================
                THÔNG TIN
            ================================== */}
            <div className="flex min-w-0 flex-1 flex-col items-start">

                {/* Tên nhà cung cấp */}
                <h3
                    title={name}
                    className="
                        w-full truncate
                        text-[13px]
                        font-bold
                        leading-5
                        text-[#2F416D]
                        transition-colors
                        group-hover:text-[#587C8D]
                    "
                >
                    {name}
                </h3>

                {/* ĐÁNH GIÁ NHÀ CUNG CẤP */}
                <div className="mt-1 flex items-center gap-1 text-[11px]">
                    <Star
                        size={13}
                        className="shrink-0 fill-amber-400 text-amber-400"
                    />

                    <span className="font-bold text-[#2F416D]">
                        {Number.isFinite(rating)
                            ? rating.toFixed(1)
                            : "0.0"}
                    </span>

                    <span className="text-gray-500">
                        ({Number.isFinite(ratingCount) ? ratingCount : 0} đánh giá)
                    </span>
                </div>

                {/* Trạng thái hoạt động */}
                <div className="mt-1.5">
                    {isSuspended ? (
                        <span
                            className="
                                inline-flex items-center
                                gap-1.5 rounded-full
                                bg-red-50
                                px-2.5 py-1
                                text-[10px]
                                font-semibold text-red-600
                            "
                        >
                            <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                            Tạm ngừng
                        </span>
                    ) : currentOpen === true ? (
                        <span
                            className="
                                inline-flex items-center
                                gap-1.5 rounded-full
                                bg-emerald-50
                                px-2.5 py-1
                                text-[10px]
                                font-semibold text-emerald-700
                            "
                        >
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                            Đang mở
                        </span>
                    ) : currentOpen === false ? (
                        <span
                            className="
                                inline-flex items-center
                                gap-1.5 rounded-full
                                bg-gray-100
                                px-2.5 py-1
                                text-[10px]
                                font-semibold text-gray-500
                            "
                        >
                            <span className="h-1.5 w-1.5 rounded-full bg-gray-400" />
                            Đã đóng
                        </span>
                    ) : null}
                </div>
            </div>
        </button>
    );
}
