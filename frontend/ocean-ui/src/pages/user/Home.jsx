import {
    ChevronLeft,
    ChevronRight,
    Compass,
    Flame,
    MapPin,
    Percent,
    Sparkles,
} from "lucide-react";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import ServiceCard from "../../components/card/ServiceCard";
import AiChatWidget from "../../components/ai/AiChatWidget";

import {
    HOME_SERVICE_SECTIONS,
} from "../../data/homeServices";

import {
    getPersonalizedRecommendations,
} from "../../api/RecommendationApi";


/* =========================================================
 * HELPERS
 * ========================================================= */

const API_BASE_URL =
    import.meta.env.VITE_API_URL ??
    "http://localhost:8080";


const resolveImageUrl = (
    imageUrl,
) => {
    if (!imageUrl) {
        return "";
    }

    if (
        imageUrl.startsWith(
            "http://",
        ) ||
        imageUrl.startsWith(
            "https://",
        ) ||
        imageUrl.startsWith(
            "data:",
        ) ||
        imageUrl.startsWith(
            "blob:",
        )
    ) {
        return imageUrl;
    }

    return `${API_BASE_URL}${
        imageUrl.startsWith("/")
            ? ""
            : "/"
    }${imageUrl}`;
};


const formatPrice = (
    value,
) => {
    if (
        value === null ||
        value === undefined ||
        value === ""
    ) {
        return "Liên hệ";
    }

    const number =
        Number(value);

    if (
        !Number.isFinite(
            number,
        )
    ) {
        return String(value);
    }

    return `${number.toLocaleString(
        "vi-VN",
    )}đ`;
};


/**
 * Recommendation backend có thể dùng DTO
 * khác với ServiceCard.
 *
 * Vì vậy normalize tại đây.
 */
const normalizeRecommendation =
    (service) => {
        const id =
            service.serviceId ??
            service.id;

        const title =
            service.serviceName ??
            service.name ??
            service.title ??
            "Dịch vụ";

        const image =
            resolveImageUrl(
                service.imageUrl ??
                    service.serviceImage ??
                    service.image,
            );

        const providerAvatar =
            resolveImageUrl(
                service.providerAvatarUrl ??
                    service.providerAvatar ??
                    service.provider
                        ?.avatar,
            );

        const priceValue =
            service.lowestPrice ??
            service.minPrice ??
            service.price;

        return {
            ...service,

            id,

            serviceId:
                id,

            title,

            image,

            location:
                service.location ??
                service.addressText ??
                service.providerAddress ??
                "Đang cập nhật vị trí",

            price:
                typeof priceValue ===
                "string"
                    ? priceValue
                    : formatPrice(
                          priceValue,
                      ),

            rating:
                Number(
                    service.averageRating ??
                        service.ratingAvg ??
                        service.rating ??
                        0,
                ),

            reviewCount:
                Number(
                    service.reviewCount ??
                        service.ratingCount ??
                        0,
                ),

            badge:
                service.categoryName ??
                service.badge ??
                "Dịch vụ",

            isDiscount:
                Boolean(
                    service.isDiscount ??
                        service.hasDiscount ??
                        false,
                ),

            provider: {
                ...service.provider,

                profileId:
                    service.providerId ??
                    service.provider
                        ?.profileId,

                name:
                    service.providerName ??
                    service.provider
                        ?.name ??
                    "Nhà cung cấp",

                avatar:
                    providerAvatar,

                verified:
                    Boolean(
                        service.providerVerified ??
                            service.provider
                                ?.verified ??
                            false,
                    ),
            },
        };
    };


/* =========================================================
 * SERVICE SECTION
 * ========================================================= */

const ServiceSection = ({
    title,
    icon: Icon,
    services = [],
    categoryKey,
    loading = false,
}) => {
    const navigate =
        useNavigate();

    const scrollRef =
        useRef(null);


    const scrollLeft =
        () => {
            if (
                !scrollRef.current
            ) {
                return;
            }

            const amount =
                scrollRef.current
                    .clientWidth *
                0.8;

            scrollRef.current.scrollBy(
                {
                    left:
                        -amount,

                    behavior:
                        "smooth",
                },
            );
        };


    const scrollRight =
        () => {
            if (
                !scrollRef.current
            ) {
                return;
            }

            const amount =
                scrollRef.current
                    .clientWidth *
                0.8;

            scrollRef.current.scrollBy(
                {
                    left:
                        amount,

                    behavior:
                        "smooth",
                },
            );
        };


    const handleViewAll =
        () => {
            navigate(
                `/user/services/group/${categoryKey}`,
            );
        };


    return (
        <section
            className="
                w-full
                bg-white
                rounded-2xl
                shadow-sm
                border
                border-sky/20

                p-4
                sm:p-5

                mb-6
            "
        >
            {/* =========================
                HEADER
            ========================= */}

            <div
                className="
                    flex
                    items-center
                    justify-between

                    border-b
                    border-sky/20

                    pb-3
                    mb-4
                "
            >
                <div
                    className="
                        flex
                        items-center
                        gap-2
                        min-w-0
                    "
                >
                    <div
                        className="
                            p-1.5

                            bg-sky/20

                            rounded-xl

                            text-navy

                            shrink-0
                        "
                    >
                        <Icon
                            size={20}
                            className="stroke-[2.5]"
                        />
                    </div>

                    <h3
                        className="
                            text-base
                            font-extrabold
                            text-navy
                            uppercase
                            tracking-tight
                            truncate
                        "
                    >
                        {title}
                    </h3>
                </div>


                <button
                    type="button"
                    onClick={
                        handleViewAll
                    }
                    className="
                        flex
                        items-center
                        gap-0.5

                        shrink-0

                        ml-3

                        text-xs
                        sm:text-sm

                        font-semibold

                        text-teal

                        hover:text-navy

                        transition-colors
                    "
                >
                    <span>
                        Xem tất cả
                    </span>

                    <ChevronRight
                        size={16}
                        strokeWidth={2}
                    />
                </button>
            </div>


            {/* =========================
                LOADING
            ========================= */}

            {loading ? (
                <div
                    className="
                        min-h-[220px]

                        flex
                        items-center
                        justify-center

                        text-sm
                        text-slate-400
                    "
                >
                    Đang tải dịch vụ...
                </div>
            ) : services.length ===
              0 ? (
                <div
                    className="
                        min-h-[160px]

                        flex
                        items-center
                        justify-center

                        text-sm
                        text-slate-400
                    "
                >
                    Chưa có dịch vụ phù hợp.
                </div>
            ) : (
                <div className="relative group">

                    {/* =========================
                        LEFT
                    ========================= */}

                    <button
                        type="button"
                        onClick={
                            scrollLeft
                        }
                        aria-label="Dịch sang trái"
                        className="
                            hidden
                            md:flex

                            absolute
                            left-1
                            top-1/2

                            -translate-y-1/2

                            z-20

                            h-9
                            w-9

                            items-center
                            justify-center

                            rounded-full

                            bg-white

                            border
                            border-slate-200

                            text-navy

                            shadow-md

                            opacity-0
                            group-hover:opacity-100

                            hover:bg-beige

                            transition-all
                            duration-200
                        "
                    >
                        <ChevronLeft
                            size={20}
                        />
                    </button>


                    {/* =========================
                        LIST
                    ========================= */}

                    <div
                        ref={
                            scrollRef
                        }
                        className="
                            flex

                            gap-2.5
                            sm:gap-3

                            overflow-x-auto

                            scroll-smooth

                            snap-x
                            snap-mandatory

                            pb-2

                            [scrollbar-width:none]
                            [&::-webkit-scrollbar]:hidden
                        "
                    >
                        {services.map(
                            (
                                service,
                                index,
                            ) => (
                                <div
                                    key={
                                        service.serviceId ??
                                        service.id ??
                                        index
                                    }
                                    className="
                                        shrink-0
                                        snap-start

                                        w-[168px]
                                        sm:w-[185px]
                                        md:w-[195px]
                                        lg:w-[200px]
                                        xl:w-[205px]
                                    "
                                >
                                    <ServiceCard
                                        item={
                                            service
                                        }
                                    />
                                </div>
                            ),
                        )}
                    </div>


                    {/* =========================
                        RIGHT
                    ========================= */}

                    <button
                        type="button"
                        onClick={
                            scrollRight
                        }
                        aria-label="Dịch sang phải"
                        className="
                            hidden
                            md:flex

                            absolute
                            right-1
                            top-1/2

                            -translate-y-1/2

                            z-20

                            h-9
                            w-9

                            items-center
                            justify-center

                            rounded-full

                            bg-white

                            border
                            border-slate-200

                            text-navy

                            shadow-md

                            opacity-0
                            group-hover:opacity-100

                            hover:bg-beige

                            transition-all
                            duration-200
                        "
                    >
                        <ChevronRight
                            size={20}
                        />
                    </button>
                </div>
            )}
        </section>
    );
};


/* =========================================================
 * HOME
 * ========================================================= */

export default function Home() {
    const [
        recommendedServices,
        setRecommendedServices,
    ] =
        useState([]);

    const [
        loadingRecommended,
        setLoadingRecommended,
    ] =
        useState(true);


    /* =====================================================
       LOAD RECOMMENDATIONS - API THẬT
    ===================================================== */

    useEffect(() => {
        let mounted =
            true;


        const loadRecommendations =
            async () => {
                try {
                    setLoadingRecommended(
                        true,
                    );

                    const authId =
                        localStorage.getItem(
                            "authId",
                        );

                    if (!authId) {
                        if (mounted) {
                            setRecommendedServices(
                                [],
                            );
                        }

                        return;
                    }


                    const response =
                        await getPersonalizedRecommendations(
                            Number(
                                authId,
                            ),

                            0,

                            12,
                        );


                    console.log(
                        "PERSONALIZED RECOMMENDATIONS:",
                        response,
                    );


                    const rawServices =
                        Array.isArray(
                            response,
                        )
                            ? response
                            : Array.isArray(
                                    response?.content,
                                )
                              ? response.content
                              : [];


                    const normalized =
                        rawServices.map(
                            normalizeRecommendation,
                        );


                    if (mounted) {
                        setRecommendedServices(
                            normalized,
                        );
                    }
                } catch (
                    error
                ) {
                    console.error(
                        "LOAD PERSONALIZED RECOMMENDATIONS ERROR:",
                        error,
                    );

                    if (mounted) {
                        setRecommendedServices(
                            [],
                        );
                    }
                } finally {
                    if (mounted) {
                        setLoadingRecommended(
                            false,
                        );
                    }
                }
            };


        void loadRecommendations();


        return () => {
            mounted =
                false;
        };
    }, []);


    return (
        <>
            <div
                className="
                    min-h-screen

                    bg-beige/50

                    pb-12

                    select-none
                "
            >
                <main
                    className="
                        max-w-8xl
                        mx-auto

                        px-4
                        sm:px-6
                        xl:px-20

                        pt-6
                    "
                >

                    {/* =========================
                        API THẬT
                    ========================= */}

                    <ServiceSection
                        title="Có thể bạn sẽ thích"
                        icon={
                            Sparkles
                        }
                        services={
                            recommendedServices
                        }
                        categoryKey="recommended"
                        loading={
                            loadingRecommended
                        }
                    />


                    {/* =========================
                        MOCK
                    ========================= */}

                    <ServiceSection
                        title={
                            HOME_SERVICE_SECTIONS
                                .nearby
                                .title
                        }
                        icon={
                            MapPin
                        }
                        services={
                            HOME_SERVICE_SECTIONS
                                .nearby
                                .previewServices
                        }
                        categoryKey="nearby"
                    />


                    {/* =========================
                        MOCK TẠM THỜI
                        CHỜ SEARCH API
                    ========================= */}

                    <ServiceSection
                        title={
                            HOME_SERVICE_SECTIONS
                                .flashSale
                                .title
                        }
                        icon={
                            Percent
                        }
                        services={
                            HOME_SERVICE_SECTIONS
                                .flashSale
                                .previewServices
                        }
                        categoryKey="flashSale"
                    />


                    {/* =========================
                        MOCK
                    ========================= */}

                    <ServiceSection
                        title={
                            HOME_SERVICE_SECTIONS
                                .trending
                                .title
                        }
                        icon={
                            Flame
                        }
                        services={
                            HOME_SERVICE_SECTIONS
                                .trending
                                .previewServices
                        }
                        categoryKey="trending"
                    />


                    {/* =========================
                        MOCK
                    ========================= */}

                    <ServiceSection
                        title={
                            HOME_SERVICE_SECTIONS
                                .explore
                                .title
                        }
                        icon={
                            Compass
                        }
                        services={
                            HOME_SERVICE_SECTIONS
                                .explore
                                .previewServices
                        }
                        categoryKey="explore"
                    />

                </main>
            </div>


            <AiChatWidget
                mode="customer"
            />
        </>
    );
}