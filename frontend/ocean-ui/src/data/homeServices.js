export const MOCK_SERVICES = [
    {
        id: 1,
        title:
            "Dịch vụ Dọn dẹp nhà cửa toàn diện & Khử khuẩn",

        location:
            "Quận 1, TP. HCM",

        price:
            "150.000đ",

        oldPrice:
            "200.000đ",

        rating:
            4.9,

        reviewCount:
            342,

        image:
            "/service/dondep.jpg",

        badge:
            "Dọn dẹp",

        isDiscount:
            true,

        discountPercent:
            "25%",

        provider: {
            name:
                "CleanHome Việt Nam",

            avatar:
                "/avata-provider/dondep.jpg",

            verified:
                true,
        },
    },

    {
        id: 2,

        title:
            "Combo Làm tóc & Tạo kiểu Hàn Quốc tại nhà",

        location:
            "Quận Hoàn Kiếm, Hà Nội",

        price:
            "350.000đ",

        oldPrice:
            "500.000đ",

        rating:
            4.8,

        reviewCount:
            156,

        image:
            "https://images.unsplash.com/photo-1560066984-138dadb4c035?w=500&auto=format&fit=crop&q=60",

        badge:
            "Làm đẹp",

        isDiscount:
            true,

        discountPercent:
            "30%",

        provider: {
            name:
                "Viện Tóc HairStar",

            avatar:
                "/avata-provider/hair.jpg",

            verified:
                true,
        },
    },

    {
        id: 3,

        title:
            "Đầu bếp gia đình: Chuẩn bị mâm cơm chiều 4 món",

        location:
            "Quận Hải Châu, Đà Nẵng",

        price:
            "250.000đ",

        rating:
            4.7,

        reviewCount:
            98,

        image:
            "/service/daubep.jpg",

        badge:
            "Nấu ăn",

        isDiscount:
            false,

        provider: {
            name:
                "Chef Minh Cuisine",

            avatar:
                "https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=100&auto=format&fit=crop&q=60",

            verified:
                false,
        },
    },

    {
        id: 4,

        title:
            "Spa & Chăm sóc thú cưng, tắm sấy trọn gói tại nhà",

        location:
            "Quận Cầu Giấy, Hà Nội",

        price:
            "180.000đ",

        oldPrice:
            "220.000đ",

        rating:
            5,

        reviewCount:
            214,

        image:
            "/avata-provider/spathucung.jpg",

        badge:
            "Thú cưng",

        isDiscount:
            true,

        discountPercent:
            "18%",

        provider: {
            name:
                "PetCare Center",

            avatar:
                "/service/spathucung.jpg",

            verified:
                true,
        },
    },

    {
        id: 5,

        title:
            "Trang điểm cá nhân đi tiệc nhẹ nhàng chuyên nghiệp",

        location:
            "Quận 3, TP. HCM",

        price:
            "300.000đ",

        rating:
            4.8,

        reviewCount:
            88,

        image:
            "/service/makeup.jpg",

        badge:
            "Làm đẹp",

        isDiscount:
            false,

        provider: {
            name:
                "MUA Trâm Anh",

            avatar:
                "/avata-provider/makeup.jpg",

            verified:
                false,
        },
    },

    {
        id: 6,

        title:
            "Tổng vệ sinh máy lạnh & Bảo dưỡng bơm gas",

        location:
            "Quận Bình Thạnh, TP. HCM",

        price:
            "120.000đ",

        oldPrice:
            "160.000đ",

        rating:
            4.6,

        reviewCount:
            412,

        image:
            "/service/maylanh.jpg",

        badge:
            "Dọn dẹp",

        isDiscount:
            true,

        discountPercent:
            "25%",

        provider: {
            name:
                "Điện Lạnh Bách Khoa",

            avatar:
                "/avata-provider/maylanh.jpg",

            verified:
                false,
        },
    },

    {
        id: 7,

        title:
            "Nấu cỗ tiệc gia đình, cỗ giỗ hỏi tại gia",

        location:
            "Quận Ninh Kiều, Cần Thơ",

        price:
            "1.200.000đ",

        rating:
            4.9,

        reviewCount:
            54,

        image:
            "https://images.unsplash.com/photo-1547592180-85f173990554?w=500&auto=format&fit=crop&q=60",

        badge:
            "Nấu ăn",

        isDiscount:
            false,

        provider: {
            name:
                "Cơm Quê Dượng Bầu",

            avatar:
                "https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=100&auto=format&fit=crop&q=60",

            verified:
                true,
        },
    },

    {
        id: 8,

        title:
            "Dịch vụ trông giữ và dắt chó đi dạo theo giờ",

        location:
            "Quận Sơn Trà, Đà Nẵng",

        price:
            "80.000đ",

        rating:
            4.7,

        reviewCount:
            65,

        image:
            "/service/PetLoverClub.jpg",

        badge:
            "Thú cưng",

        isDiscount:
            false,

        provider: {
            name:
                "Pet Lover Club",

            avatar:
                "/avata-provider/PetLoverClub.jpg",

            verified:
                false,
        },
    },
];


/**
 * Chỉ dùng để tạo nhiều dữ liệu mock
 * cho những section backend chưa hỗ trợ.
 */
const createMockServices = (
    source,
    total,
    prefix,
) => {
    if (
        !Array.isArray(source) ||
        source.length === 0
    ) {
        return [];
    }

    return Array.from(
        {
            length: total,
        },
        (_, index) => {
            const item =
                source[
                    index %
                        source.length
                ];

            return {
                ...item,

                id:
                    `${prefix}-${item.id}-${index}`,

                reviewCount:
                    Number(
                        item.reviewCount ??
                            0,
                    ) +
                    Math.floor(
                        index /
                            source.length,
                    ) *
                        8,
            };
        },
    );
};


const nearbyBase = [
    MOCK_SERVICES[2],
    MOCK_SERVICES[0],
    MOCK_SERVICES[4],
    MOCK_SERVICES[5],
    MOCK_SERVICES[7],
];

const discountBase =
    MOCK_SERVICES.filter(
        (service) =>
            service.isDiscount,
    );

const trendingBase = [
    MOCK_SERVICES[0],
    MOCK_SERVICES[1],
    MOCK_SERVICES[3],
    MOCK_SERVICES[5],
];


const nearbyAll =
    createMockServices(
        nearbyBase,
        24,
        "nearby",
    );

const discountAll =
    createMockServices(
        discountBase,
        24,
        "discount",
    );

const trendingAll =
    createMockServices(
        trendingBase,
        24,
        "hot",
    );

const exploreAll =
    createMockServices(
        MOCK_SERVICES,
        40,
        "explore",
    );


export const HOME_SERVICE_SECTIONS = {
    recommended: {
        key:
            "recommended",

        title:
            "Có thể bạn sẽ thích",

        /**
         * Không chứa mock.
         * Section này dùng API thật.
         */
        previewServices:
            [],

        allServices:
            [],
    },


    nearby: {
        key:
            "nearby",

        title:
            "Gần vị trí của bạn",

        previewServices:
            nearbyAll.slice(
                0,
                12,
            ),

        allServices:
            nearbyAll,
    },


    flashSale: {
        key:
            "flashSale",

        title:
            "Đang giảm giá",

        previewServices:
            discountAll.slice(
                0,
                12,
            ),

        allServices:
            discountAll,
    },


    trending: {
        key:
            "trending",

        title:
            "Các dịch vụ HOT",

        previewServices:
            trendingAll.slice(
                0,
                12,
            ),

        allServices:
            trendingAll,
    },


    explore: {
        key:
            "explore",

        title:
            "Các dịch vụ khác",

        previewServices:
            exploreAll.slice(
                0,
                12,
            ),

        allServices:
            exploreAll,
    },
};