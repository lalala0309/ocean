import {
    Bell,
    ChevronRight,
    Flame,
    Heart,
    MapPin,
    Percent,
    Search,
    Sparkles,
} from "lucide-react-native";

import {
    useEffect,
    useState,
} from "react";

import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    getAddressByCommuneCode,
} from "../../api/AreaApi";

import {
    getPersonalizedRecommendations,
} from "../../api/RecommendationApi";

import {
    getHomeDiscountedServices,
} from "../../api/SearchApi";

import MobileServiceCard from "../../components/user/MobileServiceCard";

import UserNotificationModal from "../../components/user/UserNotificationModal";

import {
    useAuth,
} from "../../hooks/useAuth";

import UserLayout from "../../layouts/UserLayout";

// =====================================================
// CONFIG
// =====================================================

const API_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

const DEFAULT_SERVICE_IMAGE =
    "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=600";

// =====================================================
// MOCK - NEARBY
// =====================================================

const MOCK_NEARBY = [
    {
        id: "near-1",

        mock: true,

        title:
            "Dọn dẹp nhà cửa toàn diện",

        location:
            "Gần vị trí của bạn",

        price:
            "150.000đ",

        rating:
            4.9,

        reviewCount:
            342,

        bookingCount:
            185,

        image:
            "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=600",

        badge:
            "Dọn dẹp",

        provider: {
            name:
                "CleanHome Việt Nam",

            avatar:
                "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200",
        },
    },

    {
        id: "near-2",

        mock: true,

        title:
            "Chăm sóc thú cưng tại nhà",

        location:
            "Gần vị trí của bạn",

        price:
            "180.000đ",

        rating:
            4.8,

        reviewCount:
            214,

        bookingCount:
            116,

        image:
            "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=600",

        badge:
            "Thú cưng",

        provider: {
            name:
                "PetCare Center",

            avatar:
                "https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?w=200",
        },
    },
];

// =====================================================
// MOCK - HOT
// =====================================================

const MOCK_HOT = [
    {
        id: "hot-1",

        mock: true,

        title:
            "Vệ sinh máy lạnh tại nhà",

        location:
            "TP. Hồ Chí Minh",

        price:
            "120.000đ",

        rating:
            4.8,

        reviewCount:
            412,

        bookingCount:
            302,

        image:
            "https://images.unsplash.com/photo-1621905252507-b35492cc74b4?w=600",

        badge:
            "Điện lạnh",

        provider: {
            name:
                "Điện Lạnh Bách Khoa",
        },
    },

    {
        id: "hot-2",

        mock: true,

        title:
            "Trang điểm dự tiệc chuyên nghiệp",

        location:
            "TP. Hồ Chí Minh",

        price:
            "300.000đ",

        rating:
            4.9,

        reviewCount:
            188,

        bookingCount:
            140,

        image:
            "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=600",

        badge:
            "Làm đẹp",

        provider: {
            name:
                "MUA Ocean",
        },
    },
];

// =====================================================
// SCREEN
// =====================================================

export default function UserServicesScreen({
    navigation,
}: any) {
    console.log(
        "USER SERVICES RENDERED",
    );

    const {
        user,
        accessToken,
    } = useAuth();

    const authUser =
        user as any;

    console.log(
        "SERVICES AUTH:",
        {
            user:
                authUser,

            hasToken:
                Boolean(
                    accessToken,
                ),
        },
    );

    // =================================================
    // SEARCH
    // =================================================

    const [
        searchText,
        setSearchText,
    ] =
        useState("");

    // =================================================
    // NOTIFICATION
    // =================================================

    const [
        notificationVisible,
        setNotificationVisible,
    ] =
        useState(false);

    const notificationSections:
        any[] = [];

    // =================================================
    // PERSONALIZED
    // =================================================

    const [
        personalizedServices,
        setPersonalizedServices,
    ] =
        useState<any[]>(
            [],
        );

    // =================================================
    // DISCOUNT
    // =================================================

    const [
        discountedServices,
        setDiscountedServices,
    ] =
        useState<any[]>(
            [],
        );

    // =================================================
    // LOADING
    // =================================================

    const [
        loadingPersonalized,
        setLoadingPersonalized,
    ] =
        useState(true);

    const [
        loadingDiscounted,
        setLoadingDiscounted,
    ] =
        useState(true);

    // =================================================
    // PAGINATION
    // =================================================

    const [
        personalizedPage,
        setPersonalizedPage,
    ] =
        useState(0);

    const [
        hasMorePersonalized,
        setHasMorePersonalized,
    ] =
        useState(false);

    const [
        hasMoreDiscounted,
        setHasMoreDiscounted,
    ] =
        useState(false);

    const [
        loadingMoreDiscounted,
        setLoadingMoreDiscounted,
    ] =
        useState(false);

    // =================================================
    // IMAGE
    // =================================================

    const buildImageUrl = (
        url?: string,
    ) => {
        if (!url) {
            return DEFAULT_SERVICE_IMAGE;
        }

        if (
            url.startsWith(
                "http://",
            ) ||
            url.startsWith(
                "https://",
            ) ||
            url.startsWith(
                "file:",
            )
        ) {
            return url;
        }

        return `${API_URL}${url}`;
    };

    // =================================================
    // MONEY
    // =================================================

    const formatCurrency = (
        value: any,
    ) => {
        if (
            value == null
        ) {
            return "Liên hệ";
        }

        const numberValue =
            Number(
                value,
            );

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

    // =================================================
    // DISCOUNT
    // =================================================

    const getDiscountPercent = (
        service: any,
    ) => {
        const discountValue =
            Number(
                service.discountValue,
            );

        if (
            service.discountType ===
                "PERCENT" &&
            Number.isFinite(
                discountValue,
            )
        ) {
            return discountValue;
        }

        const original =
            Number(
                service.originalMinPrice,
            );

        const discounted =
            Number(
                service.discountedMinPrice,
            );

        if (
            Number.isFinite(
                original,
            ) &&
            original > 0 &&
            Number.isFinite(
                discounted,
            ) &&
            discounted <
                original
        ) {
            return Math.round(
                ((original -
                    discounted) /
                    original) *
                    100,
            );
        }

        return 0;
    };

    // =================================================
    // ADDRESS
    // =================================================

    const buildAreaLocation = (
        address: any,
    ) => {
        const commune =
            address
                ?.commune
                ?.name
                ?.trim();

        const province =
            address
                ?.province
                ?.name
                ?.trim();

        return (
            [
                commune,
                province,
            ]
                .filter(
                    Boolean,
                )
                .join(", ") ||
            "Đang cập nhật vị trí"
        );
    };

    // =================================================
    // LOAD PERSONALIZED
    // =================================================

    const loadPersonalized =
        async (
            page = 0,
            append = false,
        ) => {
            try {
                if (
                    !accessToken
                ) {
                    return;
                }

                const userId =
                    authUser?.authId ??
                    authUser?.id;

                if (
                    !userId
                ) {
                    console.log(
                        "Không tìm thấy authId cho recommendation",
                    );

                    return;
                }

                const result =
                    await getPersonalizedRecommendations(
                        Number(
                            userId,
                        ),
                        page,
                        6,
                    );

                console.log(
                    "PERSONALIZED RESPONSE:",
                    result,
                );

                const raw =
                    Array.isArray(
                        result
                            ?.content,
                    )
                        ? result.content
                        : [];

                const mapped =
                    await Promise.all(
                        raw.map(
                            async (
                                service: any,
                            ) => {
                                let location =
                                    service
                                        .addressText ||
                                    "Đang cập nhật vị trí";

                                if (
                                    service
                                        .communeCode
                                ) {
                                    try {
                                        const address =
                                            await getAddressByCommuneCode(
                                                service.communeCode,
                                            );

                                        location =
                                            buildAreaLocation(
                                                address,
                                            );
                                    } catch (
                                        error
                                    ) {
                                        console.log(
                                            "PERSONALIZED ADDRESS ERROR:",
                                            error,
                                        );
                                    }
                                }

                                return {
                                    id:
                                        service
                                            .serviceId,

                                    serviceId:
                                        service
                                            .serviceId,

                                    title:
                                        service
                                            .serviceName ||
                                        "Dịch vụ",

                                    image:
                                        buildImageUrl(
                                            service.imageUrl,
                                        ),

                                    badge:
                                        service
                                            .categoryName ||
                                        "Dịch vụ",

                                    location,

                                    rating:
                                        Number(
                                            service.averageRating ??
                                                0,
                                        ),

                                    reviewCount:
                                        service.reviewCount ??
                                        0,

                                    bookingCount:
                                        service.bookingCount ??
                                        0,

                                    price:
                                        formatCurrency(
                                            service.lowestPrice,
                                        ),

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

                                    score:
                                        service.score,

                                    reasonType:
                                        service.reasonType,

                                    isDiscount:
                                        false,
                                };
                            },
                        ),
                    );

                setPersonalizedServices(
                    (
                        previous,
                    ) => {
                        if (
                            !append
                        ) {
                            return mapped;
                        }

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

                            ...mapped.filter(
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

                setPersonalizedPage(
                    page,
                );

                setHasMorePersonalized(
                    Boolean(
                        result
                            ?.hasNext,
                    ),
                );
            } catch (
                error
            ) {
                console.error(
                    "LOAD PERSONALIZED ERROR:",
                    error,
                );
            } finally {
                setLoadingPersonalized(
                    false,
                );
            }
        };

    // =================================================
    // LOAD DISCOUNT
    // =================================================

    const loadDiscounted =
        async (
            append = false,
        ) => {
            if (
                append &&
                loadingMoreDiscounted
            ) {
                return;
            }

            try {
                if (
                    append
                ) {
                    setLoadingMoreDiscounted(
                        true,
                    );
                } else {
                    setLoadingDiscounted(
                        true,
                    );
                }

                const excludedServiceIds =
                    append
                        ? discountedServices
                              .map(
                                  (
                                      item,
                                  ) =>
                                      item.serviceId,
                              )
                              .filter(
                                  Boolean,
                              )
                        : [];

                const result =
                    await getHomeDiscountedServices(
                        {
                            limit:
                                6,

                            excludedServiceIds,
                        },
                    );

                console.log(
                    "DISCOUNT RESPONSE:",
                    result,
                );

                const raw =
                    Array.isArray(
                        result,
                    )
                        ? result
                        : [];

                const mapped =
                    await Promise.all(
                        raw.map(
                            async (
                                service: any,
                            ) => {
                                let location =
                                    "Đang cập nhật vị trí";

                                if (
                                    service
                                        .communeCode
                                ) {
                                    try {
                                        const address =
                                            await getAddressByCommuneCode(
                                                service.communeCode,
                                            );

                                        location =
                                            buildAreaLocation(
                                                address,
                                            );
                                    } catch (
                                        error
                                    ) {
                                        console.log(
                                            "DISCOUNT ADDRESS ERROR:",
                                            error,
                                        );
                                    }
                                }

                                return {
                                    id:
                                        service
                                            .serviceId,

                                    serviceId:
                                        service
                                            .serviceId,

                                    title:
                                        service
                                            .serviceName ||
                                        "Dịch vụ",

                                    image:
                                        buildImageUrl(
                                            service.serviceImage,
                                        ),

                                    badge:
                                        service
                                            .categoryName ||
                                        "Dịch vụ",

                                    location,

                                    rating:
                                        Number(
                                            service.serviceRatingAvg ??
                                                service.providerRatingAvg ??
                                                0,
                                        ),

                                    reviewCount:
                                        service.serviceRatingCount ??
                                        service.providerRatingCount ??
                                        0,

                                    bookingCount:
                                        service.serviceBookingCount ??
                                        0,

                                    price:
                                        formatCurrency(
                                            service.discountedMinPrice,
                                        ),

                                    oldPrice:
                                        formatCurrency(
                                            service.originalMinPrice,
                                        ),

                                    isDiscount:
                                        Boolean(
                                            service.hasDiscount,
                                        ),

                                    discountType:
                                        service.discountType,

                                    discountValue:
                                        service.discountValue,

                                    discountPercent:
                                        getDiscountPercent(
                                            service,
                                        ),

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
                                                service.providerAvatar,
                                            ),

                                        status:
                                            service.providerStatus,

                                        isOpen:
                                            service.providerOpen,
                                    },
                                };
                            },
                        ),
                    );

                setDiscountedServices(
                    (
                        previous,
                    ) => {
                        if (
                            !append
                        ) {
                            return mapped;
                        }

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

                            ...mapped.filter(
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

                setHasMoreDiscounted(
                    mapped.length ===
                        6,
                );
            } catch (
                error
            ) {
                console.error(
                    "LOAD DISCOUNT ERROR:",
                    error,
                );
            } finally {
                setLoadingDiscounted(
                    false,
                );

                setLoadingMoreDiscounted(
                    false,
                );
            }
        };

    // =================================================
    // INITIAL LOAD
    // =================================================

    useEffect(() => {
        if (
            !accessToken
        ) {
            setLoadingPersonalized(
                false,
            );

            setLoadingDiscounted(
                false,
            );

            return;
        }

        void loadPersonalized();

        void loadDiscounted();
    }, [
        accessToken,
    ]);

    // =================================================
    // SEARCH
    // =================================================

    const handleSearch =
        () => {
            const keyword =
                searchText.trim();

            if (
                !keyword
            ) {
                return;
            }

            navigation
                .getParent()
                ?.navigate(
                    "UserSearch",
                    {
                        keyword,
                    },
                );
        };

    // =================================================
    // FAVORITES
    // =================================================

    const handleOpenFavorites =
        () => {
            navigation
                .getParent()
                ?.navigate(
                    "UserFavorites",
                );
        };

    // =================================================
    // SERVICE DETAIL
    // =================================================

    const openService = (
        service: any,
    ) => {
        console.log(
            "OPEN SERVICE:",
            service.serviceId ??
                service.id,
        );

        if (
            service?.mock
        ) {
            return;
        }

        /*
         * Sau khi nối UserServiceDetail:
         *
         * navigation
         *     .getParent()
         *     ?.navigate(
         *         "UserServiceDetail",
         *         {
         *             serviceId:
         *                 service.serviceId,
         *         },
         *     );
         */
    };

    // =================================================
    // BOOK SERVICE
    // =================================================

    const bookService = (
        service: any,
    ) => {
        console.log(
            "BOOK SERVICE:",
            service.serviceId ??
                service.id,
        );
    };

    // =================================================
    // RENDER
    // =================================================

    return (
        <UserLayout
            backgroundColor="#F8FAFC"
            keyboardAvoiding={
                false
            }
        >
            <View className="flex-1 bg-[#F8FAFC]">
                <ScrollView
                    showsVerticalScrollIndicator={
                        false
                    }
                    keyboardShouldPersistTaps="handled"
                    contentContainerStyle={{
                        paddingBottom:
                            30,
                    }}
                >
                    {/* ================================= */}
                    {/* HEADER */}
                    {/* ================================= */}

                    <View className="bg-[#2F416D] px-4 pb-3 pt-3">
                        <View className="flex-row items-center">
                            {/* ================================= */}
                            {/* SEARCH */}
                            {/* ================================= */}

                            <View className="h-10 flex-1 flex-row items-center rounded-xl bg-white px-3">
                                <Search
                                    size={
                                        16
                                    }
                                    color="#64748B"
                                />

                                <TextInput
                                    value={
                                        searchText
                                    }
                                    onChangeText={
                                        setSearchText
                                    }
                                    onSubmitEditing={
                                        handleSearch
                                    }
                                    returnKeyType="search"
                                    placeholder="Tìm dịch vụ..."
                                    placeholderTextColor="#94A3B8"
                                    className="ml-2 flex-1 text-[12px] text-[#172033]"
                                />

                                {!!searchText.trim() && (
                                    <Pressable
                                        onPress={
                                            handleSearch
                                        }
                                        hitSlop={
                                            5
                                        }
                                        className="ml-1 rounded-lg bg-[#587C8D] px-2.5 py-1.5 active:opacity-80"
                                    >
                                        <Search
                                            size={
                                                16
                                            }
                                            color="#FFFFFF"
                                        />
                                    </Pressable>
                                )}
                            </View>

                            {/* ================================= */}
                            {/* FAVORITE */}
                            {/* ================================= */}

                            <Pressable
                                onPress={
                                    handleOpenFavorites
                                }
                                hitSlop={
                                    10
                                }
                                className="ml-4 items-center justify-center active:opacity-60"
                            >
                                <Heart
                                    size={
                                        24
                                    }
                                    color="#FFFFFF"
                                    strokeWidth={
                                        2
                                    }
                                />
                            </Pressable>

                            {/* ================================= */}
                            {/* NOTIFICATION */}
                            {/* ================================= */}

                            <Pressable
                                onPress={() =>
                                    setNotificationVisible(
                                        true,
                                    )
                                }
                                hitSlop={
                                    10
                                }
                                className="relative ml-5 items-center justify-center active:opacity-60"
                            >
                                <Bell
                                    size={
                                        24
                                    }
                                    color="#FFFFFF"
                                    strokeWidth={
                                        2
                                    }
                                />

                                <View className="absolute -right-1 -top-1 h-[6px] w-[6px] rounded-full border border-[#2F416D] bg-red-500" />
                            </Pressable>
                        </View>
                    </View>

                    {/* ================================= */}
                    {/* CONTENT */}
                    {/* ================================= */}

                    <View className="px-4 pt-5">
                        {/* PERSONALIZED */}

                        <ServiceSection
                            title="Dành riêng cho bạn"
                            subtitle="Gợi ý dựa trên sở thích của bạn"
                            icon={
                                Sparkles
                            }
                            loading={
                                loadingPersonalized
                            }
                            services={
                                personalizedServices
                            }
                            onServicePress={
                                openService
                            }
                            onBookNow={
                                bookService
                            }
                            onMore={
                                hasMorePersonalized
                                    ? () =>
                                          void loadPersonalized(
                                              personalizedPage +
                                                  1,
                                              true,
                                          )
                                    : undefined
                            }
                        />

                        {/* NEARBY */}

                        <ServiceSection
                            title="Gần vị trí của bạn"
                            subtitle="Dịch vụ quanh khu vực hiện tại"
                            icon={
                                MapPin
                            }
                            services={
                                MOCK_NEARBY
                            }
                            onServicePress={
                                openService
                            }
                            onBookNow={
                                bookService
                            }
                        />

                        {/* DISCOUNT */}

                        <ServiceSection
                            title="Đang giảm giá"
                            subtitle="Ưu đãi đang diễn ra"
                            icon={
                                Percent
                            }
                            loading={
                                loadingDiscounted
                            }
                            services={
                                discountedServices
                            }
                            onServicePress={
                                openService
                            }
                            onBookNow={
                                bookService
                            }
                            onMore={
                                hasMoreDiscounted
                                    ? () =>
                                          void loadDiscounted(
                                              true,
                                          )
                                    : undefined
                            }
                            moreLoading={
                                loadingMoreDiscounted
                            }
                        />

                        {/* HOT */}

                        <ServiceSection
                            title="Dịch vụ HOT"
                            subtitle="Được nhiều khách hàng quan tâm"
                            icon={
                                Flame
                            }
                            services={
                                MOCK_HOT
                            }
                            onServicePress={
                                openService
                            }
                            onBookNow={
                                bookService
                            }
                        />
                    </View>
                </ScrollView>

                {/* ================================= */}
                {/* NOTIFICATION MODAL */}
                {/* ================================= */}

                <UserNotificationModal
                    visible={
                        notificationVisible
                    }
                    onClose={() =>
                        setNotificationVisible(
                            false,
                        )
                    }
                    sections={
                        notificationSections
                    }
                />
            </View>
        </UserLayout>
    );
}

// =====================================================
// SERVICE SECTION
// =====================================================

function ServiceSection({
    title,
    subtitle,
    icon: Icon,
    services = [],
    loading = false,
    moreLoading = false,
    onMore,
    onServicePress,
    onBookNow,
}: any) {
    return (
        <View className="mb-7">
            {/* ================================= */}
            {/* TITLE */}
            {/* ================================= */}

            <View className="mb-3 flex-row items-center">
                <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#CBD9E6]/50">
                    <Icon
                        size={
                            19
                        }
                        color="#2F416D"
                    />
                </View>

                <View className="ml-3 flex-1">
                    <Text className="text-[16px] font-black text-[#172033]">
                        {title}
                    </Text>

                    {!!subtitle && (
                        <Text className="mt-0.5 text-[11px] text-slate-400">
                            {
                                subtitle
                            }
                        </Text>
                    )}
                </View>

                {!!onMore && (
                    <Pressable
                        onPress={
                            onMore
                        }
                        className="flex-row items-center active:opacity-60"
                    >
                        <Text className="text-[11px] font-bold text-[#587C8D]">
                            Xem thêm
                        </Text>

                        <ChevronRight
                            size={
                                15
                            }
                            color="#587C8D"
                        />
                    </Pressable>
                )}
            </View>

            {/* ================================= */}
            {/* LOADING */}
            {/* ================================= */}

            {loading ? (
                <View className="h-44 items-center justify-center rounded-2xl border border-slate-100 bg-white">
                    <ActivityIndicator />

                    <Text className="mt-2 text-xs text-slate-400">
                        Đang tải dịch vụ...
                    </Text>
                </View>
            ) : services.length ===
              0 ? (
                /* ================================= */
                /* EMPTY */
                /* ================================= */

                <View className="rounded-2xl border border-slate-100 bg-white px-4 py-7">
                    <Text className="text-center text-sm text-slate-400">
                        Chưa có dịch vụ phù hợp.
                    </Text>
                </View>
            ) : (
                /* ================================= */
                /* LIST */
                /* ================================= */

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    contentContainerStyle={{
                        paddingRight:
                            4,
                    }}
                >
                    {services.map(
                        (
                            service: any,
                        ) => (
                            <MobileServiceCard
                                key={
                                    service.id ??
                                    service.serviceId
                                }
                                item={
                                    service
                                }
                                onPress={() =>
                                    onServicePress?.(
                                        service,
                                    )
                                }
                                onBookNow={() =>
                                    onBookNow?.(
                                        service,
                                    )
                                }
                            />
                        ),
                    )}

                    {moreLoading && (
                        <View className="w-24 items-center justify-center">
                            <ActivityIndicator />
                        </View>
                    )}
                </ScrollView>
            )}
        </View>
    );
}