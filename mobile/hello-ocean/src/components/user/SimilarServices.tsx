import {
    ChevronDown,
} from "lucide-react-native";

import {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Pressable,
    Text,
    View,
} from "react-native";
import apiClient from "../../api/apiClient";
import {
    getSimilarServices,
} from "../../api/RecommendationApi";

import {
    getAllProvinces,
    getCommunesByProvince,
} from "../../api/AreaApi";

import MobileServiceCard from "./ServiceCard";

const PAGE_SIZE = 6;

type Props = {
    serviceId?: number;
    onOpenService?: (
        serviceId: number,
    ) => void;
};

export default function SimilarServices({
    serviceId,
    onOpenService,
}: Props) {
    const [
        services,
        setServices,
    ] = useState<any[]>([]);

    const [
        page,
        setPage,
    ] = useState(0);

    const [
        hasMore,
        setHasMore,
    ] = useState(false);

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        loadingMore,
        setLoadingMore,
    ] = useState(false);

    const [
        provinceMap,
        setProvinceMap,
    ] = useState<
        Record<
            string,
            string
        >
    >({});

    const [
        communeMap,
        setCommuneMap,
    ] = useState<
        Record<
            string,
            string
        >
    >({});

    useEffect(() => {
        const loadProvinces =
            async () => {
                try {
                    const data =
                        await getAllProvinces();

                    const map:
                        Record<
                            string,
                            string
                        > = {};

                    data.forEach(
                        (
                            province:
                                any,
                        ) => {
                            map[
                                String(
                                    province.code,
                                )
                            ] =
                                province.name;
                        },
                    );

                    setProvinceMap(
                        map,
                    );
                } catch (
                    error
                ) {
                    console.log(
                        "LOAD SIMILAR PROVINCES ERROR:",
                        error,
                    );
                }
            };

        void loadProvinces();
    }, []);

    useEffect(() => {
        const loadCommunes =
            async () => {
                const codes = [
                    ...new Set(
                        services
                            .map(
                                (
                                    service,
                                ) =>
                                    service.provinceCode,
                            )
                            .filter(
                                Boolean,
                            )
                            .map(
                                String,
                            ),
                    ),
                ];

                if (
                    !codes.length
                ) {
                    return;
                }

                try {
                    const results =
                        await Promise.all(
                            codes.map(
                                (
                                    code,
                                ) =>
                                    getCommunesByProvince(
                                        code,
                                    ),
                            ),
                        );

                    const map:
                        Record<
                            string,
                            string
                        > = {};

                    results
                        .flat()
                        .forEach(
                            (
                                commune:
                                    any,
                            ) => {
                                map[
                                    String(
                                        commune.code,
                                    )
                                ] =
                                    commune.name;
                            },
                        );

                    setCommuneMap(
                        map,
                    );
                } catch (
                    error
                ) {
                    console.log(
                        "LOAD SIMILAR COMMUNES ERROR:",
                        error,
                    );
                }
            };

        void loadCommunes();
    }, [
        services,
    ]);

    const buildImageUrl = (
        url?: string | null,
    ): string | undefined => {
        const path = url?.trim();

        if (!path) {
            return undefined;
        }

        if (/^https?:\/\//i.test(path)) {
            return path;
        }

        const baseURL = apiClient.defaults.baseURL?.replace(
            /\/+$/,
            "",
        );

        if (!baseURL) {
            return undefined;
        }

        return `${baseURL}/${path.replace(/^\/+/, "")}`;
    };

    const mapService = (
        service: any,
    ) => ({
        ...service,

        id:
            service.serviceId,

        serviceId:
            service.serviceId,

        title:
            service.serviceName,

        image:
            buildImageUrl(
                service.imageUrl,
            ),

        price:
            service.lowestPrice !=
            null
                ? `${Number(
                      service.lowestPrice,
                  ).toLocaleString(
                      "vi-VN",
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
                buildImageUrl(
                    service.providerAvatarUrl,
                ),

            status:
                service.providerStatus,

            isOpen:
                service.providerOpen,
        },

        location:
            [
                communeMap[
                    String(
                        service.communeCode ??
                            "",
                    )
                ],

                provinceMap[
                    String(
                        service.provinceCode ??
                            "",
                    )
                ],
            ]
                .filter(
                    Boolean,
                )
                .join(
                    ", ",
                ) ||
            service.addressText ||
            "Đang cập nhật vị trí",

        rating:
            Number(
                service.averageRating ??
                    0,
            ),

        reviewCount:
            Number(
                service.reviewCount ??
                    0,
            ),

        bookingCount:
            Number(
                service.bookingCount ??
                    0,
            ),
    });

    const loadSimilar =
        async (
            targetPage:
                number,
            append = false,
        ) => {
            if (
                !serviceId
            ) {
                setServices(
                    [],
                );

                return;
            }

            try {
                append
                    ? setLoadingMore(
                          true,
                      )
                    : setLoading(
                          true,
                      );

                const data =
                    await getSimilarServices(
                        serviceId,
                        targetPage,
                        PAGE_SIZE,
                    );

                const list =
                    Array.isArray(
                        data,
                    )
                        ? data
                        : [];

                if (append) {
                    setServices(
                        (
                            previous,
                        ) => {
                            const ids =
                                new Set(
                                    previous.map(
                                        (
                                            item,
                                        ) =>
                                            item.serviceId,
                                    ),
                                );

                            return [
                                ...previous,

                                ...list.filter(
                                    (
                                        item,
                                    ) =>
                                        !ids.has(
                                            item.serviceId,
                                        ),
                                ),
                            ];
                        },
                    );
                } else {
                    setServices(
                        list,
                    );
                }

                setPage(
                    targetPage,
                );

                setHasMore(
                    list.length ===
                        PAGE_SIZE,
                );
            } catch (
                error
            ) {
                console.log(
                    "SIMILAR SERVICES ERROR:",
                    error,
                );

                if (
                    !append
                ) {
                    setServices(
                        [],
                    );
                }

                setHasMore(
                    false,
                );
            } finally {
                setLoading(
                    false,
                );

                setLoadingMore(
                    false,
                );
            }
        };

    useEffect(() => {
        setServices(
            [],
        );

        setPage(0);

        setHasMore(
            false,
        );

        void loadSimilar(
            0,
            false,
        );
    }, [
        serviceId,
    ]);

    return (
        <View className="border-b border-[#E6EDF3] bg-white px-3 py-3">
            <View className="mb-2 flex-row items-center gap-3">
                <View className="h-px flex-1 bg-[#CBD9E6]" />

                <Text className="text-center text-[14px] font-semibold text-[#2F416D]">
                    Có thể bạn sẽ thích
                </Text>

                <View className="h-px flex-1 bg-[#CBD9E6]" />
            </View>

            {loading && (
                <View className="items-center py-8">
                    <ActivityIndicator />

                    <Text className="mt-2 text-xs text-[#587C8D]">
                        Đang tải dịch vụ đề xuất...
                    </Text>
                </View>
            )}

            {!loading &&
                services.length ===
                    0 && (
                        <Text className="py-4 text-center text-[12px] text-[#587C8D]">
                            Chưa có dịch vụ đề xuất.
                        </Text>
                )}

            {services.length >
                0 && (
                <View className="mt-2 flex-row flex-wrap justify-between">
                    {services.map(
                        (
                            service,
                        ) => {
                            const item =
                                mapService(
                                    service,
                                );

                            return (
                                <MobileServiceCard
                                    key={
                                        service.serviceId
                                    }
                                    item={
                                        item
                                    }
                                    onPress={() =>
                                        onOpenService?.(
                                            service.serviceId,
                                        )
                                    }
                                    onBookNow={() =>
                                        onOpenService?.(
                                            service.serviceId,
                                        )
                                    }
                                />
                            );
                        },
                    )}
                </View>
            )}

            {hasMore && (
                <Pressable
                    disabled={
                        loadingMore
                    }
                    onPress={() =>
                        void loadSimilar(
                            page + 1,
                            true,
                        )
                    }
                    className="mt-2 h-9 flex-row items-center justify-center rounded-md border border-[#DCE5F1] bg-white"
                >
                    {loadingMore ? (
                        <ActivityIndicator
                            size="small"
                        />
                    ) : (
                        <>
                            <Text className="mr-1.5 text-[12px] font-normal text-[#587C8D]">
                                Xem thêm
                            </Text>

                            <ChevronDown
                                size={15}
                                color="#587C8D"
                            />
                        </>
                    )}
                </Pressable>
            )}
        </View>
    );
}