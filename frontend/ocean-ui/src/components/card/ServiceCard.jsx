import { CalendarCheck, CheckCircle2, Heart, MapPin, Percent, Star } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function ServiceCard({ item }) {
    const navigate = useNavigate();
    const [isFavorite, setIsFavorite] = useState(false);

    const handleFavorite = (e) => {
        e.stopPropagation();
        setIsFavorite(!isFavorite);
    };

    const handleBookNow = (e) => {
        e.stopPropagation();
        alert("Chuyển hướng đến trang đặt lịch!");
    };

    return (
        <div
            onClick={() => navigate(`/user/service/${item.id}`)}
            className="w-full bg-white border border-sky/30 rounded-md overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 cursor-pointer select-none relative group flex flex-col justify-between"
        >
            {/* Nhãn giảm giá */}
            {item.isDiscount && (
                <div className="absolute top-0 right-0 bg-red-500 text-white font-bold text-[10px] px-1.5 py-0.5 rounded-bl-lg z-10 flex items-center gap-0.5 shadow-sm">
                    <Percent size={9} /> {item.discountPercent}
                </div>
            )}

            {/* Ảnh dịch vụ - GIẢM CHIỀU CAO */}
            <div className="w-full h-24 sm:h-26 overflow-hidden bg-sky/20 relative">
                <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />

                {item.badge && (
                    <span className="absolute bottom-1 left-1.5 bg-navy/85 backdrop-blur-sm text-beige text-[9px] font-semibold px-1.5 py-0.5 rounded-md">
                        {item.badge}
                    </span>
                )}
            </div>

            {/* Nội dung - GIẢM MIN-H */}
            <div className="p-2.5 flex flex-col justify-between flex-1 min-h-[140px]">
                <div>
                    {/* Provider */}
                    <div className="flex items-center gap-1.5 mb-1 pb-1 border-b border-sky/10">
                        <img
                            src={item.provider.avatar}
                            alt={item.provider.name}
                            className="w-7 h-7 rounded-full object-cover border border-sky/30 cursor-pointer"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (item.provider.profileId) {
                                    navigate(`/user/provider-store/${item.provider.profileId}`);
                                }
                            }}
                        />

                        <span className="text-[11px] font-bold text-teal truncate flex-1 leading-tight">
                            {item.provider.name}
                        </span>

                        {item.provider.verified && (
                            <CheckCircle2
                                size={10}
                                className="text-emerald-500 fill-emerald-500/10 shrink-0"
                                title="Đã xác minh"
                            />
                        )}
                    </div>

                    {/* Tiêu đề - GIẢM MIN-H */}
                    <h4 className="text-navy font-bold text-xs line-clamp-2 group-hover:text-teal transition-colors min-h-[32px] sm:min-h-[36px] leading-tight">
                        {item.title}
                    </h4>

                    {/* Địa điểm */}
                    <div className="flex items-center gap-1 text-teal/80 text-[10px] mt-1">
                        <MapPin size={11} className="shrink-0 text-teal" />
                        <span className="truncate">{item.location}</span>
                    </div>
                </div>

                {/* Rating + Price */}
                <div className="mt-1 pt-1 border-t border-sky/15">
                    <div className="flex items-center justify-between flex-wrap gap-1">
                        <div className="flex items-center gap-1 text-[10px] text-navy/70">
                            <div className="flex items-center text-amber-500">
                                <Star
                                    size={10}
                                    className="fill-amber-500 stroke-amber-500"
                                />
                                <span className="font-bold ml-0.5">
                                    {item.rating}
                                </span>
                            </div>
                            <span>• Đã đặt {item.reviewCount}</span>
                        </div>

                        <div className="flex items-baseline gap-1">
                            <span className="text-red-500 font-extrabold text-xs sm:text-sm">
                                {item.price}
                            </span>
                            {item.oldPrice && (
                                <span className="text-gray-400 line-through text-[9px]">
                                    {item.oldPrice}
                                policy</span>
                            )}
                        </div>
                    </div>

                    {/* Hàng nút chức năng bổ sung */}
                    <div className="flex items-center gap-1.5 mt-1 pt-1 border-t border-sky/5">
                        {/* Nút yêu thích */}
                        <button
                            onClick={handleFavorite}
                            className="p-1 transition-transform duration-200 active:scale-95 outline-none group/btn"
                            title={isFavorite ? "Bỏ yêu thích" : "Yêu thích"}
                        >
                            <Heart
                                size={15}
                                className={`transition-all duration-200 ${
                                    isFavorite
                                        ? "fill-red-500 stroke-red-500 text-red-500"
                                        : "text-gray-500 stroke-current hover:text-red-500 hover:fill-red-500 hover:stroke-red-500 group-hover/btn:fill-red-500 group-hover/btn:stroke-red-500 group-hover/btn:text-red-500"
                                }`}
                            />
                        </button>

                        {/* Nút đặt lịch ngay */}
                        <button
                            onClick={handleBookNow}
                            className="flex-1 bg-teal hover:bg-teal-hover text-white text-[10px] sm:text-[11px] font-bold py-1 px-2 rounded-md flex items-center justify-center gap-1 shadow-sm hover:shadow transition-all duration-200"
                        >
                            <CalendarCheck size={12} />
                            <span>Đặt ngay</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
