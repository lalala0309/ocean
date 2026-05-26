import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronDown, Star, MapPin, Percent, Flame, Compass, Sparkles, CheckCircle2 } from "lucide-react";

// Dữ liệu mẫu gốc cho các gói dịch vụ TẠI NHÀ kèm thông tin chi tiết nhà cung cấp (Provider)
const MOCK_SERVICES = [
    {
        id: 1,
        title: "Dịch vụ Dọn dẹp nhà cửa toàn diện & Khử khuẩn",
        location: "Quận 1, TP. HCM",
        price: "150.000đ",
        oldPrice: "200.000đ",
        rating: 4.9,
        reviewCount: 342,
        image: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=500&auto=format&fit=crop&q=60",
        badge: "Dọn dẹp",
        isDiscount: true,
        discountPercent: "25%",
        provider: {
            name: "CleanHome Việt Nam",
            avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=60",
            verified: true
        }
    },
    {
        id: 2,
        title: "Combo Làm tóc & Tạo kiểu Hàn Quốc tại nhà",
        location: "Quận Hoàn Kiếm, Hà Nội",
        price: "350.000đ",
        oldPrice: "500.000đ",
        rating: 4.8,
        reviewCount: 156,
        image: "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=500&auto=format&fit=crop&q=60",
        badge: "Làm đẹp",
        isDiscount: true,
        discountPercent: "30%",
        provider: {
            name: "Viện Tóc HairStar",
            avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=60",
            verified: true
        }
    },
    {
        id: 3,
        title: "Đầu bếp gia đình: Chuẩn bị mâm cơm chiều 4 món",
        location: "Quận Hải Châu, Đà Nẵng",
        price: "250.000đ",
        rating: 4.7,
        reviewCount: 98,
        image: "https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=500&auto=format&fit=crop&q=60",
        badge: "Nấu ăn",
        isDiscount: false,
        provider: {
            name: "Chef Minh Cuisine",
            avatar: "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=100&auto=format&fit=crop&q=60",
            verified: false
        }
    },
    {
        id: 4,
        title: "Spa & Chăm sóc thú cưng, tắm sấy trọn gói tại nhà",
        location: "Quận Cầu Giấy, Hà Nội",
        price: "180.000đ",
        oldPrice: "220.000đ",
        rating: 5.0,
        reviewCount: 214,
        image: "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=500&auto=format&fit=crop&q=60",
        badge: "Thú cưng",
        isDiscount: true,
        discountPercent: "18%",
        provider: {
            name: "PetCare Center",
            avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=60",
            verified: true
        }
    },
    {
        id: 5,
        title: "Trang điểm cá nhân đi tiệc nhẹ nhàng chuyên nghiệp",
        location: "Quận 3, TP. HCM",
        price: "300.000đ",
        rating: 4.8,
        reviewCount: 88,
        image: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=500&auto=format&fit=crop&q=60",
        badge: "Làm đẹp",
        isDiscount: false,
        provider: {
            name: "MUA Trâm Anh",
            avatar: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?w=100&auto=format&fit=crop&q=60",
            verified: false
        }
    },
    {
        id: 6,
        title: "Tổng vệ sinh máy lạnh & Bảo dưỡng bơm gas",
        location: "Quận Bình Thạnh, TP. HCM",
        price: "120.000đ",
        oldPrice: "160.000đ",
        rating: 4.6,
        reviewCount: 412,
        image: "https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=500&auto=format&fit=crop&q=60",
        badge: "Dọn dẹp",
        isDiscount: true,
        discountPercent: "25%",
        provider: {
            name: "Điện Lạnh Bách Khoa",
            avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=60",
            verified: true
        }
    },
    {
        id: 7,
        title: "Nấu cỗ tiệc gia đình, cỗ giỗ hỏi tại gia",
        location: "Quận Ninh Kiều, Cần Thơ",
        price: "1.200.000đ",
        rating: 4.9,
        reviewCount: 54,
        image: "https://images.unsplash.com/photo-1547592180-85f173990554?w=500&auto=format&fit=crop&q=60",
        badge: "Nấu ăn",
        isDiscount: false,
        provider: {
            name: "Cơm Quê Dượng Bầu",
            avatar: "https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=100&auto=format&fit=crop&q=60",
            verified: true
        }
    },
    {
        id: 8,
        title: "Dịch vụ trông giữ và dắt chó đi dạo theo giờ",
        location: "Quận Sơn Trà, Đà Nẵng",
        price: "80.000đ",
        rating: 4.7,
        reviewCount: 65,
        image: "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=500&auto=format&fit=crop&q=60",
        badge: "Thú cưng",
        isDiscount: false,
        provider: {
            name: "Pet Lover Club",
            avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=60",
            verified: false
        }
    }
];

// Hàm tạo danh sách lặp vô tận thông minh để hỗ trợ "xem thêm hoài luôn"
const getInfiniteServices = (baseServices, limit) => {
    const result = [];
    for (let i = 0; i < limit; i++) {
        const originalItem = baseServices[i % baseServices.length];
        // Tạo ID duy nhất bằng cách đính kèm hậu tố vòng lặp để tránh trùng lặp React key
        result.push({
            ...originalItem,
            id: `${originalItem.id}-inf-${i}`,
            // Thêm một chút thay đổi nhỏ về lượt đặt ở các phần lặp để tự nhiên hơn
            reviewCount: originalItem.reviewCount + Math.floor(i / baseServices.length) * 12
        });
    }
    return result;
};

// Thành phần Card Dịch vụ dùng chung (Khai báo bên ngoài Home để tránh unmount vô lý)
const ServiceCard = ({ item }) => {
    const navigate = useNavigate();

    return (
        <div
            onClick={() => navigate(`/service/${item.id.split('-inf-')[0]}`)}
            className="w-full bg-white border border-sky/30 rounded-xl overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-300 cursor-pointer select-none relative group flex flex-col justify-between"
        >
            {/* Nhãn giảm giá ở góc phải */}
            {item.isDiscount && (
                <div className="absolute top-0 right-0 bg-red-500 text-white font-bold text-[11px] px-2 py-0.5 rounded-bl-xl z-10 flex items-center gap-0.5 shadow-sm">
                    <Percent size={10} /> {item.discountPercent}
                </div>
            )}

            {/* Ảnh đại diện dịch vụ */}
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

            {/* Nội dung chi tiết của gói dịch vụ */}
            <div className="p-3 flex flex-col justify-between flex-1 min-h-[175px]">
                <div>
                    {/* Phần THÔNG TIN NHÀ CUNG CẤP */}
                    <div className="flex items-center gap-1.5 mb-2 pb-2 border-b border-sky/10">
                        <img
                            src={item.provider.avatar}
                            alt={item.provider.name}
                            className="w-9 h-9 rounded-full object-cover border border-sky/30"
                        />
                        <span className="text-[12px] font-bold text-teal truncate flex-1 leading-tight">
                            {item.provider.name}
                        </span>
                        {item.provider.verified && (
                            <CheckCircle2 size={11} className="text-emerald-500 fill-emerald-500/10 shrink-0" title="Đã xác minh" />
                        )}
                    </div>

                    {/* Tiêu đề dịch vụ */}
                    <h4 className="text-navy font-bold text-xs sm:text-sm line-clamp-2 group-hover:text-teal transition-colors min-h-[36px] sm:min-h-[40px] leading-tight">
                        {item.title}
                    </h4>

                    {/* Vị trí khu vực */}
                    <div className="flex items-center gap-1 text-teal/80 text-[11px] mt-1.5">
                        <MapPin size={12} className="shrink-0 text-teal" />
                        <span className="truncate">{item.location}</span>
                    </div>
                </div>

                {/* Phần thông tin điểm đánh giá & Giá bán */}
                <div className="mt-2.5 pt-1.5 border-t border-sky/15">
                    <div className="flex items-center gap-1 text-[11px] text-navy/70">
                        <div className="flex items-center text-amber-500">
                            <Star size={11} className="fill-amber-500 stroke-amber-500" />
                            <span className="font-bold ml-0.5">{item.rating}</span>
                        </div>
                        <span>• Đã đặt {item.reviewCount}</span>
                    </div>

                    <div className="flex items-baseline flex-wrap gap-1 mt-1">
                        <span className="text-red-500 font-extrabold text-sm sm:text-base">{item.price}</span>
                        {item.oldPrice && (
                            <span className="text-gray-400 line-through text-[10px] sm:text-xs">{item.oldPrice}</span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

// Khung bố cục dọc hiển thị 5 cột và hỗ trợ tải thêm liên tục tại chỗ (Khai báo bên ngoài Home)
const ServiceSection = ({ title, icon: Icon, services, categoryKey, currentLimit, onLoadMore }) => {
    // Sử dụng hàm sinh dữ liệu lặp vô tận dựa trên lượng giới hạn hiển thị hiện tại
    const visibleServices = getInfiniteServices(services, currentLimit);

    return (
        <section className="w-full bg-white rounded-2xl shadow-sm border border-sky/20 p-4 sm:p-5 mb-6">
            {/* Thanh tiêu đề chính */}
            <div className="flex items-center gap-2 border-b border-sky/20 pb-3 mb-4">
                <div className="p-1.5 bg-sky/20 rounded-xl text-navy">
                    <Icon size={20} className="stroke-[2.5]" />
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-navy uppercase tracking-tight">
                    {title}
                </h3>
            </div>

            {/* Khu vực chứa các thẻ được sắp xếp theo dạng lưới 5 CỘT (Grid 5) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 sm:gap-4">
                {visibleServices.map((service) => (
                    <ServiceCard key={service.id} item={service} />
                ))}
            </div>

            {/* Nút Xem Thêm nằm ở phía dưới cùng - Đặt type="button" và xử lý click an toàn */}
            <div className="flex justify-center mt-6 pt-2">
                <button
                    type="button"
                    onClick={(e) => {
                        e.preventDefault();
                        onLoadMore(categoryKey);
                    }}
                    className="flex items-center gap-1.5 px-6 py-2.5 bg-beige text-navy font-bold text-xs sm:text-sm rounded-xl border border-sky/30 hover:bg-sky/20 hover:text-teal shadow-sm hover:shadow-md transition-all duration-300"
                >
                    Xem thêm
                    <ChevronDown size={16} className="animate-bounce" />
                </button>
            </div>
        </section>
    );
};

export default function Home() {
    // Quản lý số lượng hiển thị ban đầu (5 mục ứng với 1 hàng ngang trên máy tính)
    const [visibleLimits, setVisibleLimits] = useState({
        recommended: 5,
        nearby: 5,
        flashSale: 5,
        trending: 5,
        explore: 5
    });

    // Hàm tăng số lượng hiển thị thêm đúng 5 dịch vụ (tương đương thêm một hàng ngang hoàn chỉnh mới)
    const handleLoadMore = (category) => {
        setVisibleLimits((prev) => ({
            ...prev,
            [category]: prev[category] + 5
        }));
    };

    return (
        <div className="min-h-screen bg-beige/50 pb-12 select-none">
            {/* Nội dung danh mục dịch vụ tại nhà */}
            <main className="max-w-8xl mx-auto px-4 sm:px-6 xl:px-20 pt-6">

                {/* 1. DANH MỤC: CÓ THỂ BẠN SẼ THÍCH */}
                <ServiceSection
                    title="Có thể bạn sẽ thích"
                    icon={Sparkles}
                    services={[...MOCK_SERVICES].reverse()}
                    categoryKey="recommended"
                    currentLimit={visibleLimits.recommended}
                    onLoadMore={handleLoadMore}
                />

                {/* 2. DANH MỤC: GẦN VỊ TRÍ CỦA BẠN */}
                <ServiceSection
                    title="Gần vị trí của bạn"
                    icon={MapPin}
                    services={[MOCK_SERVICES[2], MOCK_SERVICES[0], MOCK_SERVICES[4], MOCK_SERVICES[5], MOCK_SERVICES[7]]}
                    categoryKey="nearby"
                    currentLimit={visibleLimits.nearby}
                    onLoadMore={handleLoadMore}
                />

                {/* 3. DANH MỤC: ĐANG GIẢM GIÁ SỐC */}
                <ServiceSection
                    title="Đang giảm giá"
                    icon={Percent}
                    services={MOCK_SERVICES.filter(s => s.isDiscount)}
                    categoryKey="flashSale"
                    currentLimit={visibleLimits.flashSale}
                    onLoadMore={handleLoadMore}
                />

                {/* 4. DANH MỤC: DỊCH VỤ HOT */}
                <ServiceSection
                    title="Các dịch vụ HOT"
                    icon={Flame}
                    services={[MOCK_SERVICES[0], MOCK_SERVICES[1], MOCK_SERVICES[3], MOCK_SERVICES[5]]}
                    categoryKey="trending"
                    currentLimit={visibleLimits.trending}
                    onLoadMore={handleLoadMore}
                />

                {/* 5. DANH MỤC: CÁC DỊCH VỤ KHÁC */}
                <ServiceSection
                    title="Các dịch vụ khác"
                    icon={Compass}
                    services={MOCK_SERVICES}
                    categoryKey="explore"
                    currentLimit={visibleLimits.explore}
                    onLoadMore={handleLoadMore}
                />

            </main>
        </div>
    );
}