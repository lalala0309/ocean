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
import { useQuery } from "@tanstack/react-query";
import ServiceCard from "../../components/card/ServiceCard";
import FeaturedProviderCard from "../../components/card/FeaturedProviderCard";
import {
    getHomeCategories,
    getHomeDiscovery,
    getHomePromotions,
} from "../../api/SearchApi";

import {
    getPersonalizedRecommendations,
} from "../../api/RecommendationApi";

import {
    getCustomerBookings,
} from "../../api/BookingApi";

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

const PREVIEW_SIZE = 8;

// Thay nếu route BookingMap trong AppRoutes của bạn khác.
const MAP_ROUTE = "/user/booking-map";
// =====================================================
// HELPERS
// =====================================================

// Hỗ trợ response trực tiếp, Page và Axios/envelope lồng nhau.
const toArray = (value) => {
    if (Array.isArray(value)) return value;
    if (!value || typeof value !== 'object') return [];
    for (const key of ['content', 'data', 'items', 'services', 'results']) {
        if (Array.isArray(value[key])) return value[key];
        if (value[key] && typeof value[key] === 'object') {
            const nested = toArray(value[key]);
            if (nested.length) return nested;
        }
    }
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
        <section className="w-full border-b border-[#CBD9E6] py-2">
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
                            gap-2 sm:gap-4 lg:gap-6
                            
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
                                        px-3 pb-3 pt-3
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

function OceanBanner() {
    return (
        <section
            aria-label="Banner dịch vụ Ocean"
            className="relative z-[100] w-full overflow-visible"
        >
            {/* Ảnh banner */}
            <div className="h-[220px] w-full overflow-hidden sm:h-[300px] lg:h-[400px]">
                {BANNER_IMAGE ? (
                    <img
                        src={BANNER_IMAGE}
                        alt="Ocean - Dịch vụ tại nhà"
                        className="block h-full w-full object-cover object-[center_60%]"
                        loading="eager"
                        fetchPriority="high"
                    />
                ) : (
                    <div className="h-full bg-[#CBD9E6]" />
                )}
            </div>

            {/* Thanh tìm kiếm */}
            <div
                id="ocean-banner-search-slot"
                className="
                    absolute inset-x-0 bottom-0
                    z-[200] translate-y-1/2
                    px-4 sm:px-6
                    pointer-events-auto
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
                group relative w-full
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
                    max-w-[1380px]

                    min-h-[155px]
                    flex-col justify-center
                    gap-4 px-4 py-5

                    sm:min-h-[175px]
                    sm:flex-row
                    sm:items-center
                    sm:justify-between
                    sm:px-6

                    lg:min-h-[190px]
                    xl:px-12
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
// CACHE VÀ QUẢN LÝ REQUEST TRANG HOME
// =====================================================

const homeCache = new Map();
const pendingHome = new Map();

// Thời gian lưu dữ liệu trong cache.
const CACHE_MS = 15_000;

// Thời gian kiểm tra dữ liệu cũ khi quay lại trang.
const HOME_STALE_MS = 30_000;

// Chu kỳ tự động cập nhật dữ liệu.
const HOME_REFRESH_MS = 60_000;

// Thời gian chờ tối đa của request.
const REQUEST_TIMEOUT_MS = 25_000;

function readHome(key) {
    const entry = homeCache.get(key);

    if (!entry) return undefined;

    if (Date.now() - entry.time >= CACHE_MS) {
        homeCache.delete(key);
        return undefined;
    }

    return entry.value;
}

function loadHome(key, loader) {
    const cached = readHome(key);

    if (cached !== undefined) {
        return Promise.resolve(cached);
    }

    if (pendingHome.has(key)) {
        return pendingHome.get(key);
    }

    const controller = new AbortController();
    let timer;

    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
            reject(new Error("API phản hồi quá lâu (25 giây)"));
            controller.abort();
        }, REQUEST_TIMEOUT_MS);
    });

    const task = Promise.race([
        Promise.resolve().then(() => loader(controller.signal)),
        timeout,
    ])
        .then((value) => {
            if (!controller.signal.aborted && (!Array.isArray(value) || value.length > 0)) {
                homeCache.set(key, {
                    value,
                    time: Date.now(),
                });

                if (homeCache.size > 80) {
                    homeCache.delete(homeCache.keys().next().value);
                }
            }

            return value;
        })
        .finally(() => {
            clearTimeout(timer);

            if (pendingHome.get(key) === task) {
                pendingHome.delete(key);
            }
        });

    pendingHome.set(key, task);

    return task;
}

function useHomeData(key, loader, enabled = true) {
    const [attempt, setAttempt] = useState(0);

    const [state, setState] = useState({
        key: null,
    });

    const loaderRef = useRef(loader);
    const updatedAtRef = useRef(0);
    const loadingRef = useRef(false);

    loaderRef.current = loader;

    // Tải dữ liệu và giữ kết quả cũ khi cập nhật ngầm.
    useEffect(() => {
        if (!enabled) return;

        let active = true;

        const cached = readHome(key);

        loadingRef.current = true;

        setState(previous => {
            const sameKey = previous.key === key;

            return {
                key,
                data: sameKey
                    ? previous.data
                    : cached ?? [],
                loading: sameKey
                    ? previous.loading
                    : cached === undefined,
                error: null,
            };
        });

        loadHome(key, loaderRef.current)
            .then(data => {
                if (!active) return;

                updatedAtRef.current =
                    homeCache.get(key)?.time ?? Date.now();

                setState({
                    key,
                    data,
                    loading: false,
                    error: null,
                });
            })
            .catch(error => {
                if (!active) return;

                console.error("[Home]", key, error);

                // Không xóa dữ liệu cũ khi cập nhật thất bại.
                setState(previous => ({
                    key,
                    data: previous.key === key
                        ? previous.data
                        : cached ?? [],
                    loading: false,
                    error:
                        error?.response?.data?.message ||
                        error?.message ||
                        "Không tải được dữ liệu",
                }));
            })
            .finally(() => {
                if (active) {
                    loadingRef.current = false;
                }
            });

        return () => {
            active = false;
            loadingRef.current = false;
        };
    }, [key, enabled, attempt]);

    // Cập nhật dữ liệu khi cần, tránh request trùng lặp.
    const refresh = useCallback((force = false) => {
        if (!enabled || loadingRef.current) {
            return;
        }

        const elapsed =
            Date.now() - updatedAtRef.current;

        if (!force && elapsed < HOME_STALE_MS) {
            return;
        }

        loadingRef.current = true;

        homeCache.delete(key);

        setAttempt(previous => previous + 1);
    }, [key, enabled]);

    const cached = readHome(key);

    const current = !enabled
        ? {
            data: [],
            loading: false,
            error: null,
        }
        : state.key === key
            ? state
            : {
                data: cached ?? [],
                loading: cached === undefined,
                error: null,
            };

    return {
        ...current,
        refresh,
        retry: () => refresh(true),
    };
}

// =====================================================
// CHUẨN HÓA DỮ LIỆU HOME API
// =====================================================

async function fetchHomeCards(loader, signal) {
    const data = await loader({ signal });

    if (
        !Array.isArray(data?.services) ||
        !Array.isArray(data?.providers)
    ) {
        throw new Error("Dữ liệu Home trả về không đúng định dạng.");
    }

    return {
        services: uniqueServices(
            data.services.filter(Boolean).map(normalizeSearchService)
        ),
        providers: data.providers.filter(
            (provider) => provider?.profileId != null
        ),
    };
}

function diversify(items, limit = PREVIEW_SIZE) {
    const result = [];
    const seen = new Set();

    for (const item of items) {
        const id = String(
            item.providerId ??
            item.provider?.profileId ??
            item.serviceId
        );

        if (!seen.has(id)) {
            seen.add(id);
            result.push(item);
        }

        if (result.length === limit) return result;
    }

    return uniqueServices([...result, ...items]).slice(0, limit);
}

// =====================================================
// CÁC COMPONENT HIỂN THỊ DANH SÁCH
// =====================================================

// Hiển thị từng nhóm dịch vụ theo dải nền và tiêu đề căn giữa.
function Shelf({ title, subtitle, children, onViewAll, tone = "plain" }) {
    const dark = tone === "promotion";
    const background = dark ? "bg-[#2F416D]" : tone === "blue" ? "bg-[#E8F0F5]" : "bg-transparent";
    return (
        <section className={`w-full min-w-0 py-6 sm:py-8 ${background}`}>
            <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6 xl:px-12">
                {/* Tiêu đề đối xứng theo phong cách Ocean ban đầu */}
                <header className="mb-5 text-center sm:mb-6">
                    <div className="flex items-center justify-center gap-3 sm:gap-5">
                        <span aria-hidden="true" className={`hidden h-px w-12 sm:block ${dark ? "bg-white/40" : "bg-[#AFC4D2]"}`} />
                        <h2 className={`text-[20px] font-bold leading-tight tracking-tight sm:text-[25px] ${dark ? "text-white" : "text-[#2F416D]"}`}>{title}</h2>
                        <span aria-hidden="true" className={`hidden h-px w-12 sm:block ${dark ? "bg-white/40" : "bg-[#AFC4D2]"}`} />
                    </div>
                    {subtitle && <p className={`mt-1.5 text-xs sm:text-sm ${dark ? "text-[#DDE8F1]" : "text-[#587C8D]"}`}>{subtitle}</p>}
                </header>
                {children}
                {onViewAll && (
                    <div className="mt-4 flex justify-center">
                        <button type="button" onClick={onViewAll}
                            className={`group inline-flex h-9 items-center justify-center gap-2 rounded-full border px-5 text-xs font-semibold transition-colors sm:text-sm ${dark ? "border-white/50 text-white hover:bg-white/10" : "border-[#AFC4D2] text-[#2F416D] hover:bg-[#DCE8EE]"}`}>
                            Xem tất cả <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                        </button>
                    </div>
                )}
            </div>
        </section>
    );
}


// =====================================================
// DANH SÁCH CARD CUỘN VÒNG VÔ HẠN
// =====================================================

function CardRail({
    items,
    render,
    type = "service",
}) {
    const ref = useRef(null);
    const trackRef = useRef(null);
    const timerRef = useRef(null);
    const isAnimatingRef = useRef(false);

    const [canScroll, setCanScroll] = useState(false);

    const count = items.length;

    // Giữ nguyên kích thước của từng loại card.
    const width =
        type === "booking"
            ? "w-[260px] sm:w-[300px]"
            : type === "provider"
                ? "w-[160px] sm:w-[180px]"
                : "w-[165px] sm:w-[185px] lg:w-[200px]";

    // Chỉ nhân bản danh sách khi cần cuộn ngang.
    const repeatedItems = useMemo(() => {
        if (!canScroll) return items;

        return [
            ...items,
            ...items,
            ...items,
        ];
    }, [items, canScroll]);

    // Đo kích thước một card và khoảng cách giữa các card.
    const getDimensions = useCallback(() => {
        const el = ref.current;
        const track = trackRef.current;
        const firstCard = track?.firstElementChild;

        if (!el || !track || !firstCard || count === 0) {
            return null;
        }

        const cardWidth =
            firstCard.getBoundingClientRect().width;

        const gap =
            parseFloat(
                window.getComputedStyle(track).columnGap
            ) || 0;

        return {
            step: cardWidth + gap,

            groupWidth:
                count * (cardWidth + gap),

            contentWidth:
                count * cardWidth +
                Math.max(0, count - 1) * gap,
        };
    }, [count]);

    // Kiểm tra danh sách có vượt quá chiều rộng hiển thị không.
    const measure = useCallback(() => {
        const el = ref.current;
        const dimensions = getDimensions();

        if (!el || !dimensions) {
            setCanScroll(false);
            return;
        }

        setCanScroll(
            count > 1 &&
            dimensions.contentWidth > el.clientWidth + 2
        );
    }, [count, getDimensions]);

    // Cập nhật khi thay đổi kích thước màn hình.
    useEffect(() => {
        const el = ref.current;

        if (!el) return;

        measure();

        const observer =
            typeof ResizeObserver !== "undefined"
                ? new ResizeObserver(measure)
                : null;

        observer?.observe(el);

        window.addEventListener("resize", measure);

        return () => {
            observer?.disconnect();

            window.removeEventListener(
                "resize",
                measure
            );
        };
    }, [measure]);

    // Khởi tạo vị trí cuộn tại nhóm card ở giữa.
    useEffect(() => {
        const el = ref.current;

        if (!el) return;

        const frame = requestAnimationFrame(() => {
            const dimensions = getDimensions();

            if (!dimensions) return;

            el.scrollTo({
                left: canScroll
                    ? dimensions.groupWidth
                    : 0,

                behavior: "instant",
            });
        });

        return () => {
            cancelAnimationFrame(frame);

            clearTimeout(timerRef.current);

            isAnimatingRef.current = false;
        };
    }, [canScroll, getDimensions]);

    // Đưa vị trí cuộn về nhóm giữa mà người dùng
    // không nhìn thấy chuyển động ngược.
    const normalizePosition = useCallback(() => {
        const el = ref.current;
        const dimensions = getDimensions();

        if (!el || !dimensions || !canScroll) {
            return;
        }

        const { groupWidth } = dimensions;

        const current = el.scrollLeft;

        const normalized =
            groupWidth +
            (
                (
                    (current - groupWidth) %
                    groupWidth
                ) + groupWidth
            ) % groupWidth;

        if (Math.abs(normalized - current) > 1) {
            el.scrollTo({
                left: normalized,
                behavior: "instant",
            });
        }
    }, [canScroll, getDimensions]);

    // Chờ chuyển động cuộn kết thúc trước khi
    // điều chỉnh về nhóm card ở giữa.
    const handleScroll = useCallback(() => {
        if (!canScroll) return;

        clearTimeout(timerRef.current);

        timerRef.current = setTimeout(() => {
            normalizePosition();

            isAnimatingRef.current = false;
        }, 150);
    }, [canScroll, normalizePosition]);

    // Cuộn đúng một card theo chiều mũi tên.
    const scroll = (direction) => {
        const el = ref.current;
        const dimensions = getDimensions();

        if (
            !el ||
            !dimensions ||
            !canScroll ||
            isAnimatingRef.current
        ) {
            return;
        }

        // Chuẩn hóa trước khi bắt đầu chuyển động.
        normalizePosition();

        isAnimatingRef.current = true;

        el.scrollBy({
            left: direction * dimensions.step,
            behavior: "smooth",
        });

        // Dự phòng khi trình duyệt không phát sinh
        // sự kiện scroll sau khi bấm nút.
        clearTimeout(timerRef.current);

        timerRef.current = setTimeout(() => {
            normalizePosition();

            isAnimatingRef.current = false;
        }, 600);
    };

    // Dọn dẹp timer khi rời trang.
    useEffect(() => {
        return () => {
            clearTimeout(timerRef.current);
        };
    }, []);

    // Giao diện nút điều hướng giữ nguyên phong cách Ocean.
    const arrowClassName = `
        absolute top-1/2
        -translate-y-1/2
        z-20
        flex h-9 w-9
        sm:h-10 sm:w-10
        items-center justify-center
        rounded-full
        border border-[#CBD9E6]
        bg-white text-[#2F416D]
        shadow-[0_3px_12px_rgba(47,65,109,0.12)]
        transition-all duration-200
        hover:bg-[#2F416D]
        hover:text-white
        hover:border-[#2F416D]
        active:scale-95
    `;

    if (count === 0) return null;

    return (
        <div className="relative min-w-0">

            {/* KHUNG CUỘN DANH SÁCH */}

            <div
                ref={ref}
                onScroll={handleScroll}
                className="
                    w-full
                    overflow-x-auto
                    overscroll-x-contain
                    pb-2
                    [scrollbar-width:none]
                    [&::-webkit-scrollbar]:hidden
                "
            >
                {/* DANH SÁCH CARD */}

                <div
                    ref={trackRef}
                    className={`
                        flex w-max
                        items-stretch gap-3

                        ${canScroll
                            ? ""
                            : "mx-auto"
                        }
                    `}
                >
                    {repeatedItems.map((item, index) => (

                        <div
                            key={`
                                ${
                                    item.serviceId ??
                                    item.service?.serviceId ??
                                    item.profileId ??
                                    item.bookingId
                                }-${index}
                            `}
                            className={`
                                ${width}
                                flex shrink-0
                                [&>*]:w-full
                            `}
                        >
                            {render(item)}
                        </div>

                    ))}
                </div>
            </div>

            {/* NÚT CUỘN TRÁI */}

            {canScroll && (
                <button
                    type="button"
                    aria-label="Xem dịch vụ trước"
                    onClick={() => scroll(-1)}
                    className={`
                        ${arrowClassName}
                        -left-3
                    `}
                >
                    <ChevronLeft
                        size={21}
                        strokeWidth={2}
                    />
                </button>
            )}

            {/* NÚT CUỘN PHẢI */}

            {canScroll && (
                <button
                    type="button"
                    aria-label="Xem dịch vụ tiếp theo"
                    onClick={() => scroll(1)}
                    className={`
                        ${arrowClassName}
                        -right-3
                    `}
                >
                    <ChevronRight
                        size={21}
                        strokeWidth={2}
                    />
                </button>
            )}

        </div>
    );
}


function EmptyNotice({
    loading,
    error,
    retry,
    onBrowse,
}) {
    if (loading) {
        return (
            <div
                role="status"
                aria-label="Đang tải dữ liệu"
                className="
                    grid grid-cols-2
                    gap-3
                    sm:grid-cols-3
                    lg:grid-cols-5
                "
            >
                {Array.from({ length: 5 }).map((_, index) => (

                    <div
                        key={index}
                        className={`
                            overflow-hidden
                            rounded-lg
                            border border-[#DDE5EC]
                            bg-white
                            animate-pulse
                            ${index === 2
                                ? "hidden sm:block"
                                : index > 2
                                    ? "hidden lg:block"
                                    : ""
                            }
                        `}
                    >
                        <div className="aspect-[4/3] bg-[#E7EDF2]" />

                        <div className="space-y-3 p-3">

                            <div className="h-4 w-4/5 rounded bg-[#E7EDF2]" />

                            <div className="h-3 w-3/5 rounded bg-[#E7EDF2]" />

                            <div className="h-3 w-2/5 rounded bg-[#E7EDF2]" />

                            <div className="flex items-center justify-between gap-2 pt-3">

                                <div className="h-4 w-2/5 rounded bg-[#E7EDF2]" />

                                <div className="h-8 w-2/5 rounded-md bg-[#E7EDF2]" />

                            </div>

                        </div>
                    </div>

                ))}
            </div>
        );
    }

    return (
        <div
            role="status"
            className="
                flex flex-col
                items-center justify-center
                rounded-xl
                border border-dashed border-[#CBD9E6]
                bg-[#F7F9FB]
                px-5 py-8
                text-center
            "
        >
            <p className="text-sm font-semibold text-[#2F416D]">
                {error
                    ? "Không thể tải dữ liệu"
                    : "Hiện chưa có dịch vụ phù hợp"}
            </p>

            <p className="mt-1.5 text-xs sm:text-sm text-[#587C8D]">
                {error
                    ? "Vui lòng thử lại để tiếp tục khám phá."
                    : "Khám phá thêm những dịch vụ khác trên Ocean."}
            </p>

            <div className="mt-4 flex flex-wrap justify-center gap-2">

                {retry && (
                    <button
                        type="button"
                        onClick={retry}
                        className="
                            rounded-lg
                            border border-[#CBD9E6]
                            bg-white
                            px-4 py-2
                            text-xs font-semibold
                            text-[#2F416D]
                            hover:bg-[#EAF1F5]
                            transition-colors
                        "
                    >
                        Thử lại
                    </button>
                )}

                {onBrowse && (
                    <button
                        type="button"
                        onClick={onBrowse}
                        className="
                            inline-flex items-center gap-2
                            rounded-lg bg-[#2F416D]
                            px-4 py-2
                            text-xs font-semibold
                            text-white
                            hover:bg-[#253654]
                            transition-colors
                        "
                    >
                        Tìm dịch vụ
                        <ArrowRight size={14} />
                    </button>
                )}

            </div>
        </div>
    );
}

// =====================================================
// TRANG DỊCH VỤ OCEAN
// =====================================================

export default function Home() {
    const navigate = useNavigate();
    const { user, token } = useAuth();

    const rawCustomerId = user?.authId ?? (
        localStorage.getItem("token")
            ? localStorage.getItem("authId")
            : null
    );

    const parsedCustomerId = Number(rawCustomerId);
    const customerId = Number.isSafeInteger(parsedCustomerId) && parsedCustomerId > 0
        ? parsedCustomerId
        : null;

    const session = String(customerId ?? "guest");
    const browse = () => navigate("/user/search-result");

    const openServiceGroup = (group) => {
        navigate(`/user/services/group/${group}`);
    };
    // Các nguồn dữ liệu được tải độc lập.
    const category = useHomeData(
        "home:categories:v2",
        async (signal) => toArray(await getHomeCategories({ signal }))
    );

    const discovery = useHomeData(
        `${session}:discovery:v5`,
        (signal) => fetchHomeCards(getHomeDiscovery, signal)
    );

    const promo = useHomeData(
        `${session}:promo:v5`,
        (signal) => fetchHomeCards(getHomePromotions, signal)
    );

    // =====================================================
    // ĐỀ XUẤT CÁ NHÂN HÓA
    // =====================================================

    const recommendationQuery = useQuery({

        queryKey: [
            "personalized-recommendations",
            customerId,
        ],

        queryFn: async () => {

            const response =
                await getPersonalizedRecommendations(
                    customerId,
                    0,
                    PREVIEW_SIZE
                );

            const items = uniqueServices(
                toArray(response)
                    .filter(Boolean)
                    .map(normalizeRecommendation)
            );

            console.log(
                "[Home Recommendation]",
                {
                    customerId,
                    count: items.length,
                }
            );

            return items;
        },

        enabled: Boolean(token && customerId),

        staleTime: 0,

        gcTime: 60_000,

        retry: 1,

        refetchOnMount: "always",

        refetchOnWindowFocus: false,
    });

    const recommended = {

        data: recommendationQuery.data ?? [],

        loading: recommendationQuery.isLoading,

        error:
            recommendationQuery.error?.message ?? null,

        retry: recommendationQuery.refetch,
    };

    const booked = useHomeData(
        `${session}:booked`,
        async (signal) => normalizeCompletedBookings(
            await getCustomerBookings(Number(customerId), { signal })
        ),
        Boolean(customerId)
    );

    // =====================================================
    // TỰ ĐỘNG CẬP NHẬT DỮ LIỆU TRANG DỊCH VỤ
    // =====================================================

    const refreshCategory = category.refresh;
    const refreshDiscovery = discovery.refresh;
    const refreshPromotion = promo.refresh;
    const refreshBooked = booked.refresh;

    const refetchRecommendation =
        recommendationQuery.refetch;

    const recommendationUpdatedAt =
        recommendationQuery.dataUpdatedAt;

    const recommendationUpdatedAtRef = useRef(
        recommendationUpdatedAt
    );

    recommendationUpdatedAtRef.current =
        recommendationUpdatedAt;

    // Làm mới dữ liệu đã cũ khi quay lại tab trình duyệt.
    useEffect(() => {
        const refreshOnVisible = () => {
            if (document.visibilityState !== "visible") {
                return;
            }

            refreshCategory();
            refreshDiscovery();
            refreshPromotion();
            refreshBooked();

            if (
                token &&
                customerId &&
                Date.now() -
                    recommendationUpdatedAtRef.current >=
                    HOME_STALE_MS
            ) {
                void refetchRecommendation({
                    cancelRefetch: false,
                });
            }
        };

        document.addEventListener(
            "visibilitychange",
            refreshOnVisible
        );

        window.addEventListener(
            "focus",
            refreshOnVisible
        );

        return () => {
            document.removeEventListener(
                "visibilitychange",
                refreshOnVisible
            );

            window.removeEventListener(
                "focus",
                refreshOnVisible
            );
        };
    }, [
        token,
        customerId,
        refreshCategory,
        refreshDiscovery,
        refreshPromotion,
        refreshBooked,
        refetchRecommendation,
    ]);

    // Cập nhật định kỳ khi người dùng đang xem trang.
    useEffect(() => {
        let timer = null;

        const stopRefresh = () => {
            if (timer !== null) {
                clearInterval(timer);
                timer = null;
            }
        };

        const startRefresh = () => {
            stopRefresh();

            if (document.visibilityState !== "visible") {
                return;
            }

            timer = setInterval(() => {
                refreshDiscovery(true);
                refreshPromotion(true);
            }, HOME_REFRESH_MS);
        };

        startRefresh();

        document.addEventListener(
            "visibilitychange",
            startRefresh
        );

        return () => {
            stopRefresh();

            document.removeEventListener(
                "visibilitychange",
                startRefresh
            );
        };
    }, [
        refreshDiscovery,
        refreshPromotion,
    ]);

    // API Home trả về object chứa services và providers.
    const discoveryServices = discovery.data?.services ?? [];
    const promotionServices = promo.data?.services ?? [];
    const discoveryProviders = discovery.data?.providers ?? [];

    const mainItems = diversify(discoveryServices, 12);

    const promotionItems = diversify(
        promotionServices.filter((item) => item.hasDiscount === true),
        8
    );

    const popular = [...discoveryServices]
        .filter((item) => Number(item.bookingCount ?? 0) > 0)
        .sort((a, b) => b.bookingCount - a.bookingCount)
        .slice(0, 6);

    const recItems = recommended.data.slice(0, 8);
    const isGeneralRecommendation =
        recItems.length > 0 &&
        recItems.every(
            (item) =>
                item.reasonType === "COLD_START" ||
                item.reasonType === "POPULAR_FALLBACK"
        );
    const bookedItems = booked.data.slice(0, 8);
    const providers = discoveryProviders.slice(0, 8);

    const renderService = (item) => <ServiceCard item={item} />;

    return (
        <div className="
            min-h-screen
            bg-[#F5EFEB]/50
            pb-10
            text-[#2F416D]
        ">

            {/* ============================================= */}
            {/* BANNER CHÍNH                                  */}
            {/* ============================================= */}

            <OceanBanner />

            <main className="
                relative z-0
                mx-auto
                w-full
                pt-12 sm:pt-14
            ">

                {/* ========================================= */}
                {/* DANH MỤC DỊCH VỤ                          */}
                {/* ========================================= */}

                <div className="
                    mx-auto w-full max-w-[1380px]
                    px-4 sm:px-6 xl:px-12
                ">

                    <CategorySection
                        categories={category.data}
                        loading={
                            category.loading &&
                            !category.data.length
                        }
                        onSelect={(id) =>
                            navigate(
                                `/user/categories/${encodeURIComponent(id)}`
                            )
                        }
                    />

                    {!category.loading &&
                        !category.data.length &&
                        category.error && (

                            <EmptyNotice
                                {...category}
                                onBrowse={browse}
                            />

                        )}

                </div>


                {/* ========================================= */}
                {/* KHÁM PHÁ DỊCH VỤ                          */}
                {/* ========================================= */}

                <Shelf
                    title="Khám phá dịch vụ"
                    subtitle="Tìm dịch vụ phù hợp với nhu cầu của bạn"
                    onViewAll={() => openServiceGroup("discovery")}
                >
                    {mainItems.length > 0 ? (

                        <div className="
                            grid grid-cols-2
                            sm:grid-cols-3
                            lg:grid-cols-4
                            xl:grid-cols-6
                            items-stretch
                            gap-3
                        ">
                            {mainItems.map((item) => (

                                <div
                                    key={item.serviceId}
                                    className="
                                        flex min-w-0
                                        [&>*]:w-full
                                    "
                                >
                                    {renderService(item)}
                                </div>

                            ))}
                        </div>

                    ) : (

                        <EmptyNotice
                            loading={discovery.loading}
                            error={discovery.error}
                            retry={discovery.retry}
                            onBrowse={browse}
                        />

                    )}
                </Shelf>

                {/* ========================================= */}
                {/* ƯU ĐÃI ĐANG DIỄN RA                       */}
                {/* ========================================= */}

                {(promotionItems.length > 0 ||
                    promo.loading ||
                    promo.error) && (

                        <Shelf
                            title="Ưu đãi đang diễn ra"
                            subtitle="Trải nghiệm nhiều hơn, tiết kiệm hơn"
                            tone="promotion"
                            onViewAll={() => openServiceGroup("promotions")}
                        >
                            {promotionItems.length > 0 ? (

                                <CardRail
                                    items={promotionItems}
                                    render={renderService}
                                />

                            ) : (

                                <EmptyNotice
                                    loading={promo.loading}
                                    error={promo.error}
                                    retry={promo.retry}
                                />

                            )}
                        </Shelf>

                    )}



                {/* ========================================= */}
                {/* GỢI Ý DỊCH VỤ                             */}
                {/* ========================================= */}

                {customerId && (
                    <Shelf
                        title={
                            isGeneralRecommendation
                                ? "Dịch vụ gợi ý"
                                : "Có thể bạn sẽ thích"
                        }
                        subtitle={
                            isGeneralRecommendation
                                ? "Khám phá những dịch vụ nổi bật trên Ocean"
                                : "Khám phá dịch vụ phù hợp với sở thích của bạn"
                        }
                        onViewAll={() => openServiceGroup("recommended")}
                    >
                        {recItems.length > 0 ? (

                            <CardRail
                                items={recItems}
                                render={renderService}
                            />

                        ) : (

                            <EmptyNotice
                                loading={recommended.loading}
                                error={recommended.error}
                                retry={recommended.retry}
                            />

                        )}
                    </Shelf>

                )}


                {/* ========================================= */}
                {/* DỊCH VỤ ĐÃ SỬ DỤNG                        */}
                {/* ========================================= */}

                {bookedItems.length > 0 && (

                    <Shelf
                        tone="blue"
                        title="Dịch vụ đã sử dụng"
                        subtitle="Dễ dàng đặt lại những dịch vụ quen thuộc"
                    >
                        <CardRail
                            type="booking"
                            items={bookedItems}
                            render={(booking) => (
                                <BookedServiceCard booking={booking} />
                            )}
                        />
                    </Shelf>

                )}


                {/* ========================================= */}
                {/* BANNER BẢN ĐỒ                             */}
                {/* ========================================= */}

                <div className="
                    w-full overflow-hidden
                ">
                    <MapDiscoveryBanner
                        onOpenMap={() => navigate(MAP_ROUTE)}
                    />
                </div>


                {/* ========================================= */}
                {/* DỊCH VỤ PHỔ BIẾN                          */}
                {/* ========================================= */}

                {popular.length > 0 && (

                    <Shelf
                        tone="blue"
                        title="Dịch vụ được đặt nhiều"
                        subtitle="Những dịch vụ được khách hàng lựa chọn"
                        onViewAll={() => openServiceGroup("popular")}
                    >
                        <CardRail
                            items={popular}
                            render={renderService}
                        />
                    </Shelf>

                )}


                {/* ========================================= */}
                {/* NHÀ CUNG CẤP                              */}
                {/* ========================================= */}

                {providers.length > 0 && (

                    <Shelf
                        title="Khám phá nhà cung cấp"
                        subtitle="Kết nối với những nhà cung cấp dịch vụ trên Ocean"
                    >
                        <CardRail
                            type="provider"
                            items={providers}
                            render={(provider) => (

                                <FeaturedProviderCard
                                    provider={provider}
                                />

                            )}
                        />
                    </Shelf>

                )}


                {/* ========================================= */}
                {/* CAM KẾT OCEAN                             */}
                {/* ========================================= */}

                <div className="mx-auto max-w-[1380px] px-4 sm:px-6 xl:px-12">
                    <OceanCommitments />
                </div>

            </main>

        </div>
    );

}
