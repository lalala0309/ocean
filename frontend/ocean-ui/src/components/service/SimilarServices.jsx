import { ChevronDown } from "lucide-react";

import {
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

import { API_BASE_URL } from "../../api/apiClient";

import ServiceCard from "../card/ServiceCard";


const PAGE_SIZE = 6;


// =====================================================
// MAP SERVICE DATA
// =====================================================

const mapServicesToCardItems = (data) => {

    return (data || []).map((service) => ({

        ...service,

        id: service.serviceId,

        serviceId: service.serviceId,

        title: service.serviceName,

        image: service.imageUrl
            ? service.imageUrl.startsWith("http")
                ? service.imageUrl
                : `${API_BASE_URL}${service.imageUrl}`
            : "/default-service.png",

        price: service.lowestPrice != null
            ? `${Number(
                service.lowestPrice
            ).toLocaleString("vi-VN")}đ`
            : "Liên hệ",

        providerStatus: service.providerStatus,

        isOpen: service.providerOpen,

        provider: {

            profileId: service.providerId,

            name:
                service.providerName ||
                "Nhà cung cấp",

            avatar: service.providerAvatarUrl
                ? service.providerAvatarUrl.startsWith(
                    "http"
                )
                    ? service.providerAvatarUrl
                    : `${API_BASE_URL}${service.providerAvatarUrl}`
                : "/avata-provider/avt.jpg",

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

    const [provinceMap, setProvinceMap] =
        useState({});

    const [communeMap, setCommuneMap] =
        useState({});


    // =====================================================
    // REQUEST MANAGEMENT
    // =====================================================

    const requestVersionRef =
        useRef(0);

    const requestPendingRef =
        useRef(false);


    // =====================================================
    // LOAD PROVINCES
    // =====================================================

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


    // =====================================================
    // PROVINCE CODES
    // =====================================================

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


    // =====================================================
    // LOAD COMMUNES
    // =====================================================

    useEffect(() => {

        let active = true;

        const provinceCodes =
            JSON.parse(provinceCodesKey);

        if (provinceCodes.length === 0) {
            return;
        }

        Promise.all(

            provinceCodes.map(
                (code) =>
                    getCommunesByProvince(code)
            )

        )
            .then((communeResults) => {

                if (!active) {
                    return;
                }

                const map = {};

                communeResults
                    .flat()
                    .forEach((commune) => {

                        map[commune.code] =
                            commune.name;
                    });

                setCommuneMap(map);
            })
            .catch((error) => {

                if (active) {

                    console.error(
                        "Load communes failed:",
                        error
                    );
                }
            });

        return () => {

            active = false;
        };

    }, [provinceCodesKey]);


    // =====================================================
    // LOAD FIRST PAGE
    // =====================================================

    useEffect(() => {

        if (!serviceId) {
            return;
        }

        let active = true;

        const requestVersion =
            ++requestVersionRef.current;

        requestPendingRef.current =
            true;

        getSimilarServices(
            serviceId,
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

                setServices(cardItems);

                setPage(0);

                setHasMore(
                    cardItems.length === PAGE_SIZE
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

            requestPendingRef.current =
                false;
        };

    }, [serviceId]);


    // =====================================================
    // LOAD NEXT PAGE
    // =====================================================

    const handleLoadMore = async () => {

        if (
            !serviceId ||
            loading ||
            loadingMore ||
            !hasMore ||
            requestPendingRef.current
        ) {
            return;
        }

        const targetPage =
            page + 1;

        const requestVersion =
            ++requestVersionRef.current;

        requestPendingRef.current =
            true;

        setLoadingMore(true);

        try {

            const data =
                await getSimilarServices(
                    serviceId,
                    targetPage,
                    PAGE_SIZE
                );

            if (
                requestVersion !==
                requestVersionRef.current
            ) {
                return;
            }

            const cardItems =
                mapServicesToCardItems(data);

            setServices((previous) => {

                const existingIds =
                    new Set(
                        previous.map(
                            (item) =>
                                item.serviceId
                        )
                    );

                const newItems =
                    cardItems.filter(
                        (item) =>
                            !existingIds.has(
                                item.serviceId
                            )
                    );

                return [
                    ...previous,
                    ...newItems,
                ];
            });

            setPage(targetPage);

            setHasMore(
                cardItems.length === PAGE_SIZE
            );

        } catch (error) {

            if (
                requestVersion !==
                requestVersionRef.current
            ) {
                return;
            }

            console.error(
                "Load similar services failed:",
                error
            );

            setHasMore(false);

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


    // =====================================================
    // DISPLAY SERVICE DATA
    // =====================================================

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


    // =====================================================
    // RENDER
    // =====================================================

    return (

        <div className="bg-white rounded-md border border-[#CBD9E6] p-6">

            <h3 className="text-base font-bold text-[#2F416D]">

                Dịch vụ tương tự

            </h3>

            {loading && (

                <p className="mt-4 text-sm text-[#587C8D]">

                    Đang tải dịch vụ tương tự...

                </p>
            )}

            {!loading &&
                services.length === 0 && (

                    <p className="mt-4 text-sm text-[#587C8D]">

                        Chưa có dịch vụ tương tự.

                    </p>
                )}

            {services.length > 0 && (

                <>

                    <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-2">

                        {displayServices.map(
                            (item) => (

                                <ServiceCard
                                    key={item.serviceId}
                                    item={item}
                                />
                            )
                        )}

                    </div>

                    {hasMore && (

                        <div className="flex justify-center mt-6">

                            <button
                                type="button"

                                disabled={
                                    loadingMore
                                }

                                onClick={
                                    handleLoadMore
                                }

                                className="flex items-center gap-1.5 px-6 py-2.5 bg-beige text-navy font-bold text-xs sm:text-sm rounded-xl border border-sky/30 hover:bg-sky/20 hover:text-teal shadow-sm hover:shadow-md transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed"
                            >

                                {loadingMore
                                    ? "Đang tải..."
                                    : "Xem thêm"}

                                {!loadingMore && (

                                    <ChevronDown
                                        size={16}
                                        className="animate-bounce"
                                    />
                                )}

                            </button>

                        </div>
                    )}

                </>
            )}

        </div>
    );
}