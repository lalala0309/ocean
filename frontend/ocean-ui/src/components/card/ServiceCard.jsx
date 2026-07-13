import { MapPin, Percent, Star } from "lucide-react";
import { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";


import {
    addFavoriteService,
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/favoriteApi";

export default function ServiceCard({
    item,
    isFavorite = false,
    onToggleFavorite,
}) {
    const navigate = useNavigate();

    const serviceId = item.serviceId || item.id;

    const isSuspended =
        item.providerAccountStatus === "SUSPENDED" ||
        item.providerStatus === "SUSPENDED" ||
        item.provider?.status === "SUSPENDED" ||
        item.isOpen === false ||
        item.provider?.isOpen === false;

    const [liked, setLiked] = useState(false);

    useEffect(() => {
        const loadFavoriteState = async () => {
            try {
                const favorites = await getFavoriteServices();

                const found = favorites.some(
                    (fav) =>
                        fav.serviceId === serviceId ||
                        fav.id === serviceId ||
                        fav.service?.serviceId === serviceId
                );

                setLiked(found);
            } catch (err) {
                console.error("LOAD FAVORITE ERROR", err);
            }
        };

        loadFavoriteState();
    }, [serviceId]);

    // Hàm xử lý khi click nút Yêu thích
    const handleFavorite = async (e) => {
        e.stopPropagation();

        try {
            if (liked) {
                await removeFavoriteService(serviceId);
                setLiked(false);
            } else {
                await addFavoriteService(serviceId);
                setLiked(true);
            }
        } catch (err) {
            console.error("FAVORITE ERROR", err);
        }
    };

    // Hàm xử lý khi click nút Đặt ngay
    const handleBookNow = (e) => {
        e.stopPropagation();

        if (isSuspended) {
            return;
        }

        alert("Chuyển hướng đến trang đặt lịch!");
    };

    return (
        <div
            onClick={() => navigate(`/user/service/${serviceId}`)}
            className="w-full bg-white border border-sky/30 rounded-md overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none relative group flex flex-col justify-between"
        >
            {/* Nhãn giảm giá */}
            {item.isDiscount && (
                <div className="absolute top-0 right-0 bg-red-500 text-white font-bold text-[11px] px-2 py-0.5 rounded-bl-xl z-10 flex items-center gap-0.5 shadow-sm">
                    <Percent size={10} /> {item.discountPercent}
                </div>
            )}

            {/* Ảnh dịch vụ */}
            <div className="w-full h-20 sm:h-26 overflow-hidden bg-sky/20 relative">
                <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                {item.badge && (
                    <span className="absolute bottom-2 left-2 bg-navy/85 backdrop-blur-sm text-beige text-[10px] font-semibold px-2 py-0.5 rounded-md">
                        {item.badge}
                    </span>
                )}
            </div>

            {/* Nội dung */}
            <div className="p-3 flex flex-col justify-between flex-1 min-h-[175px]">
                <div>
                    {/* Provider */}
                    <div className="flex items-center gap-1.5 pb-1 border-b border-sky/10">
                        <img
                            src={item.provider.avatar}
                            alt={item.provider.name}
                            className="w-9 h-9 rounded-full object-cover border border-sky/30 cursor-pointer"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (item.provider.profileId) {
                                    navigate(`/user/provider-store/${item.provider.profileId}`);
                                }
                            }}
                        />

                        <span className="text-[12px] font-bold text-teal truncate flex-1 leading-tight">
                            {item.provider.name}
                        </span>
                    </div>

                    {/* Tiêu đề */}
                    <h4 className="text-navy font-bold text-xs sm:text-sm line-clamp-2 group-hover:text-teal transition-colors min-h-[36px] sm:min-h-[36px] leading-tight">
                        {item.title}
                    </h4>

                    {/* Địa điểm */}
                    <div className="flex items-center gap-1 text-teal/80 text-[11px] mt-1 min-w-0">
                        <MapPin
                            size={12}
                            className="shrink-0 text-teal"
                        />

                        <span
                            className="truncate flex-1 min-w-0"
                            title={item.location}
                        >
                            {item.location}
                        </span>
                    </div>
                </div>

                {/* Rating + Price */}
                <div className="flex items-center gap-1 text-[11px] text-navy/70">
                    <div className="flex items-center text-amber-500">
                        <Star
                            size={11}
                            className="fill-amber-500 stroke-amber-500"
                        />

                        <span className="font-bold ml-0.5">
                            {item.rating}
                        </span>
                    </div>

                    <span>
                        ({item.reviewCount ?? 0} đánh giá)
                    </span>

                    <span>•</span>

                    <span>
                        Đã đặt {item.bookingCount ?? 0}
                    </span>
                </div>
            </div>
        </div>
    );
}
