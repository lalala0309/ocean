import { useNavigate } from "react-router-dom";

import {
    resolveApiUrl,
} from "../../../api/apiClient";


export default function GuestProviderCard({
    item,
    onCloseChat,
}) {
    const navigate = useNavigate();

    const goToLogin = () => {
        onCloseChat?.();
        navigate("/login");
    };

    const rawImageUrl =
        item.avatarUrl
        || item.coverUrl
        || item.imageUrl
        || item.thumbnailUrl
        || item.logoUrl;

    const imageUrl =
        rawImageUrl
            ? resolveApiUrl(rawImageUrl)
            : null;

    const providerName =
        item.shopName
        || item.providerName
        || item.name
        || item.businessName
        || "Nhà cung cấp";

    const rating =
        item.ratingAvg !== undefined
            && item.ratingAvg !== null
            ? item.ratingAvg
            : item.rating;

    return (
        <div className="mt-2 overflow-hidden rounded-xl border border-sky/40 bg-white p-2.5 shadow-sm">
            <div className="flex gap-2.5">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-sky/10 bg-beige/30">
                    {imageUrl ? (
                        <img
                            src={imageUrl}
                            alt={providerName}
                            className="h-full w-full object-cover"
                        />
                    ) : (
                        <div className="flex h-full w-full items-center justify-center bg-sky/20 text-base">
                            🏪
                        </div>
                    )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                        <h4 className="truncate text-xs font-bold leading-snug text-navy">
                            {providerName}
                        </h4>

                        {item.isOpen !== undefined
                            && item.isOpen !== null && (
                                <div className="mt-0.5">
                                    <span
                                        className={`inline-flex rounded-md px-1.5 py-0.5 text-[9px] font-semibold ${item.isOpen
                                            ? "bg-emerald-50 text-emerald-700"
                                            : "bg-slate-100 text-slate-500"
                                            }`}
                                    >
                                        {item.isOpen
                                            ? "Đang mở"
                                            : "Đang đóng"}
                                    </span>
                                </div>
                            )}

                        {item.address && (
                            <p className="mt-0.5 flex items-center gap-0.5 truncate text-[10px] text-teal">
                                📍 {item.address}
                            </p>
                        )}

                        <div className="mt-1 flex flex-wrap gap-1 text-[9px] font-semibold">
                            {rating !== undefined
                                && rating !== null && (
                                    <span className="inline-flex items-center rounded-md border border-amber-100/50 bg-amber-50 px-1 py-0.5 text-amber-700">
                                        ⭐ {Number(rating).toFixed(1)}

                                        {item.ratingCount !== undefined
                                            && item.ratingCount !== null
                                            && ` (${item.ratingCount})`}
                                    </span>
                                )}

                            {item.distanceKm !== undefined
                                && item.distanceKm !== null && (
                                    <span className="inline-flex items-center rounded-md bg-sky/20 px-1 py-0.5 text-navy">
                                        {Number(
                                            item.distanceKm
                                        ).toFixed(1)} km
                                    </span>
                                )}
                        </div>

                        {item.description && (
                            <p className="mt-1 line-clamp-1 text-[10px] italic text-teal/70">
                                {item.description}
                            </p>
                        )}
                    </div>

                    <div className="mt-2 flex gap-1.5">
                        <button
                            onClick={goToLogin}
                            className="flex-1 rounded-md border border-sky bg-white px-1.5 py-1 text-[10px] font-semibold text-navy transition-colors hover:bg-beige/40"
                        >
                            Chi tiết
                        </button>

                        <button
                            onClick={goToLogin}
                            className="flex-1 rounded-md bg-navy px-1.5 py-1 text-[10px] font-semibold text-white transition-all hover:opacity-90"
                        >
                            Đặt lịch
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
