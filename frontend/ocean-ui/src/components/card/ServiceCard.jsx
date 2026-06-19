import { CalendarCheck, CheckCircle2, Heart, MapPin, Percent, Star } from "lucide-react";
import { useState } from "react"; // 1. Import thêm useState
import { useNavigate } from "react-router-dom";

export default function ServiceCard({ item }) {
    const navigate = useNavigate();

    // 2. Thêm state để quản lý trạng thái yêu thích (mặc định là false)
    const [isFavorite, setIsFavorite] = useState(false);

    // Hàm xử lý khi click nút Yêu thích
    const handleFavorite = (e) => {
        e.stopPropagation(); // Ngăn chặn sự kiện click lan ra toàn thẻ card
        setIsFavorite(!isFavorite); // Đảo ngược trạng thái yêu thích

        // Bạn có thể xử lý gọi API lưu vào DB ở đây dựa vào trạng thái !isFavorite
    };

    // Hàm xử lý khi click nút Đặt ngay
    const handleBookNow = (e) => {
        e.stopPropagation(); // Ngăn chặn sự kiện click lan ra toàn thẻ card
        alert("Chuyển hướng đến trang đặt lịch!");
    };

    return (
        <div
            onClick={() => navigate(`/user/service/${item.id}`)}
            className="w-full bg-white border border-sky/30 rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none relative group flex flex-col justify-between"
        >
            {/* Nhãn giảm giá */}
            {item.isDiscount && (
                <div className="absolute top-0 right-0 bg-red-500 text-white font-bold text-[11px] px-2 py-0.5 rounded-bl-xl z-10 flex items-center gap-0.5 shadow-sm">
                    <Percent size={10} /> {item.discountPercent}
                </div>
            )}

            {/* Ảnh dịch vụ */}
            <div className="w-full h-32 sm:h-36 overflow-hidden bg-sky/20 relative">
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
                    <div className="flex items-center gap-1.5 mb-2 pb-2 border-b border-sky/10">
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

                        {item.provider.verified && (
                            <CheckCircle2
                                size={11}
                                className="text-emerald-500 fill-emerald-500/10 shrink-0"
                                title="Đã xác minh"
                            />
                        )}
                    </div>

                    {/* Tiêu đề */}
                    <h4 className="text-navy font-bold text-xs sm:text-sm line-clamp-2 group-hover:text-teal transition-colors min-h-[36px] sm:min-h-[40px] leading-tight">
                        {item.title}
                    </h4>

                    {/* Địa điểm */}
                    <div className="flex items-center gap-1 text-teal/80 text-[11px] mt-1.5">
                        <MapPin size={12} className="shrink-0 text-teal" />
                        <span className="truncate">{item.location}</span>
                    </div>
                </div>

                {/* Rating + Price */}
                <div className="mt-2.5 pt-1.5 border-t border-sky/15">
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
                    <div className="flex items-center gap-2 mt-3 pt-2 border-t border-sky/5">
                        {/* Nút yêu thích */}
                        <button
                            onClick={handleFavorite}
                            className="p-1.5 transition-transform duration-200 active:scale-95 outline-none group/btn"
                            title={isFavorite ? "Bỏ yêu thích" : "Yêu thích"}
                        >
                            <Heart
                                size={16}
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
                            className="flex-1 bg-teal hover:bg-teal-hover text-white text-[11px] sm:text-xs font-bold py-1.5 px-3 rounded-lg flex items-center justify-center gap-1 shadow-sm hover:shadow transition-all duration-200"
                        >
                            <CalendarCheck size={14} />
                            <span>Đặt ngay</span>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
