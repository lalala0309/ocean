
import {
    ChevronLeft,
    ChevronRight,
    Loader2,
} from "lucide-react";

import { Link } from "react-router-dom";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    getSimilarServices,
} from "../../api/RecommendationApi";

import {
    getAllProvinces,
    getCommunesByProvince,
} from "../../api/AreaApi";

import { resolveApiUrl } from "../../utils/apiUrl";

import ServiceCard from "../card/ServiceCard";


// =====================================================
// CONFIGURATION
// =====================================================

const PAGE_SIZE = 6;

const MAX_PREVIEW_ITEMS = 12;

const MAX_PREVIEW_PAGES = 2;

const SCROLL_THRESHOLD = 5;

const PREFETCH_THRESHOLD = 280;


// =====================================================
// MAP SERVICE DATA
// =====================================================

export const mapServicesToCardItems = (data) => {

    const items = Array.isArray(data)
        ? data
        : Array.isArray(data?.content)
            ? data.content
            : Array.isArray(data?.data)
                ? data.data
                : null;

    if (!items) {

        throw new Error(
            "Dữ liệu đề xuất không đúng định dạng."
        );
    }

    return items

        .filter((service) =>
            service != null &&
            service.serviceId != null
        )

        .map((service) => ({

            ...service,

            id: service.serviceId,

            serviceId: service.serviceId,

            title:
                service.serviceName ??
                service.name ??
                "Dịch vụ",

            image:
                resolveApiUrl(service.imageUrl) ||
                "/default-service.png",

            price:
                service.lowestPrice != null
                    ? `Từ ${Number(
                        service.lowestPrice
                    ).toLocaleString("vi-VN")}đ`
                    : "Liên hệ",

            providerStatus:
                service.providerStatus,

            providerAccountStatus:
                service.providerStatus,

            isOpen:
                service.providerOpen,

            provider: {

                profileId: service.providerId,

                name:
                    service.providerName ||
                    "Nhà cung cấp",

                avatar:
                    resolveApiUrl(
                        service.providerAvatarUrl
                    ) ||
                    "/avata-provider/avt.jpg",

                status: service.providerStatus,

                isOpen: service.providerOpen,
            },

            rating: Number(
                service.averageRating ?? 0
            ),

            reviewCount: Number(
                service.reviewCount ?? 0
            ),

            bookingCount: Number(
                service.bookingCount ?? 0
            ),
        }));
};


// =====================================================
// REMOVE DUPLICATE SERVICES
// =====================================================

const uniqueServices = (items) => {

    const serviceMap = new Map();

    items.forEach((item) => {

        const key = String(item.serviceId);

        if (!serviceMap.has(key)) {

            serviceMap.set(key, item);
        }
    });

    return [...serviceMap.values()];
};


// =====================================================
// COMPONENT WRAPPER
// =====================================================

export default function SimilarServices({
    serviceId,
}) {

    return (

        <SimilarServicesContent
            key={serviceId}
            serviceId={serviceId}
        />

    );
}


// =====================================================
// SIMILAR SERVICES CONTENT
// =====================================================

function SimilarServicesContent({
    serviceId,
}) {

    // =================================================
    // SERVICE STATES
    // =================================================

    const [services, setServices] =
        useState([]);

    const [page, setPage] =
        useState(0);

    const [hasMore, setHasMore] =
        useState(false);

    const [loading, setLoading] =
        useState(Boolean(serviceId));

    const [loadingMore, setLoadingMore] =
        useState(false);

    const [error, setError] =
        useState("");

    const [loadMoreError, setLoadMoreError] =
        useState(false);

    const [retryCount, setRetryCount] =
        useState(0);


    // =================================================
    // LOCATION STATES
    // =================================================

    const [provinceMap, setProvinceMap] =
        useState({});

    const [communeMap, setCommuneMap] =
        useState({});


    // =================================================
    // CAROUSEL STATES
    // =================================================

    const scrollRef =
        useRef(null);

    const [canScrollLeft, setCanScrollLeft] =
        useState(false);

    const [canScrollRight, setCanScrollRight] =
        useState(false);

    const scrollAfterLoadRef =
        useRef(false);


    // =================================================
    // REQUEST MANAGEMENT
    // =================================================

    const requestVersionRef =
        useRef(0);

    const requestPendingRef =
        useRef(false);


    // =================================================
    // LOAD PROVINCES
    // =================================================

    useEffect(() => {

        let active = true;

        getAllProvinces()

            .then((data) => {

                if (!active) {
                    return;
                }

                const map = {};

                data.forEach((province) => {

                    map[province.code] =
                        province.name;
                });

                setProvinceMap(map);
            })

            .catch((error) => {

                if (active) {

                    console.error(
                        "Load provinces failed:",
                        error
                    );
                }
            });

        return () => {

            active = false;
        };

    }, []);


    // =================================================
    // PROVINCE CODES
    // =================================================

    const provinceCodesKey = useMemo(() => {

        const provinceCodes = [

            ...new Set(

                services

                    .map(
                        (service) =>
                            service.provinceCode
                    )

                    .filter(Boolean)
            ),
        ];

        return JSON.stringify(
            provinceCodes.sort()
        );

    }, [services]);


    // =================================================
    // LOAD COMMUNES
    // =================================================

    useEffect(() => {

        let active = true;

        const provinceCodes =
            JSON.parse(provinceCodesKey);

        if (provinceCodes.length === 0) {
            return;
        }

        Promise.allSettled(

            provinceCodes.map(
                (code) =>
                    getCommunesByProvince(code)
            )

        )
            .then((results) => {

                if (!active) {
                    return;
                }

                const map = {};

                results

                    .filter(
                        (result) =>
                            result.status === "fulfilled"
                    )

                    .flatMap(
                        (result) => result.value
                    )

                    .forEach((commune) => {

                        map[commune.code] =
                            commune.name;
                    });

                setCommuneMap((previous) => ({

                    ...previous,

                    ...map,
                }));
            });

        return () => {

            active = false;
        };

    }, [provinceCodesKey]);


    // =================================================
    // LOAD FIRST PAGE
    // =================================================

    useEffect(() => {

        const parsedServiceId =
            Number(serviceId);

        if (
            !Number.isSafeInteger(parsedServiceId) ||
            parsedServiceId <= 0
        ) {

            setServices([]);

            setHasMore(false);

            setLoading(false);

            return;
        }

        let active = true;

        const requestVersion =
            ++requestVersionRef.current;

        requestPendingRef.current = true;

        scrollAfterLoadRef.current = false;

        setLoading(true);

        setLoadingMore(false);

        setError("");

        setLoadMoreError(false);

        setServices([]);

        setPage(0);

        setHasMore(false);

        setCanScrollLeft(false);

        setCanScrollRight(false);

        getSimilarServices(

            parsedServiceId,

            0,

            PAGE_SIZE

        )
            .then((data) => {

                if (
                    !active ||
                    requestVersion !==
                    requestVersionRef.current
                ) {
                    return;
                }

                const cardItems =
                    mapServicesToCardItems(data);

                const uniqueItems =
                    uniqueServices(cardItems);

                setServices(
                    uniqueItems.slice(
                        0,
                        MAX_PREVIEW_ITEMS
                    )
                );

                setPage(0);

                setHasMore(
                    cardItems.length === PAGE_SIZE
                );

                console.log(

                    "[SimilarServices]",

                    {
                        serviceId: parsedServiceId,

                        count: uniqueItems.length,
                    }
                );
            })

            .catch((error) => {

                if (
                    !active ||
                    requestVersion !==
                    requestVersionRef.current
                ) {
                    return;
                }

                console.error(
                    "Load similar services failed:",
                    error
                );

                setError(

                    error?.response?.data?.message ||

                    error?.message ||

                    "Không thể tải dịch vụ tương tự."
                );

                setServices([]);

                setPage(0);

                setHasMore(false);
            })

            .finally(() => {

                if (
                    !active ||
                    requestVersion !==
                    requestVersionRef.current
                ) {
                    return;
                }

                requestPendingRef.current =
                    false;

                setLoading(false);

                setLoadingMore(false);
            });

        return () => {

            active = false;

            requestVersionRef.current += 1;

            requestPendingRef.current = false;

            scrollAfterLoadRef.current = false;
        };

    }, [serviceId, retryCount]);


    // =================================================
    // PREVIEW LIMIT
    // =================================================

    const canLoadMorePreview =

        hasMore &&

        services.length < MAX_PREVIEW_ITEMS &&

        page + 1 < MAX_PREVIEW_PAGES;


    // =================================================
    // LOAD NEXT PAGE
    // =================================================

    const handleLoadMore = async () => {

        if (
            !serviceId ||
            loading ||
            loadingMore ||
            !canLoadMorePreview ||
            requestPendingRef.current
        ) {
            return false;
        }

        const targetPage =
            page + 1;

        const requestVersion =
            ++requestVersionRef.current;

        requestPendingRef.current =
            true;

        setLoadingMore(true);

        setLoadMoreError(false);

        try {

            const data =
                await getSimilarServices(

                    Number(serviceId),

                    targetPage,

                    PAGE_SIZE
                );

            if (
                requestVersion !==
                requestVersionRef.current
            ) {
                return false;
            }

            const cardItems =
                mapServicesToCardItems(data);

            setServices((previous) => {

                return uniqueServices([

                    ...previous,

                    ...cardItems,

                ]).slice(
                    0,
                    MAX_PREVIEW_ITEMS
                );
            });

            setPage(targetPage);

            setHasMore(
                cardItems.length === PAGE_SIZE
            );

            return cardItems.length > 0;

        } catch (error) {

            if (
                requestVersion !==
                requestVersionRef.current
            ) {
                return false;
            }

            console.error(
                "Load more similar services failed:",
                error
            );

            // Giữ nguyên những dịch vụ đã tải.
            // Cho phép khách hàng bấm lại để thử.

            setLoadMoreError(true);

            return false;

        } finally {

            if (
                requestVersion ===
                requestVersionRef.current
            ) {

                requestPendingRef.current =
                    false;

                setLoadingMore(false);
            }
        }
    };


    // =================================================
    // UPDATE SCROLL BUTTONS
    // =================================================

    const updateScrollButtons = useCallback(() => {

        const container =
            scrollRef.current;

        if (!container) {

            setCanScrollLeft(false);

            setCanScrollRight(false);

            return;
        }

        const {
            scrollLeft,
            scrollWidth,
            clientWidth,
        } = container;

        setCanScrollLeft(

            scrollLeft > SCROLL_THRESHOLD
        );

        setCanScrollRight(

            scrollLeft + clientWidth <
            scrollWidth - SCROLL_THRESHOLD
        );

    }, []);


    // =================================================
    // GET SCROLL DISTANCE
    // =================================================

    const getScrollAmount = useCallback(() => {

        const container =
            scrollRef.current;

        if (!container) {
            return 0;
        }

        const firstCard =
            container.firstElementChild;

        const cardWidth =

            firstCard
                ?.getBoundingClientRect()
                .width || 265;

        const gap = parseFloat(

            window.getComputedStyle(
                container
            ).columnGap

        ) || 12;

        return cardWidth + gap;

    }, []);


    // =================================================
    // HANDLE CAROUSEL SCROLL
    // =================================================

    const handleCarouselScroll = () => {

        const container =
            scrollRef.current;

        if (!container) {
            return;
        }

        updateScrollButtons();

        const remaining =

            container.scrollWidth -

            container.clientWidth -

            container.scrollLeft;

        // Tải trước trang tiếp theo khi gần cuối.
        // Không tự động gọi lại liên tục nếu API lỗi.

        if (
            container.scrollLeft > 0 &&
            remaining <= PREFETCH_THRESHOLD &&
            canLoadMorePreview &&
            !loading &&
            !loadingMore &&
            !loadMoreError &&
            !requestPendingRef.current
        ) {

            void handleLoadMore();
        }
    };


    // =================================================
    // SCROLL LEFT / RIGHT
    // =================================================

    const handleScroll = async (direction) => {

        const container =
            scrollRef.current;

        if (!container) {
            return;
        }

        const remaining =

            container.scrollWidth -

            container.clientWidth -

            container.scrollLeft;

        // Nếu đã đến cuối carousel nhưng vẫn
        // có thể tải thêm dịch vụ.

        if (
            direction === "right" &&
            remaining <= SCROLL_THRESHOLD &&
            canLoadMorePreview
        ) {

            if (
                loadingMore ||
                requestPendingRef.current
            ) {
                return;
            }

            scrollAfterLoadRef.current =
                true;

            const success =
                await handleLoadMore();

            if (!success) {

                scrollAfterLoadRef.current =
                    false;
            }

            return;
        }

        const scrollAmount =
            getScrollAmount();

        container.scrollBy({

            left:

                direction === "left"

                    ? -scrollAmount

                    : scrollAmount,

            behavior: "smooth",
        });
    };


    // =================================================
    // AUTO SCROLL AFTER LOADING MORE
    // =================================================

    useEffect(() => {

        if (
            loadingMore ||
            !scrollAfterLoadRef.current
        ) {
            return;
        }

        scrollAfterLoadRef.current =
            false;

        const container =
            scrollRef.current;

        if (!container) {
            return;
        }

        const frameId =
            window.requestAnimationFrame(() => {

                container.scrollBy({

                    left: getScrollAmount(),

                    behavior: "smooth",
                });

                updateScrollButtons();
            });

        return () => {

            window.cancelAnimationFrame(
                frameId
            );
        };

    }, [
        services.length,
        loadingMore,
        getScrollAmount,
        updateScrollButtons,
    ]);


    // =================================================
    // OBSERVE CAROUSEL SIZE
    // =================================================

    useEffect(() => {

        const container =
            scrollRef.current;

        if (!container) {
            return;
        }

        updateScrollButtons();

        const observer =
            new ResizeObserver(() => {

                updateScrollButtons();
            });

        observer.observe(container);

        return () => {

            observer.disconnect();
        };

    }, [
        services.length,
        loading,
        updateScrollButtons,
    ]);


    // =================================================
    // DISPLAY SERVICE DATA
    // =================================================

    const displayServices = useMemo(() => {

        return services.map((service) => ({

            ...service,

            location: [

                communeMap[
                    service.communeCode
                ],

                provinceMap[
                    service.provinceCode
                ],

            ]
                .filter(Boolean)
                .join(", ") ||

                service.addressText ||

                "Đang cập nhật vị trí",
        }));

    }, [
        services,
        communeMap,
        provinceMap,
    ]);


    // =================================================
    // CAROUSEL BUTTON VISIBILITY
    // =================================================

    const showRightButton =

        canScrollRight ||

        canLoadMorePreview ||

        loadingMore;

    const showViewAll =

        services.length > 0 &&

        (
            hasMore ||
            services.length >= MAX_PREVIEW_ITEMS
        );


    // =================================================
    // CAROUSEL BUTTON STYLE
    // =================================================

    const arrowButtonClassName = `
        absolute
        top-1/2
        -translate-y-1/2
        z-20
        flex
        items-center
        justify-center
        w-9
        h-9
        sm:w-10
        sm:h-10
        rounded-full
        bg-white
        text-[#2F416D]
        border
        border-[#CBD9E6]
        shadow-md
        hover:bg-[#2F416D]
        hover:text-white
        transition-all
        duration-200
        disabled:opacity-60
        disabled:cursor-wait
    `;


    // =================================================
    // RENDER
    // =================================================

    return (

        <div className="
            min-w-0
            bg-white
            rounded-md
            border
            border-[#CBD9E6]
            p-4
            sm:p-6
        ">


            {/* ========================================= */}
            {/* SECTION HEADER                            */}
            {/* ========================================= */}

            <div className="
                flex
                items-center
                justify-between
                gap-3
            ">

                <h3 className="
                    text-base
                    font-bold
                    text-[#2F416D]
                ">

                    Dịch vụ tương tự

                </h3>

                {showViewAll && (

                    <Link

                        to={`/user/service/${serviceId}/similar`}

                        className="
                            inline-flex
                            items-center
                            gap-1
                            shrink-0
                            text-xs
                            sm:text-sm
                            font-semibold
                            text-[#587C8D]
                            hover:text-[#2F416D]
                            transition-colors
                        "
                    >

                        Xem tất cả

                        <ChevronRight
                            size={17}
                            strokeWidth={2}
                        />

                    </Link>

                )}

            </div>


            {/* ========================================= */}
            {/* LOADING                                   */}
            {/* ========================================= */}

            {loading && (

                <div className="
                    flex
                    items-center
                    justify-center
                    gap-2
                    py-12
                ">

                    <Loader2

                        size={20}

                        className="
                            animate-spin
                            text-[#2F416D]
                        "
                    />

                    <p className="
                        text-sm
                        text-[#587C8D]
                    ">

                        Đang tải dịch vụ tương tự...

                    </p>

                </div>

            )}


            {/* ========================================= */}
            {/* ERROR                                     */}
            {/* ========================================= */}

            {!loading && error && (

                <div className="
                    mt-4
                    space-y-2
                ">

                    <p className="
                        text-sm
                        text-rose-500
                    ">

                        Không thể tải dịch vụ tương tự.

                    </p>

                    <p className="
                        text-xs
                        text-[#587C8D]
                    ">

                        {String(error)}

                    </p>

                    <button

                        type="button"

                        onClick={() =>
                            setRetryCount(
                                (previous) =>
                                    previous + 1
                            )
                        }

                        className="
                            rounded-lg
                            border
                            border-[#CBD9E6]
                            px-4
                            py-2
                            text-sm
                            font-semibold
                            text-[#587C8D]
                            hover:bg-[#EAF1F5]
                            transition-colors
                        "
                    >

                        Thử lại

                    </button>

                </div>

            )}


            {/* ========================================= */}
            {/* EMPTY STATE                               */}
            {/* ========================================= */}

            {!loading &&
                !error &&
                services.length === 0 && (

                    <p className="
                        mt-4
                        py-4
                        text-sm
                        text-[#587C8D]
                    ">

                        Chưa có dịch vụ tương tự.

                    </p>

                )}


            {/* ========================================= */}
            {/* HORIZONTAL CAROUSEL                       */}
            {/* ========================================= */}

            {!loading &&
                !error &&
                services.length > 0 && (

                    <div className="
                        relative
                        mt-4
                        min-w-0
                    ">


                        {/* SERVICE CARDS */}

                        <div

                            ref={scrollRef}

                            onScroll={
                                handleCarouselScroll
                            }

                            className="
                                flex
                                flex-nowrap
                                items-stretch
                                gap-3
                                overflow-x-auto
                                overscroll-x-contain
                                snap-x
                                snap-mandatory
                                scroll-smooth
                                pb-2
                                [scrollbar-width:none]
                                [&::-webkit-scrollbar]:hidden
                            "
                        >

                            {displayServices.map(
                                (item) => (

                                    <div

                                        key={item.serviceId}

                                        className="
                                            flex
                                            shrink-0
                                            snap-start
                                            w-[230px]
                                            sm:w-[250px]
                                            lg:w-[265px]
                                            [&>*]:w-full
                                        "
                                    >

                                        <ServiceCard
                                            item={item}
                                        />

                                    </div>

                                )
                            )}

                        </div>


                        {/* ================================= */}
                        {/* LEFT ARROW                        */}
                        {/* ================================= */}

                        {canScrollLeft && (

                            <button

                                type="button"

                                aria-label="
                                    Xem dịch vụ trước
                                "

                                onClick={() =>
                                    handleScroll("left")
                                }

                                className={`
                                    ${arrowButtonClassName}
                                    -left-3
                                `}
                            >

                                <ChevronLeft

                                    size={23}

                                    strokeWidth={2.2}
                                />

                            </button>

                        )}


                        {/* ================================= */}
                        {/* RIGHT ARROW                       */}
                        {/* ================================= */}

                        {showRightButton && (

                            <button

                                type="button"

                                aria-label="
                                    Xem dịch vụ tiếp theo
                                "

                                disabled={
                                    loadingMore &&
                                    !canScrollRight
                                }

                                onClick={() =>
                                    handleScroll("right")
                                }

                                className={`
                                    ${arrowButtonClassName}
                                    -right-3
                                `}
                            >

                                {loadingMore &&
                                    !canScrollRight ? (

                                    <Loader2

                                        size={20}

                                        className="animate-spin"
                                    />

                                ) : (

                                    <ChevronRight

                                        size={23}

                                        strokeWidth={2.2}
                                    />

                                )}

                            </button>

                        )}

                    </div>

                )}


            {/* ========================================= */}
            {/* LOAD MORE ERROR                           */}
            {/* ========================================= */}

            {loadMoreError &&
                canLoadMorePreview &&
                !loadingMore && (

                    <div className="
                        flex
                        items-center
                        justify-center
                        gap-2
                        mt-3
                        text-xs
                        text-[#587C8D]
                    ">

                        <span>

                            Không thể tải thêm dịch vụ.

                        </span>

                        <button

                            type="button"

                            onClick={() =>
                                handleLoadMore()
                            }

                            className="
                                font-semibold
                                text-[#2F416D]
                                hover:underline
                            "
                        >

                            Thử lại

                        </button>

                    </div>

                )}

        </div>

    );
}
