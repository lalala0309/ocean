
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    Star,
    CheckCircle2,
    Store,
} from "lucide-react";

import { resolveApiUrl } from "../../utils/apiUrl";

export default function FeaturedProviderCard({ provider }) {
    const navigate = useNavigate();
    const [imageFailed, setImageFailed] = useState(false);

    const profileId = provider?.profileId;

    const name = provider?.shopName || "Nhà cung cấp";

    const avatar = resolveApiUrl(
        provider?.avatarUrl || ""
    );

    const providerType =
        provider?.providerType === "ORGANIZATION"
            ? "Nhà cung cấp tổ chức"
            : provider?.providerType === "INDIVIDUAL"
                ? "Nhà cung cấp cá nhân"
                : "Nhà cung cấp dịch vụ";

    const rating = Number(provider?.ratingAvg ?? 0);
    const ratingCount = Number(provider?.ratingCount ?? 0);
    const bookingCount = Number(provider?.bookingCount ?? 0);

    const openStore = () => {
        if (profileId == null) return;
        navigate(`/user/provider-store/${profileId}`);
    };

    return (
        <article
            className="
                group flex h-[205px] w-full min-w-0
                flex-col items-center
                rounded-[14px]
                border border-[#DDE5EC]
                bg-white px-3 py-3
                text-center
                shadow-[0_2px_8px_rgba(47,65,109,0.05)]
                transition-all duration-300
                hover:-translate-y-0.5
                hover:border-[#587C8D]/50
                hover:shadow-[0_7px_18px_rgba(47,65,109,0.10)]
            "
        >
            {/* AVATAR */}
            <div
                className="
                    flex h-[64px] w-[64px]
                    shrink-0 items-center justify-center
                    overflow-hidden rounded-full
                    border-[2px] border-[#CBD9E6]
                    bg-[#EDF3F7] text-[#587C8D]
                "
            >
                {avatar && !imageFailed ? (
                    <img
                        key={avatar}
                        src={avatar}
                        alt={name}
                        loading="lazy"
                        className="h-full w-full object-cover"
                        onError={() => setImageFailed(true)}
                    />
                ) : (
                    <Store
                        size={25}
                        strokeWidth={1.7}
                    />
                )}
            </div>

            {/* TÊN VÀ LOẠI NHÀ CUNG CẤP */}
            <div className="mt-2 flex w-full min-w-0 flex-col items-center">
                <h3
                    title={name}
                    className="
                        flex h-[32px] w-full
                        items-center justify-center
                        overflow-hidden
                        text-[12px] font-bold
                        leading-[16px] text-[#2F416D]
                    "
                >
                    <span className="line-clamp-2">
                        {name}
                    </span>
                </h3>

                <p
                    className="
                        mt-0.5 w-full truncate
                        text-[10px] leading-[14px]
                        text-[#8191A5]
                    "
                >
                    {providerType}
                </p>
            </div>

            {/* ĐÁNH GIÁ + ĐƠN HOÀN THÀNH */}
            <div
                className="
                    mt-2 flex w-full min-w-0
                    items-center justify-center
                    gap-2 whitespace-nowrap
                "
            >
                <div className="flex items-center gap-1">
                    <Star
                        size={12}
                        fill="#FBBF24"
                        className="text-amber-400"
                    />

                    <span className="text-[10px] font-semibold text-[#2F416D]">
                        {Number.isFinite(rating)
                            ? rating.toFixed(1)
                            : "0.0"}
                    </span>

                    <span className="text-[9px] text-[#8191A5]">
                        ({ratingCount.toLocaleString("vi-VN")})
                    </span>
                </div>

                <span className="h-[12px] w-px shrink-0 bg-[#DDE5EC]" />

                <div className="flex items-center gap-1">
                    <CheckCircle2
                        size={12}
                        strokeWidth={1.8}
                        className="shrink-0 text-[#587C8D]"
                    />

                    <span className="text-[10px] text-[#52647E]">
                        {bookingCount.toLocaleString("vi-VN")} đơn
                    </span>
                </div>
            </div>

            {/* NÚT XEM CỬA HÀNG */}
            <button
                type="button"
                onClick={openStore}
                disabled={profileId == null}
                className="
                    mt-auto flex h-[29px] w-full
                    shrink-0 items-center justify-center
                    rounded-lg bg-[#2F416D]
                    px-2 text-[10px] font-semibold
                    text-white
                    transition-colors duration-200
                    hover:bg-[#587C8D]
                    focus-visible:outline-2
                    focus-visible:outline-offset-2
                    focus-visible:outline-[#587C8D]
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                "
            >
                Xem cửa hàng
            </button>
        </article>
    );
}
