import {
    ArrowLeft,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Flame,
    Grid2X2,
    MessageCircle,
    Plus,
    Star,
} from "lucide-react-native";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    getStoreCategoriesByProvider,
    getStoreServicesByCategory,
} from "../../api/StoreApi";

import {
    getPublicProviderProfile,
} from "../../api/ProviderApi";

import {
    addFavoriteService,
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/FavoriteApi";

import ProviderServiceCard from "../../components/user/ProviderServiceCard";

import UserLayout from "../../layouts/UserLayout";

import type {
    UserStackParamList,
} from "../../navigation/types";

type Props =
    NativeStackScreenProps<
        UserStackParamList,
        "UserProviderStore"
    >;

const API_BASE_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

const DEFAULT_COVER =
    "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=1000";

const DEFAULT_AVATAR =
    "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300";

const DEFAULT_SERVICE =
    "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=600";

const ITEMS_PER_PAGE = 5;

// =====================================================
// IMAGE
// =====================================================

function getImageUrl(
    url?: string | null,
) {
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

    return `${API_BASE_URL}${url}`;
}

// =====================================================
// SCREEN
// =====================================================

export default function UserProviderStoreScreen({
    navigation,
    route,
}: Props) {
    /*
     * GIỐNG useParams() trên Web.
     */
    const {
        profileId,
    } = route.params;

    const [
        selectedService,
        setSelectedService,
    ] = useState<
        number | "all"
    >("all");

    const [
        categoryPage,
        setCategoryPage,
    ] = useState(0);

    const [
        favoriteIds,
        setFavoriteIds,
    ] = useState<
        Set<number>
    >(
        new Set(),
    );

    const [
        store,
        setStore,
    ] = useState<any>(
        null,
    );

    const [
        categories,
        setCategories,
    ] = useState<any[]>(
        [],
    );

    const [
        services,
        setServices,
    ] = useState<any[]>(
        [],
    );

    const [
        allProviderServices,
        setAllProviderServices,
    ] = useState<any[]>(
        [],
    );

    const [
        serviceCounts,
        setServiceCounts,
    ] = useState<
        Record<
            string,
            number
        >
    >({});

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        categoryLoading,
        setCategoryLoading,
    ] = useState(false);

    const [
        showAllServices,
        setShowAllServices,
    ] = useState(false);

    // =====================================================
    // FILTER SERVICES
    //
    // GIỮ NGUYÊN WEB:
    // service.providerId === profileId
    // =====================================================

    const filterServicesByProvider =
        (
            list: any[],
        ) => {
            if (
                !Array.isArray(
                    list,
                )
            ) {
                return [];
            }

            return list.filter(
                (
                    service,
                ) =>
                    Number(
                        service.providerId,
                    ) ===
                    Number(
                        profileId,
                    ),
            );
        };

    // =====================================================
    // LOAD STORE
    // =====================================================

    useEffect(() => {
        const loadStore =
            async () => {
                try {
                    setLoading(
                        true,
                    );

                    /*
                     * GIỮ NGUYÊN WEB:
                     *
                     * getPublicProviderProfile(profileId)
                     * getStoreCategoriesByProvider(profileId)
                     */
                    const [
                        providerProfile,
                        providerCategories,
                    ] =
                        await Promise.all([
                            getPublicProviderProfile(
                                Number(
                                    profileId,
                                ),
                            ),

                            getStoreCategoriesByProvider(
                                Number(
                                    profileId,
                                ),
                            ),
                        ]);

                    const categoryList =
                        Array.isArray(
                            providerCategories,
                        )
                            ? providerCategories
                            : [];

                    setStore(
                        providerProfile,
                    );

                    setCategories(
                        categoryList,
                    );

                    setSelectedService(
                        "all",
                    );

                    setCategoryPage(
                        0,
                    );

                    setShowAllServices(
                        false,
                    );

                    if (
                        categoryList.length ===
                        0
                    ) {
                        setServiceCounts(
                            {},
                        );

                        setAllProviderServices(
                            [],
                        );

                        setServices(
                            [],
                        );

                        return;
                    }

                    /*
                     * GIỮ NGUYÊN WEB:
                     * mỗi category gọi API đúng 1 lần.
                     */
                    const categoryResults =
                        await Promise.all(
                            categoryList.map(
                                async (
                                    category:
                                        any,
                                ) => {
                                    const categoryServices =
                                        await getStoreServicesByCategory(
                                            Number(
                                                category.categoryId,
                                            ),
                                        );

                                    return {
                                        categoryId:
                                            category.categoryId,

                                        services:
                                            filterServicesByProvider(
                                                categoryServices,
                                            ),
                                    };
                                },
                            ),
                        );

                    /*
                     * Đếm số service mỗi category.
                     */
                    const counts =
                        Object.fromEntries(
                            categoryResults.map(
                                ({
                                    categoryId,
                                    services,
                                }) => [
                                    categoryId,
                                    services.length,
                                ],
                            ),
                        );

                    /*
                     * Loại service trùng.
                     * Giữ nguyên thuật toán Web.
                     */
                    const uniqueServices =
                        Array.from(
                            new Map(
                                categoryResults
                                    .flatMap(
                                        ({
                                            services,
                                        }) =>
                                            services,
                                    )
                                    .map(
                                        (
                                            service,
                                        ) => [
                                            service.serviceId,
                                            service,
                                        ],
                                    ),
                            ).values(),
                        );

                    setServiceCounts(
                        counts,
                    );

                    setAllProviderServices(
                        uniqueServices,
                    );

                    setServices(
                        uniqueServices,
                    );
                } catch (
                    error
                ) {
                    console.error(
                        "Load store failed:",
                        error,
                    );

                    setServiceCounts(
                        {},
                    );

                    setAllProviderServices(
                        [],
                    );

                    setServices(
                        [],
                    );
                } finally {
                    setLoading(
                        false,
                    );
                }
            };

        void loadStore();
    }, [
        profileId,
    ]);

    // =====================================================
    // FAVORITES
    // =====================================================

    useEffect(() => {
        const loadFavorites =
            async () => {
                try {
                    const data =
                        await getFavoriteServices();

                    const list =
                        Array.isArray(
                            data,
                        )
                            ? data
                            : [];

                    setFavoriteIds(
                        new Set(
                            list.map(
                                (
                                    item:
                                        any,
                                ) =>
                                    Number(
                                        item.serviceId,
                                    ),
                            ),
                        ),
                    );
                } catch (
                    error
                ) {
                    console.error(
                        "Load favorites failed:",
                        error,
                    );
                }
            };

        void loadFavorites();
    }, []);

    // =====================================================
    // DISCOUNT
    // =====================================================

    const discountServices =
        useMemo(
            () =>
                allProviderServices.filter(
                    (
                        service,
                    ) =>
                        service?.hasDiscount ===
                            true &&
                        service?.isActive !==
                            false &&
                        service?.discountedMinPrice !=
                            null,
                ),
            [
                allProviderServices,
            ],
        );

    // =====================================================
    // SERVICE -> CARD
    // =====================================================

    const mapServiceToCardItem =
        (
            item: any,
        ) => ({
            id:
                item.serviceId,

            serviceId:
                item.serviceId,

            title:
                item.name,

            image:
                getImageUrl(
                    item.imageUrl,
                ) ||
                DEFAULT_SERVICE,

            rating:
                item.ratingAvg ??
                item.rating ??
                store?.ratingAvg ??
                0,

            reviewCount:
                item.ratingCount ??
                store?.ratingCount ??
                0,

            bookingCount:
                item.bookingCount ??
                item.booked ??
                0,

            categoryName:
                item.categoryName?.trim(),

            parentCategoryName:
                item.parentCategoryName?.trim(),

            price:
                item.hasDiscount
                    ? `${Number(
                          item.discountedMinPrice ??
                              0,
                      ).toLocaleString(
                          "vi-VN",
                      )}đ`
                    : item.originalMinPrice !=
                        null
                      ? `${Number(
                            item.originalMinPrice,
                        ).toLocaleString(
                            "vi-VN",
                        )}đ`
                      : item.price ||
                        "Liên hệ",

            oldPrice:
                item.hasDiscount &&
                item.originalMinPrice !=
                    null
                    ? `${Number(
                          item.originalMinPrice,
                      ).toLocaleString(
                          "vi-VN",
                      )}đ`
                    : item.oldPrice,

            badge:
                item.tag,

            providerStatus:
                store?.status,

            isOpen:
                store?.isOpen,

            providerProfileId:
                profileId,

            isDiscount:
                item.hasDiscount ??
                item.isDiscount,

            discountType:
                item.discountType,

            discountPercent:
                item.discountPercent,

            discountValue:
                item.discountValue,
        });

    // =====================================================
    // CATEGORY
    // =====================================================

    const categoryItems =
        useMemo(
            () => [
                {
                    id:
                        "all" as const,

                    name:
                        "Tất cả dịch vụ",

                    count:
                        null,
                },

                ...categories.map(
                    (
                        item,
                    ) => ({
                        id:
                            Number(
                                item.categoryId,
                            ),

                        name:
                            item.name,

                        count:
                            serviceCounts[
                                item.categoryId
                            ] ??
                            0,
                    }),
                ),
            ],
            [
                categories,
                serviceCounts,
            ],
        );

    const visibleCategories =
        categoryItems.slice(
            categoryPage *
                ITEMS_PER_PAGE,

            categoryPage *
                ITEMS_PER_PAGE +
                ITEMS_PER_PAGE,
        );

    const canPrev =
        categoryPage > 0;

    const canNext =
        (categoryPage + 1) *
            ITEMS_PER_PAGE <
        categoryItems.length;

    const selectedCategory =
        categories.find(
            (
                item,
            ) =>
                Number(
                    item.categoryId,
                ) ===
                Number(
                    selectedService,
                ),
        );

    const handleSelectCategory =
        async (
            item:
                any,
        ) => {
            if (
                categoryLoading
            ) {
                return;
            }

            setSelectedService(
                item.id,
            );

            setShowAllServices(
                false,
            );

            if (
                item.id === "all"
            ) {
                setServices(
                    allProviderServices,
                );

                return;
            }

            try {
                setCategoryLoading(
                    true,
                );

                /*
                 * GIỮ NGUYÊN WEB.
                 */
                const serviceData =
                    await getStoreServicesByCategory(
                        Number(
                            item.id,
                        ),
                    );

                setServices(
                    filterServicesByProvider(
                        serviceData,
                    ),
                );
            } catch (
                error
            ) {
                console.error(
                    "Load category failed:",
                    error,
                );

                setServices(
                    [],
                );
            } finally {
                setCategoryLoading(
                    false,
                );
            }
        };

    // =====================================================
    // FAVORITE
    // =====================================================

    const handleToggleFavorite =
        async (
            serviceId: number,
        ) => {
            try {
                if (
                    favoriteIds.has(
                        serviceId,
                    )
                ) {
                    await removeFavoriteService(
                        serviceId,
                    );

                    setFavoriteIds(
                        (
                            previous,
                        ) => {
                            const next =
                                new Set(
                                    previous,
                                );

                            next.delete(
                                serviceId,
                            );

                            return next;
                        },
                    );
                } else {
                    await addFavoriteService(
                        serviceId,
                    );

                    setFavoriteIds(
                        (
                            previous,
                        ) => {
                            const next =
                                new Set(
                                    previous,
                                );

                            next.add(
                                serviceId,
                            );

                            return next;
                        },
                    );
                }
            } catch (
                error
            ) {
                console.error(
                    "Toggle favorite failed:",
                    error,
                );

                throw error;
            }
        };

    // =====================================================
    // LOADING
    // =====================================================

    if (loading) {
        return (
            <UserLayout
                backgroundColor="#F8FAFC"
                keyboardAvoiding={false}
            >
                <View className="flex-1 items-center justify-center">
                    <ActivityIndicator
                        size="large"
                        color="#587C8D"
                    />

                    <Text className="mt-3 text-[11px] font-semibold text-[#587C8D]">
                        Đang tải cửa hàng...
                    </Text>
                </View>
            </UserLayout>
        );
    }

    // =====================================================
    // STORE NOT FOUND
    // =====================================================

    if (!store) {
        return (
            <UserLayout
                backgroundColor="#F8FAFC"
                keyboardAvoiding={false}
            >
                <View className="flex-1">
                    <View className="h-14 flex-row items-center border-b border-slate-200 bg-white px-3">
                        <Pressable
                            onPress={() =>
                                navigation.goBack()
                            }
                            className="h-10 w-10 items-center justify-center rounded-full bg-[#F5EFEB]"
                        >
                            <ArrowLeft
                                size={20}
                                color="#2F416D"
                            />
                        </Pressable>

                        <Text className="ml-3 text-[14px] font-black text-[#2F416D]">
                            Cửa hàng
                        </Text>
                    </View>

                    <View className="flex-1 items-center justify-center px-6">
                        <Text className="text-center text-[14px] font-black text-[#2F416D]">
                            Không tìm thấy cửa hàng
                        </Text>

                        <Text className="mt-2 text-center text-[10px] text-[#587C8D]">
                            Không thể tải hồ sơ nhà cung cấp này.
                        </Text>
                    </View>
                </View>
            </UserLayout>
        );
    }

    const visibleServices =
        showAllServices
            ? services
            : services.slice(
                  0,
                  6,
              );

    // =====================================================
    // UI
    // =====================================================

    return (
        <UserLayout
            backgroundColor="#F8FAFC"
        >
            {/* ================================================= */}
            {/* MOBILE HEADER */}
            {/* ================================================= */}

            <View className="h-14 flex-row items-center border-b border-slate-200 bg-white px-3">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    hitSlop={10}
                    className="h-10 w-10 items-center justify-center rounded-full bg-[#F5EFEB]"
                >
                    <ArrowLeft
                        size={20}
                        color="#2F416D"
                    />
                </Pressable>

                <View className="ml-3 flex-1">
                    <Text className="text-[14px] font-black text-[#2F416D]">
                        Cửa hàng
                    </Text>

                    <Text
                        numberOfLines={1}
                        className="mt-0.5 text-[9px] text-[#587C8D]"
                    >
                        {store?.shopName ||
                            "Nhà cung cấp"}
                    </Text>
                </View>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={
                    false
                }
                contentContainerStyle={{
                    paddingBottom:
                        36,
                }}
            >
                {/* ================================================= */}
                {/* SHOP HEADER */}
                {/* ================================================= */}

                <View className="bg-white">
                    {/* COVER */}

                    <View className="relative h-[180px] overflow-hidden">
                        <Image
                            source={{
                                uri:
                                    getImageUrl(
                                        store?.coverUrl,
                                    ) ||
                                    DEFAULT_COVER,
                            }}
                            className="h-full w-full bg-slate-100"
                            resizeMode="cover"
                        />

                        <View className="absolute inset-0 bg-black/10" />
                    </View>

                    {/* STORE PROFILE */}

                    <View className="px-4 pb-4">
                        <View className="-mt-10 flex-row items-end">
                            <View className="h-[88px] w-[88px] rounded-full border-4 border-white bg-white p-1">
                                <Image
                                    source={{
                                        uri:
                                            getImageUrl(
                                                store?.avatarUrl,
                                            ) ||
                                            DEFAULT_AVATAR,
                                    }}
                                    className="h-full w-full rounded-full bg-slate-100"
                                    resizeMode="cover"
                                />
                            </View>

                            <View className="ml-3 flex-1 pb-1">
                                <Text
                                    numberOfLines={1}
                                    className="text-[17px] font-black text-[#172033]"
                                >
                                    {store?.shopName ||
                                        "Cửa hàng"}
                                </Text>

                                <View className="mt-1 flex-row items-center">
                                    <View
                                        className={`h-2 w-2 rounded-full ${
                                            store?.status ===
                                            "SUSPENDED"
                                                ? "bg-amber-500"
                                                : "bg-emerald-500"
                                        }`}
                                    />

                                    <Text
                                        className={`ml-1 text-[9px] font-bold ${
                                            store?.status ===
                                            "SUSPENDED"
                                                ? "text-amber-600"
                                                : "text-emerald-600"
                                        }`}
                                    >
                                        {store?.status ===
                                        "SUSPENDED"
                                            ? "Tạm ngưng hoạt động"
                                            : "Đang hoạt động"}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <Text
                            numberOfLines={3}
                            className="mt-3 text-[10px] leading-5 text-[#587C8D]"
                        >
                            {store?.description ||
                                "Cửa hàng chưa cập nhật mô tả"}
                        </Text>

                        {/* STATISTICS */}

                        <View className="mt-4 flex-row rounded-2xl bg-[#F8FAFC] py-3">
                            <StoreStat
                                icon={
                                    <Star
                                        size={13}
                                        color="#F59E0B"
                                        fill="#F59E0B"
                                    />
                                }
                                value={String(
                                    store?.ratingAvg ??
                                        0,
                                )}
                                label={`${store?.ratingCount ?? 0} đánh giá`}
                            />

                            <View className="w-px bg-slate-200" />

                            <StoreStat
                                icon={
                                    <Grid2X2
                                        size={13}
                                        color="#587C8D"
                                    />
                                }
                                value={String(
                                    allProviderServices.length,
                                )}
                                label="Gói dịch vụ"
                            />

                            <View className="w-px bg-slate-200" />

                            <StoreStat
                                icon={
                                    <Star
                                        size={13}
                                        color="#3B82F6"
                                    />
                                }
                                value={String(
                                    store?.bookingCount ??
                                        0,
                                )}
                                label="Lượt đặt"
                            />
                        </View>

                        {/* ACTIONS
                            Web hiện tại chưa gắn onClick thật,
                            nên mobile cũng KHÔNG tự thêm API mới.
                        */}

                        <View className="mt-4 flex-row">
                            <Pressable className="mr-2 h-11 flex-1 flex-row items-center justify-center rounded-xl border border-[#CBD9E6] bg-white">
                                <MessageCircle
                                    size={15}
                                    color="#2F416D"
                                />

                                <Text className="ml-1.5 text-[10px] font-black text-[#2F416D]">
                                    Nhắn tin
                                </Text>
                            </Pressable>

                            <Pressable className="h-11 flex-1 flex-row items-center justify-center rounded-xl bg-[#2F416D]">
                                <Plus
                                    size={15}
                                    color="#FFFFFF"
                                />

                                <Text className="ml-1.5 text-[10px] font-black text-white">
                                    Theo dõi
                                </Text>
                            </Pressable>
                        </View>
                    </View>
                </View>

                {/* ================================================= */}
                {/* TABS */}
                {/* ================================================= */}

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    className="mt-2 border-y border-slate-200 bg-white"
                    contentContainerStyle={{
                        paddingHorizontal:
                            16,
                    }}
                >
                    {[
                        "Giới thiệu",
                        "Dịch vụ",
                        "Đánh giá",
                        "Thông tin",
                    ].map(
                        (
                            tab,
                            index,
                        ) => (
                            <View
                                key={tab}
                                className={`mr-7 py-3 ${
                                    index ===
                                    1
                                        ? "border-b-2 border-[#2F416D]"
                                        : ""
                                }`}
                            >
                                <Text
                                    className={`text-[10px] font-bold ${
                                        index ===
                                        1
                                            ? "text-[#2F416D]"
                                            : "text-[#2F416D]/40"
                                    }`}
                                >
                                    {tab}
                                </Text>
                            </View>
                        ),
                    )}
                </ScrollView>

                {/* ================================================= */}
                {/* CATEGORY */}
                {/* ================================================= */}

                <View className="mx-3 mt-3 rounded-2xl border border-[#CBD9E6]/60 bg-white p-3">
                    <View className="mb-3 flex-row items-center">
                        <View className="flex-1">
                            <Text className="text-[14px] font-black text-[#172033]">
                                Danh mục dịch vụ
                            </Text>

                            <Text className="mt-1 text-[9px] text-[#587C8D]">
                                Chọn danh mục để xem dịch vụ
                            </Text>
                        </View>

                        <Pressable
                            disabled={
                                !canPrev
                            }
                            onPress={() =>
                                setCategoryPage(
                                    (
                                        previous,
                                    ) =>
                                        previous -
                                        1,
                                )
                            }
                            className={`mr-2 h-8 w-8 items-center justify-center rounded-full border ${
                                canPrev
                                    ? "border-[#CBD9E6] bg-white"
                                    : "border-slate-100 bg-slate-50"
                            }`}
                        >
                            <ChevronLeft
                                size={15}
                                color={
                                    canPrev
                                        ? "#2F416D"
                                        : "#CBD5E1"
                                }
                            />
                        </Pressable>

                        <Pressable
                            disabled={
                                !canNext
                            }
                            onPress={() =>
                                setCategoryPage(
                                    (
                                        previous,
                                    ) =>
                                        previous +
                                        1,
                                )
                            }
                            className={`h-8 w-8 items-center justify-center rounded-full border ${
                                canNext
                                    ? "border-[#CBD9E6] bg-white"
                                    : "border-slate-100 bg-slate-50"
                            }`}
                        >
                            <ChevronRight
                                size={15}
                                color={
                                    canNext
                                        ? "#2F416D"
                                        : "#CBD5E1"
                                }
                            />
                        </Pressable>
                    </View>

                    {/* MOBILE: 2 COLUMNS */}

                    <View className="flex-row flex-wrap justify-between">
                        {visibleCategories.map(
                            (
                                item,
                            ) => (
                                <CategoryCard
                                    key={
                                        String(
                                            item.id,
                                        )
                                    }
                                    item={
                                        item
                                    }
                                    active={
                                        selectedService ===
                                        item.id
                                    }
                                    totalCount={Object.values(
                                        serviceCounts,
                                    ).reduce(
                                        (
                                            sum,
                                            count,
                                        ) =>
                                            sum +
                                            count,
                                        0,
                                    )}
                                    onPress={() =>
                                        void handleSelectCategory(
                                            item,
                                        )
                                    }
                                />
                            ),
                        )}
                    </View>
                </View>

                {/* ================================================= */}
                {/* DISCOUNT SERVICES */}
                {/* ================================================= */}

                {discountServices.length >
                    0 && (
                    <View className="mx-3 mt-3 rounded-2xl border border-red-100 bg-red-50/40 p-3">
                        <View className="mb-3 flex-row items-center border-b border-red-100 pb-3">
                            <View className="h-8 w-8 items-center justify-center rounded-full bg-red-100">
                                <Flame
                                    size={17}
                                    color="#EF4444"
                                    fill="#EF4444"
                                />
                            </View>

                            <View className="ml-2 flex-1">
                                <Text className="text-[13px] font-black text-red-600">
                                    Dịch vụ đang giảm giá
                                </Text>

                                <Text className="mt-0.5 text-[8px] text-red-400">
                                    Ưu đãi hiện có tại cửa hàng
                                </Text>
                            </View>

                            <View className="rounded-full bg-red-100 px-2 py-1">
                                <Text className="text-[8px] font-black text-red-500">
                                    {
                                        discountServices.length
                                    }{" "}
                                    ưu đãi
                                </Text>
                            </View>
                        </View>

                        {/* MOBILE 2 COLUMNS */}

                        <View className="flex-row flex-wrap justify-between">
                            {discountServices.map(
                                (
                                    item,
                                ) => (
                                    <ProviderServiceCard
                                        key={
                                            item.serviceId
                                        }
                                        item={
                                            mapServiceToCardItem(
                                                item,
                                            )
                                        }
                                        isFavorite={
                                            favoriteIds.has(
                                                Number(
                                                    item.serviceId,
                                                ),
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
                                        onToggleFavorite={async (
                                            serviceId,
                                        ) =>
                                            handleToggleFavorite(
                                                serviceId,
                                            )
                                        }
                                    />
                                ),
                            )}
                        </View>
                    </View>
                )}

                {/* ================================================= */}
                {/* ALL SERVICES */}
                {/* ================================================= */}

                <View className="mx-3 mt-3 rounded-2xl border border-[#CBD9E6]/60 bg-white p-3">
                    <View className="mb-4 flex-row items-center">
                        <View className="flex-1 pr-2">
                            <Text className="text-[14px] font-black text-[#172033]">
                                Dịch vụ
                            </Text>

                            <Text
                                numberOfLines={1}
                                className="mt-1 text-[9px] font-bold text-blue-600"
                            >
                                {selectedService ===
                                "all"
                                    ? "Tất cả dịch vụ"
                                    : selectedCategory?.name ||
                                      ""}
                            </Text>
                        </View>

                        {/* Web button Mới nhất.
                            Web chưa có logic sort nên mobile cũng chỉ giữ UI.
                        */}

                        <Pressable className="h-9 flex-row items-center rounded-xl border border-[#CBD9E6] bg-white px-3">
                            <Text className="text-[9px] font-bold text-[#2F416D]">
                                Mới nhất
                            </Text>

                            <ChevronDown
                                size={13}
                                color="#587C8D"
                            />
                        </Pressable>
                    </View>

                    {categoryLoading ? (
                        <View className="items-center py-12">
                            <ActivityIndicator
                                color="#587C8D"
                            />

                            <Text className="mt-2 text-[9px] text-[#587C8D]">
                                Đang tải dịch vụ...
                            </Text>
                        </View>
                    ) : visibleServices.length ===
                      0 ? (
                        <View className="items-center py-10">
                            <View className="h-14 w-14 items-center justify-center rounded-full bg-[#CBD9E6]/30">
                                <Grid2X2
                                    size={23}
                                    color="#587C8D"
                                />
                            </View>

                            <Text className="mt-3 text-[11px] font-black text-[#2F416D]">
                                Chưa có dịch vụ
                            </Text>

                            <Text className="mt-1 text-[9px] text-slate-400">
                                Danh mục này chưa có dịch vụ.
                            </Text>
                        </View>
                    ) : (
                        <View className="flex-row flex-wrap justify-between">
                            {visibleServices.map(
                                (
                                    item,
                                ) => (
                                    <ProviderServiceCard
                                        key={
                                            item.serviceId
                                        }
                                        item={
                                            mapServiceToCardItem(
                                                item,
                                            )
                                        }
                                        isFavorite={
                                            favoriteIds.has(
                                                Number(
                                                    item.serviceId,
                                                ),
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
                                        onToggleFavorite={async (
                                            serviceId,
                                        ) =>
                                            handleToggleFavorite(
                                                serviceId,
                                            )
                                        }
                                    />
                                ),
                            )}
                        </View>
                    )}

                    {/* WEB CÓ BUTTON XEM THÊM,
                        MOBILE GIỮ NGUYÊN Ý NGHĨA.
                    */}

                    {services.length >
                        6 && (
                        <Pressable
                            onPress={() =>
                                setShowAllServices(
                                    (
                                        previous,
                                    ) =>
                                        !previous,
                                )
                            }
                            className="mt-3 h-11 flex-row items-center justify-center rounded-xl border border-[#CBD9E6] bg-[#F8FAFC]"
                        >
                            <Text className="mr-1.5 text-[10px] font-black text-[#2F416D]">
                                {showAllServices
                                    ? "Thu gọn"
                                    : "Xem thêm gói dịch vụ"}
                            </Text>

                            <ChevronDown
                                size={15}
                                color="#587C8D"
                            />
                        </Pressable>
                    )}
                </View>

                <Text className="mx-4 mt-3 text-[8px] text-[#2F416D]/20">
                    Profile ID:{" "}
                    {profileId}
                </Text>
            </ScrollView>
        </UserLayout>
    );
}

// =====================================================
// STORE STAT
// =====================================================

function StoreStat({
    icon,
    value,
    label,
}: {
    icon:
        React.ReactNode;

    value: string;

    label: string;
}) {
    return (
        <View className="flex-1 items-center px-1">
            <View className="flex-row items-center">
                {icon}

                <Text className="ml-1 text-[11px] font-black text-[#2F416D]">
                    {value}
                </Text>
            </View>

            <Text
                numberOfLines={1}
                className="mt-1 text-center text-[7px] text-slate-400"
            >
                {label}
            </Text>
        </View>
    );
}

// =====================================================
// CATEGORY CARD
// =====================================================

function CategoryCard({
    item,
    active,
    totalCount,
    onPress,
}: {
    item: {
        id:
            | number
            | "all";

        name: string;

        count:
            number | null;
    };

    active:
        boolean;

    totalCount:
        number;

    onPress:
        () => void;
}) {
    const isAll =
        item.id ===
        "all";

    return (
        <Pressable
            onPress={
                onPress
            }
            className={`mb-2.5 w-[48.5%] rounded-xl border p-3 ${
                active
                    ? "border-blue-500 bg-blue-50/40"
                    : "border-[#CBD9E6]/70 bg-white"
            }`}
        >
            <View className="flex-row items-center">
                {isAll && (
                    <View
                        className={`h-10 w-10 items-center justify-center rounded-xl ${
                            active
                                ? "bg-blue-600"
                                : "bg-blue-50"
                        }`}
                    >
                        <Grid2X2
                            size={18}
                            color={
                                active
                                    ? "#FFFFFF"
                                    : "#2563EB"
                            }
                        />
                    </View>
                )}

                <View
                    className={
                        isAll
                            ? "ml-2 flex-1"
                            : "flex-1"
                    }
                >
                    <Text
                        numberOfLines={2}
                        className="text-[10px] font-black leading-4 text-[#2F416D]"
                    >
                        {isAll
                            ? "Tất cả"
                            : item.name}
                    </Text>

                    <Text className="mt-1 text-[8px] font-semibold text-[#587C8D]">
                        {isAll
                            ? totalCount
                            : item.count ??
                              0}{" "}
                        gói
                    </Text>
                </View>
            </View>
        </Pressable>
    );
}