
import {
    ArrowRight,
    ChevronLeft,
    ChevronRight,
    Compass,
    Flame,
    History,
    LayoutGrid,
    MapPinned,
    Percent,
    RefreshCw,
    Search,
    Sparkles,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { useNavigate } from "react-router-dom";

import ServiceCard from "../../components/card/ServiceCard";
import AiChatWidget from "../../components/ai/AiChatWidget";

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

import { useAuth } from "../../context/AuthContext";
import { resolveApiUrl } from "../../utils/apiUrl";

// =====================================================
// CẤU HÌNH
// =====================================================

const BANNER_IMAGE = "/images/ocean-service-banner.png";

const PAGE_SIZE = 20;
const PREVIEW_SIZE = 12;

// Thay nếu route BookingMap trong AppRoutes của bạn khác.
const MAP_ROUTE = "/user/booking-map";

const SORT_OPTIONS = [
    { value: "POPULAR", label: "Phổ biến nhất" },
    { value: "RELEVANCE", label: "Liên quan nhất" },
    { value: "PRICE_ASC", label: "Giá thấp đến cao" },
    { value: "PRICE_DESC", label: "Giá cao đến thấp" },
];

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

const normalizeCompletedBookings = (response) => {
    const bookings = toArray(response);

    const completed = bookings
        .filter((booking) => {
            return String(booking?.status ?? "").toUpperCase()
                === "COMPLETED";
        })
        .sort((a, b) => {
            const dateA = getDateValue(
                a?.completedAt ??
                a?.updatedAt ??
                a?.scheduledTime ??
                a?.createdAt
            );

            const dateB = getDateValue(
                b?.completedAt ??
                b?.updatedAt ??
                b?.scheduledTime ??
                b?.createdAt
            );

            return dateB - dateA;
        });

    const seen = new Set();

    return completed
        .filter((booking) => {
            const serviceId =
                booking?.serviceId ??
                booking?.service?.serviceId;

            if (serviceId == null) return false;

            const key = String(serviceId);

            if (seen.has(key)) return false;

            seen.add(key);
            return true;
        })
        .slice(0, 8);
};

// =====================================================
// HEADER SECTION
// =====================================================

function SectionHeading({
    icon: Icon,
    title,
    subtitle,
    actionLabel,
    onAction,
}) {
    return (
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
                <div className="flex items-center gap-2">
                    {Icon && (
                        <Icon
                            size={19}
                            strokeWidth={2}
                            className="shrink-0 text-[#587C8D]"
                        />
                    )}

                    <h2 className="text-[18px] font-bold text-[#2F416D] sm:text-[20px]">
                        {title}
                    </h2>
                </div>

                {subtitle && (
                    <p className="mt-1 text-[12px] text-[#718096]">
                        {subtitle}
                    </p>
                )}
            </div>

            {actionLabel && onAction && (
                <button
                    type="button"
                    onClick={onAction}
                    className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-[#587C8D] transition-colors hover:text-[#2F416D]"
                >
                    {actionLabel}
                    <ArrowRight size={15} />
                </button>
            )}
        </div>
    );
}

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

// =====================================================
// BANNER OCEAN
// =====================================================

function OceanBanner({ onExplore, onOpenMap }) {
    return (
        <section className="relative overflow-hidden rounded-2xl border border-[#DDE5EC] bg-[#E8F2F8] shadow-sm">
            <img
                src={BANNER_IMAGE}
                alt="Ocean - Khám phá dịch vụ"
                className="block w-full object-cover"
                style={{
                    aspectRatio: "3.5 / 1",
                    maxHeight: 330,
                    minHeight: 170,
                }}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DDE5EC] bg-white px-4 py-3 sm:px-6">
                <div className="flex items-center gap-2">
                    <Compass size={17} className="text-[#587C8D]" />

                    <span className="text-[12px] font-medium text-[#587C8D]">
                        Khám phá dịch vụ phù hợp với nhu cầu của bạn
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={onExplore}
                        className="rounded-lg border border-[#DDE5EC] bg-white px-3 py-2 text-[12px] font-semibold text-[#2F416D] transition hover:bg-[#F5EFEB]"
                    >
                        Xem dịch vụ
                    </button>

                    <button
                        type="button"
                        onClick={onOpenMap}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#2F416D] px-3 py-2 text-[12px] font-semibold text-white transition hover:bg-[#26375E]"
                    >
                        <MapPinned size={15} />
                        Mở bản đồ
                    </button>
                </div>
            </div>
        </section>
    );
}

// =====================================================
// DANH MỤC HỆ THỐNG
// =====================================================

function CategorySection({
    categories,
    onSelect,
    loading,
}) {
    if (loading) {
        return (
            <div className="mt-5 h-[100px] animate-pulse rounded-xl bg-[#E8EFF4]" />
        );
    }

    if (categories.length === 0) return null;

    return (
        <section className="mt-6">
            <SectionHeading
                icon={LayoutGrid}
                title="Danh mục dịch vụ"
                subtitle="Khám phá dịch vụ theo nhu cầu của bạn"
            />

            <div className="flex gap-3 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {categories.map((category) => {
                    const categoryId =
                        category?.categoryId ??
                        category?.adminCategoryId ??
                        category?.id;

                    const name =
                        category?.name ??
                        category?.categoryName ??
                        "Danh mục";

                    return (
                        <button
                            type="button"
                            key={categoryId}
                            onClick={() => onSelect(categoryId)}
                            className="group flex w-[115px] shrink-0 flex-col items-center gap-2 rounded-xl border border-[#DDE5EC] bg-white px-3 py-4 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-[#587C8D] hover:shadow-sm"
                        >
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF1F5] text-[#587C8D] transition-colors group-hover:bg-[#CBD9E6]">
                                <LayoutGrid size={21} />
                            </div>

                            <span className="line-clamp-2 text-[12px] font-semibold leading-4 text-[#2F416D]">
                                {name}
                            </span>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

// =====================================================
// ƯU ĐÃI - CARD NGANG GỌN
// =====================================================

function PromotionSection({ services, onViewAll }) {
    const navigate = useNavigate();

    if (services.length === 0) return null;

    return (
        <section className="rounded-2xl border border-[#E9E1DA] bg-[#F5EFEB] p-4 sm:p-5">
            <SectionHeading
                icon={Percent}
                title="Ưu đãi nổi bật"
                subtitle="Những dịch vụ đang có gói giảm giá"
                actionLabel="Xem tất cả"
                onAction={onViewAll}
            />

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {services.slice(0, 6).map((service) => {
                    const original =
                        service.originalMinPrice;

                    const discounted =
                        service.discountedMinPrice;

                    return (
                        <button
                            type="button"
                            key={service.serviceId}
                            onClick={() =>
                                navigate(
                                    `/user/service/${service.serviceId}`
                                )
                            }
                            className="group flex min-w-0 gap-3 rounded-xl border border-[#E5E0DA] bg-white p-2 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                        >
                            <div className="relative h-[105px] w-[105px] shrink-0 overflow-hidden rounded-lg bg-[#E8EFF4]">
                                {service.image ? (
                                    <img
                                        src={service.image}
                                        alt={service.title}
                                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                ) : (
                                    <div className="flex h-full items-center justify-center">
                                        <Percent
                                            size={26}
                                            className="text-[#587C8D]"
                                        />
                                    </div>
                                )}

                                {service.discountPercent > 0 && (
                                    <span className="absolute left-1 top-1 rounded bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                        -{service.discountPercent}%
                                    </span>
                                )}
                            </div>

                            <div className="flex min-w-0 flex-1 flex-col justify-between py-1">
                                <div>
                                    <h3 className="line-clamp-2 text-[12px] font-bold leading-5 text-[#2F416D]">
                                        {service.title}
                                    </h3>

                                    <p className="mt-1 truncate text-[11px] text-[#718096]">
                                        {service.provider?.name}
                                    </p>
                                </div>

                                <div>
                                    {original != null &&
                                        discounted != null &&
                                        Number(original) > Number(discounted) && (
                                            <div className="text-[10px] text-gray-400 line-through">
                                                {formatCurrency(original)}
                                            </div>
                                        )}

                                    <div className="text-[14px] font-bold text-red-500">
                                        {discounted != null
                                            ? `Từ ${formatCurrency(discounted)}`
                                            : service.price}
                                    </div>
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}

// =====================================================
// DỊCH VỤ ĐÃ ĐẶT
// =====================================================

function BookedServicesSection({ bookings, loading }) {
    const navigate = useNavigate();

    if (!loading && bookings.length === 0) {
        return null;
    }

    return (
        <section>
            <SectionHeading
                icon={History}
                title="Dịch vụ đã đặt"
                subtitle="Nhanh chóng tìm lại dịch vụ bạn từng sử dụng"
            />

            {loading ? (
                <div className="h-28 animate-pulse rounded-xl bg-[#E8EFF4]" />
            ) : (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {bookings.map((booking) => {
                        const serviceId =
                            booking.serviceId ??
                            booking.service?.serviceId;

                        const serviceName =
                            booking.serviceName ??
                            booking.service?.name ??
                            "Dịch vụ đã sử dụng";

                        const providerName =
                            booking.providerName ??
                            booking.provider?.shopName ??
                            "";

                        const serviceImage = resolveApiUrl(
                            booking.serviceImage ??
                            booking.serviceImageUrl ??
                            booking.imageUrl ??
                            booking.service?.imageUrl
                        );

                        return (
                            <div
                                key={serviceId}
                                className="flex min-w-0 gap-3 rounded-xl border border-[#DDE5EC] bg-white p-3 shadow-sm transition-shadow hover:shadow-md"
                            >
                                <div className="flex h-[82px] w-[82px] shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#EAF1F5]">
                                    {serviceImage ? (
                                        <img
                                            src={serviceImage}
                                            alt={serviceName}
                                            className="h-full w-full object-cover"
                                        />
                                    ) : (
                                        <History
                                            size={24}
                                            className="text-[#587C8D]"
                                        />
                                    )}
                                </div>

                                <div className="flex min-w-0 flex-1 flex-col justify-between">
                                    <div>
                                        <h3 className="line-clamp-2 text-[12px] font-bold text-[#2F416D]">
                                            {serviceName}
                                        </h3>

                                        {providerName && (
                                            <p className="mt-1 truncate text-[11px] text-[#718096]">
                                                {providerName}
                                            </p>
                                        )}
                                    </div>

                                    <div className="mt-2 flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                navigate(
                                                    `/user/service/${serviceId}`
                                                )
                                            }
                                            className="inline-flex items-center gap-1 rounded-lg bg-[#2F416D] px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#26375E]"
                                        >
                                            <RefreshCw size={12} />
                                            Đặt lại
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

// =====================================================
// HOME - TRANG DỊCH VỤ
// =====================================================

export default function Home() {
    const navigate = useNavigate();
    const { user } = useAuth();

    const allServicesRef = useRef(null);

    const [categories, setCategories] = useState([]);
    const [loadingCategories, setLoadingCategories] = useState(true);

    const [recommendedServices, setRecommendedServices] = useState([]);
    const [loadingRecommended, setLoadingRecommended] = useState(true);

    const [promotionServices, setPromotionServices] = useState([]);

    const [popularServices, setPopularServices] = useState([]);

    const [bookedServices, setBookedServices] = useState([]);
    const [loadingBooked, setLoadingBooked] = useState(false);

    const [allServices, setAllServices] = useState([]);
    const [loadingServices, setLoadingServices] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    const [servicesError, setServicesError] = useState("");

    const [sortBy, setSortBy] = useState("POPULAR");

    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(false);

    // =================================================
    // ĐIỀU HƯỚNG
    // =================================================

    const handleExplore = () => {
        allServicesRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        });
    };

    const handleOpenMap = () => {
        navigate(MAP_ROUTE);
    };

    const handleSelectCategory = (categoryId) => {
        if (categoryId == null) return;

        navigate(
            `/user/search?cat=${encodeURIComponent(categoryId)}`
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
                setLoadingCategories(true);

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

    useEffect(() => {
        let mounted = true;

        const loadRecommendations = async () => {
            try {
                setLoadingRecommended(true);

                const customerId =
                    user?.authId ??
                    localStorage.getItem("authId");

                if (!customerId) {
                    if (mounted) {
                        setRecommendedServices([]);
                    }
                    return;
                }

                const response =
                    await getPersonalizedRecommendations(
                        Number(customerId),
                        0,
                        PREVIEW_SIZE
                    );

                const normalized = uniqueServices(
                    toArray(response)
                        .map(normalizeRecommendation)
                        .filter((item) => item.serviceId != null)
                );

                if (mounted) {
                    setRecommendedServices(normalized);
                }
            } catch (error) {
                console.error("LOAD RECOMMENDATIONS ERROR:", error);

                if (mounted) {
                    setRecommendedServices([]);
                }
            } finally {
                if (mounted) {
                    setLoadingRecommended(false);
                }
            }
        };

        void loadRecommendations();

        return () => {
            mounted = false;
        };
    }, [user?.authId]);

    // =================================================
    // LOAD ƯU ĐÃI THẬT
    // =================================================

    useEffect(() => {
        let mounted = true;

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
                });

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
                console.error("LOAD PROMOTIONS ERROR:", error);

                if (mounted) {
                    setPromotionServices([]);
                }
            }
        };

        void loadPromotions();

        return () => {
            mounted = false;
        };
    }, []);

    // =================================================
    // LOAD DỊCH VỤ PHỔ BIẾN THẬT
    // =================================================

    useEffect(() => {
        let mounted = true;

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
                });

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
        };
    }, []);


    // =================================================
    // LOAD DỊCH VỤ ĐÃ ĐẶT THẬT
    // =================================================

    useEffect(() => {
        let mounted = true;

        const loadBookedServices = async () => {
            const customerId =
                user?.authId ??
                localStorage.getItem("authId");

            if (!customerId) {
                setBookedServices([]);
                setLoadingBooked(false);
                return;
            }

            try {
                setLoadingBooked(true);

                const response = await getCustomerBookings(
                    Number(customerId)
                );

                const services =
                    normalizeCompletedBookings(response);

                if (mounted) {
                    setBookedServices(services);
                }
            } catch (error) {
                console.error("LOAD BOOKED SERVICES ERROR:", error);

                if (mounted) {
                    setBookedServices([]);
                }
            } finally {
                if (mounted) {
                    setLoadingBooked(false);
                }
            }
        };

        void loadBookedServices();

        return () => {
            mounted = false;
        };
    }, [user?.authId]);

    // =================================================
    // LOAD TẤT CẢ DỊCH VỤ
    // =================================================

    useEffect(() => {
        let mounted = true;

        const loadServices = async () => {
            try {
                setLoadingServices(true);
                setServicesError("");

                const response = await searchServicesFull({
                    keyword: "",
                    adminCategoryId: null,
                    providerIds: [],
                    provinceCode: null,
                    communeCode: null,

                    minPrice: null,
                    maxPrice: null,

                    hasDiscount: false,
                    sortBy,

                    page: 0,
                    size: PAGE_SIZE,
                });

                const normalized = uniqueServices(
                    toArray(response)
                        .map(normalizeSearchService)
                        .filter((item) => item.serviceId != null)
                );

                if (!mounted) return;

                setAllServices(normalized);
                setPage(0);

                const total = Number(
                    response?.totalElements ?? normalized.length
                );

                setHasMore(
                    response?.last === false ||
                    total > normalized.length
                );
            } catch (error) {
                console.error("LOAD ALL SERVICES ERROR:", error);

                if (mounted) {
                    setServicesError(
                        "Không thể tải danh sách dịch vụ. Vui lòng thử lại."
                    );
                    setAllServices([]);
                    setHasMore(false);
                }
            } finally {
                if (mounted) {
                    setLoadingServices(false);
                }
            }
        };

        void loadServices();

        return () => {
            mounted = false;
        };
    }, [sortBy]);

    // =================================================
    // XEM THÊM DỊCH VỤ
    // =================================================

    const handleLoadMore = async () => {
        if (loadingMore || loadingServices || !hasMore) return;

        const nextPage = page + 1;

        try {
            setLoadingMore(true);
            setServicesError("");

            const response = await searchServicesFull({
                keyword: "",
                adminCategoryId: null,
                providerIds: [],
                provinceCode: null,
                communeCode: null,

                minPrice: null,
                maxPrice: null,

                hasDiscount: false,
                sortBy,

                page: nextPage,
                size: PAGE_SIZE,
            });

            const nextServices = toArray(response)
                .map(normalizeSearchService)
                .filter((item) => item.serviceId != null);

            const merged = uniqueServices([
                ...allServices,
                ...nextServices,
            ]);

            setAllServices(merged);
            setPage(nextPage);

            const total = Number(
                response?.totalElements ?? merged.length
            );

            setHasMore(
                response?.last === false ||
                (
                    response?.last !== true &&
                    total > merged.length &&
                    nextServices.length > 0
                )
            );
        } catch (error) {
            console.error("LOAD MORE SERVICES ERROR:", error);

            setServicesError(
                "Không thể tải thêm dịch vụ. Vui lòng thử lại."
            );
        } finally {
            setLoadingMore(false);
        }
    };

    // =================================================
    // DANH SÁCH ĐỀ XUẤT
    // =================================================

    const visibleRecommendations = useMemo(() => {
        return uniqueServices(recommendedServices);
    }, [recommendedServices]);

    const visiblePopular = useMemo(() => {
        return uniqueServices(popularServices);
    }, [popularServices]);

    // =================================================
    // GIAO DIỆN
    // =================================================

    return (
        <>
            <div className="min-h-screen bg-[#F5EFEB]/50 pb-14 text-[#2F416D]">
                <main className="mx-auto max-w-[1500px] space-y-8 px-4 pt-5 sm:px-6 xl:px-16">

                    {/* =========================================
                        1. BANNER OCEAN
                    ========================================= */}

                    <OceanBanner
                        onExplore={handleExplore}
                        onOpenMap={handleOpenMap}
                    />

                    {/* =========================================
                        2. DANH MỤC HỆ THỐNG
                    ========================================= */}

                    <CategorySection
                        categories={categories}
                        loading={loadingCategories}
                        onSelect={handleSelectCategory}
                    />

                    {/* =========================================
                        3. ƯU ĐÃI NỔI BẬT
                    ========================================= */}

                    <PromotionSection
                        services={promotionServices}
                        onViewAll={handleViewPromotions}
                    />

                    {/* =========================================
                        4. DỊCH VỤ GẦN BẠN - MAP
                    ========================================= */}

                    <section className="flex flex-col gap-4 rounded-2xl border border-[#DDE5EC] bg-[#E8F0F5] p-5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white text-[#2F416D]">
                                <MapPinned size={23} />
                            </div>

                            <div>
                                <h2 className="text-[17px] font-bold">
                                    Khám phá dịch vụ gần bạn
                                </h2>

                                <p className="mt-1 text-[12px] text-[#587C8D]">
                                    Tìm nhà cung cấp theo vị trí và khu vực phục vụ trên bản đồ.
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={handleOpenMap}
                            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#2F416D] px-4 py-2.5 text-[12px] font-semibold text-white transition hover:bg-[#26375E]"
                        >
                            Mở bản đồ
                            <ArrowRight size={15} />
                        </button>
                    </section>

                    {/* =========================================
                        5. DỊCH VỤ ĐÃ ĐẶT
                    ========================================= */}

                    <BookedServicesSection
                        bookings={bookedServices}
                        loading={loadingBooked}
                    />

                    {/* =========================================
                        6. DÀNH RIÊNG CHO BẠN
                    ========================================= */}

                    {(loadingRecommended ||
                        visibleRecommendations.length > 0) && (
                        <section>
                            <SectionHeading
                                icon={Sparkles}
                                title="Dành riêng cho bạn"
                                subtitle="Những dịch vụ Ocean gợi ý dựa trên sở thích của bạn"
                            />

                            <HorizontalServices
                                services={visibleRecommendations}
                                loading={loadingRecommended}
                            />
                        </section>
                    )}

                    {/* =========================================
                        7. DỊCH VỤ ĐƯỢC ĐẶT NHIỀU
                    ========================================= */}

                    {visiblePopular.length > 0 && (
                        <section>
                            <SectionHeading
                                icon={Flame}
                                title="Dịch vụ được đặt nhiều"
                                subtitle="Khám phá các dịch vụ phổ biến trên Ocean"
                                actionLabel="Xem tất cả"
                                onAction={handleExplore}
                            />

                            <HorizontalServices
                                services={visiblePopular}
                            />
                        </section>
                    )}

                    {/* =========================================
                        8. KHÁM PHÁ TẤT CẢ DỊCH VỤ
                    ========================================= */}

                    <section
                        ref={allServicesRef}
                        className="scroll-mt-24"
                    >
                        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                            <div>
                                <SectionHeading
                                    icon={Compass}
                                    title="Khám phá tất cả dịch vụ"
                                    subtitle="Tìm kiếm dịch vụ phù hợp từ các nhà cung cấp trên Ocean"
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="text-[12px] text-[#718096]">
                                    Sắp xếp
                                </span>

                                <select
                                    value={sortBy}
                                    onChange={(event) =>
                                        setSortBy(event.target.value)
                                    }
                                    className="rounded-lg border border-[#DDE5EC] bg-white px-3 py-2 text-[12px] font-semibold text-[#2F416D] outline-none focus:border-[#587C8D]"
                                >
                                    {SORT_OPTIONS.map((option) => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {loadingServices ? (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(
                                    (item) => (
                                        <div
                                            key={item}
                                            className="h-[290px] animate-pulse rounded-xl bg-[#E8EFF4]"
                                        />
                                    )
                                )}
                            </div>
                        ) : allServices.length === 0 ? (
                            <div className="rounded-xl border border-dashed border-[#DDE5EC] bg-white px-4 py-12 text-center">
                                <Search
                                    size={27}
                                    className="mx-auto mb-3 text-[#CBD9E6]"
                                />

                                <p className="text-[13px] text-[#718096]">
                                    Chưa có dịch vụ để hiển thị.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                                {allServices.map((service) => (
                                    <ServiceCard
                                        key={service.serviceId}
                                        item={service}
                                    />
                                ))}
                            </div>
                        )}

                        {servicesError && (
                            <p className="mt-4 text-center text-[12px] text-red-500">
                                {servicesError}
                            </p>
                        )}

                        {hasMore && !loadingServices && (
                            <div className="mt-7 flex justify-center">
                                <button
                                    type="button"
                                    onClick={handleLoadMore}
                                    disabled={loadingMore}
                                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#DDE5EC] bg-white px-6 py-2.5 text-[12px] font-semibold text-[#2F416D] transition hover:border-[#587C8D] hover:bg-[#F5EFEB] disabled:opacity-50"
                                >
                                    {loadingMore
                                        ? "Đang tải thêm..."
                                        : "Xem thêm dịch vụ"}

                                    {!loadingMore && (
                                        <ChevronRight size={15} />
                                    )}
                                </button>
                            </div>
                        )}
                    </section>

                </main>
            </div>

            <AiChatWidget mode="customer" />
        </>
    );
}
