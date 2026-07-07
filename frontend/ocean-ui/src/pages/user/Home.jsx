import { ChevronDown, Compass, Flame, MapPin, Percent, Sparkles } from "lucide-react";
import { useState } from "react";
import ServiceCard from "../../components/card/ServiceCard";
import AiChatWidget from "../../components/ai/AiChatWidget";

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
        image: "/service/dondep.jpg",
        badge: "Dọn dẹp",
        isDiscount: true,
        discountPercent: "25%",
        provider: {
            name: "CleanHome Việt Nam",
            avatar: "/avata-provider/dondep.jpg",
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
            avatar: "/avata-provider/hair.jpg",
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
        image: "/service/daubep.jpg",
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
        image: "/avata-provider/spathucung.jpg",
        badge: "Thú cưng",
        isDiscount: true,
        discountPercent: "18%",
        provider: {
            name: "PetCare Center",
            avatar: "/service/spathucung.jpg",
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
        image: "/service/makeup.jpg",
        badge: "Làm đẹp",
        isDiscount: false,
        provider: {
            name: "MUA Trâm Anh",
            avatar: "/avata-provider/makeup.jpg",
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
        image: "/service/maylanh.jpg",
        badge: "Dọn dẹp",
        isDiscount: true,
        discountPercent: "25%",
        provider: {
            name: "Điện Lạnh Bách Khoa",
            avatar: "/avata-provider/maylanh.jpg",
            verified: false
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
        image: "/service/PetLoverClub.jpg",
        badge: "Thú cưng",
        isDiscount: false,
        provider: {
            name: "Pet Lover Club",
            avatar: "/avata-provider/PetLoverClub.jpg",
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
                <h3 className="text-base font-extrabold text-navy uppercase tracking-tight">
                    {title}
                </h3>
            </div>

            {/* Khu vực chứa các thẻ được sắp xếp theo dạng lưới 5 CỘT (Grid 5) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-2">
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
        recommended: 6,
        nearby: 6,
        flashSale: 6,
        trending: 6,
        explore: 6
    });

    // Hàm tăng số lượng hiển thị thêm đúng 5 dịch vụ (tương đương thêm một hàng ngang hoàn chỉnh mới)
    const handleLoadMore = (category) => {
        setVisibleLimits((prev) => ({
            ...prev,
            [category]: prev[category] + 12
        }));
    };

    return (
        <>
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
            <AiChatWidget mode="customer" />
        </>
    );
}
