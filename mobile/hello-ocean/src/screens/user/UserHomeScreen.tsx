import {
    Bell,
    Check,
    ChevronDown,
    Heart,
    LocateFixed,
    MapPin,
    Search,
    SlidersHorizontal,
    X,
} from "lucide-react-native";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import * as Location from "expo-location";

import {
    getMapSearchCategories,
    searchProvidersForMap,
} from "../../api/MapSearchApi";

import {
    useAuth,
} from "../../hooks/useAuth";

import UserLayout from "../../layouts/UserLayout";

import UserNotificationModal from "../../components/user/UserNotificationModal";

import UserRadarMap, {
    type UserRadarMapRef,
} from "../../components/user/map/UserRadarMap";

import UserServiceSheet from "../../components/user/map/UserServiceSheet";

// =====================================================
// DEFAULTS
// =====================================================

const API_URL =
    process.env.EXPO_PUBLIC_API_URL ??
    "http://192.168.1.10:8080";

const DEFAULT_AVATAR =
    "https://cdn-icons-png.flaticon.com/512/149/149071.png";

const DEFAULT_SERVICE_IMAGE =
    "https://cdn-icons-png.flaticon.com/512/3004/3004613.png";

const OCEAN_LOGO =
    require("../../assets/images/logo.png");

// =====================================================
// TYPES
// =====================================================

type SelectOption = {
    value: string;
    label: string;
};

// =====================================================
// IMAGE
// =====================================================

const buildImageUrl = (
    url?: string,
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

// =====================================================
// PRICE FILTER
// =====================================================

const getPriceFilter = (
    priceRange: string,
) => {
    if (
        priceRange ===
        "low"
    ) {
        return {
            minPrice: null,
            maxPrice: 150000,
        };
    }

    if (
        priceRange ===
        "mid"
    ) {
        return {
            minPrice: 150000,
            maxPrice: 300000,
        };
    }

    if (
        priceRange ===
        "high"
    ) {
        return {
            minPrice: 300000,
            maxPrice: null,
        };
    }

    return {
        minPrice: null,
        maxPrice: null,
    };
};

// =====================================================
// PROVIDER PACKAGES
// =====================================================

const getProviderPackages = (
    provider: any,
) => {
    const packages =
        provider.packages ||
        provider.services ||
        provider.servicePackages ||
        provider.serviceItems ||
        provider.providerServices ||
        [];

    return Array.isArray(
        packages,
    )
        ? packages
        : [];
};

// =====================================================
// NORMALIZE SERVICE
// =====================================================

const normalizeServicePackage =
    (
        pkg: any,
        provider: any,
        categoryMap: Record<
            number,
            string
        >,
    ) => {
        const serviceName =
            pkg.serviceName ||
            pkg.service?.name ||
            provider.serviceName ||
            "Dịch vụ";

        const packageName =
            pkg.packageName ||
            pkg.name ||
            pkg.title ||
            "";

        const image =
            buildImageUrl(
                pkg.serviceImageUrl ||
                    pkg.service?.imageUrl ||
                    pkg.imageUrl ||
                    pkg.packageImageUrl ||
                    provider.serviceImageUrl,
            ) ||
            DEFAULT_SERVICE_IMAGE;

        const priceValue =
            Number(
                pkg.basePrice ??
                    pkg.price ??
                    pkg.minPrice ??
                    provider.minPrice ??
                    0,
            );

        const distanceKm =
            Number(
                provider.distanceKm ??
                    0,
            );

        const categoryName =
            categoryMap[
                Number(
                    pkg.categoryId,
                )
            ] ||
            "Dịch vụ";

        return {
            id:
                pkg.serviceId ||
                pkg.packageId,

            serviceId:
                pkg.serviceId,

            packageId:
                pkg.packageId,

            title:
                serviceName,

            name:
                serviceName,

            serviceName,

            packageName,

            image,

            providerId:
                provider.providerId,

            providerName:
                provider.shopName ||
                "Nhà cung cấp",

            provider: {
                profileId:
                    provider.providerId,

                name:
                    provider.shopName ||
                    "Nhà cung cấp",

                avatar:
                    buildImageUrl(
                        provider.avatarUrl,
                    ) ||
                    DEFAULT_AVATAR,

                verified:
                    true,
            },

            location:
                `Cách bạn ${distanceKm.toFixed(
                    2,
                )} km`,

            rating:
                Number(
                    pkg.ratingAvg ??
                        provider.ratingAvg ??
                        0,
                ),

            reviewCount:
                provider.ratingCount ??
                0,

            price:
                priceValue
                    ? `${priceValue.toLocaleString(
                          "vi-VN",
                      )}đ`
                    : "Liên hệ",

            basePrice:
                priceValue,

            distance:
                distanceKm,

            distanceKm,

            badge:
                categoryName,

            categoryId:
                pkg.categoryId,

            categoryName,

            isDiscount:
                false,

            discountPercent:
                null,

            oldPrice:
                null,

            type:
                "service",
        };
    };

// =====================================================
// GROUP LOWEST PRICE
// =====================================================

const groupServicesByLowestPrice =
    (
        services: any[],
    ) => {
        const map =
            new Map<
                string,
                any
            >();

        services.forEach(
            (
                service,
            ) => {
                const key =
                    `${service.providerId}-${service.serviceId || service.serviceName}`;

                const currentPrice =
                    Number(
                        service.basePrice ||
                            0,
                    );

                const old =
                    map.get(
                        key,
                    );

                const oldPrice =
                    Number(
                        old?.basePrice ||
                            0,
                    );

                if (
                    !old ||
                    oldPrice ===
                        0 ||
                    (
                        currentPrice >
                            0 &&
                        currentPrice <
                            oldPrice
                    )
                ) {
                    map.set(
                        key,
                        {
                            ...service,

                            packageName:
                                "",

                            price:
                                currentPrice
                                    ? `${currentPrice.toLocaleString(
                                          "vi-VN",
                                      )}đ`
                                    : "Liên hệ",
                        },
                    );
                }
            },
        );

        return Array.from(
            map.values(),
        );
    };

// =====================================================
// SCREEN
// =====================================================

export default function UserHomeScreen({
    navigation,
}: any) {
    const {
        accessToken,
    } = useAuth();

    const mapRef =
        useRef<UserRadarMapRef>(
            null,
        );

    // =================================================
    // NOTIFICATION
    // =================================================

    const [
        notificationVisible,
        setNotificationVisible,
    ] =
        useState(false);

    const notificationSections:
        any[] =
        [];

    // =================================================
    // FILTER
    // =================================================

    const [
        serviceType,
        setServiceType,
    ] =
        useState("");

    const [
        radius,
        setRadius,
    ] =
        useState(
            "3",
        );

    const [
        priceRange,
        setPriceRange,
    ] =
        useState(
            "all",
        );

    const [
        filterVisible,
        setFilterVisible,
    ] =
        useState(false);

    // =================================================
    // CATEGORY
    // =================================================

    const [
        categoryOptions,
        setCategoryOptions,
    ] =
        useState<
            SelectOption[]
        >([
            {
                value: "",
                label:
                    "Chọn loại dịch vụ",
            },
        ]);

    const [
        categoryMap,
        setCategoryMap,
    ] =
        useState<
            Record<
                number,
                string
            >
        >({});

    // =================================================
    // SEARCH
    // =================================================

    const [
        hasSearched,
        setHasSearched,
    ] =
        useState(false);

    const [
        isSearching,
        setIsSearching,
    ] =
        useState(false);

    const [
        isLocating,
        setIsLocating,
    ] =
        useState(false);

    // =================================================
    // RESULT
    // =================================================

    const [
        filteredProviders,
        setFilteredProviders,
    ] =
        useState<any[]>([]);

    const [
        filteredServices,
        setFilteredServices,
    ] =
        useState<any[]>([]);

    const [
        selectedItem,
        setSelectedItem,
    ] =
        useState<any>(
            null,
        );

    // =================================================
    // LOCATION
    // =================================================

    const [
        userLocation,
        setUserLocation,
    ] =
        useState<{
            latitude: number;
            longitude: number;
        } | null>(
            null,
        );

    const [
        errorMessage,
        setErrorMessage,
    ] =
        useState("");

    // =================================================
    // FILTER OPTIONS
    // =================================================

    const radiusOptions:
        SelectOption[] =
        [
            {
                value: "0.5",
                label: "500 m",
            },
            {
                value: "1",
                label: "1 km",
            },
            {
                value: "2",
                label: "2 km",
            },
            {
                value: "3",
                label: "3 km",
            },
            {
                value: "5",
                label: "5 km",
            },
            {
                value: "10",
                label: "10 km",
            },
        ];

    const priceOptions:
        SelectOption[] =
        [
            {
                value: "all",
                label:
                    "Mọi mức giá",
            },
            {
                value: "low",
                label:
                    "Dưới 150.000đ",
            },
            {
                value: "mid",
                label:
                    "150.000đ - 300.000đ",
            },
            {
                value: "high",
                label:
                    "Trên 300.000đ",
            },
        ];

    // =================================================
    // INIT
    // =================================================

    useEffect(() => {
        void loadCategories();

        void requestCurrentLocation(
            false,
        );
    }, []);

    // =================================================
    // LOAD CATEGORIES
    // =================================================

    const loadCategories =
        async () => {
            try {
                const data =
                    await getMapSearchCategories();

                const options =
                    data
                        .filter(
                            (
                                item,
                            ) =>
                                item.parentId ==
                                null,
                        )
                        .map(
                            (
                                item,
                            ) => ({
                                value:
                                    String(
                                        item.categoryId,
                                    ),

                                label:
                                    item.name,
                            }),
                        );

                setCategoryOptions(
                    [
                        {
                            value:
                                "",

                            label:
                                "Chọn loại dịch vụ",
                        },

                        ...options,
                    ],
                );

                const map:
                    Record<
                        number,
                        string
                    > =
                    {};

                data.forEach(
                    (
                        item,
                    ) => {
                        map[
                            item.categoryId
                        ] =
                            item.name;
                    },
                );

                setCategoryMap(
                    map,
                );
            } catch (
                error
            ) {
                console.error(
                    "LOAD MAP CATEGORIES ERROR:",
                    error,
                );
            }
        };

    // =================================================
    // GPS
    // =================================================

    const requestCurrentLocation =
        async (
            showError = true,
        ) => {
            try {
                setIsLocating(
                    true,
                );

                const permission =
                    await Location.requestForegroundPermissionsAsync();

                if (
                    permission.status !==
                    "granted"
                ) {
                    if (
                        showError
                    ) {
                        setErrorMessage(
                            "Vui lòng cho phép ứng dụng truy cập vị trí.",
                        );
                    }

                    return null;
                }

                const result =
                    await Location.getCurrentPositionAsync(
                        {
                            accuracy:
                                Location.Accuracy.High,
                        },
                    );

                const location =
                    {
                        latitude:
                            result.coords
                                .latitude,

                        longitude:
                            result.coords
                                .longitude,
                    };

                setUserLocation(
                    location,
                );

                setErrorMessage(
                    "",
                );

                return location;
            } catch (
                error
            ) {
                console.error(
                    "GET LOCATION ERROR:",
                    error,
                );

                if (
                    showError
                ) {
                    setErrorMessage(
                        "Không lấy được vị trí hiện tại.",
                    );
                }

                return null;
            } finally {
                setIsLocating(
                    false,
                );
            }
        };

    // =================================================
    // SEARCH
    // =================================================

    const handleSearch =
        async () => {
            try {
                if (
                    !accessToken
                ) {
                    setErrorMessage(
                        "Không tìm thấy phiên đăng nhập.",
                    );

                    return;
                }

                setIsSearching(
                    true,
                );

                setSelectedItem(
                    null,
                );

                setErrorMessage(
                    "",
                );

                let currentLocation =
                    userLocation;

                if (
                    !currentLocation
                ) {
                    currentLocation =
                        await requestCurrentLocation(
                            true,
                        );
                }

                if (
                    !currentLocation
                ) {
                    setHasSearched(
                        true,
                    );

                    return;
                }

                const {
                    minPrice,
                    maxPrice,
                } =
                    getPriceFilter(
                        priceRange,
                    );

                const payload =
                    {
                        longitude:
                            currentLocation.longitude,

                        latitude:
                            currentLocation.latitude,

                        serviceCategoryId:
                            !serviceType
                                ? null
                                : Number(
                                      serviceType,
                                  ),

                        radiusKm:
                            Number(
                                radius,
                            ),

                        minPrice,

                        maxPrice,
                    };

                console.log(
                    "MAP SEARCH PAYLOAD:",
                    payload,
                );

                const result =
                    await searchProvidersForMap(
                        accessToken,
                        payload,
                    );

                console.log(
                    "MAP PROVIDERS RESULT:",
                    result,
                );

                const rawServices =
                    result.flatMap(
                        (
                            provider: any,
                        ) =>
                            getProviderPackages(
                                provider,
                            ).map(
                                (
                                    pkg: any,
                                ) =>
                                    normalizeServicePackage(
                                        pkg,
                                        provider,
                                        categoryMap,
                                    ),
                            ),
                    );

                const groupedServices =
                    groupServicesByLowestPrice(
                        rawServices,
                    );

                const providers =
                    result
                        .filter(
                            (
                                item: any,
                            ) =>
                                item.longitude !=
                                    null &&
                                item.latitude !=
                                    null,
                        )
                        .map(
                            (
                                item: any,
                            ) => {
                                const rawProviderServices =
                                    getProviderPackages(
                                        item,
                                    ).map(
                                        (
                                            pkg: any,
                                        ) =>
                                            normalizeServicePackage(
                                                pkg,
                                                item,
                                                categoryMap,
                                            ),
                                    );

                                const providerServices =
                                    groupServicesByLowestPrice(
                                        rawProviderServices,
                                    );

                                return {
                                    id:
                                        item.providerId,

                                    providerId:
                                        item.providerId,

                                    userId:
                                        item.userId,

                                    name:
                                        item.shopName ||
                                        "Nhà cung cấp",

                                    shopName:
                                        item.shopName ||
                                        "Nhà cung cấp",

                                    latitude:
                                        Number(
                                            item.latitude,
                                        ),

                                    longitude:
                                        Number(
                                            item.longitude,
                                        ),

                                    distance:
                                        Number(
                                            item.distanceKm ??
                                                0,
                                        ),

                                    distanceKm:
                                        Number(
                                            item.distanceKm ??
                                                0,
                                        ),

                                    priceMin:
                                        Number(
                                            item.minPrice ??
                                                0,
                                        ),

                                    minPrice:
                                        Number(
                                            item.minPrice ??
                                                0,
                                        ),

                                    rating:
                                        Number(
                                            item.ratingAvg ??
                                                0,
                                        ),

                                    ratingAvg:
                                        Number(
                                            item.ratingAvg ??
                                                0,
                                        ),

                                    ratingCount:
                                        Number(
                                            item.ratingCount ??
                                                0,
                                        ),

                                    avatar:
                                        buildImageUrl(
                                            item.avatarUrl,
                                        ) ||
                                        DEFAULT_AVATAR,

                                    avatarUrl:
                                        buildImageUrl(
                                            item.avatarUrl,
                                        ) ||
                                        DEFAULT_AVATAR,

                                    isOpen:
                                        item.isOpen,

                                    address:
                                        item.address ||
                                        "Nhà cung cấp dịch vụ",

                                    services:
                                        providerServices,

                                    serviceCount:
                                        providerServices.length,

                                    type:
                                        "provider",

                                    verified:
                                        true,
                                };
                            },
                        );

                setFilteredProviders(
                    providers,
                );

                setFilteredServices(
                    groupedServices,
                );

                setHasSearched(
                    true,
                );

                if (
                    providers.length ===
                        0 &&
                    groupedServices.length ===
                        0
                ) {
                    setErrorMessage(
                        "Không tìm thấy nhà cung cấp hoặc dịch vụ phù hợp trong khu vực này.",
                    );
                }
            } catch (
                error
            ) {
                console.error(
                    "MAP SEARCH ERROR:",
                    error,
                );

                setFilteredProviders(
                    [],
                );

                setFilteredServices(
                    [],
                );

                setHasSearched(
                    true,
                );

                setErrorMessage(
                    "Không thể quét nhà cung cấp dịch vụ. Vui lòng thử lại.",
                );
            } finally {
                setIsSearching(
                    false,
                );
            }
        };

    // =================================================
    // SELECT PROVIDER
    // =================================================

    const handleSelectCard =
        (
            item: any,
        ) => {
            if (!item) {
                return;
            }

            setSelectedItem(
                item,
            );

            if (
                item.type ===
                "provider"
            ) {
                mapRef.current?.focusProvider(
                    item,
                );
            }
        };

    // =================================================
    // SERVICE
    // =================================================

    const handleServicePress =
        (
            service: any,
        ) => {
            if (
                !service?.serviceId
            ) {
                return;
            }

            navigation
                .getParent()
                ?.navigate(
                    "UserServiceDetail",
                    {
                        serviceId:
                            Number(
                                service.serviceId,
                            ),
                    },
                );
        };

    // =================================================
    // ACTIVE FILTER
    // =================================================

    const activeFilter =
        radius !==
            "3" ||
        priceRange !==
            "all";

    const priceLabel =
        priceRange ===
        "low"
            ? "Dưới 150k"
            : priceRange ===
                "mid"
              ? "150k - 300k"
              : priceRange ===
                  "high"
                ? "Trên 300k"
                : "Mọi mức giá";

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
                {/* ================================= */}
                {/* HEADER */}
                {/* ================================= */}

                <View className="bg-[#2F416D] px-4 pb-4 pt-3">
                    {/* ================================= */}
                    {/* OCEAN BRAND */}
                    {/* ================================= */}

                    <View className="flex-row items-center">
                        <View className="h-[34px] w-[34px] items-center justify-center">
                            <Image
                                source={
                                    OCEAN_LOGO
                                }
                                resizeMode="contain"
                                className="h-[32px] w-[32px]"
                            />
                        </View>

                        <Text
                            style={{
                                fontStyle:
                                    "italic",

                                letterSpacing:
                                    -0.5,
                            }}
                            className="ml-1.5 text-[20px] font-bold text-[#CBD9E6]"
                        >
                            Ocean
                        </Text>
                    </View>

                    {/* ================================= */}
                    {/* SEARCH + ACTION ROW */}
                    {/* ================================= */}

                    <View className="mt-2.5 flex-row items-center">
                        {/* ================================= */}
                        {/* COMBINED SEARCH BAR */}
                        {/* ================================= */}

                        <View className="h-[34px] w-[78%] flex-row items-center overflow-hidden rounded-[10px] bg-white">
                            {/* CATEGORY */}

                            <View className="flex-1">
                                <FilterSelect
                                    label="Chọn loại dịch vụ"
                                    value={
                                        serviceType
                                    }
                                    options={
                                        categoryOptions
                                    }
                                    onChange={
                                        setServiceType
                                    }
                                    fullWidth
                                    embedded
                                />
                            </View>

                            {/* DIVIDER */}

                            <View className="h-4 w-px bg-[#E2E8F0]" />

                            {/* FILTER */}

                            <Pressable
                                onPress={() =>
                                    setFilterVisible(
                                        true,
                                    )
                                }
                                hitSlop={
                                    4
                                }
                                className="relative h-[34px] w-[34px] items-center justify-center active:bg-[#F1F5F9]"
                            >
                                <SlidersHorizontal
                                    size={
                                        14
                                    }
                                    color="#587C8D"
                                    strokeWidth={
                                        2
                                    }
                                />

                                {activeFilter && (
                                    <View className="absolute right-[5px] top-[5px] h-[5px] w-[5px] rounded-full bg-[#F59E0B]" />
                                )}
                            </Pressable>

                            {/* DIVIDER */}

                            <View className="h-4 w-px bg-[#E2E8F0]" />

                            {/* SEARCH */}

                            <Pressable
                                onPress={() =>
                                    void handleSearch()
                                }
                                disabled={
                                    isSearching ||
                                    isLocating
                                }
                                hitSlop={
                                    4
                                }
                                className="h-[34px] w-[35px] items-center justify-center active:bg-[#F1F5F9] disabled:opacity-50"
                            >
                                {isSearching ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#2F416D"
                                    />
                                ) : (
                                    <Search
                                        size={
                                            14
                                        }
                                        color="#2F416D"
                                        strokeWidth={
                                            2
                                        }
                                    />
                                )}
                            </Pressable>
                        </View>

                        {/* ================================= */}
                        {/* FAVORITES */}
                        {/* ================================= */}

                        <Pressable
                            onPress={() =>
                                navigation
                                    .getParent()
                                    ?.navigate(
                                        "UserFavorites",
                                    )
                            }
                            hitSlop={
                                8
                            }
                            className="ml-3 items-center justify-center active:opacity-60"
                        >
                            <Heart
                                size={
                                    22
                                }
                                color="#FFFFFF"
                                strokeWidth={
                                    1.9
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
                            hitSlop={8}
                            className="relative ml-5 items-center justify-center active:opacity-60"
                        >
                            <Bell
                                size={24}
                                color="#FFFFFF"
                                strokeWidth={2}
                            />

                            <View className="absolute -right-1 -top-1 h-[6px] w-[6px] rounded-full border border-[#2F416D] bg-red-500" />
                        </Pressable>
                    </View>

                    {/* ================================= */}
                    {/* FILTER SUMMARY */}
                    {/* ================================= */}

                    <View className="mt-2 flex-row items-center">
                        <MapPin
                            size={
                                10
                            }
                            color="rgba(255,255,255,0.60)"
                        />

                        <Text
                            numberOfLines={
                                1
                            }
                            className="ml-1.5 flex-1 text-[9px] text-white/55"
                        >
                            Bán kính{" "}

                            <Text className="font-medium text-white/90">
                                {Number(
                                    radius,
                                ) <
                                1
                                    ? `${Number(
                                          radius,
                                      ) * 1000} m`
                                    : `${radius} km`}
                            </Text>

                            {"  •  "}

                            <Text className="font-medium text-white/90">
                                {
                                    priceLabel
                                }
                            </Text>
                        </Text>
                    </View>

                    {!!errorMessage && (
                        <View className="mt-3 rounded-xl bg-white/10 px-3 py-2">
                            <Text className="text-[10px] leading-4 text-red-100">
                                {
                                    errorMessage
                                }
                            </Text>
                        </View>
                    )}
                </View>

                {/* ================================= */}
                {/* MAP */}
                {/* ================================= */}

                <View className="flex-1">
                    {userLocation ? (
                        <UserRadarMap
                            ref={
                                mapRef
                            }
                            latitude={
                                userLocation.latitude
                            }
                            longitude={
                                userLocation.longitude
                            }
                            radiusKm={
                                Number(
                                    radius,
                                )
                            }
                            markers={
                                filteredProviders
                            }
                            selectedProvider={
                                selectedItem
                            }
                            onMarkerPress={
                                handleSelectCard
                            }
                        />
                    ) : (
                        <View className="flex-1 items-center justify-center bg-[#F5EFEB] px-5">
                            <View className="w-full rounded-[22px] border border-[#E2E8F0] bg-white p-5 shadow-sm">
                                <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#CBD9E6]/45">
                                    <MapPin
                                        size={
                                            22
                                        }
                                        color="#2F416D"
                                    />
                                </View>

                                <Text className="mt-4 text-[15px] font-semibold text-[#172033]">
                                    Bật vị trí của bạn
                                </Text>

                                <Text className="mt-1.5 text-[11px] leading-4 text-[#64748B]">
                                    Ocean cần vị trí để tìm những nhà cung cấp dịch vụ gần bạn nhất.
                                </Text>

                                <Pressable
                                    onPress={() =>
                                        void requestCurrentLocation(
                                            true,
                                        )
                                    }
                                    className="mt-4 flex-row items-center justify-center rounded-xl bg-[#2F416D] py-3"
                                >
                                    <LocateFixed
                                        size={
                                            16
                                        }
                                        color="#FFFFFF"
                                    />

                                    <Text className="ml-2 text-[11px] font-semibold text-white">
                                        Sử dụng vị trí hiện tại
                                    </Text>
                                </Pressable>
                            </View>
                        </View>
                    )}

                    {selectedItem &&
                        selectedItem.type ===
                            "provider" && (
                            <View className="absolute left-3 right-3 top-3 rounded-[20px] border border-[#E2E8F0] bg-white p-3.5 shadow-lg">
                                <View className="flex-row items-start">
                                    <View className="flex-1 pr-2">
                                        <Text
                                            numberOfLines={
                                                1
                                            }
                                            className="text-[13px] font-semibold text-[#172033]"
                                        >
                                            {selectedItem.name ||
                                                selectedItem.shopName}
                                        </Text>

                                        <View className="mt-1 flex-row items-center">
                                            <MapPin
                                                size={
                                                    11
                                                }
                                                color="#587C8D"
                                            />

                                            <Text
                                                numberOfLines={
                                                    1
                                                }
                                                className="ml-1 flex-1 text-[10px] text-[#64748B]"
                                            >
                                                {
                                                    selectedItem.address
                                                }
                                            </Text>
                                        </View>
                                    </View>

                                    <Pressable
                                        onPress={() =>
                                            setSelectedItem(
                                                null,
                                            )
                                        }
                                        hitSlop={
                                            6
                                        }
                                        className="h-7 w-7 items-center justify-center rounded-full bg-[#F1F5F9]"
                                    >
                                        <X
                                            size={
                                                14
                                            }
                                            color="#64748B"
                                        />
                                    </Pressable>
                                </View>

                                <View className="mt-3 flex-row items-center">
                                    <View className="rounded-lg bg-[#F1F5F9] px-2 py-1.5">
                                        <Text className="text-[9px] text-[#64748B]">
                                            Cách{" "}
                                            <Text className="font-semibold text-[#2F416D]">
                                                {Number(
                                                    selectedItem.distance ??
                                                        0,
                                                ).toFixed(
                                                    2,
                                                )}{" "}
                                                km
                                            </Text>
                                        </Text>
                                    </View>

                                    <View className="ml-2 rounded-lg bg-amber-50 px-2 py-1.5">
                                        <Text className="text-[9px] text-amber-600">
                                            ★{" "}
                                            {Number(
                                                selectedItem.rating ??
                                                    0,
                                            ).toFixed(
                                                1,
                                            )}
                                        </Text>
                                    </View>

                                    <View
                                        className={`ml-2 rounded-lg px-2 py-1.5 ${
                                            selectedItem.isOpen
                                                ? "bg-emerald-50"
                                                : "bg-slate-100"
                                        }`}
                                    >
                                        <Text
                                            className={`text-[9px] font-medium ${
                                                selectedItem.isOpen
                                                    ? "text-emerald-600"
                                                    : "text-slate-500"
                                            }`}
                                        >
                                            {selectedItem.isOpen
                                                ? "Đang mở"
                                                : "Đã đóng"}
                                        </Text>
                                    </View>
                                </View>

                                <View className="mt-3 flex-row items-center border-t border-slate-100 pt-3">
                                    <View className="flex-1">
                                        <Text className="text-[9px] text-[#94A3B8]">
                                            Giá dịch vụ từ
                                        </Text>

                                        <Text className="mt-0.5 text-[14px] font-semibold text-[#DC2626]">
                                            {Number(
                                                selectedItem.priceMin ??
                                                    0,
                                            ).toLocaleString(
                                                "vi-VN",
                                            )}
                                            đ
                                        </Text>
                                    </View>

                                    <Pressable
                                        onPress={() => {
                                            if (
                                                !selectedItem?.providerId
                                            ) {
                                                return;
                                            }

                                            navigation
                                                .getParent()
                                                ?.navigate(
                                                    "UserProviderStore",
                                                    {
                                                        profileId:
                                                            Number(
                                                                selectedItem.providerId,
                                                            ),
                                                    },
                                                );
                                        }}
                                        className="rounded-xl bg-[#2F416D] px-4 py-2.5 active:opacity-80"
                                    >
                                        <Text className="text-[10px] font-semibold text-white">
                                            Xem cửa hàng
                                        </Text>
                                    </Pressable>
                                </View>
                            </View>
                        )}

                    <UserServiceSheet
                        hasSearched={
                            hasSearched
                        }
                        isSearching={
                            isSearching
                        }
                        providers={
                            filteredProviders
                        }
                        services={
                            filteredServices
                        }
                        selectedItem={
                            selectedItem
                        }
                        radiusKm={
                            radius
                        }
                        priceRange={
                            priceRange
                        }
                        onSelectCard={
                            handleSelectCard
                        }
                        onServicePress={
                            handleServicePress
                        }
                    />
                </View>

                <MapFilterModal
                    visible={
                        filterVisible
                    }
                    onClose={() =>
                        setFilterVisible(
                            false,
                        )
                    }
                    radius={
                        radius
                    }
                    priceRange={
                        priceRange
                    }
                    radiusOptions={
                        radiusOptions
                    }
                    priceOptions={
                        priceOptions
                    }
                    onRadiusChange={
                        setRadius
                    }
                    onPriceChange={
                        setPriceRange
                    }
                />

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
// CATEGORY SELECT
// =====================================================

function FilterSelect({
    label,
    value,
    options,
    onChange,
    width = 120,
    fullWidth = false,
    embedded = false,
}: {
    label: string;

    value: string;

    options:
        SelectOption[];

    onChange: (
        value: string,
    ) => void;

    width?: number;

    fullWidth?: boolean;

    embedded?: boolean;
}) {
    const [
        visible,
        setVisible,
    ] =
        useState(false);

    const selected =
        options.find(
            (
                item,
            ) =>
                item.value ===
                value,
        );

    return (
        <>
            <Pressable
                onPress={() =>
                    setVisible(
                        true,
                    )
                }
                style={
                    fullWidth
                        ? {
                              width:
                                  "100%",
                          }
                        : {
                              width,
                          }
                }
                className={
                    embedded
                        ? "h-[33px] flex-row items-center px-2.5 active:bg-[#F8FAFC]"
                        : "h-[34px] flex-row items-center rounded-[10px] bg-white px-2.5 active:opacity-90"
                }
            >
                <Search
                    size={13}
                    color="#587C8D"
                    strokeWidth={2}
                />

                <Text
                    numberOfLines={1}
                    className="ml-2 flex-1 text-[11px] font-medium text-[#172033]"
                >
                    {selected?.label || label}
                </Text>

                <ChevronDown
                    size={12}
                    color="#94A3B8"
                />
            </Pressable>

            <Modal
                visible={visible}
                transparent
                animationType="slide"
                onRequestClose={() =>
                    setVisible(false,)
                }
            >
                <Pressable
                    onPress={() =>
                        setVisible(
                            false,
                        )
                    }
                    className="flex-1 justify-end bg-black/35"
                >
                    <Pressable
                        onPress={(
                            event,
                        ) =>
                            event.stopPropagation()
                        }
                        className="max-h-[70%] rounded-t-[28px] bg-white pb-6"
                    >
                        <View className="items-center pb-2 pt-2">
                            <View className="h-1 w-10 rounded-full bg-slate-300" />
                        </View>

                        <View className="flex-row items-center border-b border-slate-100 px-4 pb-3 pt-1">
                            <View className="flex-1">
                                <Text className="text-[15px] font-semibold text-[#172033]">
                                    Chọn loại dịch vụ
                                </Text>

                                <Text className="mt-0.5 text-[10px] text-[#94A3B8]">
                                    Chọn nhóm dịch vụ bạn đang cần
                                </Text>
                            </View>

                            <Pressable
                                onPress={() =>
                                    setVisible(
                                        false,
                                    )
                                }
                                className="h-8 w-8 items-center justify-center rounded-lg bg-slate-100"
                            >
                                <X
                                    size={
                                        17
                                    }
                                    color="#64748B"
                                />
                            </Pressable>
                        </View>

                        <ScrollView
                            showsVerticalScrollIndicator={
                                false
                            }
                        >
                            {options.map(
                                (
                                    item,
                                ) => {
                                    const active =
                                        item.value ===
                                        value;

                                    return (
                                        <Pressable
                                            key={
                                                item.value ||
                                                "all"
                                            }
                                            onPress={() => {
                                                onChange(
                                                    item.value,
                                                );

                                                setVisible(
                                                    false,
                                                );
                                            }}
                                            className={`border-b border-slate-100 px-4 py-4 ${
                                                active
                                                    ? "bg-[#CBD9E6]/25"
                                                    : "bg-white"
                                            }`}
                                        >
                                            <View className="flex-row items-center">
                                                <Text
                                                    className={`flex-1 text-[12px] ${
                                                        active
                                                            ? "font-semibold text-[#2F416D]"
                                                            : "font-normal text-[#475569]"
                                                    }`}
                                                >
                                                    {
                                                        item.label
                                                    }
                                                </Text>

                                                {active && (
                                                    <View className="h-5 w-5 items-center justify-center rounded-full bg-[#2F416D]">
                                                        <Check
                                                            size={
                                                                12
                                                            }
                                                            color="#FFFFFF"
                                                        />
                                                    </View>
                                                )}
                                            </View>
                                        </Pressable>
                                    );
                                },
                            )}
                        </ScrollView>
                    </Pressable>
                </Pressable>
            </Modal>
        </>
    );
}

// =====================================================
// MAP FILTER MODAL
// =====================================================

function MapFilterModal({
    visible,
    onClose,
    radius,
    priceRange,
    radiusOptions,
    priceOptions,
    onRadiusChange,
    onPriceChange,
}: {
    visible: boolean;
    onClose: () => void;
    radius: string;
    priceRange: string;
    radiusOptions: SelectOption[];
    priceOptions: SelectOption[];
    onRadiusChange: (
        value: string,
    ) => void;
    onPriceChange: (
        value: string,
    ) => void;
}) {
    const [
        tempRadius,
        setTempRadius,
    ] =
        useState(
            radius,
        );

    const [
        tempPrice,
        setTempPrice,
    ] =
        useState(
            priceRange,
        );

    useEffect(() => {
        if (
            visible
        ) {
            setTempRadius(
                radius,
            );

            setTempPrice(
                priceRange,
            );
        }
    }, [
        visible,
        radius,
        priceRange,
    ]);

    const handleReset =
        () => {
            setTempRadius(
                "3",
            );

            setTempPrice(
                "all",
            );
        };

    const handleApply =
        () => {
            onRadiusChange(
                tempRadius,
            );

            onPriceChange(
                tempPrice,
            );

            onClose();
        };

    return (
        <Modal
            visible={
                visible
            }
            transparent
            animationType="slide"
            onRequestClose={
                onClose
            }
        >
            <Pressable
                onPress={
                    onClose
                }
                className="flex-1 justify-end bg-black/35"
            >
                <Pressable
                    onPress={(
                        event,
                    ) =>
                        event.stopPropagation()
                    }
                    className="max-h-[85%] rounded-t-[28px] bg-white pb-6"
                >
                    <View className="items-center pb-2 pt-2">
                        <View className="h-1 w-10 rounded-full bg-slate-300" />
                    </View>

                    <View className="flex-row items-center border-b border-slate-100 px-4 pb-3 pt-1">
                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#CBD9E6]/40">
                            <SlidersHorizontal
                                size={
                                    17
                                }
                                color="#2F416D"
                            />
                        </View>

                        <View className="ml-3 flex-1">
                            <Text className="text-[15px] font-semibold text-[#172033]">
                                Bộ lọc tìm kiếm
                            </Text>

                            <Text className="mt-0.5 text-[10px] text-[#94A3B8]">
                                Điều chỉnh phạm vi và mức giá
                            </Text>
                        </View>

                        <Pressable
                            onPress={
                                onClose
                            }
                            hitSlop={
                                6
                            }
                            className="h-8 w-8 items-center justify-center rounded-lg bg-slate-100"
                        >
                            <X
                                size={
                                    17
                                }
                                color="#64748B"
                            />
                        </Pressable>
                    </View>

                    <ScrollView
                        showsVerticalScrollIndicator={
                            false
                        }
                        contentContainerStyle={{
                            padding:
                                16,
                        }}
                    >
                        <View>
                            <Text className="text-[13px] font-semibold text-[#172033]">
                                Bán kính tìm kiếm
                            </Text>

                            <Text className="mt-1 text-[10px] text-[#94A3B8]">
                                Khoảng cách tối đa từ vị trí của bạn
                            </Text>

                            <View className="mt-3 flex-row flex-wrap">
                                {radiusOptions.map(
                                    (
                                        option,
                                    ) => {
                                        const active =
                                            tempRadius ===
                                            option.value;

                                        return (
                                            <Pressable
                                                key={
                                                    option.value
                                                }
                                                onPress={() =>
                                                    setTempRadius(
                                                        option.value,
                                                    )
                                                }
                                                className={`mb-2 mr-2 flex-row items-center rounded-xl border px-3.5 py-2.5 ${
                                                    active
                                                        ? "border-[#2F416D] bg-[#2F416D]"
                                                        : "border-[#E2E8F0] bg-[#F8FAFC]"
                                                }`}
                                            >
                                                {active && (
                                                    <Check
                                                        size={
                                                            12
                                                        }
                                                        color="#FFFFFF"
                                                    />
                                                )}

                                                <Text
                                                    className={`text-[11px] font-medium ${
                                                        active
                                                            ? "ml-1.5 text-white"
                                                            : "text-[#475569]"
                                                    }`}
                                                >
                                                    {
                                                        option.label
                                                    }
                                                </Text>
                                            </Pressable>
                                        );
                                    },
                                )}
                            </View>
                        </View>

                        <View className="my-4 h-px bg-slate-100" />

                        <View>
                            <Text className="text-[13px] font-semibold text-[#172033]">
                                Mức giá
                            </Text>

                            <Text className="mt-1 text-[10px] text-[#94A3B8]">
                                Chọn khoảng giá phù hợp với nhu cầu
                            </Text>

                            <View className="mt-3">
                                {priceOptions.map(
                                    (
                                        option,
                                    ) => {
                                        const active =
                                            tempPrice ===
                                            option.value;

                                        return (
                                            <Pressable
                                                key={
                                                    option.value
                                                }
                                                onPress={() =>
                                                    setTempPrice(
                                                        option.value,
                                                    )
                                                }
                                                className={`mb-2 flex-row items-center rounded-xl border px-3.5 py-3 ${
                                                    active
                                                        ? "border-[#2F416D] bg-[#CBD9E6]/25"
                                                        : "border-[#E2E8F0] bg-white"
                                                }`}
                                            >
                                                <View
                                                    className={`h-5 w-5 items-center justify-center rounded-full border ${
                                                        active
                                                            ? "border-[#2F416D] bg-[#2F416D]"
                                                            : "border-[#CBD5E1]"
                                                    }`}
                                                >
                                                    {active && (
                                                        <View className="h-1.5 w-1.5 rounded-full bg-white" />
                                                    )}
                                                </View>

                                                <Text
                                                    className={`ml-3 flex-1 text-[11px] ${
                                                        active
                                                            ? "font-semibold text-[#2F416D]"
                                                            : "font-normal text-[#475569]"
                                                    }`}
                                                >
                                                    {
                                                        option.label
                                                    }
                                                </Text>
                                            </Pressable>
                                        );
                                    },
                                )}
                            </View>
                        </View>
                    </ScrollView>

                    <View className="flex-row border-t border-slate-100 px-4 pt-3">
                        <Pressable
                            onPress={
                                handleReset
                            }
                            className="mr-2 h-11 flex-1 items-center justify-center rounded-xl border border-[#CBD9E6] bg-white active:bg-slate-50"
                        >
                            <Text className="text-[11px] font-semibold text-[#587C8D]">
                                Đặt lại
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={
                                handleApply
                            }
                            className="h-11 flex-[1.7] flex-row items-center justify-center rounded-xl bg-[#2F416D] active:opacity-80"
                        >
                            <Check
                                size={
                                    15
                                }
                                color="#FFFFFF"
                            />

                            <Text className="ml-2 text-[11px] font-semibold text-white">
                                Áp dụng bộ lọc
                            </Text>
                        </Pressable>
                    </View>
                </Pressable>
            </Pressable>
        </Modal>
    );
}