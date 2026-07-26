import {
    ChevronDown,
    Compass,
    Flame,
    MapPin,
    Percent,
    Sparkles
} from "lucide-react";

import { useEffect, useState } from "react";

import AiChatWidget from "../../components/ai/AiChatWidget";
import ServiceCard from "../../components/card/ServiceCard";

import apiClient from "../../api/apiClient";

import {
    getAllProvinces,
    getCommunesByProvince,
} from "../../api/AreaApi";

import {
    getPersonalizedRecommendations,
} from "../../api/RecommendationApi";

import {
    getHomeDiscountedServices,
} from "../../api/SearchApi";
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


const API_BASE_URL =
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:8080";

const getAddressByCommuneCode = async (communeCode) => {
    if (!communeCode) {
        return null;
    }

    const response = await apiClient.get(
        `/api/areas/address/${communeCode}`
    );

    return response.data || null;
};

const buildAssetUrl = (url, fallback) => {
    if (!url) return fallback;

    if (
        url.startsWith("http://") ||
        url.startsWith("https://") ||
        url.startsWith("blob:") ||
        url.startsWith("data:")
    ) {
        return url;
    }

    return `${API_BASE_URL}${url}`;
};

const formatCurrency = (value) => {
    if (value == null) return "Liên hệ";

    const numberValue = Number(value);

    if (!Number.isFinite(numberValue)) {
        return "Liên hệ";
    }

    return `${numberValue.toLocaleString("vi-VN")}đ`;
};

const getDiscountPercent = (service) => {
    const discountValue = Number(service.discountValue);

    if (
        service.discountType === "PERCENT" &&
        Number.isFinite(discountValue)
    ) {
        return discountValue;
    }

    const originalPrice = Number(service.originalMinPrice);
    const discountedPrice = Number(service.discountedMinPrice);

    if (
        Number.isFinite(originalPrice) &&
        originalPrice > 0 &&
        Number.isFinite(discountedPrice) &&
        discountedPrice < originalPrice
    ) {
        return Math.round(
            ((originalPrice - discountedPrice) /
                originalPrice) *
            100
        );
    }

    return 0;
};

const mapDiscountedServiceToCard = (
    service,
    areaLocation
) => {
    const originalPrice = Number(
        service.originalMinPrice
    );

    const discountedPrice = Number(
        service.discountedMinPrice
    );

    const discountValue = Number(
        service.discountValue
    );

    const validOriginalPrice =
        Number.isFinite(originalPrice)
            ? originalPrice
            : null;

    const validDiscountedPrice =
        Number.isFinite(discountedPrice)
            ? discountedPrice
            : null;

    const validDiscountValue =
        Number.isFinite(discountValue)
            ? discountValue
            : null;

    const discountAmount =
        validOriginalPrice != null &&
            validDiscountedPrice != null
            ? Math.max(
                validOriginalPrice -
                validDiscountedPrice,
                0
            )
            : 0;

    return {
        id: service.serviceId,
        serviceId: service.serviceId,

        title:
            service.serviceName ||
            "Dịch vụ",

        image: buildAssetUrl(
            service.serviceImage,
            "/service/default-service.png"
        ),

        badge:
            service.categoryName ||
            "Dịch vụ",

        /*
         * Chỉ hiển thị:
         * xã/phường + tỉnh/thành.
         *
         * Không dùng service.addressText.
         */
        location:
            areaLocation ||
            "Đang cập nhật vị trí",

        rating: Number(
            service.serviceRatingAvg ??
            service.providerRatingAvg ??
            0
        ),

        reviewCount:
            service.serviceRatingCount ??
            service.providerRatingCount ??
            0,

        bookingCount:
            service.serviceBookingCount ??
            0,

        /*
         * Chuỗi dùng để hiển thị.
         */
        price: formatCurrency(
            validDiscountedPrice
        ),

        oldPrice: formatCurrency(
            validOriginalPrice
        ),

        /*
         * Giá trị số dùng để tính toán.
         * Không được lấy price và oldPrice để trừ,
         * vì hai trường đó là chuỗi có ký hiệu "đ".
         */
        priceValue:
            validDiscountedPrice,

        oldPriceValue:
            validOriginalPrice,

        originalPrice:
            validOriginalPrice,

        discountedPrice:
            validDiscountedPrice,

        isDiscount:
            Boolean(service.hasDiscount),

        discountScope:
            service.discountScope,

        discountType:
            service.discountType,

        discountValue:
            validDiscountValue,

        discountAmount,

        discountPercent:
            getDiscountPercent(service),

        providerStatus:
            service.providerStatus,

        isOpen:
            service.providerOpen,

        provinceCode:
            service.provinceCode,

        communeCode:
            service.communeCode,

        provider: {
            profileId:
                service.providerId,

            name:
                service.providerName ||
                "Nhà cung cấp",

            avatar: buildAssetUrl(
                service.providerAvatar,
                "/avata-provider/default-avatar.png"
            ),

            phone:
                service.providerPhone,

            status:
                service.providerStatus,

            isOpen:
                service.providerOpen,

            verified:
                service.providerStatus ===
                "APPROVED" ||
                service.providerStatus ===
                "ACTIVE"
        }
    };
};

const buildAreaLocation = (address) => {
    const communeName =
        address?.commune?.name?.trim();

    const provinceName =
        address?.province?.name?.trim();

    return [
        communeName,
        provinceName
    ]
        .filter(Boolean)
        .join(", ") ||
        "Đang cập nhật vị trí";
};

const ServiceSection = ({
    title,
    icon: Icon,
    services,
    categoryKey,
    currentLimit,
    onLoadMore,
    useInfinite = true,
    showLoadMore = true
}) => {
    const visibleServices = useInfinite
        ? getInfiniteServices(services, currentLimit)
        : services;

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
            {showLoadMore && (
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
            )}
        </section>
    );
};

export default function Home() {
    // Quản lý số lượng hiển thị ban đầu
    const [visibleLimits, setVisibleLimits] = useState({
        recommended: 6,
        nearby: 6,
        flashSale: 6,
        trending: 6,
        explore: 6
    });

    // Dữ liệu AI Personalized
    const [personalizedServices, setPersonalizedServices] = useState([]);
    const [loadingPersonalized, setLoadingPersonalized] = useState(true);

    const [personalizedPage, setPersonalizedPage] = useState(0);
    const [hasMorePersonalized, setHasMorePersonalized] = useState(false);
    const [provinceMap, setProvinceMap] = useState({});
    const [communeMap, setCommuneMap] = useState({});


    // Dữ liệu giảm giá thật từ search-service
    const [discountedServices, setDiscountedServices] = useState([]);
    const [loadingDiscounted, setLoadingDiscounted] = useState(true);
    const [loadingMoreDiscounted, setLoadingMoreDiscounted] = useState(false);
    const [hasMoreDiscounted, setHasMoreDiscounted] = useState(true);


    useEffect(() => {
        const loadProvinces = async () => {
            try {
                const data = await getAllProvinces();

                const map = {};

                data.forEach((province) => {
                    map[province.code] = province.name;
                });

                setProvinceMap(map);
            } catch (error) {
                console.error("Load provinces failed", error);
            }
        };

        loadProvinces();
    }, []);

    useEffect(() => {
        const loadCommunes = async () => {
            const provinceCodes = [
                ...new Set(
                    personalizedServices
                        .map((service) => service.provinceCode)
                        .filter(Boolean)
                ),
            ];

            if (provinceCodes.length === 0) {
                return;
            }

            try {
                const communeResults = await Promise.all(
                    provinceCodes.map((code) =>
                        getCommunesByProvince(code)
                    )
                );

                const map = {};

                communeResults.flat().forEach((commune) => {
                    map[commune.code] = commune.name;
                });

                setCommuneMap(map);
            } catch (error) {
                console.error(
                    "Load communes failed",
                    error
                );
            }
        };

        loadCommunes();
    }, [personalizedServices]);

    const loadPersonalizedServices = async (
        page = 0,
        append = false
    ) => {
        try {
            const userId = localStorage.getItem("authId");

            if (!userId) {
                setLoadingPersonalized(false);
                return;
            }

            const result = await getPersonalizedRecommendations(
                userId,
                page,
                6
            );

            console.log("Personalized =", result);

            const mappedServices = (result.content || []).map((service) => ({
                id: service.serviceId,
                serviceId: service.serviceId,

                title: service.serviceName,
                image: service.imageUrl
                    ? `${API_BASE_URL}${service.imageUrl}`
                    : "/service/default-service.png",
                badge: service.categoryName,

                communeCode: service.communeCode,
                provinceCode: service.provinceCode,

                location: service.addressText || "Đang cập nhật vị trí",

                rating: Number(service.averageRating ?? 0),
                reviewCount: service.reviewCount ?? 0,
                bookingCount: service.bookingCount ?? 0,

                price:
                    service.lowestPrice != null
                        ? `${Number(service.lowestPrice).toLocaleString("vi-VN")}đ`
                        : "Liên hệ",

                providerStatus: service.providerStatus,
                isOpen: service.providerOpen,

                provider: {
                    profileId: service.providerId,
                    name: service.providerName || "Nhà cung cấp",
                    avatar: service.providerAvatarUrl
                        ? `${API_BASE_URL}${service.providerAvatarUrl}`
                        : "/avata-provider/default-avatar.png",
                    status: service.providerStatus,
                    isOpen: service.providerOpen,
                },

                score: service.score,
                reasonType: service.reasonType,

                isDiscount: false,
            }));

            if (append) {
                setPersonalizedServices(prev => {
                    const ids = new Set(prev.map(i => i.serviceId));

                    const newItems = mappedServices.filter(
                        item => !ids.has(item.serviceId)
                    );

                    return [...prev, ...newItems];
                });
            } else {
                setPersonalizedServices(mappedServices);
            }

            setPersonalizedPage(page);
            setHasMorePersonalized(result.hasNext);
        } catch (error) {
            console.error("Load personalized failed", error);
        } finally {
            setLoadingPersonalized(false);
        }
    };


    const loadDiscountedServices = async (
        append = false
    ) => {
        if (
            append &&
            loadingMoreDiscounted
        ) {
            return;
        }

        try {
            if (append) {
                setLoadingMoreDiscounted(true);
            } else {
                setLoadingDiscounted(true);
            }

            /*
             * Khi bấm xem thêm:
             * gửi các serviceId đã hiển thị
             * để backend không trả trùng.
             */
            const excludedServiceIds = append
                ? discountedServices
                    .map(
                        item =>
                            item.serviceId
                    )
                    .filter(Boolean)
                : [];

            /*
             * Gọi search-service lấy dịch vụ giảm giá.
             */
            const result =
                await getHomeDiscountedServices({
                    limit: 6,
                    excludedServiceIds
                });

            const rawServices =
                Array.isArray(result)
                    ? result
                    : [];

            /*
             * Lấy danh sách communeCode không trùng.
             *
             * Ví dụ nhiều dịch vụ cùng communeCode
             * thì chỉ gọi area-service một lần.
             */
            const communeCodes = [
                ...new Set(
                    rawServices
                        .map(
                            service =>
                                service.communeCode
                        )
                        .filter(Boolean)
                )
            ];

            /*
             * Gọi area-service cho từng communeCode.
             */
            const addressEntries =
                await Promise.all(
                    communeCodes.map(
                        async (
                            communeCode
                        ) => {
                            try {
                                const address =
                                    await getAddressByCommuneCode(
                                        communeCode
                                    );

                                return [
                                    String(
                                        communeCode
                                    ),
                                    address
                                ];
                            } catch (error) {
                                console.error(
                                    `Không lấy được địa chỉ communeCode=${communeCode}`,
                                    error
                                );

                                return [
                                    String(
                                        communeCode
                                    ),
                                    null
                                ];
                            }
                        }
                    )
                );

            /*
             * Chuyển danh sách địa chỉ thành Map:
             *
             * {
             *   "31135" => AddressResponse
             * }
             */
            const addressMap =
                new Map(addressEntries);

            /*
             * Ghép dữ liệu dịch vụ với tên địa phương.
             */
            const mappedServices =
                rawServices.map(
                    service => {
                        const address =
                            addressMap.get(
                                String(
                                    service.communeCode
                                )
                            );

                        const areaLocation =
                            buildAreaLocation(
                                address
                            );

                        return mapDiscountedServiceToCard(
                            service,
                            areaLocation
                        );
                    }
                );

            if (append) {
                setDiscountedServices(
                    previousServices => {
                        const existingIds =
                            new Set(
                                previousServices.map(
                                    item =>
                                        item.serviceId
                                )
                            );

                        const newItems =
                            mappedServices.filter(
                                item =>
                                    !existingIds.has(
                                        item.serviceId
                                    )
                            );

                        return [
                            ...previousServices,
                            ...newItems
                        ];
                    }
                );
            } else {
                setDiscountedServices(
                    mappedServices
                );
            }

            /*
             * Backend trả tối đa 6.
             * Ít hơn 6 nghĩa là hết dữ liệu.
             */
            setHasMoreDiscounted(
                mappedServices.length === 6
            );
        } catch (error) {
            console.error(
                "Load discounted services failed",
                error
            );

            if (!append) {
                setDiscountedServices([]);
            }

            setHasMoreDiscounted(false);
        } finally {
            setLoadingDiscounted(false);
            setLoadingMoreDiscounted(false);
        }
    };

    useEffect(() => {
        loadPersonalizedServices();
        loadDiscountedServices();
    }, []);

    const loadMoreDiscounted = () => {
        loadDiscountedServices(true);
    };

    const loadMorePersonalized = () => {
        loadPersonalizedServices(
            personalizedPage + 1,
            true
        );
    };

    // Hàm tăng số lượng hiển thị
    const handleLoadMore = (category) => {
        setVisibleLimits((prev) => ({
            ...prev,
            [category]: prev[category] + 12
        }));
    };

    const personalizedCardServices =
        personalizedServices.map((service) => ({
            ...service,

            location:
                [
                    communeMap[service.communeCode],
                    provinceMap[service.provinceCode],
                ]
                    .filter(Boolean)
                    .join(", ") ||
                service.location ||
                "Đang cập nhật vị trí",
        }));

    return (
        <>
            <div className="min-h-screen bg-beige/50 pb-12 select-none">
                {/* Nội dung danh mục dịch vụ tại nhà */}
                <main className="max-w-8xl mx-auto px-4 sm:px-6 xl:px-20 pt-6">

                    {/* 1. DANH MỤC: CÓ THỂ BẠN SẼ THÍCH */}
                    <ServiceSection
                        title="Dành riêng cho bạn"
                        icon={Sparkles}
                        services={personalizedCardServices}
                        categoryKey="recommended"
                        currentLimit={personalizedCardServices.length}
                        onLoadMore={loadMorePersonalized}
                        useInfinite={false}
                        showLoadMore={hasMorePersonalized}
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

                    {/* 3. DANH MỤC: ĐANG GIẢM GIÁ */}
                    {!loadingDiscounted && (
                        <ServiceSection
                            title="Đang giảm giá"
                            icon={Percent}
                            services={discountedServices}
                            categoryKey="flashSale"
                            currentLimit={discountedServices.length}
                            onLoadMore={loadMoreDiscounted}
                            useInfinite={false}
                            showLoadMore={
                                hasMoreDiscounted &&
                                !loadingMoreDiscounted
                            }
                        />
                    )}

                    {loadingDiscounted && (
                        <section className="w-full bg-white rounded-2xl shadow-sm border border-sky/20 p-5 mb-6">
                            <div className="flex items-center gap-2">
                                <div className="p-1.5 bg-sky/20 rounded-xl text-navy">
                                    <Percent size={20} className="stroke-[2.5]" />
                                </div>
                                <p className="text-sm font-bold text-navy">
                                    Đang tải dịch vụ giảm giá...
                                </p>
                            </div>
                        </section>
                    )}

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
