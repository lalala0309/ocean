import {
    CalendarCheck,
    Heart,
    Percent,
    Star,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

export default function ProviderServiceCard({
    item,
    isFavorite = false,
    onToggleFavorite,
}) {
    const navigate = useNavigate();
    const serviceId = item?.serviceId ?? item?.id;

    const isSuspended =
        item?.providerAccountStatus === "SUSPENDED" ||
        item?.providerStatus === "SUSPENDED" ||
        item?.isOpen === false;

    const [liked, setLiked] = useState(isFavorite);
    const [favoriteLoading, setFavoriteLoading] = useState(false);

    useEffect(() => {
        setLiked(isFavorite);
    }, [isFavorite]);

    const getServicePath = () => {
        if (!serviceId || item?.isMock) {
            return null;
        }

        if (item?.providerProfileId) {
            return `/user/service/${serviceId}`;
        }

        return `/user/service/${serviceId}`;
    };

    const handleOpenService = () => {
        const path = getServicePath();

        if (path) {
            navigate(path);
        }
    };

    const handleFavorite = async (event) => {
        event.stopPropagation();

        if (!serviceId || item?.isMock || favoriteLoading) {
            return;
        }

        const previousLiked = liked;
        setLiked(!previousLiked);
        setFavoriteLoading(true);

        try {
            await onToggleFavorite?.(serviceId, !previousLiked);
        } catch (error) {
            setLiked(previousLiked);
            console.error("FAVORITE ERROR:", error);
        } finally {
            setFavoriteLoading(false);
        }
    };

    const handleBookNow = (event) => {
        event.stopPropagation();

        if (isSuspended) {
            return;
        }

        handleOpenService();
    };

    const formatDiscount = () => {
        if (item?.discountType === "PERCENT") {
            return `-${item?.discountPercent ?? 0}%`;
        }

        return `-${Number(item?.discountValue ?? 0).toLocaleString("vi-VN")}đ`;
    };

    return (
        <article
            onClick={handleOpenService}
            className={`group relative flex w-full flex-col overflow-hidden rounded-md border border-sky/30 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-md ${item?.isMock ? "cursor-default" : "cursor-pointer"
                }`}
        >
            {item?.isDiscount && (
                <div className="absolute right-0 top-0 z-10 flex items-center gap-0.5 rounded-bl-xl bg-red-500 px-2 py-1 text-[11px] font-bold text-white shadow-sm">
                    <Percent size={10} />
                    <span>{formatDiscount()}</span>
                </div>
            )}

            <div className="relative h-32 w-full overflow-hidden bg-sky/20 sm:h-40">
                <img
                    src={item?.image || item?.imageUrl || "/images/default-service.png"}
                    alt={item?.title || item?.name || "Dịch vụ"}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />

                {(item?.categoryName || item?.badge) && (
                    <div className="absolute bottom-2 left-2 flex max-w-[calc(100%-1rem)] flex-wrap items-center gap-1">
                        {item?.categoryName && (
                            <span
                                className="max-w-full truncate rounded-md bg-white/90 px-2 py-0.5 text-[10px] font-bold text-navy shadow-sm backdrop-blur-sm"
                                title={item.categoryName}
                            >
                                {item.categoryName}
                            </span>
                        )}

                        {item?.badge && item.badge !== item.categoryName && (
                            <span className="rounded-md bg-navy/85 px-2 py-0.5 text-[10px] font-semibold text-beige backdrop-blur-sm">
                                {item.badge}
                            </span>
                        )}
                    </div>
                )}

                {isSuspended && (
                    <div className="absolute inset-0 z-[5] flex items-center justify-center bg-black/45">
                        <span className="rounded-md bg-white/90 px-2 py-1 text-[11px] font-bold text-red-600">
                            Tạm ngừng hoạt động
                        </span>
                    </div>
                )}
            </div>

            <div className="flex min-h-[150px] flex-1 flex-col justify-between p-3">
                <div>
                    <h3 className="min-h-[34px] line-clamp-2 text-[13px] font-bold leading-tight text-navy transition-colors group-hover:text-teal">
                        {item?.title || item?.name || "Dịch vụ"}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-end gap-x-2 gap-y-1">
                        <span
                            className={`text-sm font-extrabold ${item?.isDiscount ? "text-red-500" : "text-teal"
                                }`}
                        >
                            {item?.price || "Liên hệ"}
                        </span>

                        {item?.isDiscount && item?.oldPrice && (
                            <span className="text-[11px] text-gray-400 line-through">
                                {item.oldPrice}
                            </span>
                        )}
                    </div>
                </div>

                <div className="">
                    <div className="flex flex-wrap items-center gap-1 text-[11px] text-navy/70">
                        <div className="flex items-center text-amber-500">
                            <Star size={11} className="fill-amber-500 stroke-amber-500" />
                            <span className="ml-0.5 font-bold">
                                {Number(item?.rating ?? 0).toFixed(1)}
                            </span>
                        </div>

                        <span>
                            ({item?.reviewCount ?? item?.ratingCount ?? 0} đánh giá)
                        </span>
                        <span>•</span>
                        <span>Đã đặt {item?.bookingCount ?? 0}</span>
                    </div>

                    <div className="flex items-center gap-2 border-t border-sky/10 pt-2">
                        <button
                            type="button"
                            onClick={handleFavorite}
                            disabled={item?.isMock || favoriteLoading}
                            className="flex h-9 w-10 items-center justify-center rounded-lg border border-sky/30 bg-white transition-all active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                            title={liked ? "Bỏ yêu thích" : "Yêu thích"}
                        >
                            <Heart
                                size={16}
                                className={
                                    liked
                                        ? "fill-red-500 stroke-red-500 text-red-500"
                                        : "text-gray-500 transition-colors hover:text-red-500"
                                }
                            />
                        </button>

                        <button
                            type="button"
                            onClick={handleBookNow}
                            disabled={isSuspended || item?.isMock}
                            className={`flex h-9 flex-1 items-center justify-center gap-1 rounded-lg px-3 text-[11px] font-bold text-white shadow-sm transition-all sm:text-xs ${isSuspended || item?.isMock
                                ? "cursor-not-allowed bg-gray-400 opacity-70"
                                : "bg-teal hover:bg-teal-hover hover:shadow"
                                }`}
                        >
                            <CalendarCheck size={14} />
                            <span>{isSuspended ? "Tạm ngừng" : "Đặt ngay"}</span>
                        </button>
                    </div>
                </div>
            </div>
        </article>
    );
}
