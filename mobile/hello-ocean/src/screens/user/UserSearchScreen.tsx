import {
    ArrowLeft,
    ArrowRight,
    Search,
    SlidersHorizontal,
    Star,
    X,
} from "lucide-react-native";

import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    FlatList,
    Image,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    getAllProvinces,
    getCommunesByProvince,
} from "../../api/AreaApi";

import {
    getAdminCategories,
    getProvidersByAdminCategory,
    searchServicesFull,
} from "../../api/SearchApi";

import {
    addFavoriteService,
    removeFavoriteService,
} from "../../api/FavoriteApi";

import ProviderServiceCard from "../../components/user/ProviderServiceCard";

import UserLayout from "../../layouts/UserLayout";

import {
    useAuth,
} from "../../hooks/useAuth";

import type {
    UserStackParamList,
} from "../../navigation/types";

type Props =
    NativeStackScreenProps<
        UserStackParamList,
        "UserSearch"
    >;

const API_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

const DEFAULT_SERVICE_IMAGE =
    "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=600";

const DEFAULT_AVATAR =
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200";

// =====================================================
// HELPERS
// =====================================================

const resolveUrl = (
    url?: string | null,
) => {
    if (!url) {
        return null;
    }

    if (
        url.startsWith("http://") ||
        url.startsWith("https://") ||
        url.startsWith("file:")
    ) {
        return url;
    }

    return `${API_URL}${url}`;
};

const formatCurrency = (
    value: any,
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
        return "Liên hệ";
    }

    return `${numberValue.toLocaleString(
        "vi-VN",
    )}đ`;
};

// =====================================================
// SCREEN
// =====================================================

export default function UserSearchScreen({
    navigation,
    route,
}: Props) {
    const {
        user,
    } = useAuth();

    const authUser =
        user as any;

    // =================================================
    // QUERY
    // =================================================

    const [
        keywordInput,
        setKeywordInput,
    ] = useState(
        route.params?.keyword ??
            "",
    );

    const [
        query,
        setQuery,
    ] = useState(
        route.params?.keyword ??
            "",
    );

    // =================================================
    // DATA
    // =================================================

    const [
        services,
        setServices,
    ] = useState<any[]>([]);

    const [
        providers,
        setProviders,
    ] = useState<any[]>([]);

    const [
        adminCategories,
        setAdminCategories,
    ] = useState<any[]>([]);

    const [
        totalElements,
        setTotalElements,
    ] = useState(0);

    // =================================================
    // FILTER
    // =================================================

    const [
        sortBy,
        setSortBy,
    ] = useState<
        | "popular"
        | "rating"
        | "distance"
    >("popular");

    const [
        selectedCategoryId,
        setSelectedCategoryId,
    ] = useState<
        number | string | null
    >(
        route.params?.categoryId ??
            null,
    );

    const [
        showAllProviders,
        setShowAllProviders,
    ] = useState(false);

    // =================================================
    // STATUS
    // =================================================

    const [
        loadingServices,
        setLoadingServices,
    ] = useState(false);

    const [
        loadingProviders,
        setLoadingProviders,
    ] = useState(false);

    const [
        errorServices,
        setErrorServices,
    ] = useState<
        string | null
    >(null);

    // =================================================
    // AREA
    // =================================================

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

    const lastSearchSignatureRef =
        useRef("");

    // =====================================================
    // CATEGORY
    // =====================================================

    useEffect(() => {
        const loadCategories =
            async () => {
                try {
                    const data =
                        await getAdminCategories();

                    setAdminCategories(
                        Array.isArray(
                            data,
                        )
                            ? data
                            : [],
                    );
                } catch (
                    error
                ) {
                    console.log(
                        "LOAD CATEGORY ERROR:",
                        error,
                    );
                }
            };

        void loadCategories();
    }, []);

    const parentCategories =
        useMemo(
            () =>
                adminCategories.filter(
                    (
                        category:
                            any,
                    ) =>
                        category.parentId ===
                        null,
                ),
            [
                adminCategories,
            ],
        );

    // =====================================================
    // PROVIDERS
    // =====================================================

    useEffect(() => {
        if (
            !selectedCategoryId
        ) {
            setProviders(
                [],
            );

            setShowAllProviders(
                false,
            );

            return;
        }

        const loadProviders =
            async () => {
                try {
                    setLoadingProviders(
                        true,
                    );

                    const data =
                        await getProvidersByAdminCategory(
                            selectedCategoryId,
                        );

                    setProviders(
                        Array.isArray(
                            data,
                        )
                            ? data
                            : [],
                    );
                } catch (
                    error
                ) {
                    console.log(
                        "LOAD PROVIDERS ERROR:",
                        error,
                    );

                    setProviders(
                        [],
                    );
                } finally {
                    setLoadingProviders(
                        false,
                    );
                }
            };

        void loadProviders();
    }, [
        selectedCategoryId,
    ]);

    // =====================================================
    // PROVINCES
    // =====================================================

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

                    if (
                        Array.isArray(
                            data,
                        )
                    ) {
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
                    }

                    setProvinceMap(
                        map,
                    );
                } catch (
                    error
                ) {
                    console.log(
                        "LOAD PROVINCES ERROR:",
                        error,
                    );
                }
            };

        void loadProvinces();
    }, []);

    // =====================================================
    // COMMUNES
    // =====================================================

    useEffect(() => {
        const loadCommunesForResults =
            async () => {
                const provinceCodes =
                    [
                        ...new Set(
                            services
                                .map(
                                    (
                                        service,
                                    ) =>
                                        service.provinceCode ||
                                        service.province,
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
                    provinceCodes.length ===
                    0
                ) {
                    return;
                }

                try {
                    const results =
                        await Promise.all(
                            provinceCodes.map(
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
                        "LOAD COMMUNES ERROR:",
                        error,
                    );
                }
            };

        void loadCommunesForResults();
    }, [
        services,
    ]);

    // =====================================================
    // SEARCH
    // =====================================================

    const fetchServices =
        useCallback(
            async () => {
                /*
                 * Web đợi providerIds
                 * theo category.
                 */
                if (
                    selectedCategoryId &&
                    loadingProviders
                ) {
                    return;
                }

                const providerIds =
                    providers
                        .map(
                            (
                                provider,
                            ) =>
                                Number(
                                    provider.profileId,
                                ),
                        )
                        .filter(
                            (
                                id,
                            ) =>
                                Number.isFinite(
                                    id,
                                ),
                        );

                const searchSignature =
                    JSON.stringify({
                        keyword:
                            query.trim(),

                        category:
                            selectedCategoryId ??
                            "",

                        province:
                            route.params
                                ?.provinceCode ??
                            "",

                        commune:
                            route.params
                                ?.communeCode ??
                            "",

                        providerIds: [
                            ...providerIds,
                        ].sort(
                            (
                                a,
                                b,
                            ) =>
                                a -
                                b,
                        ),
                    });

                if (
                    lastSearchSignatureRef.current ===
                    searchSignature
                ) {
                    return;
                }

                lastSearchSignatureRef.current =
                    searchSignature;

                setLoadingServices(
                    true,
                );

                setErrorServices(
                    null,
                );

                try {
                    const result =
                        await searchServicesFull(
                            {
                                keyword:
                                    query,

                                adminCategoryId:
                                    selectedCategoryId,

                                providerIds:
                                    selectedCategoryId
                                        ? providerIds
                                        : [],

                                provinceCode:
                                    route.params
                                        ?.provinceCode ??
                                    null,

                                communeCode:
                                    route.params
                                        ?.communeCode ??
                                    null,

                                page:
                                    0,

                                size:
                                    40,

                                authId:
                                    authUser?.authId,

                                userId:
                                    authUser?.id,
                            },
                        );

                    const content =
                        result?.content ??
                        result ??
                        [];

                    const list =
                        Array.isArray(
                            content,
                        )
                            ? content
                            : [];

                    setServices(
                        list,
                    );

                    setTotalElements(
                        Number(
                            result
                                ?.totalElements ??
                                list.length,
                        ),
                    );

                    console.log(
                        "SEARCH RESULT:",
                        {
                            keyword:
                                query,

                            category:
                                selectedCategoryId,

                            providerIds,

                            total:
                                result
                                    ?.totalElements ??
                                list.length,
                        },
                    );
                } catch (
                    error: any
                ) {
                    console.log(
                        "SEARCH ERROR:",
                        error?.response
                            ?.data ||
                            error?.message ||
                            error,
                    );

                    setErrorServices(
                        error
                            ?.response
                            ?.data
                            ?.message ||
                            error
                                ?.message ||
                            "Không thể tải dịch vụ",
                    );

                    setServices(
                        [],
                    );

                    setTotalElements(
                        0,
                    );
                } finally {
                    setLoadingServices(
                        false,
                    );
                }
            },
            [
                query,
                selectedCategoryId,
                providers,
                loadingProviders,
                route.params
                    ?.provinceCode,
                route.params
                    ?.communeCode,
                authUser?.authId,
                authUser?.id,
            ],
        );

    useEffect(() => {
        void fetchServices();
    }, [
        fetchServices,
    ]);

    // =====================================================
    // SORT
    // =====================================================

    const sortedServices =
        useMemo(() => {
            const list = [
                ...services,
            ];

            if (
                sortBy ===
                "rating"
            ) {
                list.sort(
                    (
                        a,
                        b,
                    ) =>
                        Number(
                            b.ratingAvg ??
                                0,
                        ) -
                        Number(
                            a.ratingAvg ??
                                0,
                        ),
                );
            } else if (
                sortBy ===
                "distance"
            ) {
                list.sort(
                    (
                        a,
                        b,
                    ) =>
                        Number(
                            a.distanceKm ??
                                999,
                        ) -
                        Number(
                            b.distanceKm ??
                                999,
                        ),
                );
            }

            return list;
        }, [
            services,
            sortBy,
        ]);

    // =====================================================
    // CARD ADAPTER
    // =====================================================

    const mapToCardItem = (
        service: any,
    ) => ({
        id:
            service.serviceId,

        serviceId:
            service.serviceId,

        title:
            service.serviceName,

        image:
            resolveUrl(
                service.thumbnail,
            ) ||
            DEFAULT_SERVICE_IMAGE,

        badge:
            service.adminCategoryName ||
            null,

        categoryName:
            service.adminCategoryName ||
            null,

        isDiscount:
            service.hasDiscount ===
            true,

        discountPercent:
            service.discountType ===
            "PERCENT"
                ? Number(
                      service.discountValue,
                  )
                : null,

        discountType:
            service.discountType,

        discountValue:
            service.discountValue !=
            null
                ? Number(
                      service.discountValue,
                  )
                : null,

        oldPrice:
            service.hasDiscount
                ? formatCurrency(
                      service.originalMinPrice,
                  )
                : null,

        price:
            service.hasDiscount
                ? `Từ ${formatCurrency(
                      service.discountedMinPrice,
                  )}`
                : service.minPrice
                  ? `Từ ${formatCurrency(
                        service.minPrice,
                    )}`
                  : "Liên hệ",

        rating:
            service.ratingAvg
                ? Number(
                      service.ratingAvg,
                  ).toFixed(1)
                : "0.0",

        reviewCount:
            Number(
                service.ratingCount ??
                    0,
            ),

        bookingCount:
            Number(
                service.bookingCount ??
                    0,
            ),

        location:
            [
                communeMap[
                    String(
                        service.communeCode ||
                            service.ward ||
                            "",
                    )
                ] ||
                    service.ward,

                provinceMap[
                    String(
                        service.provinceCode ||
                            service.province ||
                            "",
                    )
                ] ||
                    service.province,
            ]
                .filter(
                    Boolean,
                )
                .join(
                    ", ",
                ) ||
            "Chưa cập nhật",

        provider: {
            avatar:
                resolveUrl(
                    service.providerAvatar,
                ) ||
                DEFAULT_AVATAR,

            name:
                service.providerName ||
                "",

            verified:
                false,

            profileId:
                service.providerId,
        },

        providerAccountStatus:
            service.providerAccountStatus,

        providerStatus:
            service.providerStatus,

        isOpen:
            service.providerOpen,
    });

    // =====================================================
    // FAVORITE
    // =====================================================

    const handleToggleFavorite =
        async (
            serviceId: number,
            liked: boolean,
        ) => {
            if (liked) {
                await addFavoriteService(
                    serviceId,
                );
            } else {
                await removeFavoriteService(
                    serviceId,
                );
            }
        };

    // =====================================================
    // ACTION
    // =====================================================

    const handleSubmitSearch =
        () => {
            lastSearchSignatureRef.current =
                "";

            setQuery(
                keywordInput.trim(),
            );
        };

    const handleClearSearch =
        () => {
            setSortBy(
                "popular",
            );

            setSelectedCategoryId(
                null,
            );

            setKeywordInput(
                "",
            );

            setQuery(
                "",
            );

            setShowAllProviders(
                false,
            );

            lastSearchSignatureRef.current =
                "";
        };

    const handleCategoryChange =
        (
            categoryId:
                | number
                | string
                | null,
        ) => {
            /*
             * GIỐNG WEB:
             * KHÔNG xóa query.
             */
            setSelectedCategoryId(
                categoryId,
            );

            setShowAllProviders(
                false,
            );

            lastSearchSignatureRef.current =
                "";
        };

    const handleRetry =
        () => {
            lastSearchSignatureRef.current =
                "";

            void fetchServices();
        };

    // =====================================================
    // UI
    // =====================================================

    return (
        <UserLayout
            backgroundColor="#2F416D"
        >
            <View className="flex-1 bg-[#F8FAFC]">
                {/* ================= HEADER ================= */}

                <View className="bg-[#2F416D] px-3 pb-3 pt-2">
                    <View className="flex-row items-center">
                        <Pressable
                            onPress={() =>
                                navigation.goBack()
                            }
                            hitSlop={
                                10
                            }
                            className="mr-2 h-11 w-11 items-center justify-center rounded-xl bg-white/10"
                        >
                            <ArrowLeft
                                size={
                                    21
                                }
                                color="#FFFFFF"
                            />
                        </Pressable>

                        <View className="h-11 flex-1 flex-row items-center rounded-xl bg-white px-3">
                            <Search
                                size={
                                    17
                                }
                                color="#64748B"
                            />

                            <TextInput
                                value={
                                    keywordInput
                                }
                                onChangeText={
                                    setKeywordInput
                                }
                                onSubmitEditing={
                                    handleSubmitSearch
                                }
                                placeholder="Tìm kiếm dịch vụ..."
                                placeholderTextColor="#94A3B8"
                                returnKeyType="search"
                                className="ml-2 flex-1 text-[13px] text-[#172033]"
                            />

                            {!!keywordInput && (
                                <Pressable
                                    onPress={() =>
                                        setKeywordInput(
                                            "",
                                        )
                                    }
                                    hitSlop={
                                        8
                                    }
                                >
                                    <X
                                        size={
                                            15
                                        }
                                        color="#64748B"
                                    />
                                </Pressable>
                            )}
                        </View>

                        <Pressable
                            onPress={
                                handleSubmitSearch
                            }
                            className="ml-2 h-11 items-center justify-center rounded-xl bg-[#587C8D] px-3"
                        >
                            <Text className="text-[10px] font-bold text-white">
                                Tìm
                            </Text>
                        </Pressable>
                    </View>
                </View>

                {/* ================= BODY ================= */}

                <FlatList
                    data={
                        sortedServices
                    }
                    numColumns={
                        2
                    }
                    keyExtractor={(
                        item,
                        index,
                    ) =>
                        String(
                            item.serviceId ??
                                index,
                        )
                    }
                    showsVerticalScrollIndicator={
                        false
                    }
                    keyboardShouldPersistTaps="handled"
                    columnWrapperStyle={{
                        justifyContent:
                            "space-between",
                    }}
                    contentContainerStyle={{
                        paddingHorizontal:
                            12,

                        paddingTop:
                            12,

                        paddingBottom:
                            40,
                    }}
                    ListHeaderComponent={
                        <>
                            {/* ================= SEARCH TAG ================= */}

                            {!!query && (
                                <View className="mb-3 flex-row flex-wrap items-center">
                                    <Text className="mr-2 text-[10px] font-medium text-slate-400">
                                        Đang tìm:
                                    </Text>

                                    <View className="flex-row items-center rounded-full border border-[#587C8D]/30 bg-[#587C8D]/10 px-3 py-1.5">
                                        <Search
                                            size={
                                                11
                                            }
                                            color="#587C8D"
                                        />

                                        <Text
                                            numberOfLines={
                                                1
                                            }
                                            className="ml-1.5 max-w-[150px] text-[10px] font-bold text-[#587C8D]"
                                        >
                                            {
                                                query
                                            }
                                        </Text>

                                        <Pressable
                                            onPress={
                                                handleClearSearch
                                            }
                                            className="ml-2"
                                        >
                                            <X
                                                size={
                                                    12
                                                }
                                                color="#587C8D"
                                            />
                                        </Pressable>
                                    </View>

                                    {!loadingServices && (
                                        <Text className="ml-2 text-[10px] text-slate-400">
                                            —{" "}
                                            <Text className="font-bold text-[#172033]">
                                                {
                                                    totalElements
                                                }
                                            </Text>{" "}
                                            dịch vụ
                                        </Text>
                                    )}
                                </View>
                            )}

                            {/* ================= CATEGORY ================= */}

                            {parentCategories.length >
                                0 && (
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={
                                        false
                                    }
                                    contentContainerStyle={{
                                        paddingBottom:
                                            12,
                                    }}
                                >
                                    <CategoryChip
                                        title="Tất cả"
                                        active={
                                            !selectedCategoryId
                                        }
                                        onPress={() =>
                                            handleCategoryChange(
                                                null,
                                            )
                                        }
                                    />

                                    {parentCategories.map(
                                        (
                                            category,
                                        ) => (
                                            <CategoryChip
                                                key={
                                                    category.categoryId
                                                }
                                                title={
                                                    category.name
                                                }
                                                active={
                                                    selectedCategoryId ===
                                                    category.categoryId
                                                }
                                                onPress={() =>
                                                    handleCategoryChange(
                                                        category.categoryId,
                                                    )
                                                }
                                            />
                                        ),
                                    )}
                                </ScrollView>
                            )}

                            {/* ================= PROVIDER ================= */}

                            {(providers.length >
                                0 ||
                                loadingProviders) && (
                                <View className="mb-5 rounded-xl border border-slate-200 bg-white p-3">
                                    <View className="mb-3 flex-row items-center">
                                        <View className="flex-1">
                                            <Text className="text-[12px] font-black uppercase text-[#172033]">
                                                Nhà cung cấp dịch vụ nổi bật
                                            </Text>

                                            <Text className="mt-1 text-[9px] text-slate-400">
                                                {loadingProviders
                                                    ? "Đang tải..."
                                                    : `${providers.length} đối tác liên kết`}
                                            </Text>
                                        </View>

                                        {providers.length >
                                            0 && (
                                            <Pressable
                                                onPress={() =>
                                                    setShowAllProviders(
                                                        (
                                                            current,
                                                        ) =>
                                                            !current,
                                                    )
                                                }
                                                className="flex-row items-center"
                                            >
                                                {showAllProviders ? (
                                                    <>
                                                        <ArrowLeft
                                                            size={
                                                                13
                                                            }
                                                            color="#587C8D"
                                                        />

                                                        <Text className="ml-1 text-[9px] font-bold text-[#587C8D]">
                                                            Thu gọn
                                                        </Text>
                                                    </>
                                                ) : (
                                                    <>
                                                        <Text className="mr-1 text-[9px] font-bold text-[#587C8D]">
                                                            Xem thêm
                                                        </Text>

                                                        <ArrowRight
                                                            size={
                                                                13
                                                            }
                                                            color="#587C8D"
                                                        />
                                                    </>
                                                )}
                                            </Pressable>
                                        )}
                                    </View>

                                    {loadingProviders ? (
                                        <ScrollView
                                            horizontal
                                            showsHorizontalScrollIndicator={
                                                false
                                            }
                                        >
                                            {[1, 2, 3, 4].map(
                                                (
                                                    item,
                                                ) => (
                                                    <ProviderSkeleton
                                                        key={
                                                            item
                                                        }
                                                    />
                                                ),
                                            )}
                                        </ScrollView>
                                    ) : (
                                        <ScrollView
                                            horizontal
                                            showsHorizontalScrollIndicator={
                                                false
                                            }
                                        >
                                            {providers.map(
                                                (
                                                    provider,
                                                ) => (
                                                    <ProviderSliderCard
                                                        key={
                                                            provider.profileId
                                                        }
                                                        provider={
                                                            provider
                                                        }
                                                        onPress={() => {
                                                            console.log(
                                                                "OPEN PROVIDER:",
                                                                provider.profileId,
                                                            );
                                                        }}
                                                    />
                                                ),
                                            )}
                                        </ScrollView>
                                    )}

                                    {/* ALL PROVIDERS */}
                                    {showAllProviders &&
                                        providers.length >
                                            0 && (
                                            <View className="mt-4 border-t border-slate-100 pt-3">
                                                <Text className="mb-3 text-[9px] text-slate-400">
                                                    Tất cả đối tác (
                                                    {
                                                        providers.length
                                                    }
                                                    )
                                                </Text>

                                                <View className="flex-row flex-wrap justify-between">
                                                    {providers.map(
                                                        (
                                                            provider,
                                                        ) => (
                                                            <ProviderGridCard
                                                                key={`grid-${provider.profileId}`}
                                                                provider={
                                                                    provider
                                                                }
                                                                onPress={() => {
                                                                    console.log(
                                                                        "OPEN PROVIDER:",
                                                                        provider.profileId,
                                                                    );
                                                                }}
                                                            />
                                                        ),
                                                    )}
                                                </View>
                                            </View>
                                        )}
                                </View>
                            )}

                            {/* ================= SORT ================= */}

                            <View className="mb-4">
                                <View className="mb-2 flex-row items-center">
                                    <View className="flex-1">
                                        {loadingServices ? (
                                            <View className="flex-row items-center">
                                                <ActivityIndicator
                                                    size="small"
                                                />

                                                <Text className="ml-2 text-[10px] text-slate-500">
                                                    Đang tìm kiếm...
                                                </Text>
                                            </View>
                                        ) : query ? (
                                            <Text className="text-[10px] text-slate-500">
                                                Kết quả cho "
                                                <Text className="font-bold text-[#172033]">
                                                    {
                                                        query
                                                    }
                                                </Text>
                                                " (
                                                {
                                                    totalElements
                                                }
                                                )
                                            </Text>
                                        ) : (
                                            <Text className="text-[10px] text-slate-500">
                                                Tất cả dịch vụ (
                                                {
                                                    totalElements
                                                }
                                                )
                                            </Text>
                                        )}
                                    </View>

                                    <SlidersHorizontal
                                        size={
                                            13
                                        }
                                        color="#587C8D"
                                    />
                                </View>

                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={
                                        false
                                    }
                                >
                                    <SortChip
                                        title="Phổ biến nhất"
                                        active={
                                            sortBy ===
                                            "popular"
                                        }
                                        onPress={() =>
                                            setSortBy(
                                                "popular",
                                            )
                                        }
                                    />

                                    <SortChip
                                        title="Đánh giá cao"
                                        active={
                                            sortBy ===
                                            "rating"
                                        }
                                        onPress={() =>
                                            setSortBy(
                                                "rating",
                                            )
                                        }
                                    />

                                    <SortChip
                                        title="Gần nhất"
                                        active={
                                            sortBy ===
                                            "distance"
                                        }
                                        onPress={() =>
                                            setSortBy(
                                                "distance",
                                            )
                                        }
                                    />
                                </ScrollView>
                            </View>

                            {/* ================= LOADING ================= */}

                            {loadingServices && (
                                <View className="mb-4 flex-row flex-wrap justify-between">
                                    {Array.from(
                                        {
                                            length:
                                                6,
                                        },
                                    ).map(
                                        (
                                            _,
                                            index,
                                        ) => (
                                            <ServiceSkeleton
                                                key={
                                                    index
                                                }
                                            />
                                        ),
                                    )}
                                </View>
                            )}

                            {/* ================= ERROR ================= */}

                            {!loadingServices &&
                                errorServices && (
                                    <View className="mb-4 items-center rounded-xl border border-red-100 bg-white p-5">
                                        <Text className="text-center text-xs font-semibold text-red-500">
                                            {
                                                errorServices
                                            }
                                        </Text>

                                        <Pressable
                                            onPress={
                                                handleRetry
                                            }
                                            className="mt-3 rounded-xl bg-[#587C8D] px-5 py-2.5"
                                        >
                                            <Text className="text-[10px] font-bold text-white">
                                                Thử lại
                                            </Text>
                                        </Pressable>
                                    </View>
                                )}
                        </>
                    }

                    // ================= SERVICE CARD =================

                    renderItem={({
                        item,
                    }) => {
                        if (
                            loadingServices ||
                            errorServices
                        ) {
                            return null;
                        }

                        return (
                            <ProviderServiceCard
                                item={
                                    mapToCardItem(
                                        item,
                                    )
                                }
                                onPress={() =>
                                    navigation.navigate(
                                        "UserServiceDetail",
                                        {
                                            serviceId:
                                                Number(
                                                    item.serviceId,
                                                ),
                                        },
                                    )
                                }
                                onBookNow={() =>
                                    navigation.navigate(
                                        "UserServiceDetail",
                                        {
                                            serviceId:
                                                Number(
                                                    item.serviceId,
                                                ),
                                        },
                                    )
                                }
                                onToggleFavorite={
                                    handleToggleFavorite
                                }
                            />
                        );
                    }}

                    // ================= EMPTY =================

                    ListEmptyComponent={
                        !loadingServices &&
                        !errorServices ? (
                            <View className="items-center rounded-2xl border border-slate-200 bg-white px-5 py-10">
                                <View className="h-14 w-14 items-center justify-center rounded-full bg-[#CBD9E6]/40">
                                    <Search
                                        size={
                                            25
                                        }
                                        color="#587C8D"
                                    />
                                </View>

                                <Text className="mt-4 text-center text-[13px] font-black text-[#172033]">
                                    Không tìm thấy kết quả phù hợp
                                </Text>

                                <Text className="mt-2 text-center text-[10px] text-slate-400">
                                    Thử tìm với từ khóa khác
                                </Text>
                            </View>
                        ) : null
                    }
                />
            </View>
        </UserLayout>
    );
}

// =====================================================
// CATEGORY CHIP
// =====================================================

function CategoryChip({
    title,
    active,
    onPress,
}: any) {
    return (
        <Pressable
            onPress={
                onPress
            }
            className={`mr-2 rounded-full border px-3 py-2 ${
                active
                    ? "border-[#587C8D] bg-[#587C8D]"
                    : "border-slate-200 bg-white"
            }`}
        >
            <Text
                numberOfLines={
                    1
                }
                className={`text-[10px] font-bold ${
                    active
                        ? "text-white"
                        : "text-slate-500"
                }`}
            >
                {title}
            </Text>
        </Pressable>
    );
}

// =====================================================
// SORT
// =====================================================

function SortChip({
    title,
    active,
    onPress,
}: any) {
    return (
        <Pressable
            onPress={
                onPress
            }
            className={`mr-2 rounded-lg border px-3 py-2 ${
                active
                    ? "border-[#587C8D] bg-[#587C8D]"
                    : "border-slate-200 bg-white"
            }`}
        >
            <Text
                className={`text-[9px] font-bold ${
                    active
                        ? "text-white"
                        : "text-[#587C8D]"
                }`}
            >
                {title}
            </Text>
        </Pressable>
    );
}

// =====================================================
// PROVIDER SLIDER
// =====================================================

function ProviderSliderCard({
    provider,
    onPress,
}: any) {
    const avatar =
        resolveUrl(
            provider.avatarUrl,
        ) ||
        DEFAULT_AVATAR;

    return (
        <Pressable
            onPress={
                onPress
            }
            className="mr-2.5 w-[105px] items-center rounded-xl border border-slate-100 bg-slate-50/50 p-3"
        >
            <Image
                source={{
                    uri: avatar,
                }}
                className="h-12 w-12 rounded-full border-2 border-white bg-slate-100"
                resizeMode="cover"
            />

            <Text
                numberOfLines={
                    1
                }
                className="mt-2 w-full text-center text-[9px] font-bold text-[#172033]"
            >
                {provider.shopName ||
                    "Nhà cung cấp"}
            </Text>

            {provider.isOpen !==
                undefined && (
                <View
                    className={`mt-1 rounded-full px-2 py-0.5 ${
                        provider.isOpen
                            ? "bg-emerald-50"
                            : "bg-slate-100"
                    }`}
                >
                    <Text
                        className={`text-[8px] font-medium ${
                            provider.isOpen
                                ? "text-emerald-600"
                                : "text-slate-400"
                        }`}
                    >
                        {provider.isOpen
                            ? "Đang mở"
                            : "Đã đóng"}
                    </Text>
                </View>
            )}
        </Pressable>
    );
}

// =====================================================
// PROVIDER GRID
// =====================================================

function ProviderGridCard({
    provider,
    onPress,
}: any) {
    const avatar =
        resolveUrl(
            provider.avatarUrl,
        ) ||
        DEFAULT_AVATAR;

    const rating =
        Number(
            provider.ratingAvg ??
                0,
        );

    return (
        <Pressable
            onPress={
                onPress
            }
            className="mb-2.5 w-[31.5%] items-center rounded-xl border border-slate-200 bg-slate-50/50 p-2.5"
        >
            <Image
                source={{
                    uri: avatar,
                }}
                className="h-12 w-12 rounded-full border-2 border-slate-100 bg-white"
                resizeMode="cover"
            />

            <Text
                numberOfLines={
                    2
                }
                className="mt-2 min-h-[28px] w-full text-center text-[9px] font-black leading-3 text-[#172033]"
            >
                {provider.shopName ||
                    "Nhà cung cấp"}
            </Text>

            {rating > 0 && (
                <View className="mt-1 flex-row items-center">
                    <Star
                        size={
                            9
                        }
                        color="#F59E0B"
                        fill="#F59E0B"
                    />

                    <Text className="ml-1 text-[8px] font-bold text-amber-600">
                        {rating.toFixed(
                            1,
                        )}
                    </Text>

                    <Text className="ml-1 text-[7px] text-slate-400">
                        (
                        {provider.ratingCount ??
                            0}
                        )
                    </Text>
                </View>
            )}

            <View
                className={`mt-1.5 rounded-full px-2 py-0.5 ${
                    provider.isOpen
                        ? "bg-emerald-50"
                        : "bg-slate-100"
                }`}
            >
                <Text
                    className={`text-[7px] font-bold ${
                        provider.isOpen
                            ? "text-emerald-600"
                            : "text-slate-400"
                    }`}
                >
                    {provider.isOpen
                        ? "Đang mở cửa"
                        : "Đã đóng cửa"}
                </Text>
            </View>
        </Pressable>
    );
}

// =====================================================
// PROVIDER SKELETON
// =====================================================

function ProviderSkeleton() {
    return (
        <View className="mr-2.5 h-[100px] w-[105px] items-center rounded-xl bg-slate-100 p-3">
            <View className="h-12 w-12 rounded-full bg-slate-200" />

            <View className="mt-2 h-2.5 w-16 rounded bg-slate-200" />

            <View className="mt-2 h-3 w-12 rounded-full bg-slate-200" />
        </View>
    );
}

// =====================================================
// SERVICE SKELETON
// =====================================================

function ServiceSkeleton() {
    return (
        <View className="mb-3 w-[48.5%] overflow-hidden rounded-xl border border-slate-100 bg-white">
            <View className="h-[110px] w-full bg-slate-100" />

            <View className="p-3">
                <View className="h-3 w-[75%] rounded bg-slate-100" />

                <View className="mt-2 h-3 w-full rounded bg-slate-100" />

                <View className="mt-2 h-3 w-[50%] rounded bg-slate-100" />
            </View>
        </View>
    );
}