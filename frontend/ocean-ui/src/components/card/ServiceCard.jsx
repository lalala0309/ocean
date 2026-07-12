import { CalendarCheck, Heart, MapPin, Percent, Star } from "lucide-react";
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
                    <div className="flex items-center gap-1 text-teal/80 text-[11px] mt-1">
                        <MapPin size={12} className="shrink-0 text-teal" />
                        <span className="truncate">{item.location}</span>
                    </div>
                </div>

                {/* Rating + Price */}
                <div className="pt-1 border-t border-sky/15">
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

                        <span>• Đã đặt {item.reviewCount}</span>
                    </div>

                    <div className="flex items-baseline flex-wrap gap-1 mt-1">
                        <span className="text-red-500 font-extrabold text-sm sm:text-base">
                            {item.price}
                        </span>

                        {item.oldPrice && (
                            <span className="text-gray-400 line-through text-[10px] sm:text-xs">
                                {item.oldPrice}
                            </span>
                        )}
                    </div>

                    {/* Hàng nút chức năng bổ sung */}
                    <div className="flex items-center gap-2 mt-1 border-t border-sky/5">
                        {/* Nút yêu thích */}
                        <button
                            onClick={handleFavorite}
                            className="p-1.5 transition-transform duration-200 active:scale-95 outline-none group/btn"
                            title={liked ? "Bỏ yêu thích" : "Yêu thích"}
                        >
                            <Heart
                                size={16}
                                className={`transition-all duration-200 ${
                                    liked
                                        ? "fill-red-500 stroke-red-500 text-red-500"
                                        : "text-gray-500 stroke-current hover:text-red-500 hover:fill-red-500 hover:stroke-red-500 group-hover/btn:fill-red-500 group-hover/btn:stroke-red-500 group-hover/btn:text-red-500"
                                }`}
                            />
                        </button>

                        {/* Nút đặt lịch ngay */}
                        <button
                            onClick={handleBookNow}
                            disabled={isSuspended}
                            className={`flex-1 text-[11px] sm:text-xs font-bold py-1.5 px-3 rounded-lg flex items-center justify-center gap-1 shadow-sm transition-all duration-200 ${
                                isSuspended
                                    ? "bg-gray-300 text-gray-500 cursor-not-allowed shadow-none"
                                    : "bg-teal text-white hover:bg-teal-hover hover:shadow"
                            }`}
                        >
                            <CalendarCheck size={14} />
                            <span>
                                {isSuspended ? "Tạm ngừng" : "Đặt ngay"}
                            </span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
