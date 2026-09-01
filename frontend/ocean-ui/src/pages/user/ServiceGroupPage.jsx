import {
    ArrowLeft,
    Search,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    useNavigate,
    useParams,
} from "react-router-dom";

import ServiceCard from "../../components/card/ServiceCard";

import {
    HOME_SERVICE_SECTIONS,
} from "../../data/homeServices";

import {
    getPersonalizedRecommendations,
} from "../../api/RecommendationApi";


/* =========================================================
 * CONFIG
 * ========================================================= */

const API_BASE_URL =
    import.meta.env.VITE_API_URL ??
    "http://localhost:8080";


/* =========================================================
 * HELPERS
 * ========================================================= */

const resolveImageUrl = (
    imageUrl,
) => {
    if (!imageUrl) {
        return "";
    }

    if (
        imageUrl.startsWith("http://") ||
        imageUrl.startsWith("https://") ||
        imageUrl.startsWith("data:") ||
        imageUrl.startsWith("blob:")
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

    const numberValue =
        Number(value);

    if (
        !Number.isFinite(
            numberValue,
        )
    ) {
        return String(value);
    }

    return `${numberValue.toLocaleString(
        "vi-VN",
    )}đ`;
};


const normalizeRecommendation = (
    service,
) => {
    const id =
        service.serviceId ??
        service.id;

    const title =
        service.serviceName ??
        service.name ??
        service.title ??
        "Dịch vụ";

    const priceValue =
        service.lowestPrice ??
        service.minPrice ??
        service.price;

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
                service.provider?.avatar,
        );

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

        oldPrice:
            service.oldPrice,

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

        discountPercent:
            service.discountPercent,

        provider: {
            ...service.provider,

            profileId:
                service.providerId ??
                service.provider?.profileId,

            name:
                service.providerName ??
                service.provider?.name ??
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
 * SERVICE GROUP PAGE
 * ========================================================= */

export default function ServiceGroupPage() {
    const navigate =
        useNavigate();

    const {
        categoryKey,
    } =
        useParams();


    const [
        services,
        setServices,
    ] =
        useState([]);

    const [
        loading,
        setLoading,
    ] =
        useState(true);

    const [
        searchText,
        setSearchText,
    ] =
        useState("");


    const section =
        HOME_SERVICE_SECTIONS[
            categoryKey
        ];


    /* =====================================================
       LOAD SERVICES
    ===================================================== */

    useEffect(() => {
        let mounted =
            true;


        const loadServices =
            async () => {
                try {
                    setLoading(
                        true,
                    );


                    /* ======================================
                       RECOMMENDED
                       DỮ LIỆU THẬT
                    ====================================== */

                    if (
                        categoryKey ===
                        "recommended"
                    ) {
                        const authId =
                            localStorage.getItem(
                                "authId",
                            );


                        if (!authId) {
                            if (
                                mounted
                            ) {
                                setServices(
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
                                50,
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
                            setServices(
                                normalized,
                            );
                        }

                        return;
                    }


                    /* ======================================
                       CÁC SECTION CHƯA CÓ API THẬT
                       DÙNG MOCK
                    ====================================== */

                    const mockServices =
                        section?.allServices ??
                        section?.previewServices ??
                        section?.services ??
                        [];


                    if (mounted) {
                        setServices(
                            mockServices,
                        );
                    }
                } catch (
                    error
                ) {
                    console.error(
                        "LOAD SERVICE GROUP ERROR:",
                        error,
                    );


                    if (mounted) {
                        setServices(
                            [],
                        );
                    }
                } finally {
                    if (mounted) {
                        setLoading(
                            false,
                        );
                    }
                }
            };


        void loadServices();


        return () => {
            mounted =
                false;
        };
    }, [
        categoryKey,
    ]);


    /* =====================================================
       FILTER SEARCH
    ===================================================== */

    const filteredServices =
        useMemo(() => {
            const keyword =
                searchText
                    .trim()
                    .toLowerCase();


            if (!keyword) {
                return services;
            }


            return services.filter(
                (
                    service,
                ) => {
                    const title =
                        service.title
                            ?.toLowerCase() ??
                        "";

                    const provider =
                        service.provider
                            ?.name
                            ?.toLowerCase() ??
                        "";

                    const location =
                        service.location
                            ?.toLowerCase() ??
                        "";

                    const badge =
                        service.badge
                            ?.toLowerCase() ??
                        "";


                    return (
                        title.includes(
                            keyword,
                        ) ||
                        provider.includes(
                            keyword,
                        ) ||
                        location.includes(
                            keyword,
                        ) ||
                        badge.includes(
                            keyword,
                        )
                    );
                },
            );
        }, [
            services,
            searchText,
        ]);


    /* =====================================================
       INVALID CATEGORY
    ===================================================== */

    if (!section) {
        return (
            <div
                className="
                    min-h-screen
                    flex
                    items-center
                    justify-center
                    bg-beige/50
                    px-4
                "
            >
                <div
                    className="
                        bg-white
                        rounded-2xl
                        border
                        border-sky/20
                        shadow-sm
                        p-8
                        text-center
                    "
                >
                    <h1
                        className="
                            text-lg
                            font-bold
                            text-navy
                        "
                    >
                        Không tìm thấy danh mục
                    </h1>

                    <p
                        className="
                            mt-2
                            text-sm
                            text-slate-500
                        "
                    >
                        Danh mục dịch vụ này
                        không tồn tại.
                    </p>

                    <button
                        type="button"
                        onClick={() =>
                            navigate(
                                "/user",
                            )
                        }
                        className="
                            mt-5
                            px-5
                            py-2.5
                            bg-navy
                            text-white
                            rounded-xl
                            text-sm
                            font-semibold
                            hover:opacity-90
                            transition
                        "
                    >
                        Về trang chủ
                    </button>
                </div>
            </div>
        );
    }


    /* =====================================================
       RENDER
    ===================================================== */

    return (
        <div
            className="
                min-h-screen
                bg-beige/50
                pb-12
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
                {/* =================================================
                    HEADER / SEARCH
                ================================================= */}
{/* 
                <div
                    className="
                        bg-white
                        rounded-2xl
                        border
                        border-sky/20
                        shadow-sm
                        p-4
                        sm:p-5
                        mb-5
                    "
                >
                    <div
                        className="
                            flex
                            items-center
                            gap-3
                        "
                    >
                        <button
                            type="button"
                            onClick={() =>
                                navigate(
                                    -1,
                                )
                            }
                            className="
                                h-9
                                w-9
                                shrink-0
                                flex
                                items-center
                                justify-center
                                rounded-full
                                border
                                border-slate-200
                                text-navy
                                hover:bg-beige
                                transition-colors
                            "
                            aria-label="Quay lại"
                        >
                            <ArrowLeft
                                size={19}
                            />
                        </button>


                        <div className="min-w-0">
                            <p
                                className="
                                    text-xs
                                    text-slate-500
                                "
                            >
                                Danh sách dịch vụ
                            </p>

                            <h1
                                className="
                                    text-lg
                                    sm:text-xl
                                    font-bold
                                    text-navy
                                    truncate
                                "
                            >
                                {
                                    section.title
                                }
                            </h1>
                        </div>
                    </div> */}


                    {/* SEARCH

                    <div
                        className="
                            mt-4
                            h-11
                            flex
                            items-center
                            gap-2
                            px-3
                            rounded-xl
                            bg-slate-50
                            border
                            border-slate-200
                            focus-within:bg-white
                            focus-within:border-sky
                            transition-colors
                        "
                    >
                        <Search
                            size={18}
                            className="
                                shrink-0
                                text-slate-400
                            "
                        />

                        <input
                            type="text"
                            value={
                                searchText
                            }
                            onChange={(
                                event,
                            ) =>
                                setSearchText(
                                    event
                                        .target
                                        .value,
                                )
                            }
                            placeholder="Tìm trong danh mục..."
                            className="
                                flex-1
                                min-w-0
                                bg-transparent
                                border-none
                                outline-none
                                text-sm
                                text-slate-700
                                placeholder:text-slate-400
                            "
                        />
                    </div>
                </div> */}


                {/* =================================================
                    KHUNG BAO TOÀN BỘ CARD
                ================================================= */}

                <section
                    className="
                        w-full
                        bg-white
                        rounded-2xl
                        border
                        border-sky/20
                        shadow-sm
                        p-4
                        sm:p-5
                    "
                >
                    {/* =========================
                        TITLE + COUNT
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
                        <h2
                            className="
                                text-base
                                font-bold
                                text-navy
                                uppercase
                            "
                        >
                            {section.title}
                        </h2>

                        {!loading && (
                            <span
                                className="
                                    text-sm
                                    text-slate-500
                                "
                            >
                                {
                                    filteredServices.length
                                }{" "}
                                dịch vụ
                            </span>
                        )}
                    </div>


                    {/* =========================
                        LOADING
                    ========================= */}

                    {loading ? (
                        <div
                            className="
                                min-h-[320px]
                                flex
                                items-center
                                justify-center
                            "
                        >
                            <div className="text-center">
                                <div
                                    className="
                                        h-8
                                        w-8
                                        mx-auto
                                        rounded-full
                                        border-2
                                        border-slate-200
                                        border-t-navy
                                        animate-spin
                                    "
                                />

                                <p
                                    className="
                                        mt-3
                                        text-sm
                                        text-slate-400
                                    "
                                >
                                    Đang tải dịch vụ...
                                </p>
                            </div>
                        </div>
                    ) : filteredServices.length ===
                      0 ? (
                        /* =========================
                            EMPTY
                        ========================= */

                        <div
                            className="
                                py-16
                                px-4
                                text-center
                            "
                        >
                            <Search
                                size={36}
                                className="
                                    mx-auto
                                    mb-3
                                    text-slate-300
                                "
                            />

                            <p
                                className="
                                    text-sm
                                    font-semibold
                                    text-slate-600
                                "
                            >
                                Không tìm thấy dịch vụ
                            </p>

                            <p
                                className="
                                    mt-1
                                    text-xs
                                    text-slate-400
                                "
                            >
                                Thử tìm bằng từ khóa khác.
                            </p>
                        </div>
                    ) : (
                        /* =========================
                            GRID CARD
                        ========================= */

                        <div
                            className="
                                grid
                                grid-cols-2
                                sm:grid-cols-3
                                md:grid-cols-4
                                lg:grid-cols-5
                                xl:grid-cols-6
                                gap-3
                            "
                        >
                            {filteredServices.map(
                                (
                                    service,
                                    index,
                                ) => (
                                    <ServiceCard
                                        key={
                                            service.serviceId ??
                                            service.id ??
                                            index
                                        }
                                        item={
                                            service
                                        }
                                    />
                                ),
                            )}
                        </div>
                    )}
                </section>
            </main>
        </div>
    );
}