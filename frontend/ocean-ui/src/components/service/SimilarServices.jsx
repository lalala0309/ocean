import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";

import { getSimilarServices } from "../../api/RecommendationApi";

import {
    getAllProvinces,
    getCommunesByProvince,
} from "../../api/AreaApi";

import { API_BASE_URL } from "../../api/apiClient";

import ServiceCard from "../card/ServiceCard";

const PAGE_SIZE = 6;

export default function SimilarServices({
    serviceId,
}) {
    const [services, setServices] =
        useState([]);

    const [page, setPage] =
        useState(0);

    const [hasMore, setHasMore] =
        useState(false);

    const [loading, setLoading] =
        useState(false);

    const [loadingMore, setLoadingMore] =
        useState(false);

    const [provinceMap, setProvinceMap] =
        useState({});

    const [communeMap, setCommuneMap] =
        useState({});

    useEffect(() => {
        const loadProvinces = async () => {
            try {
                const data =
                    await getAllProvinces();

                const map = {};

                data.forEach((province) => {
                    map[province.code] =
                        province.name;
                });

                setProvinceMap(map);
            } catch (error) {
                console.error(
                    "Load provinces failed:",
                    error
                );
            }
        };

        loadProvinces();
    }, []);

    useEffect(() => {
        const loadCommunes = async () => {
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

            if (
                provinceCodes.length === 0
            ) {
                return;
            }

            try {
                const communeResults =
                    await Promise.all(
                        provinceCodes.map(
                            (code) =>
                                getCommunesByProvince(
                                    code
                                )
                        )
                    );

                const map = {};

                communeResults
                    .flat()
                    .forEach((commune) => {
                        map[commune.code] =
                            commune.name;
                    });

                setCommuneMap(map);
            } catch (error) {
                console.error(
                    "Load communes failed:",
                    error
                );
            }
        };

        loadCommunes();
    }, [services]);

    const mapServicesToCardItems = (
        data
    ) => {
        return (data || []).map(
            (service) => ({
                // Giữ nguyên dữ liệu backend
                ...service,

                // Mapping cho ServiceCard
                id: service.serviceId,

                serviceId:
                    service.serviceId,

                title:
                    service.serviceName,

                image:
                    service.imageUrl
                        ? service.imageUrl.startsWith(
                            "http"
                        )
                            ? service.imageUrl
                            : `${API_BASE_URL}${service.imageUrl}`
                        : "/default-service.png",

                price:
                    service.lowestPrice !=
                        null
                        ? `${Number(
                            service.lowestPrice
                        ).toLocaleString(
                            "vi-VN"
                        )}đ`
                        : "Liên hệ",

                providerStatus:
                    service.providerStatus,

                isOpen:
                    service.providerOpen,

                provider: {
                    profileId:
                        service.providerId,

                    name:
                        service.providerName ||
                        "Nhà cung cấp",

                    avatar:
                        service.providerAvatarUrl
                            ? service.providerAvatarUrl.startsWith(
                                "http"
                            )
                                ? service.providerAvatarUrl
                                : `${API_BASE_URL}${service.providerAvatarUrl}`
                            : "/avata-provider/avt.jpg",

                    status:
                        service.providerStatus,

                    isOpen:
                        service.providerOpen,
                },

                location:
                    [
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

                rating: Number(
                    service.averageRating ??
                    0
                ),

                reviewCount: Number(
                    service.reviewCount ?? 0
                ),

                bookingCount: Number(
                    service.bookingCount ??
                    0
                ),
            })
        );
    };

    const loadSimilarServices = async (
        targetPage,
        append = false
    ) => {
        if (!serviceId) {
            setServices([]);
            setPage(0);
            setHasMore(false);
            return;
        }

        try {
            if (append) {
                setLoadingMore(true);
            } else {
                setLoading(true);
            }

            const data =
                await getSimilarServices(
                    serviceId,
                    targetPage,
                    PAGE_SIZE
                );

            console.log(
                "SIMILAR SERVICES:",
                data
            );

            const cardItems =
                mapServicesToCardItems(
                    data
                );

            if (append) {
                setServices(
                    (previous) => {
                        const existingIds =
                            new Set(
                                previous.map(
                                    (
                                        item
                                    ) =>
                                        item.serviceId
                                )
                            );

                        const newItems =
                            cardItems.filter(
                                (
                                    item
                                ) =>
                                    !existingIds.has(
                                        item.serviceId
                                    )
                            );

                        return [
                            ...previous,
                            ...newItems,
                        ];
                    }
                );
            } else {
                setServices(
                    cardItems
                );
            }

            setPage(targetPage);

            /*
             * API Similar trả List nên:
             * - đủ 6 item: có thể còn trang sau
             * - dưới 6 item: đây là trang cuối
             */
            setHasMore(
                cardItems.length ===
                PAGE_SIZE
            );
        } catch (error) {
            console.error(
                "Load similar services failed:",
                error
            );

            /*
             * Chỉ xóa danh sách nếu lỗi ở lần tải đầu.
             * Nếu lỗi khi Xem thêm thì giữ dữ liệu cũ.
             */
            if (!append) {
                setServices([]);
                setPage(0);
            }

            setHasMore(false);
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    };

    /*
     * Khi chuyển sang dịch vụ khác:
     * - xóa danh sách cũ
     * - reset page về 0
     * - tải 6 dịch vụ đầu tiên
     */
    useEffect(() => {
        setServices([]);
        setPage(0);
        setHasMore(false);

        loadSimilarServices(
            0,
            false
        );
    }, [serviceId]);

    const handleLoadMore = () => {
        if (
            loadingMore ||
            !hasMore
        ) {
            return;
        }

        loadSimilarServices(
            page + 1,
            true
        );
    };

    const displayServices =
        services.map(
            (service) => ({
                ...service,

                location:
                    [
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
            })
        );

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
                                    key={
                                        item.serviceId
                                    }
                                    item={
                                        item
                                    }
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
                                        size={
                                            16
                                        }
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
