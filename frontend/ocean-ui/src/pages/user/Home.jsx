import {
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    MapPinned,
    ShieldCheck,
    Award,
    Handshake,
} from "lucide-react";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { useNavigate } from "react-router-dom";

import ServiceCard from "../../components/card/ServiceCard";
import AiChatWidget from "../../components/ai/AiChatWidget";
import FeaturedProviderCard from "../../components/card/FeaturedProviderCard";
import {
    getAdminCategories,
    searchServicesFull,
} from "../../api/SearchApi";

import {
    getPersonalizedRecommendations,
} from "../../api/RecommendationApi";

import {
    getCustomerBookings,
} from "../../api/BookingApi";
import {
    getPublicProviderProfile,
} from "../../api/ProviderApi";

import { useAuth } from "../../context/AuthContext";
import { resolveApiUrl } from "../../utils/apiUrl";
import BookedServiceCard from "../../components/card/BookedServiceCard";
/* =====================================================
   BANNER OCEAN - CẤU HÌNH ẢNH TỪ ENV
===================================================== */

// Vite quản lý các ảnh trong thư mục assets/images
const bannerImages = import.meta.glob(
    "../../assets/images/*.{png,jpg,jpeg,webp,avif}",
    {
        eager: true,
        query: "?url",
        import: "default",
    }
);


/* =====================================================
   CẤU HÌNH BANNER OCEAN TỪ BIẾN MÔI TRƯỜNG
===================================================== */

// Banner chính của trang dịch vụ
const bannerFileName =
    import.meta.env.VITE_OCEAN_BANNER_FILE;

const BANNER_IMAGE =
    bannerImages[
        `../../assets/images/${bannerFileName}`
    ] ?? null;

// Banner khám phá dịch vụ quanh bạn
const mapBannerFileName =
    import.meta.env.VITE_OCEAN_MAP_BANNER_FILE;

const MAP_BANNER_IMAGE =
    mapBannerFileName
        ? bannerImages[
            `../../assets/images/${mapBannerFileName}`
          ] ?? null
        : null;

const PREVIEW_SIZE = 12;

// Thay nếu route BookingMap trong AppRoutes của bạn khác.
const MAP_ROUTE = "/user/booking-map";
// =====================================================
// HELPERS
// =====================================================

const toArray = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    if (Array.isArray(data?.data)) return data.data;
    return [];
};

const formatCurrency = (value) => {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return "Liên hệ";
    }

    const amount = Number(value);

    if (!Number.isFinite(amount)) {
        return "Liên hệ";
    }

    return `${amount.toLocaleString("vi-VN")}đ`;
};

const getDateValue = (value) => {
    if (!value) return 0;

    const time = new Date(value).getTime();

    return Number.isFinite(time) ? time : 0;
};

const uniqueServices = (items) => {
    const seen = new Set();

    return items.filter((item) => {
        const id = item?.serviceId ?? item?.id;

        if (id == null || seen.has(String(id))) {
            return false;
        }

        seen.add(String(id));
        return true;
    });
};

// =====================================================
// CHUYỂN SEARCH RESPONSE -> SERVICE CARD
// Đồng bộ với SearchResult.jsx hiện có.
// =====================================================

const normalizeSearchService = (service) => {
    const serviceId = service?.serviceId ?? service?.id;

    const hasDiscount = service?.hasDiscount === true;

    const originalPrice =
        service?.originalMinPrice ??
        service?.minPrice ??
        null;

    const finalPrice =
        hasDiscount
            ? service?.discountedMinPrice ?? service?.minPrice
            : service?.minPrice;

    return {
        ...service,

        id: serviceId,
        serviceId,

        title:
            service?.serviceName ??
            service?.name ??
            service?.title ??
            "Dịch vụ",

        image: resolveApiUrl(
            service?.thumbnail ??
            service?.imageUrl ??
            service?.image
        ) || "",

        isDiscount: hasDiscount,
        hasDiscount,

        discountType: service?.discountType,
        discountValue: service?.discountValue,
        discountEndAt: service?.discountEndAt ?? null,

        discountPercent:
            service?.discountType === "PERCENT"
                ? Number(service?.discountValue ?? 0)
                : null,

        oldPrice:
            hasDiscount && originalPrice != null
                ? formatCurrency(originalPrice)
                : null,

        price:
            finalPrice != null
                ? `Từ ${formatCurrency(finalPrice)}`
                : "Liên hệ",

        rating: Number(service?.ratingAvg ?? 0),
        reviewCount: Number(service?.ratingCount ?? 0),
        bookingCount: Number(service?.bookingCount ?? 0),

        providerAccountStatus:
            service?.providerAccountStatus,

        currentOpen: service?.currentOpen,

        provider: {
            ...(service?.provider || {}),

            profileId:
                service?.providerId ??
                service?.provider?.profileId,

            name:
                service?.providerName ??
                service?.provider?.name ??
                "",

            avatar: resolveApiUrl(
                service?.providerAvatar ??
                service?.providerAvatarUrl ??
                service?.provider?.avatar
            ) || "",
        },
    };
};

// =====================================================
// CHUYỂN RECOMMENDATION RESPONSE -> SERVICE CARD
// =====================================================

const normalizeRecommendation = (service) => {
    const serviceId =
        service?.serviceId ??
        service?.id;

    const priceValue =
        service?.lowestPrice ??
        service?.minPrice ??
        service?.price;

    return {
        ...service,

        id: serviceId,
        serviceId,

        title:
            service?.serviceName ??
            service?.name ??
            service?.title ??
            "Dịch vụ",

        image: resolveApiUrl(
            service?.imageUrl ??
            service?.serviceImage ??
            service?.image
        ) || "",

        price:
            typeof priceValue === "string"
                ? priceValue
                : priceValue != null
                    ? `Từ ${formatCurrency(priceValue)}`
                    : "Liên hệ",

        rating: Number(
            service?.averageRating ??
            service?.ratingAvg ??
            service?.rating ??
            0
        ),

        reviewCount: Number(
            service?.reviewCount ??
            service?.ratingCount ??
            0
        ),

        bookingCount: Number(service?.bookingCount ?? 0),

        isDiscount: Boolean(
            service?.isDiscount ??
            service?.hasDiscount ??
            false
        ),

        provider: {
            ...(service?.provider || {}),

            profileId:
                service?.providerId ??
                service?.provider?.profileId,

            name:
                service?.providerName ??
                service?.provider?.name ??
                "",

            avatar: resolveApiUrl(
                service?.providerAvatarUrl ??
                service?.providerAvatar ??
                service?.provider?.avatar
            ) || "",
        },
    };
};

// =====================================================
// LỊCH SỬ DỊCH VỤ HOÀN THÀNH
// =====================================================

const BOOKED_SERVICES_LIMIT = 8;

const normalizeCompletedBookings = (response) => {
    const bookings = toArray(response);

    const completedBookings = bookings
        .filter((booking) => {
            const status = String(
                booking?.status ?? ""
            ).toUpperCase();

            const serviceId =
                booking?.serviceId ??
                booking?.service?.serviceId;

            return (
                status === "COMPLETED" &&
                serviceId != null
            );
        })
        .map((booking) => ({
            booking,
            completedTime: getDateValue(
                booking?.completedAt ??
                booking?.updatedAt ??
                booking?.createdAt
            ),
        }))
        .sort((a, b) => {
            const timeDifference =
                b.completedTime - a.completedTime;

            if (timeDifference !== 0) {
                return timeDifference;
            }

            return Number(b.booking?.bookingId ?? 0) -
                Number(a.booking?.bookingId ?? 0);
        });

    const seenServiceIds = new Set();
    const recentServices = [];

    for (const { booking } of completedBookings) {
        const serviceId = String(
            booking.serviceId ??
            booking.service.serviceId
        );

        if (seenServiceIds.has(serviceId)) {
            continue;
        }

        seenServiceIds.add(serviceId);
        recentServices.push(booking);

        if (
            recentServices.length >= BOOKED_SERVICES_LIMIT
        ) {
            break;
        }
    }

    return recentServices;
};

// =====================================================
// DANH SÁCH CARD CUỘN NGANG
// =====================================================

function HorizontalServices({
    services = [],
    loading = false,
}) {
    const scrollRef = useRef(null);

    const scroll = (direction) => {
        const element = scrollRef.current;

        if (!element) return;

        element.scrollBy({
            left: direction * element.clientWidth * 0.8,
            behavior: "smooth",
        });
    };

    if (loading) {
        return (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {[1, 2, 3, 4, 5].map((item) => (
                    <div
                        key={item}
                        className="h-[280px] animate-pulse rounded-xl bg-[#E8EFF4]"
                    />
                ))}
            </div>
        );
    }

    if (services.length === 0) {
        return null;
    }

    return (
        <div className="group relative">
            <button
                type="button"
                aria-label="Cuộn dịch vụ sang trái"
                onClick={() => scroll(-1)}
                className="absolute -left-3 top-[42%] z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#DDE5EC] bg-white text-[#2F416D] shadow-md transition hover:bg-[#F5EFEB] md:flex"
            >
                <ChevronLeft size={19} />
            </button>

            <div
                ref={scrollRef}
                className="flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                {services.map((service) => (
                    <div
                        key={service.serviceId}
                        className="w-[185px] shrink-0 snap-start sm:w-[205px] lg:w-[220px]"
                    >
                        <ServiceCard item={service} />
                    </div>
                ))}
            </div>

            <button
                type="button"
                aria-label="Cuộn dịch vụ sang phải"
                onClick={() => scroll(1)}
                className="absolute -right-3 top-[42%] z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-[#DDE5EC] bg-white text-[#2F416D] shadow-md transition hover:bg-[#F5EFEB] md:flex"
            >
                <ChevronRight size={19} />
            </button>
        </div>
    );
}

function OceanBanner() {
    if (!BANNER_IMAGE) {
        return (
            <div className="bg-[#CBD9E6] px-4 py-10 text-center text-[#2F416D]">
                Không tìm thấy ảnh banner Ocean.
            </div>
        );
    }

    return (
        <section
            aria-label="Banner dịch vụ Ocean"
            className="relative w-full"
        >
            {/* Ảnh banner */}
            <div className="h-[220px] w-full overflow-hidden sm:h-[300px] lg:h-[400px]">
                <img
                    src={BANNER_IMAGE}
                    alt="Ocean - Dịch vụ tại nhà"
                    className="block h-full w-full object-cover object-[center_60%]"
                    loading="eager"
                    fetchPriority="high"
                />
            </div>

            {/* Thanh tìm kiếm chồng lên banner */}
            <div
                id="ocean-banner-search-slot"
                className="
                    absolute inset-x-0 -bottom-5 z-[60]
                    px-4 sm:px-6
                "
            />
        </section>
    );
}

/* =====================================================
   BANNER KHÁM PHÁ DỊCH VỤ QUANH BẠN
===================================================== */

function MapDiscoveryBanner({ onOpenMap }) {
    return (
        <section
            aria-label="Khám phá dịch vụ quanh bạn"
            className="
                group relative left-1/2
                w-screen -translate-x-1/2
                overflow-hidden
                bg-[#2F416D]
            "
        >
            {/* ẢNH NỀN TỪ BIẾN MÔI TRƯỜNG */}
            {MAP_BANNER_IMAGE && (
                <img
                    src={MAP_BANNER_IMAGE}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    className="
                        absolute inset-0
                        h-full w-full
                        object-cover object-center
                    "
                />
            )}

            {/* LỚP PHỦ NHẸ ĐỂ CHỮ TRẮNG NỔI BẬT */}
            <div
                className="
                    pointer-events-none
                    absolute inset-0
                    bg-gradient-to-r
                    from-[#172B45]/55
                    via-[#172B45]/15
                    to-[#172B45]/10
                "
            />
            {/* NỘI DUNG CĂN THEO TRANG CHỦ */}
            <div
                className="
                    relative z-10
                    mx-auto flex w-full
                    max-w-[1500px]

                    min-h-[155px]
                    flex-col justify-center
                    gap-4 px-4 py-5

                    sm:min-h-[175px]
                    sm:flex-row
                    sm:items-center
                    sm:justify-between
                    sm:px-6

                    lg:min-h-[190px]
                    xl:px-16
                "
            >
                {/* CHỮ BÊN TRÁI */}
                <div className="min-w-0">
                    <h2
                        className="
                            text-[24px] font-bold
                            leading-[1.15]
                            tracking-[-0.02em]
                            text-white

                            sm:text-[30px]
                            lg:text-[35px]

                            drop-shadow-[0_2px_8px_rgba(0,0,0,0.15)]
                        "
                    >
                        Khám phá dịch vụ
                        <span className="block">
                            quanh bạn
                        </span>
                    </h2>

                    {/* GẠCH MÀU SAN HÔ */}
                    <div
                        className="
                            mt-3 h-[3px] w-[65px]
                            rounded-sm bg-[#FF9379]
                            sm:w-[75px]
                        "
                    />
                </div>
   
                {/* NÚT XEM BẢN ĐỒ */}
                <button
                    type="button"
                    onClick={onOpenMap}
                    className="
                        group/map
                        inline-flex h-[42px]
                        w-fit shrink-0
                        items-center justify-center gap-2.5
                        rounded-full

                        border-2 border-white/85
                        bg-white px-4
                        text-[#2F416D]

                        shadow-[0_5px_16px_rgba(18,38,60,0.20)]
                        transition-all duration-300

                        hover:-translate-y-0.5
                        hover:shadow-[0_8px_20px_rgba(18,38,60,0.28)]
                        active:scale-[0.98]

                        sm:h-[48px]
                        sm:px-5
                    "
                >
                    <MapPinned
                        size={19}
                        strokeWidth={1.9}
                        className="shrink-0 text-[#587C8D]"
                    />

                    <span className="h-[21px] w-px bg-[#8FC6CF]" />

                    <span className="whitespace-nowrap text-[13px] font-bold tracking-tight sm:text-[15px]">
                        Xem bản đồ
                    </span>

                    <ChevronRight
                        size={19}
                        strokeWidth={2.3}
                        className="
                            shrink-0
                            transition-transform duration-300
                            group-hover/map:translate-x-1
                        "
                    />
                </button>

            </div>
        </section>
    );
}


// =====================================================
// DANH MỤC HỆ THỐNG
// =====================================================

function CategorySection({
    categories = [],
    onSelect,
    loading = false,
}) {
    const scrollRef = useRef(null);
    const trackRef = useRef(null);
    const isAnimatingRef = useRef(false);
    const animationTimerRef = useRef(null);

    const [activeCategory, setActiveCategory] = useState(null);

    // Chuẩn hóa dữ liệu danh mục thật từ API Admin
    const normalizedCategories = useMemo(() => {
        return categories
            .map((category) => ({
                id:
                    category?.categoryId ??
                    category?.adminCategoryId ??
                    category?.id,

                name:
                    category?.name ??
                    category?.categoryName ??
                    "Danh mục",
            }))
            .filter((category) => category.id != null);
    }, [categories]);

    const count = normalizedCategories.length;

    // Tạo 3 bản sao để có thể cuộn nối tiếp vô hạn
    const repeatedCategories = useMemo(() => {
        if (count === 0) return [];

        return [
            ...normalizedCategories,
            ...normalizedCategories,
            ...normalizedCategories,
        ];
    }, [normalizedCategories, count]);

    // Độ rộng chính xác của một nhóm danh mục
    const getGroupWidth = useCallback(() => {

        const track = trackRef.current;

        if (!track || count === 0) {
            return 0;
        }

        const first = track.children[0];

        const nextGroup = track.children[count];

        if (!first || !nextGroup) {
            return 0;
        }

        return (
            nextGroup.offsetLeft -
            first.offsetLeft
        );

    }, [count]);

    // Khi cuộn đến bản sao ngoài cùng,
    // chuyển vô hình về bản sao ở giữa
    const normalizeScrollPosition = () => {
        const container = scrollRef.current;
        const groupWidth = getGroupWidth();

        if (!container || !groupWidth) return;

        const current = container.scrollLeft;

        if (current < groupWidth * 0.5) {
            container.scrollTo({
                left: current + groupWidth,
                behavior: "instant",
            });
        } else if (current >= groupWidth * 1.5) {
            container.scrollTo({
                left: current - groupWidth,
                behavior: "instant",
            });
        }
    };

    // Khởi tạo ở bản sao giữa
    useEffect(() => {

        const container = scrollRef.current;

        if (
            !container ||
            loading ||
            count === 0
        ) {
            return;
        }

        const frame = requestAnimationFrame(() => {

            const groupWidth = getGroupWidth();

            container.scrollTo({
                left: groupWidth,
                behavior: "instant",
            });
        });

        return () => {
            cancelAnimationFrame(frame);
        };

    }, [
        count,
        loading,
        normalizedCategories,
        getGroupWidth,
    ]);

    // Cuộn theo từng danh mục, không nhảy cả nhóm
    const scrollCategories = (direction) => {
        const container = scrollRef.current;
        const track = trackRef.current;

        if (!container || !track || count === 0) return;
        if (isAnimatingRef.current) return;

        const groupWidth = getGroupWidth();
        if (!groupWidth) return;

        // Xác định kích thước trung bình mỗi danh mục
        const itemWidth = groupWidth / count;

        isAnimatingRef.current = true;

        container.scrollBy({
            left: direction * itemWidth,
            behavior: "smooth",
        });

        if (animationTimerRef.current) {
            clearTimeout(animationTimerRef.current);
        }

        animationTimerRef.current = setTimeout(() => {
            normalizeScrollPosition();
            isAnimatingRef.current = false;
        }, 450);
    };

    // Cập nhật khi cuộn bằng chuột hoặc cảm ứng
    const handleScroll = () => {
        if (!isAnimatingRef.current) {
            normalizeScrollPosition();
        }
    };

    // Dọn dẹp timer
    useEffect(() => {
        return () => {
            if (animationTimerRef.current) {
                clearTimeout(animationTimerRef.current);
            }
        };
    }, []);

    if (loading) {
        return (
            <div className="w-full py-5">
                <div className="h-12 w-full animate-pulse rounded-lg bg-[#EAF1F5]" />
            </div>
        );
    }

    if (count === 0) return null;

    return (
        <section className="w-full py-4">
            <div className="flex w-full items-center gap-3 sm:gap-4">

                {/* MŨI TÊN TRÁI */}
                <button
                    type="button"
                    onClick={() => scrollCategories(-1)}
                    aria-label="Danh mục trước"
                    className="
                        flex h-9 w-9 shrink-0
                        items-center justify-center
                        rounded-full
                        border border-[#DDE5EC]
                        bg-white text-[#2F416D]
                        transition-all duration-200
                        hover:border-[#587C8D]
                        hover:bg-[#CBD9E6]/40
                        hover:shadow-sm
                    "
                >
                    <ChevronLeft size={18} />
                </button>

                {/* DANH MỤC CUỘN VÒNG VÔ HẠN */}
                <div
                    ref={scrollRef}
                    onScroll={handleScroll}
                    className="
                        min-w-0 flex-1 overflow-x-auto
                        [scrollbar-width:none]
                        [&::-webkit-scrollbar]:hidden
                    "
                >
                    <div
                        ref={trackRef}
                        className="
                            flex w-max items-center
                            gap-5 sm:gap-8 lg:gap-10
                            border-b border-[#DDE5EC]/60
                        "
                    >
                        {repeatedCategories.map((category, index) => {
                            const isActive =
                                String(activeCategory) ===
                                String(category.id);

                            return (
                                <button
                                    type="button"
                                    key={`${category.id}-${index}`}
                                    onClick={() => {
                                        setActiveCategory(category.id);
                                        onSelect(category.id);
                                    }}
                                    className={`
                                        group relative shrink-0
                                        min-w-[135px]
                                        px-5 pb-4 pt-3
                                        text-center
                                        text-[13px] font-bold
                                        tracking-[0.01em]
                                        text-[#2F416D]
                                        transition-all duration-300 ease-out

                                        hover:-translate-y-0.5
                                        hover:text-[#587C8D]

                                        ${isActive
                                            ? "text-[#2F416D]"
                                            : ""
                                        }
                                    `}
                                >
                                    {category.name}

                                    {/* GẠCH CHÂN HOVER */}
                                    <span
                                        className={`
                                            absolute bottom-0 left-1/2
                                            h-[3px] w-[60%]
                                            -translate-x-1/2
                                            rounded-full bg-[#587C8D]
                                            transition-all duration-300 ease-out

                                            ${isActive
                                                ? "scale-x-100 opacity-100"
                                                : "scale-x-0 opacity-0 group-hover:scale-x-100 group-hover:opacity-100"
                                            }
                                        `}
                                    />
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* MŨI TÊN PHẢI */}
                <button
                    type="button"
                    onClick={() => scrollCategories(1)}
                    aria-label="Danh mục tiếp theo"
                    className="
                        flex h-9 w-9 shrink-0
                        items-center justify-center
                        rounded-full
                        border border-[#DDE5EC]
                        bg-white text-[#2F416D]
                        transition-all duration-200
                        hover:border-[#587C8D]
                        hover:bg-[#CBD9E6]/40
                        hover:shadow-sm
                    "
                >
                    <ChevronRight size={18} />
                </button>
            </div>
        </section>
    );
}

// =====================================================
// ƯU ĐÃI - CARD NGANG GỌN
// =====================================================

function PromotionSection({
    services = [],
    onViewAll,
}) {
    // Không có dịch vụ giảm giá thì ẩn mục
    if (services.length === 0) return null;

    return (
        <section
            className="
                relative left-1/2
                w-screen -translate-x-1/2
                bg-[#2F416D]
                py-8 sm:py-10
            "
        >
            <div
                className="
                    mx-auto w-full max-w-[1500px]
                    px-4 sm:px-6 xl:px-16
                "
            >
                {/* TIÊU ĐỀ CĂN GIỮA */}
                <div className="mb-7 flex items-center justify-center gap-4">
                    <div className="hidden h-px w-16 bg-white/35 sm:block" />

                    <h2 className="text-center text-[22px] font-bold tracking-tight text-white sm:text-[26px]">
                        Đang giảm giá
                    </h2>

                    <div className="hidden h-px w-16 bg-white/35 sm:block" />
                </div>

                {/* DÙNG SERVICE CARD HIỆN TẠI */}
                <HorizontalServices
                    services={services}
                    loading={false}
                />

                {/* XEM TẤT CẢ */}
                <div className="mt-5 flex justify-end">
                    <button
                        type="button"
                        onClick={onViewAll}
                        className="
                            group inline-flex items-center
                            gap-2 text-[12px] font-semibold
                            text-white transition-colors
                            hover:text-[#CBD9E6]
                        "
                    >
                        Xem tất cả

                        <ArrowRight
                            size={16}
                            className="
                                transition-transform duration-200
                                group-hover:translate-x-1
                            "
                        />
                    </button>
                </div>
            </div>
        </section>
    );
}


// =====================================================
// DỊCH VỤ ĐÃ ĐẶT
// =====================================================

function BookedServicesSection({
    bookings = [],
    loading = false,
}) {
    const scrollRef = useRef(null);

    const scroll = (direction) => {
        const element = scrollRef.current;
        if (!element) return;

        element.scrollBy({
            left: direction * 350,
            behavior: "smooth",
        });
    };

    // Không hiển thị khi chưa có dịch vụ đã sử dụng
    if (!loading && bookings.length === 0) {
        return null;
    }

    return (
        <section
            className="
                relative left-1/2
                w-screen -translate-x-1/2
                bg-[#E8F0F5]
                py-8 sm:py-10
            "
        >
            {/* NỘI DUNG CĂN THEO TRANG CHÍNH */}
            <div
                className="
                    mx-auto w-full max-w-[1500px]
                    px-4 sm:px-6 xl:px-16
                "
            >
                {/* TIÊU ĐỀ ĐỒNG BỘ VỚI CÓ THỂ BẠN SẼ THÍCH */}
                <div className="mb-7 flex items-center justify-center gap-4">
                    <div className="hidden h-px w-16 bg-[#CBD9E6] sm:block" />

                    <h2
                        className="
                            text-center text-[22px]
                            font-bold tracking-tight
                            text-[#2F416D]
                            sm:text-[26px]
                        "
                    >
                        Dịch vụ đã đặt
                    </h2>

                    <div className="hidden h-px w-16 bg-[#CBD9E6] sm:block" />
                </div>

                {/* DANH SÁCH DỊCH VỤ */}
                {loading ? (
                    <div className="grid grid-cols-1 gap-4 overflow-hidden sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {Array.from({ length: 4 }, (_, index) => (
                            <div
                                key={index}
                                className="
                                    h-[98px] w-full
                                    animate-pulse
                                    rounded-xl bg-white/80
                                "
                            />
                        ))}
                    </div>
                ) : (
                    <div className="relative">
                        {/* CARD NGANG */}
                        <div
                            ref={scrollRef}
                            className="
                                flex gap-4
                                overflow-x-auto
                                scroll-smooth
                                pb-3
                                [scrollbar-width:none]
                                [&::-webkit-scrollbar]:hidden
                            "
                        >
                            {bookings.map((booking) => (
                                <div
                                    key={
                                        booking.serviceId ??
                                        booking.service?.serviceId
                                    }
                                    className="
                                        w-[300px] shrink-0
                                        sm:w-[340px]
                                    "
                                >
                                    <BookedServiceCard booking={booking} />
                                </div>
                            ))}
                        </div>

                        {/* MŨI TÊN ĐIỀU HƯỚNG */}
                        {bookings.length > 1 && (
                            <div className="mt-2 flex items-center justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => scroll(-1)}
                                    aria-label="Dịch vụ trước"
                                    className="
                                        flex h-8 w-8
                                        items-center justify-center
                                        rounded-full
                                        border border-[#CBD9E6]
                                        bg-white text-[#2F416D]
                                        transition-all duration-200
                                        hover:border-[#587C8D]
                                        hover:bg-[#CBD9E6]
                                    "
                                >
                                    <ChevronLeft size={17} />
                                </button>

                                <button
                                    type="button"
                                    onClick={() => scroll(1)}
                                    aria-label="Dịch vụ tiếp theo"
                                    className="
                                        flex h-8 w-8
                                        items-center justify-center
                                        rounded-full
                                        border border-[#CBD9E6]
                                        bg-white text-[#2F416D]
                                        transition-all duration-200
                                        hover:border-[#587C8D]
                                        hover:bg-[#CBD9E6]
                                    "
                                >
                                    <ChevronRight size={17} />
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}

// =====================================================
// XẾP HẠNG NHÀ CUNG CẤP
// Dựa trên thống kê thật của Provider Service
// =====================================================

const FEATURED_PROVIDER_LIMIT = 8;
const FEATURED_PROVIDER_CANDIDATES = 24;

const getFeaturedProviderScore = (provider) => {
    const rating = Math.max(
        0,
        Math.min(5, Number(provider.ratingAvg ?? 0))
    );

    const reviews = Math.max(
        0,
        Number(provider.ratingCount ?? 0)
    );

    const completed = Math.max(
        0,
        Number(provider.bookingCount ?? 0)
    );

    // Điều chỉnh điểm sao theo số lượng đánh giá.
    // Ít đánh giá sẽ không được ưu tiên quá mức.
    const priorRating = 4;
    const priorReviews = 5;

    const adjustedRating =
        (
            reviews * rating +
            priorReviews * priorRating
        ) / (reviews + priorReviews);

    // Giảm lợi thế quá lớn của provider có nhiều đơn.
    const experienceScore =
        Math.min(
            1,
            Math.log1p(completed) / Math.log1p(100)
        );

    return (
        (adjustedRating / 5) * 0.7 +
        experienceScore * 0.3
    );
};

const normalizeFeaturedProvider = (provider) => {
    if (!provider || typeof provider !== "object") {
        return null;
    }

    const profileId = Number(provider.profileId);

    if (!Number.isInteger(profileId) || profileId <= 0) {
        return null;
    }

    const ratingAvg = Number(provider.ratingAvg);
    const ratingCount = Number(provider.ratingCount);
    const bookingCount = Number(provider.bookingCount);

    if (
        !Number.isFinite(ratingAvg) ||
        !Number.isFinite(ratingCount) ||
        !Number.isFinite(bookingCount)
    ) {
        return null;
    }

    const status = String(
        provider.accountStatus ??
        provider.status ??
        ""
    ).toUpperCase();

    if (
        status === "SUSPENDED" ||
        status === "INACTIVE" ||
        status === "BANNED" ||
        provider.isActive === false
    ) {
        return null;
    }

    // Ngưỡng khởi đầu vừa phải cho hệ thống có ít dữ liệu.
    if (
        ratingAvg < 4 ||
        ratingCount < 1 ||
        bookingCount < 1
    ) {
        return null;
    }

    const normalized = {
        ...provider,
        profileId,
        ratingAvg,
        ratingCount,
        bookingCount,
    };

    return {
        ...normalized,
        featuredScore: getFeaturedProviderScore(normalized),
    };
};

// =====================================================
// DANH SÁCH NHÀ CUNG CẤP CUỘN NGANG
// =====================================================

function FeaturedProvidersCarousel({ providers = [] }) {
    const scrollRef = useRef(null);

    const scroll = (direction) => {
        const element = scrollRef.current;

        if (!element) return;

        element.scrollBy({
            left: direction * element.clientWidth * 0.8,
            behavior: "smooth",
        });
    };

    if (providers.length === 0) return null;

    return (
        <div className="group relative min-w-0">
            <div
                ref={scrollRef}
                className="
                    flex snap-x snap-mandatory
                    items-stretch gap-3
                    overflow-x-auto scroll-smooth pb-3
                    [scrollbar-width:none]
                    [&::-webkit-scrollbar]:hidden
                "
            >
                {providers.map((provider) => (
                    <div
                        key={provider.profileId}
                        className="
                            w-[170px] shrink-0 snap-start
                            sm:w-[185px] lg:w-[195px]
                        "
                    >
                        <FeaturedProviderCard
                            provider={provider}
                        />
                    </div>
                ))}
            </div>

            {providers.length > 1 && (
                <>
                    <button
                        type="button"
                        onClick={() => scroll(-1)}
                        aria-label="Nhà cung cấp trước"
                        className="
                            absolute -left-3 top-1/2 z-10
                            hidden h-9 w-9 -translate-y-1/2
                            items-center justify-center
                            rounded-full border border-[#DDE5EC]
                            bg-white text-[#2F416D]
                            shadow-md transition
                            hover:bg-[#CBD9E6]
                            md:flex
                        "
                    >
                        <ChevronLeft size={19} />
                    </button>

                    <button
                        type="button"
                        onClick={() => scroll(1)}
                        aria-label="Nhà cung cấp tiếp theo"
                        className="
                            absolute -right-3 top-1/2 z-10
                            hidden h-9 w-9 -translate-y-1/2
                            items-center justify-center
                            rounded-full border border-[#DDE5EC]
                            bg-white text-[#2F416D]
                            shadow-md transition
                            hover:bg-[#CBD9E6]
                            md:flex
                        "
                    >
                        <ChevronRight size={19} />
                    </button>
                </>
            )}
        </div>
    );
}


function OceanCommitments() {
    const commitments = [
        {
            icon: ShieldCheck,
            title: "DỊCH VỤ UY TÍN",
            description:
                "Kết nối với các nhà cung cấp dịch vụ đáng tin cậy.",
        },
        {
            icon: Award,
            title: "CHẤT LƯỢNG TỐT",
            description:
                "Đánh giá dựa trên trải nghiệm thực tế của khách hàng.",
        },
        {
            icon: Handshake,
            title: "TIỆN LỢI, LINH HOẠT",
            description:
                "Đặt dịch vụ nhanh chóng, phù hợp nhu cầu của bạn.",
        },
    ];

    return (
        <section
            aria-label="Giá trị của Ocean"
            className="w-full py-5 sm:py-7"
        >
            <div
                className="
                    mx-auto w-full max-w-[1100px]
                    overflow-hidden rounded-[14px]
                    bg-[#CBD9E6]
                    px-3 py-4 sm:px-6 sm:py-5
                "
            >
                <div className="grid grid-cols-1 sm:grid-cols-3">
                    {commitments.map(
                        ({ icon: Icon, title, description }, index) => (
                            <div
                                key={title}
                                className={`
                                    flex min-w-0 flex-col
                                    items-center justify-center
                                    px-4 py-4 text-center
                                    ${
                                        index > 0
                                            ? "border-t border-[#91A7BC]/60 sm:border-l sm:border-t-0"
                                            : ""
                                    }
                                `}
                            >
                                {/* ICON CĂN CHÍNH GIỮA CỘT */}
                                <div
                                    className="
                                        mx-auto mb-2 flex
                                        h-9 w-9 shrink-0
                                        items-center justify-center
                                    "
                                >
                                    <Icon
                                        size={29}
                                        strokeWidth={1.7}
                                        className="block text-[#2F416D]"
                                    />
                                </div>

                                {/* TIÊU ĐỀ */}
                                <h3
                                    className="
                                        w-full text-center
                                        text-[12px] font-bold
                                        leading-[18px]
                                        tracking-[0.01em]
                                        text-[#2F416D]
                                    "
                                >
                                    {title}
                                </h3>

                                {/* MÔ TẢ */}
                                <p
                                    className="
                                        mx-auto mt-1.5
                                        max-w-[220px]
                                        text-center
                                        text-[11px] leading-[17px]
                                        text-[#587C8D]
                                    "
                                >
                                    {description}
                                </p>
                            </div>
                        )
                    )}
                </div>
            </div>
        </section>
    );
}

// =====================================================
// HOME - TRANG DỊCH VỤ
// =====================================================

export default function Home() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [categories, setCategories] = useState([]);
    const [loadingCategories, setLoadingCategories] = useState(true);

    const recommendationCustomerId =
        user?.authId ??
        localStorage.getItem("authId");

    const [recommendationState, setRecommendationState] =
        useState(() => ({
            customerId: recommendationCustomerId,
            services: [],
            loading: Boolean(recommendationCustomerId),
        }));

    if (
        recommendationState.customerId !==
        recommendationCustomerId
    ) {
        setRecommendationState({
            customerId: recommendationCustomerId,
            services: [],
            loading: Boolean(recommendationCustomerId),
        });
    }

    const recommendedServices =
        recommendationState.services;

    const loadingRecommended =
        recommendationState.loading;

    const [promotionServices, setPromotionServices] = useState([]);

    const [popularServices, setPopularServices] = useState([]);
    const [featuredProviders, setFeaturedProviders] = useState([]);
    const bookedCustomerId = recommendationCustomerId;

    const [bookedState, setBookedState] = useState(() => ({
        customerId: bookedCustomerId,
        services: [],
        loading: Boolean(bookedCustomerId),
    }));

    if (bookedState.customerId !== bookedCustomerId) {
        setBookedState({
            customerId: bookedCustomerId,
            services: [],
            loading: Boolean(bookedCustomerId),
        });
    }

    const bookedServices = bookedState.services;
    const loadingBooked = bookedState.loading;


    const handleOpenMap = () => {
        navigate(MAP_ROUTE);
    };

    const handleSelectCategory = (categoryId) => {
        if (categoryId == null) return;

        navigate(
            `/user/categories/${encodeURIComponent(categoryId)}`
        );
    };

    const handleViewPromotions = () => {
        navigate("/user/search", {
            state: {
                from: "ocean-services",
                hasDiscount: true,
            },
        });
    };

    // =================================================
    // LOAD DANH MỤC THẬT
    // =================================================

    useEffect(() => {
        let mounted = true;

        const loadCategories = async () => {
            try {
                const response = await getAdminCategories();

                if (mounted) {
                    setCategories(toArray(response));
                }
            } catch (error) {
                console.error("LOAD CATEGORIES ERROR:", error);

                if (mounted) {
                    setCategories([]);
                }
            } finally {
                if (mounted) {
                    setLoadingCategories(false);
                }
            }
        };

        void loadCategories();

        return () => {
            mounted = false;
        };
    }, []);

    // =================================================
    // LOAD RECOMMENDATION THẬT
    // =================================================

    // =================================================
    // LOAD RECOMMENDATION
    // =================================================

    useEffect(() => {

        if (!recommendationCustomerId) {
            return;
        }

        let active = true;

        getPersonalizedRecommendations(
            Number(recommendationCustomerId),
            0,
            PREVIEW_SIZE
        )
            .then((response) => {

                if (!active) {
                    return;
                }

                const normalized = uniqueServices(
                    toArray(response)
                        .map(normalizeRecommendation)
                        .filter(
                            (item) => item.serviceId != null
                        )
                );

                setRecommendationState({
                    customerId: recommendationCustomerId,

                    services: normalized,

                    loading: false,
                });
            })
            .catch((error) => {

                if (!active) {
                    return;
                }

                console.error(
                    "LOAD RECOMMENDATIONS ERROR:",
                    error
                );

                setRecommendationState({
                    customerId: recommendationCustomerId,

                    services: [],

                    loading: false,
                });
            });

        return () => {

            active = false;
        };

    }, [recommendationCustomerId]);

    // =================================================
    // LOAD ƯU ĐÃI THẬT
    // =================================================

    useEffect(() => {
        let mounted = true;
        const controller = new AbortController();
        const loadPromotions = async () => {
            try {
                const response = await searchServicesFull({
                    keyword: "",
                    adminCategoryId: null,
                    providerIds: [],
                    provinceCode: null,
                    communeCode: null,

                    minPrice: null,
                    maxPrice: null,

                    hasDiscount: true,
                    sortBy: "POPULAR",

                    page: 0,
                    size: PREVIEW_SIZE,
                }, { signal: controller.signal });

                if (!mounted || controller.signal.aborted) return;

                const services = uniqueServices(
                    toArray(response)
                        .filter((item) => item.hasDiscount === true)
                        .map(normalizeSearchService)
                        .filter((item) => item.serviceId != null)
                );

                if (mounted) {
                    setPromotionServices(services);
                }
            } catch (error) {
                if (!mounted || controller.signal.aborted || error?.code === "ERR_CANCELED") return;

                console.error("LOAD PROMOTIONS ERROR:", error);

                if (mounted) {
                    setPromotionServices([]);
                }
            }
        };
        void loadPromotions();

        return () => {
            mounted = false;
            controller.abort();
        };
    }, []);

    // =================================================
    // LOAD DỊCH VỤ PHỔ BIẾN THẬT
    // =================================================

    useEffect(() => {
        let mounted = true;
        const controller = new AbortController();

        const loadPopular = async () => {
            try {
                const response = await searchServicesFull({
                    keyword: "",
                    adminCategoryId: null,
                    providerIds: [],
                    provinceCode: null,
                    communeCode: null,

                    minPrice: null,
                    maxPrice: null,

                    hasDiscount: false,
                    sortBy: "POPULAR",

                    page: 0,
                    size: PREVIEW_SIZE,
                }, { signal: controller.signal });

                if (!mounted || controller.signal.aborted) return;

                // Backend đã sắp xếp bookingCount DESC
                // trên toàn bộ kết quả trước khi phân trang.
                const services = uniqueServices(
                    toArray(response)
                        .filter((service) => {
                            const bookingCount = Number(
                                service.bookingCount ?? 0
                            );

                            return (
                                service.serviceId != null &&
                                Number.isFinite(bookingCount) &&
                                bookingCount > 0
                            );
                        })
                        .map(normalizeSearchService)
                );

                if (mounted) {
                    setPopularServices(services);
                }
            } catch (error) {
                if (!mounted || controller.signal.aborted || error?.code === "ERR_CANCELED") return;

                console.error(
                    "LOAD POPULAR SERVICES ERROR:",
                    error
                );

                if (mounted) {
                    setPopularServices([]);
                }
            }
        };

        void loadPopular();

        return () => {
            mounted = false;
            controller.abort();
        };
    }, []);

    // =====================================================
    // LOAD NHÀ CUNG CẤP NỔI BẬT - DỮ LIỆU THẬT
    // =====================================================

    useEffect(() => {
        let mounted = true;
        const controller = new AbortController();

        const loadFeaturedProviders = async () => {
            try {
                // Tìm các provider có dịch vụ đang được đặt.
                // Đây là nguồn ứng viên, chưa phải số liệu provider.
                const response = await searchServicesFull({
                    keyword: "",
                    adminCategoryId: null,
                    providerIds: [],
                    provinceCode: null,
                    communeCode: null,
                    minPrice: null,
                    maxPrice: null,
                    hasDiscount: false,
                    sortBy: "POPULAR",
                    page: 0,
                    size: 80,
                }, { signal: controller.signal });

                if (!mounted || controller.signal.aborted) return;

                const seen = new Set();
                const candidateIds = [];

                for (const service of toArray(response)) {
                    const count = Number(service.bookingCount ?? 0);
                    const id = Number(service.providerId);

                    if (
                        !Number.isInteger(id) ||
                        id <= 0 ||
                        !Number.isFinite(count) ||
                        count <= 0 ||
                        seen.has(id)
                    ) {
                        continue;
                    }

                    const accountStatus = String(
                        service.providerAccountStatus ?? ""
                    ).toUpperCase();

                    if (accountStatus === "SUSPENDED") {
                        continue;
                    }

                    seen.add(id);
                    candidateIds.push(id);

                    if (
                        candidateIds.length >=
                        FEATURED_PROVIDER_CANDIDATES
                    ) {
                        break;
                    }
                }

                if (candidateIds.length === 0) {
                    if (mounted) setFeaturedProviders([]);
                    return;
                }

                // Lấy hồ sơ provider thật.
                // allSettled để lỗi một provider không làm hỏng cả mục.
                const results = await Promise.allSettled(
                    candidateIds.map((id) =>
                        getPublicProviderProfile(id)
                    )
                );

                if (!mounted || controller.signal.aborted) return;

                const providers = results
                    .filter(
                        (result) =>
                            result.status === "fulfilled"
                    )
                    .map((result) =>
                        normalizeFeaturedProvider(result.value)
                    )
                    .filter(Boolean)
                    .sort(
                        (a, b) =>
                            b.featuredScore - a.featuredScore ||
                            b.bookingCount - a.bookingCount ||
                            a.profileId - b.profileId
                    )
                    .slice(0, FEATURED_PROVIDER_LIMIT);

                if (mounted) {
                    setFeaturedProviders(providers);
                }
            } catch (error) {
                if (!mounted || controller.signal.aborted || error?.code === "ERR_CANCELED") return;

                console.error(
                    "LOAD FEATURED PROVIDERS ERROR:",
                    error
                );

                if (mounted) {
                    setFeaturedProviders([]);
                }
            }
        };

        void loadFeaturedProviders();

        return () => {
            mounted = false;
            controller.abort();
        };
    }, []);

    // =================================================
    // LOAD DỊCH VỤ ĐÃ ĐẶT THẬT
    // =================================================

    useEffect(() => {
        if (!bookedCustomerId) {
            return;
        }

        const controller = new AbortController();
        let active = true;

        getCustomerBookings(
            Number(bookedCustomerId),
            { signal: controller.signal }
        )
            .then((response) => {
                if (!active || controller.signal.aborted) {
                    return;
                }

                setBookedState({
                    customerId: bookedCustomerId,
                    services: normalizeCompletedBookings(response),
                    loading: false,
                });
            })
            .catch((error) => {
                if (
                    !active ||
                    controller.signal.aborted ||
                    error?.code === "ERR_CANCELED"
                ) {
                    return;
                }

                console.error("[BOOKED SERVICES] Lỗi tải:", error);

                setBookedState({
                    customerId: bookedCustomerId,
                    services: [],
                    loading: false,
                });
            });

        return () => {
            active = false;
            controller.abort();
        };
    }, [bookedCustomerId]);

    // =================================================
    // DANH SÁCH ĐỀ XUẤT
    // =================================================
    const visibleRecommendations =
        recommendedServices;

    const visiblePopular = popularServices;

    // =================================================
    // GIAO DIỆN
    // =================================================


    return (
        <>
            <div className="min-h-screen bg-[#F5EFEB]/50 pb-14 text-[#2F416D]">

                {/* BANNER OCEAN - FULL CHIỀU NGANG */}
                <OceanBanner />

                {/* NỘI DUNG TRANG DỊCH VỤ */}
                <main className="mx-auto max-w-[1500px] space-y-8 px-4 pt-12 sm:px-6 xl:px-16">

                    {/* DANH MỤC HỆ THỐNG */}
                    <CategorySection
                        categories={categories}
                        loading={loadingCategories}
                        onSelect={handleSelectCategory}
                    />

                    {/* =========================================
                        CÓ THỂ BẠN SẼ THÍCH
                    ========================================= */}

                    {(loadingRecommended ||
                        visibleRecommendations.length > 0) && (
                        <section className="w-full py-5">

                            {/* Tiêu đề nằm giữa */}
                            <div className="mb-7 flex items-center justify-center gap-4">

                                <div className="hidden h-px w-16 bg-[#CBD9E6] sm:block" />

                                <h2 className="text-center text-[22px] font-bold tracking-tight text-[#2F416D] sm:text-[26px]">
                                    Có thể bạn sẽ thích
                                </h2>

                                <div className="hidden h-px w-16 bg-[#CBD9E6] sm:block" />

                            </div>

                            {/* Card dịch vụ từ Recommendation API */}
                            <HorizontalServices
                                services={visibleRecommendations}
                                loading={loadingRecommended}
                            />

                        </section>
                    )}

                    <div className="!mt-8">
                        {/* DỊCH VỤ ĐÃ ĐẶT */}
                        <BookedServicesSection
                            bookings={bookedServices}
                            loading={loadingBooked}
                        />

                        {/* BANNER KHÁM PHÁ BẢN ĐỒ */}
                        <MapDiscoveryBanner
                            onOpenMap={handleOpenMap}
                        />

                        {/* ĐANG GIẢM GIÁ */}
                        <PromotionSection
                            services={promotionServices}
                            onViewAll={handleViewPromotions}
                        />

                        {/* DỊCH VỤ ĐƯỢC ĐẶT NHIỀU */}
                        {visiblePopular.length > 0 && (
                            <section
                                className="
                                    relative left-1/2
                                    w-screen -translate-x-1/2
                                    bg-[#F0F5F8]
                                    py-8 sm:py-10
                                "
                            >
                                <div className="mx-auto w-full max-w-[1500px] px-4 sm:px-6 xl:px-16">

                                    {/* TIÊU ĐỀ */}
                                    <div className="mb-7 flex items-center justify-center gap-4">
                                        <div className="hidden h-px w-16 bg-[#CBD9E6] sm:block" />

                                        <h2 className="text-center text-[22px] font-bold tracking-tight text-[#2F416D] sm:text-[26px]">
                                            Dịch vụ được đặt nhiều
                                        </h2>

                                        <div className="hidden h-px w-16 bg-[#CBD9E6] sm:block" />
                                    </div>

                                    {/* DANH SÁCH DỊCH VỤ */}
                                    <HorizontalServices
                                        services={visiblePopular}
                                        loading={false}
                                    />
                                </div>
                            </section>
                        )}
                    </div>
                    
                    {/* =====================================================
                        NHÀ CUNG CẤP NỔI BẬT - DỮ LIỆU THẬT
                    ===================================================== */}

                    {featuredProviders.length > 0 && (
                        <section
                            className="
                                relative left-1/2
                                w-screen -translate-x-1/2
                                bg-[#F5EFEB]
                                py-8 sm:py-10
                            "
                        >
                            <div
                                className="
                                    mx-auto w-full max-w-[1500px]
                                    px-4 sm:px-6 xl:px-16
                                "
                            >
                                {/* TIÊU ĐỀ ĐỒNG BỘ */}
                                <div className="mb-7 flex items-center justify-center gap-4">
                                    <div className="hidden h-px w-16 bg-[#CBD9E6] sm:block" />

                                    <h2
                                        className="
                                            text-center text-[22px]
                                            font-bold tracking-tight
                                            text-[#2F416D]
                                            sm:text-[26px]
                                        "
                                    >
                                        Nhà cung cấp nổi bật
                                    </h2>

                                    <div className="hidden h-px w-16 bg-[#CBD9E6] sm:block" />
                                </div>

                                <FeaturedProvidersCarousel
                                    providers={featuredProviders}
                                />
                            </div>
                        </section>
                    )}

                    {/* CAM KẾT TỪ OCEAN */}
                    <OceanCommitments />    
                </main>
            </div>

            <AiChatWidget mode="customer" />
        </>
    );
}
