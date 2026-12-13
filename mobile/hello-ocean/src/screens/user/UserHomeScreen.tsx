import {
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
    Keyboard,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    TouchableWithoutFeedback,
    View,
} from "react-native";

import * as Location from "expo-location";

import {
    getMapSearchCategories,
    searchMapCategories,
    getRecentMapServiceHistory,
    saveMapServiceHistory,
    deleteMapServiceHistory,
    clearMapServiceHistory,
    getRecentMapAddressHistory,
    saveMapAddressHistory,
    deleteMapAddressHistory,
    clearMapAddressHistory,
} from "../../api/SearchApi";
import {
    startPagedMapSearch,
    getPagedMapResults,
    getPagedMapProvider,
    type MapResultType,
    type MapPageInfo,
} from "../../api/MapPagedApi";

import {
    autocompleteAddress,
    forwardGeocode,
    getPlaceDetail,
    reverseGeocode,
    type AddressSuggestion,
    type GeocodingLocation,
} from "../../api/GeocodingApi";

import {
    useAuth,
} from "../../hooks/useAuth";

import UserLayout from "../../layouts/UserLayout";

import { useUserNotificationContext } from "../../contexts/UserNotificationContext";
import NotificationBellButton from "../../components/user/header/NotificationBellButton";
import { API_BASE_URL } from "../../api/apiClient";

import UserRadarMap, {
    type UserRadarMapRef,
} from "../../components/user/map/UserRadarMap";

import UserServiceSheet from "../../components/user/map/UserServiceSheet";

// =====================================================
// DEFAULTS
// =====================================================

const API_URL = API_BASE_URL.replace(/\/+$/, "");

const DEFAULT_AVATAR =
    process.env.EXPO_PUBLIC_DEFAULT_AVATAR_URL?.trim() || "";

const DEFAULT_SERVICE_IMAGE =
    process.env.EXPO_PUBLIC_DEFAULT_SERVICE_IMAGE_URL?.trim() || "";

const OCEAN_LOGO =
    require("../../assets/images/logo.png");

// =====================================================
// TYPES
// =====================================================

type SelectOption = {
    value: string;
    label: string;
};

type SearchLocation =
    GeocodingLocation;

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

    return `${API_URL}/${url.replace(/^\/+/, "")}`;
};

// =====================================================
// PRICE FILTER
// =====================================================

const getPriceFilter = (priceRange: string) => {
    switch (priceRange) {
        case "under_200k": return { minPrice: null, maxPrice: 199999 };
        case "200k_500k": return { minPrice: 200000, maxPrice: 499999 };
        case "500k_1m": return { minPrice: 500000, maxPrice: 999999 };
        case "from_1m": return { minPrice: 1000000, maxPrice: null };
        default: return { minPrice: null, maxPrice: null };
    }
};
const validRouteDistance = (value: unknown): number | null => value != null && value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null;
const formatRouteDistance = (value: unknown) => {
    const distance = validRouteDistance(value);
    return distance === null ? "Chưa xác định khoảng cách đường đi" : `Cách ${distance.toFixed(2)} km đường đi`;
};

// Chuẩn hóa thông tin hiển thị, không suy diễn dữ liệu thiếu.
const normalizeOpen = (value: unknown): boolean | undefined => {
    if (value === true || value === "true") return true;
    if (value === false || value === "false") return false;
    return undefined;
};

const providerTypeLabel = (value: unknown): string => {
    switch (String(value ?? "").toUpperCase()) {
        case "INDIVIDUAL":
            return "Nhà cung cấp cá nhân";
        case "ORGANIZATION":
            return "Nhà cung cấp tập thể";
        default:
            return "Nhà cung cấp";
    }
};

const formatMinimumPrice = (value: unknown): string => {
    const price = Number(value);
    return Number.isFinite(price) && price > 0
        ? `${price.toLocaleString("vi-VN")}đ`
        : "Liên hệ";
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

        const routeDistanceKm = validRouteDistance(provider.routeDistanceKm);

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

                isOpen: normalizeOpen(provider.isOpen),
            },

            location: routeDistanceKm === null
                ? "Chưa xác định khoảng cách đường đi"
                : `Cách vị trí tìm kiếm ${routeDistanceKm.toFixed(2)} km đường đi`,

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
                priceValue > 0 && Number.isFinite(priceValue)
                    ? `${priceValue.toLocaleString(
                        "vi-VN",
                    )}đ`
                    : "Liên hệ",

            basePrice:
                priceValue,

            distance: routeDistanceKm,
            routeDistanceKm,
            distanceKm: provider.distanceKm ?? null,
            bookingCount:
                pkg.bookingCount != null &&
                Number.isFinite(Number(pkg.bookingCount)) &&
                Number(pkg.bookingCount) >= 0
                    ? Number(pkg.bookingCount)
                    : null,

            durationMinutes: pkg.durationMinutes ?? null,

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
                                currentPrice > 0 && Number.isFinite(currentPrice)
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

function normalizeMapRows(result: any[], categoryMap: Record<number, string>) {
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

                        distance: validRouteDistance(item.routeDistanceKm),
                        routeDistanceKm: validRouteDistance(item.routeDistanceKm),
                        distanceKm: item.distanceKm ?? null,
                        providerType: item.providerType ?? null,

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
                            normalizeOpen(item.isOpen),

                        address:
                            item.address ||
                            "Nhà cung cấp dịch vụ",

                        services:
                            providerServices,

                        serviceCount:
                            item.serviceCount != null &&
                            item.serviceCount !== "" &&
                            Number.isInteger(Number(item.serviceCount)) &&
                            Number(item.serviceCount) >= 0
                                ? Number(item.serviceCount)
                                : providerServices.length,

                        type:
                            "provider",

                        verified:
                            true,
                    };
                },
            );

    return { providers, services: groupedServices };
}

type MapSearchSession = {
    markers: any[];
    pageInfo: MapPageInfo | null;
    token: string;
    serviceType: string;
    serviceKeyword: string;
    radius: string;
    priceRange: string;
    filteredProviders: any[];
    filteredServices: any[];
    userLocation: { latitude: number; longitude: number } | null;
    currentAddress: string;
    confirmedSearchLocation: SearchLocation | null;
};

let mapSearchSession: MapSearchSession | null = null;

export default function UserHomeScreen({
    navigation,
}: any) {
    const {
        accessToken,
    } = useAuth();

    const savedSearch = useRef(
        accessToken && mapSearchSession?.token === accessToken
            ? mapSearchSession
            : null,
    ).current;
    const [mapHeight, setMapHeight] = useState(0);

    const mapRef =
        useRef<UserRadarMapRef>(
            null,
        );

    const addressAbortRef =
        useRef<AbortController | null>(
            null,
        );

    const mapReverseAbortRef =
        useRef<AbortController | null>(
            null,
        );

    const addressSuggestionQueryRef =
        useRef("");

    const categorySearchRequestRef = useRef(0);
    const searchRevision = useRef(0);
    const searchAbort = useRef<AbortController | null>(null);
    const pageRequests = useRef<Partial<Record<MapResultType | "marker", AbortController>>>({});
    const [mapMarkers, setMapMarkers] = useState<any[]>(savedSearch?.markers ?? []);
    const [pageInfo, setPageInfo] = useState<MapPageInfo | null>(savedSearch?.pageInfo ?? null);
    const [loadingMore, setLoadingMore] = useState({ providers: false, services: false });
    const [pageErrors, setPageErrors] = useState({ providers: "", services: "" });
    const [pagingExpired, setPagingExpired] = useState(false);
    const abortMapRequests = () => {
        searchAbort.current?.abort();
        searchAbort.current = null;
        Object.values(pageRequests.current).forEach(controller => controller?.abort());
        pageRequests.current = {};
    };
    const resetPaging = () => {
        abortMapRequests();
        setMapMarkers([]);
        setPageInfo(null);
        setLoadingMore({ providers: false, services: false });
        setPageErrors({ providers: "", services: "" });
        setPagingExpired(false);
    };
    const categoryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [serviceHistory, setServiceHistory] = useState<any[]>([]);
    const [addressHistory, setAddressHistory] = useState<any[]>([]);
    const [serviceHistoryLoading, setServiceHistoryLoading] = useState(false);
    const [addressHistoryLoading, setAddressHistoryLoading] = useState(false);
    const historyRequests = useRef({services: 0, addresses: 0});
    const tokenRef = useRef(accessToken);
    tokenRef.current = accessToken;
    useEffect(() => {
        historyRequests.current.services++;
        historyRequests.current.addresses++;
        setServiceHistory([]); setAddressHistory([]);
        setServiceHistoryLoading(false); setAddressHistoryLoading(false);
    }, [accessToken]);
    useEffect(() => {
        return () => {
            if (categoryTimer.current) clearTimeout(categoryTimer.current);
            categorySearchRequestRef.current++;
            searchRevision.current++;
            abortMapRequests();
            historyRequests.current.services++;
            historyRequests.current.addresses++;
        };
    }, []);
    const loadHistory = async (kind: "services" | "addresses") => {
        const token = accessToken;
        const id = ++historyRequests.current[kind];
        const setLoading = kind === "services" ? setServiceHistoryLoading : setAddressHistoryLoading;
        const setItems = kind === "services" ? setServiceHistory : setAddressHistory;
        if (!token) { setItems([]); setLoading(false); return; }
        setLoading(true);
        try {
            const items = await (kind === "services" ? getRecentMapServiceHistory(token) : getRecentMapAddressHistory(token));
            if (tokenRef.current === token && id === historyRequests.current[kind]) setItems(items);
        } catch (error) { console.warn("MAP HISTORY", error); }
        finally { if (tokenRef.current === token && id === historyRequests.current[kind]) setLoading(false); }
    };
    const changeHistory = async (kind: "services" | "addresses", id?: number | string) => {
        if (!accessToken) return;
        try {
            if (kind === "services") {
                if (id == null) await clearMapServiceHistory(accessToken);
                else await deleteMapServiceHistory(id, accessToken);
            } else {
                if (id == null) await clearMapAddressHistory(accessToken);
                else await deleteMapAddressHistory(id, accessToken);
            }
            if (tokenRef.current === accessToken) await loadHistory(kind);
        } catch (error) {
            console.warn("MAP HISTORY DELETE", error);
            if (tokenRef.current === accessToken) {
                const message = "Không thể xóa lịch sử. Vui lòng thử lại.";
                if (kind === "addresses") setAddressError(message);
                else setErrorMessage(message);
            }
        }
    };

    // =================================================
    // NOTIFICATION
    // =================================================

    const { open: openNotifications } = useUserNotificationContext();

    const handleOpenNotifications = () => {
        Keyboard.dismiss();
        setShowCategorySuggestions(false);
        openNotifications(navigation.getParent() ?? navigation);
    };

    // =================================================
    // FILTER
    // =================================================

    const [serviceType, setServiceType] = useState(savedSearch?.serviceType ?? "");

    const [serviceKeyword, setServiceKeyword] = useState(savedSearch?.serviceKeyword ?? "");

    const [
        categorySuggestions,
        setCategorySuggestions,
    ] =
        useState<any[]>([]);

    const [
        showCategorySuggestions,
        setShowCategorySuggestions,
    ] =
        useState(false);

    const [
        isLoadingCategorySuggestions,
        setIsLoadingCategorySuggestions,
    ] =
        useState(false);

    const [radius, setRadius] = useState(savedSearch?.radius ?? "3");

    const [priceRange, setPriceRange] = useState(savedSearch?.priceRange ?? "all");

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
    // ADDRESS ACTIONS
    // =================================================

    const setDraftLocation =
        (
            location:
                Partial<SearchLocation>,
            fallbackAddress = "",
            shouldFocusMap = true,
        ) => {
            const normalized =
                normalizeSearchLocation(
                    location,
                    fallbackAddress,
                );

            if (!normalized) {
                setAddressError(
                    "Vị trí được chọn không có tọa độ hợp lệ.",
                );

                return;
            }

            setDraftSearchLocation(
                normalized,
            );

            setIsAddressDirty(false);
            setAddressError("");
            resetSearchResultsForLocationChange();

            if (shouldFocusMap) {
                mapRef.current?.focusLocation({
                    latitude:
                        normalized.latitude,

                    longitude:
                        normalized.longitude,
                });
            }
        };

    const handleUseCurrentAddress =
        async () => {
            try {
                setIsResolvingAddress(
                    true,
                );

                setAddressError("");

                let location =
                    userLocation;

                if (!location) {
                    location =
                        await requestCurrentLocation(
                            true,
                        );
                }

                if (!location) {
                    return;
                }

                let formattedAddress =
                    currentAddress;

                if (
                    !formattedAddress
                ) {
                    const geocoded =
                        await loadAddressForCoordinate(
                            location.latitude,
                            location.longitude,
                        );

                    formattedAddress =
                        getLocationDisplayText(
                            geocoded,
                        ) ||
                        "Vị trí hiện tại";

                    setCurrentAddress(
                        formattedAddress,
                    );
                }

                setDraftLocation(
                    {
                        latitude:
                            location.latitude,

                        longitude:
                            location.longitude,

                        formattedAddress,
                    },
                    "Vị trí hiện tại",
                );

                closeAddressSearch();
            } finally {
                setIsResolvingAddress(
                    false,
                );
            }
        };

    const handleSelectAddressSuggestion =
        async (
            suggestion:
                AddressSuggestion,
        ) => {
            if (
                !suggestion.placeId
            ) {
                return;
            }

            try {
                setIsResolvingAddress(
                    true,
                );

                setAddressError("");

                addressAbortRef.current
                    ?.abort();

                const location =
                    await getPlaceDetail(
                        suggestion.placeId,
                        accessToken,
                    );
                location.placeId = location.placeId || suggestion.placeId;

                setDraftLocation(
                    location,
                    suggestion.description ||
                    "",
                );

                closeAddressSearch();
            } catch (
                error
            ) {
                console.error(
                    "PLACE DETAIL ERROR:",
                    error,
                );

                setAddressError(
                    "Không lấy được chi tiết địa chỉ.",
                );
            } finally {
                setIsResolvingAddress(
                    false,
                );
            }
        };

    const handleFindTypedAddress =
        async () => {
            const keyword =
                addressQuery.trim();

            if (!keyword) {
                setAddressError(
                    "Vui lòng nhập địa chỉ cần tìm.",
                );

                return;
            }

            try {
                setIsResolvingAddress(
                    true,
                );

                setAddressError("");

                const suggestionsMatchCurrentQuery =
                    addressSuggestions.length > 0 &&
                    addressSuggestionQueryRef.current ===
                        keyword;

                if (
                    suggestionsMatchCurrentQuery
                ) {
                    await handleSelectAddressSuggestion(
                        addressSuggestions[0],
                    );

                    return;
                }

                const location =
                    await forwardGeocode(
                        keyword,
                        accessToken,
                    );

                setDraftLocation(
                    location,
                    keyword,
                );

                closeAddressSearch();
            } catch (
                error
            ) {
                console.error(
                    "FORWARD GEOCODING ERROR:",
                    error,
                );

                setAddressError(
                    "Không tìm thấy địa chỉ phù hợp.",
                );
            } finally {
                setIsResolvingAddress(
                    false,
                );
            }
        };

    const handleQuickCurrentLocation =
        async () => {
            mapReverseAbortRef.current?.abort();
            mapReverseAbortRef.current = null;
            setIsResolvingAddress(false);
            const location =
                userLocation ||
                await requestCurrentLocation(
                    true,
                );

            if (!location) {
                return;
            }

            setDraftSearchLocation(
                null,
            );

            setConfirmedSearchLocation(
                null,
            );

            setIsAddressDirty(false);
            resetSearchResultsForLocationChange();
            mapRef.current?.recenter();
        };

    const handleConfirmSearchLocation =
        () => {
            if (isResolvingAddress) return;
            if (
                !draftSearchLocation
            ) {
                return;
            }

            setConfirmedSearchLocation(
                draftSearchLocation,
            );

            setDraftSearchLocation(
                null,
            );

            setIsAddressDirty(false);
            setErrorMessage("");
            if (accessToken) void saveMapAddressHistory({
                formattedAddress: getLocationDisplayText(draftSearchLocation),
                placeId: draftSearchLocation.placeId || null,
                latitude: draftSearchLocation.latitude,
                longitude: draftSearchLocation.longitude,
            }, accessToken).catch(error => console.warn("MAP ADDRESS HISTORY", error));
        };

    const handleCancelDraftSearchLocation =
        () => {
            mapReverseAbortRef.current?.abort();
            mapReverseAbortRef.current = null;
            setIsResolvingAddress(false);
            setDraftSearchLocation(
                null,
            );

            setIsAddressDirty(false);
            setAddressError("");

            if (
                confirmedSearchLocation
            ) {
                mapRef.current?.focusLocation({
                    latitude:
                        confirmedSearchLocation.latitude,

                    longitude:
                        confirmedSearchLocation.longitude,
                });
            } else {
                mapRef.current?.recenter();
            }
        };

    const handleMapLocationPicked =
        async (
            location: {
                latitude: number;
                longitude: number;
            },
        ) => {
            const latitude =
                Number(
                    location.latitude,
                );

            const longitude =
                Number(
                    location.longitude,
                );

            if (
                !Number.isFinite(
                    latitude,
                ) ||
                !Number.isFinite(
                    longitude,
                )
            ) {
                return;
            }

            setShowCategorySuggestions(false);
            const coordinateText =
                `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

            setDraftLocation(
                {
                    latitude,
                    longitude,
                    formattedAddress:
                        coordinateText,
                },
                coordinateText,
                false,
            );

            mapReverseAbortRef.current
                ?.abort();

            const controller =
                new AbortController();

            mapReverseAbortRef.current =
                controller;

            try {
                setIsResolvingAddress(
                    true,
                );

                const geocoded =
                    await reverseGeocode({
                        latitude,
                        longitude,
                        accessToken,
                        signal:
                            controller.signal,
                    });

                if (
                    mapReverseAbortRef.current !==
                    controller
                ) {
                    return;
                }

                setDraftLocation(
                    { ...geocoded, latitude, longitude },
                    coordinateText,
                    false,
                );
            } catch (
                error: any
            ) {
                if (
                    error?.name ===
                        "AbortError" ||
                    error?.name ===
                        "CanceledError"
                ) {
                    return;
                }

                console.error(
                    "REVERSE MAP LOCATION ERROR:",
                    error,
                );

                if (mapReverseAbortRef.current === controller) {
                    setAddressError("Không lấy được tên đường tại vị trí này. Bạn vẫn có thể xác nhận vị trí đã chọn.");
                }
            } finally {
                if (
                    mapReverseAbortRef.current ===
                    controller
                ) {
                    setIsResolvingAddress(
                        false,
                    );
                }
            }
        };

    // =================================================
    // SEARCH
    // =================================================

    const [hasSearched, setHasSearched] = useState(!!savedSearch);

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

    const [filteredProviders, setFilteredProviders] = useState<any[]>(savedSearch?.filteredProviders ?? []);

    const [filteredServices, setFilteredServices] = useState<any[]>(savedSearch?.filteredServices ?? []);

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

    const [userLocation, setUserLocation] = useState<{
        latitude: number;
        longitude: number;
    } | null>(savedSearch?.userLocation ?? null);

    const [
        errorMessage,
        setErrorMessage,
    ] =
        useState("");

    // =================================================
    // ADDRESS / SEARCH LOCATION
    // =================================================

    const [currentAddress, setCurrentAddress] = useState(savedSearch?.currentAddress ?? "");

    const [
        addressVisible,
        setAddressVisible,
    ] =
        useState(false);

    const [
        addressQuery,
        setAddressQuery,
    ] =
        useState("");

    const [
        addressSuggestions,
        setAddressSuggestions,
    ] =
        useState<
            AddressSuggestion[]
        >([]);

    const [
        isAddressLoading,
        setIsAddressLoading,
    ] =
        useState(false);

    const [
        isResolvingAddress,
        setIsResolvingAddress,
    ] =
        useState(false);

    const [
        addressError,
        setAddressError,
    ] =
        useState("");

    const [
        isAddressDirty,
        setIsAddressDirty,
    ] =
        useState(false);

    const [
        draftSearchLocation,
        setDraftSearchLocation,
    ] =
        useState<
            SearchLocation |
            null
        >(null);

    const [confirmedSearchLocation, setConfirmedSearchLocation] =
        useState<SearchLocation | null>(savedSearch?.confirmedSearchLocation ?? null);

    const previousToken = useRef(accessToken);
    useEffect(() => {
        if (previousToken.current === accessToken) return;
        previousToken.current = accessToken;
        if (mapSearchSession?.token !== accessToken) mapSearchSession = null;
        searchRevision.current++;
        resetPaging();
        setHasSearched(false);
        setIsSearching(false);
        setFilteredProviders([]);
        setFilteredServices([]);
        setSelectedItem(null);
        setServiceType("");
        setServiceKeyword("");
        setDraftSearchLocation(null);
        setConfirmedSearchLocation(null);
    }, [accessToken]);

    // =================================================
    // FILTER OPTIONS
    // =================================================

    const radiusOptions: SelectOption[] = Array.from({length: 20}, (_, i) => {
        const value = (i + 1) / 2;
        return { value: String(value), label: value < 1 ? "500 m" : `${value} km` };
    });
    const priceOptions: SelectOption[] = [
        { value: "all", label: "Mọi mức giá" },
        { value: "under_200k", label: "Dưới 200.000đ" },
        { value: "200k_500k", label: "200.000đ – 500.000đ" },
        { value: "500k_1m", label: "500.000đ – 1 triệu" },
        { value: "from_1m", label: "Từ 1 triệu" },
    ];

    // =================================================
    // ADDRESS HELPERS
    // =================================================

    const getLocationDisplayText =
        (
            location?:
                Partial<SearchLocation> |
                null,
        ) => {
            if (!location) {
                return "";
            }

            return (
                location.formattedAddress ||
                location.address ||
                location.name ||
                ""
            );
        };

    const resetSearchResultsForLocationChange =
        () => {
            searchRevision.current++;
            resetPaging();
            if (mapSearchSession?.token === accessToken) {
                mapSearchSession = null;
            }
            setIsSearching(false);
            setFilteredProviders([]);
            setFilteredServices([]);
            setSelectedItem(null);
            setHasSearched(false);
        };

    const normalizeSearchLocation =
        (
            location:
                Partial<SearchLocation>,
            fallbackAddress = "",
        ): SearchLocation | null => {
            if (location.latitude == null || location.longitude == null) return null;
            const latitude =
                Number(
                    location.latitude,
                );

            const longitude =
                Number(
                    location.longitude,
                );

            if (
                !Number.isFinite(
                    latitude,
                ) ||
                !Number.isFinite(longitude) ||
                Math.abs(latitude) > 90 || Math.abs(longitude) > 180
            ) {
                return null;
            }

            return {
                ...location,
                latitude,
                longitude,
                formattedAddress:
                    getLocationDisplayText(
                        location,
                    ) ||
                    fallbackAddress ||
                    `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`,
            } as SearchLocation;
        };

    const loadAddressForCoordinate =
        async (
            latitude: number,
            longitude: number,
            signal?: AbortSignal,
        ) => {
            try {
                const result =
                    await reverseGeocode({
                        latitude,
                        longitude,
                        accessToken,
                        signal,
                    });

                return result;
            } catch (
                error
            ) {
                console.error(
                    "REVERSE GEOCODING ERROR:",
                    error,
                );

                return null;
            }
        };

    const openAddressSearch =
        () => {
            categorySearchRequestRef.current += 1;
            setShowCategorySuggestions(false);
            setIsLoadingCategorySuggestions(false);
            mapReverseAbortRef.current?.abort();
            mapReverseAbortRef.current = null;
            setIsResolvingAddress(false);

            addressAbortRef.current
                ?.abort();

            addressSuggestionQueryRef.current =
                "";

            setAddressQuery("");
            setAddressSuggestions([]);
            setIsAddressDirty(false);
            setAddressError("");
            setAddressVisible(true);
            void loadHistory("addresses");
        };

    const closeAddressSearch =
        () => {
            addressAbortRef.current
                ?.abort();

            addressSuggestionQueryRef.current =
                "";

            setAddressVisible(false);
            setAddressQuery("");
            setAddressSuggestions([]);
            setIsAddressDirty(false);
            setAddressError("");
        };

    const handleAddressQueryChange =
        (value: string) => {
            const normalizedValue =
                value;

            setAddressQuery(
                normalizedValue,
            );

            setAddressError("");
            addressAbortRef.current?.abort();
            setIsAddressLoading(false);
            setIsAddressDirty(
                Boolean(
                    normalizedValue.trim(),
                ),
            );

            // Không để nút tìm dùng suggestion của từ khóa cũ.
            addressSuggestionQueryRef.current =
                "";

            setAddressSuggestions([]);
        };

    useEffect(() => {
        if (
            !addressVisible
        ) {
            return;
        }

        const keyword =
            addressQuery.trim();

        if (
            keyword.length < 3
        ) {
            addressAbortRef.current
                ?.abort();

            addressSuggestionQueryRef.current =
                "";

            setAddressSuggestions([]);
            setIsAddressLoading(false);

            return;
        }

        const timer =
            setTimeout(
                async () => {
                    addressAbortRef.current
                        ?.abort();

                    const controller =
                        new AbortController();

                    addressAbortRef.current =
                        controller;

                    try {
                        setIsAddressLoading(
                            true,
                        );

                        setAddressError("");

                        const data =
                            await autocompleteAddress({
                                input:
                                    keyword,

                                latitude:
                                    userLocation?.latitude ??
                                    null,

                                longitude:
                                    userLocation?.longitude ??
                                    null,

                                accessToken,

                                signal:
                                    controller.signal,
                            });

                        if (
                            controller.signal.aborted || addressAbortRef.current !==
                            controller
                        ) {
                            return;
                        }

                        addressSuggestionQueryRef.current =
                            keyword;

                        setAddressSuggestions(
                            Array.isArray(data)
                                ? data
                                : [],
                        );
                    } catch (
                        error: any
                    ) {
                        if (
                            error?.name ===
                                "AbortError" ||
                            error?.name ===
                                "CanceledError"
                        ) {
                            return;
                        }

                        console.error(
                            "ADDRESS AUTOCOMPLETE ERROR:",
                            error,
                        );

                        addressSuggestionQueryRef.current =
                            "";

                        setAddressSuggestions([]);
                        setAddressError(
                            "Không lấy được gợi ý địa chỉ.",
                        );
                    } finally {
                        if (
                            addressAbortRef.current ===
                            controller
                        ) {
                            setIsAddressLoading(
                                false,
                            );
                        }
                    }
                },
                350,
            );

        return () =>
            clearTimeout(
                timer,
            );
    }, [
        addressQuery,
        addressVisible,
        userLocation?.latitude,
        userLocation?.longitude,
        accessToken,
    ]);

    useEffect(() => {
        return () => {
            addressAbortRef.current
                ?.abort();

            mapReverseAbortRef.current
                ?.abort();
        };
    }, []);

    // =================================================
    // INIT
    // =================================================

    useEffect(() => {
        void loadCategories();

        if (!savedSearch?.userLocation) {
            void requestCurrentLocation(false);
        }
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
    // CATEGORY TEXT SEARCH - SAME FLOW AS WEB
    // =================================================

    const handleCategoryInput = (value: string) => {
        if (value !== serviceKeyword) resetSearchResultsForLocationChange();
        const requestId = ++categorySearchRequestRef.current;
        setServiceKeyword(value);
        setServiceType("");
        setErrorMessage("");
        setCategorySuggestions([]);
        setShowCategorySuggestions(true);
        setIsLoadingCategorySuggestions(!!value.trim());
        if (categoryTimer.current) clearTimeout(categoryTimer.current);
        if (!value.trim()) { void loadHistory("services"); return; }
        categoryTimer.current = setTimeout(async () => {
            try {
                const data = await searchMapCategories(value.trim());
                if (requestId === categorySearchRequestRef.current) setCategorySuggestions(data);
            } catch (error) {
                console.warn("MAP CATEGORY", error);
            } finally {
                if (requestId === categorySearchRequestRef.current) setIsLoadingCategorySuggestions(false);
            }
        }, 300);
    };

    const handleSelectCategory =
        (category: any) => {
            if (
                !category ||
                category.categoryId ==
                    null
            ) {
                return;
            }

            resetSearchResultsForLocationChange();
            categorySearchRequestRef.current += 1;

            setServiceType(
                String(
                    category.categoryId,
                ),
            );

            setServiceKeyword(
                category.name ||
                    "",
            );

            setCategorySuggestions(
                [],
            );

            setShowCategorySuggestions(
                false,
            );

            setIsLoadingCategorySuggestions(
                false,
            );

            setErrorMessage(
                "",
            );

            Keyboard.dismiss();
        };

    const handleClearCategory = () => {
        resetSearchResultsForLocationChange();
        categorySearchRequestRef.current++;
        if (categoryTimer.current) clearTimeout(categoryTimer.current);
        setServiceType("");
        setServiceKeyword("");
        setCategorySuggestions([]);
        setShowCategorySuggestions(true);
        setIsLoadingCategorySuggestions(false);
        setErrorMessage("");
        void loadHistory("services");
    };

    const handleCategorySubmit = () => { void handleSearch(); };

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

                void loadAddressForCoordinate(
                    location.latitude,
                    location.longitude,
                ).then(
                    (
                        geocoded,
                    ) => {
                        if (
                            !geocoded
                        ) {
                            return;
                        }

                        const text =
                            getLocationDisplayText(
                                geocoded,
                            );

                        if (
                            text
                        ) {
                            setCurrentAddress(
                                text,
                            );
                        }
                    },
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
            if (isSearching || isLocating || isResolvingAddress) return;
            const revision = ++searchRevision.current;
            let controller: AbortController | null = null;
            try {
                Keyboard.dismiss();
                if (!serviceKeyword.trim() && !serviceType) {
                    setErrorMessage("Vui lòng nhập tên hoặc loại dịch vụ cần tìm.");
                    return;
                }
                if (
                    !accessToken
                ) {
                    setErrorMessage(
                        "Không tìm thấy phiên đăng nhập.",
                    );

                    return;
                }

                if (mapSearchSession?.token === accessToken) mapSearchSession = null;
                resetPaging();
                controller = new AbortController();
                searchAbort.current = controller;
                setFilteredProviders([]);
                setFilteredServices([]);
                setHasSearched(false);
                setIsSearching(true);

                setSelectedItem(
                    null,
                );

                setErrorMessage(
                    "",
                );

                categorySearchRequestRef.current += 1;
                setShowCategorySuggestions(false);
                setIsLoadingCategorySuggestions(false);

                if (
                    isAddressDirty &&
                    addressVisible
                ) {
                    setHasSearched(
                        true,
                    );

                    setErrorMessage(
                        "Bạn đã nhập địa chỉ nhưng chưa chọn một địa chỉ phù hợp.",
                    );

                    return;
                }

                if (
                    draftSearchLocation
                ) {
                    setHasSearched(
                        true,
                    );

                    setErrorMessage(
                        'Vui lòng bấm "Chọn vị trí này" trước khi tìm nhà cung cấp.',
                    );

                    return;
                }

                let currentLocation =
                    confirmedSearchLocation
                        ? {
                            latitude:
                                confirmedSearchLocation.latitude,

                            longitude:
                                confirmedSearchLocation.longitude,
                        }
                        : userLocation;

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

                    serviceCategoryId: null,

                    radiusKm:
                        Number(
                            radius,
                        ),

                    minPrice,

                    maxPrice,
                    keyword: serviceKeyword.trim() || categoryMap[Number(serviceType)] || null,
                    sort: "BEST_MATCH",
                };

                if (controller.signal.aborted || searchRevision.current !== revision || tokenRef.current !== accessToken) return;
                const result = await startPagedMapSearch(payload, accessToken, controller.signal);
                if (controller.signal.aborted || tokenRef.current !== accessToken || searchRevision.current !== revision) return;

                const providers = normalizeMapRows(result.providers.content, categoryMap).providers;
                const groupedServices = normalizeMapRows(result.services.content, categoryMap).services;
                const markers = normalizeMapRows(result.markers, categoryMap).providers;
                const nextPageInfo: MapPageInfo = {
                    searchId: result.searchId,
                    totalProviders: result.totalProviders,
                    totalServices: result.totalServices,
                    providers: { page: result.providers.page, hasNext: result.providers.hasNext },
                    services: { page: result.services.page, hasNext: result.services.hasNext },
                };
                setMapMarkers(markers);
                setPageInfo(nextPageInfo);

                setFilteredProviders(
                    providers,
                );

                setFilteredServices(
                    groupedServices,
                );

                setHasSearched(true);
                if (accessToken && tokenRef.current === accessToken) {
                    mapSearchSession = {
                        token: accessToken,
                        serviceType,
                        serviceKeyword,
                        radius,
                        priceRange,
                        filteredProviders: providers,
                        filteredServices: groupedServices,
                        markers,
                        pageInfo: nextPageInfo,
                        userLocation: userLocation || (confirmedSearchLocation ? null : currentLocation),
                        currentAddress,
                        confirmedSearchLocation,
                    };
                    void saveMapServiceHistory({
                        keyword: serviceType ? null : serviceKeyword.trim(),
                        categoryId: serviceType ? Number(serviceType) : null,
                        categoryName: serviceType ? categoryMap[Number(serviceType)] || serviceKeyword : null,
                        resultCount: result.totalServices,
                    }, accessToken).catch(error => console.warn("MAP SERVICE HISTORY", error));
                }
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
                if (controller?.signal.aborted || searchRevision.current !== revision || tokenRef.current !== accessToken) return;
                setMapMarkers([]);
                setPageInfo(null);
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
                if (searchAbort.current === controller) searchAbort.current = null;
                if (searchRevision.current === revision) setIsSearching(false);
            }
        };

    // =================================================
    // SELECT PROVIDER
    // =================================================

    const loadMoreMapResults = async (type: MapResultType) => {
        if (!accessToken || !pageInfo?.searchId || !pageInfo[type].hasNext ||
            isSearching || pagingExpired || pageRequests.current[type]) return;
        const controller = new AbortController();
        pageRequests.current[type] = controller;
        const revision = searchRevision.current;
        const searchId = pageInfo.searchId;
        const nextPage = pageInfo[type].page + 1;
        const current = () => !controller.signal.aborted && tokenRef.current === accessToken &&
            searchRevision.current === revision && pageRequests.current[type] === controller;
        setLoadingMore(old => ({ ...old, [type]: true }));
        setPageErrors(old => ({ ...old, [type]: "" }));
        try {
            const result = await getPagedMapResults(searchId, type, nextPage, accessToken, controller.signal);
            if (!current()) return;
            const items = normalizeMapRows(result.content, categoryMap)[type];
            const merge = (old: any[]) => {
                const key = (item: any) => type === "providers" ? String(item.providerId) : `${item.providerId}-${item.serviceId ?? item.serviceName}`;
                const unique = new Map(old.map(item => [key(item), item]));
                items.forEach(item => unique.set(key(item), item));
                return [...unique.values()];
            };
            const setItems = type === "providers" ? setFilteredProviders : setFilteredServices;
            setItems(merge);
            const info = { page: result.page, hasNext: result.hasNext };
            setPageInfo(old => old?.searchId === searchId ? { ...old, [type]: info } : old);
            const saved = mapSearchSession;
            if (saved?.token === accessToken && saved.pageInfo?.searchId === searchId) {
                mapSearchSession = { ...saved,
                    filteredProviders: type === "providers" ? merge(saved.filteredProviders) : saved.filteredProviders,
                    filteredServices: type === "services" ? merge(saved.filteredServices) : saved.filteredServices,
                    pageInfo: { ...saved.pageInfo, [type]: info },
                };
            }
        } catch (error: any) {
            if (!current()) return;
            const expired = error?.response?.status === 410;
            if (expired) {
                setPagingExpired(true);
                if (mapSearchSession?.pageInfo?.searchId === searchId) mapSearchSession = null;
            }
            setPageErrors(old => ({ ...old, [type]: expired
                ? "Phiên tìm kiếm đã hết hạn. Vui lòng tìm lại."
                : "Không tải được kết quả tiếp theo. Vui lòng thử lại." }));
        } finally {
            if (pageRequests.current[type] === controller) {
                delete pageRequests.current[type];
                setLoadingMore(old => ({ ...old, [type]: false }));
            }
        }
    };

    const clearMarkerSelection = () => {
        pageRequests.current.marker?.abort();
        delete pageRequests.current.marker;
        setSelectedItem(null);
    };

    const enrichSelectedMarker = async (item: any) => {
        pageRequests.current.marker?.abort();
        delete pageRequests.current.marker;
        const existing = filteredProviders.find(p => String(p.providerId) === String(item.providerId));
        if (existing) { setSelectedItem(existing); return; }
        if (!accessToken || !pageInfo?.searchId || pagingExpired) return;
        const controller = new AbortController();
        pageRequests.current.marker = controller;
        const revision = searchRevision.current;
        const current = () => !controller.signal.aborted && tokenRef.current === accessToken &&
            searchRevision.current === revision && pageRequests.current.marker === controller;
        try {
            const row = await getPagedMapProvider(pageInfo.searchId, item.providerId, accessToken, controller.signal);
            if (!current()) return;
            const provider = normalizeMapRows([row], categoryMap).providers[0];
            if (provider) setSelectedItem((old: any) => String(old?.providerId) === String(item.providerId) ? provider : old);
        } catch (error: any) {
            if (!current()) return;
            if (error?.response?.status === 410) {
                setPagingExpired(true);
                if (mapSearchSession?.pageInfo?.searchId === pageInfo.searchId) mapSearchSession = null;
                setErrorMessage("Phiên tìm kiếm đã hết hạn. Vui lòng tìm lại.");
            } else setErrorMessage("Không tải được chi tiết nhà cung cấp. Vui lòng thử lại.");
        } finally {
            if (pageRequests.current.marker === controller) delete pageRequests.current.marker;
        }
    };

    const handleSelectCard =
        (
            item: any,
        ) => {
            if (!item) {
                return;
            }

            setShowCategorySuggestions(false);
            setSelectedItem(item);
            if (item.type === "provider") void enrichSelectedMarker(item);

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

    const priceLabel = priceOptions.find(item => item.value === priceRange)?.label || "Mọi mức giá";

    const activeSearchLocation =
        draftSearchLocation ||
        confirmedSearchLocation;

    const addressBarText =
        getLocationDisplayText(
            activeSearchLocation,
        ) ||
        currentAddress ||
        (
            isLocating
                ? "Đang xác định vị trí..."
                : "Chọn địa chỉ tìm kiếm"
        );

    const selectedCategoryLabel =
        categoryOptions.find(
            (
                option,
            ) =>
                option.value ===
                serviceType,
        )?.label ||
        serviceKeyword ||
        "Chọn loại dịch vụ";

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
            <TouchableWithoutFeedback
                onPress={() => {
                    setShowCategorySuggestions(false);
                    Keyboard.dismiss();
                }}
                accessible={false}
            >
                <View className="flex-1 bg-[#F8FAFC]">
                {/* ================================= */}
                {/* HEADER */}
                {/* ================================= */}

                <View className="bg-[#2F416D] px-4 pb-3 pt-3" style={{zIndex: 30}}>
                    {/* BRAND + ACTIONS */}

                    <View className="flex-row items-center justify-between">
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

                            <View className="ml-1.5">
                                <Text
                                    style={{
                                        fontStyle:
                                            "italic",

                                        letterSpacing:
                                            -0.5,
                                    }}
                                    className="text-[20px] font-bold text-[#CBD9E6]"
                                >
                                    Ocean
                                </Text>

                                <Text className="-mt-0.5 text-[8px] font-medium text-white/50">
                                    Dịch vụ quanh bạn
                                </Text>
                            </View>
                        </View>

                        <View className="flex-row items-center">
                            <Pressable
                                onPress={() =>
                                    navigation
                                        .getParent()
                                        ?.navigate(
                                            "UserFavorites",
                                        )
                                }
                                hitSlop={8}
                                className="h-9 w-9 items-center justify-center rounded-full active:bg-white/10"
                            >
                                <Heart
                                    size={20}
                                    color="#FFFFFF"
                                    strokeWidth={1.9}
                                />
                            </Pressable>

                            <View className="ml-1">
                                <NotificationBellButton
                                    color="#FFFFFF"
                                    onPress={handleOpenNotifications}
                                />
                            </View>
                        </View>
                    </View>

                    {/* ADDRESS BAR */}

                    <View className="mt-2.5 rounded-[14px] bg-white px-1 shadow-sm">
                        <Pressable
                            onPress={() => {
                                Keyboard.dismiss();
                                openAddressSearch();
                            }}
                            className="h-[42px] flex-row items-center rounded-[12px] px-2.5 active:bg-[#F8FAFC]"
                        >
                            <View className="h-7 w-7 items-center justify-center rounded-[9px] bg-[#CBD9E6]/40">
                                <MapPin
                                    size={14}
                                    color="#2F416D"
                                    strokeWidth={2.1}
                                />
                            </View>

                            <View className="ml-2 min-w-0 flex-1">
                                <Text className="text-[7px] font-bold uppercase tracking-[0.08em] text-[#94A3B8]">
                                    Vị trí tìm kiếm
                                </Text>

                                <Text
                                    numberOfLines={1}
                                    className="mt-[1px] text-[10px] font-semibold text-[#172033]"
                                >
                                    {addressBarText}
                                </Text>
                            </View>

                            <ChevronDown
                                size={14}
                                color="#94A3B8"
                            />
                        </Pressable>
                    </View>

                    {/* SERVICE + FILTER + SEARCH */}

                    <View
                        className="mt-2 flex-row items-center"
                        style={{
                            zIndex: 120,
                            elevation: 12,
                        }}
                    >
                        {/* SERVICE TEXT SEARCH - SAME UX AS WEB */}

                        <View
                            className="relative min-w-0 flex-1"
                            style={{
                                zIndex: 130,
                                elevation: 13,
                            }}
                        >
                            <View className="h-[42px] flex-row items-center rounded-[13px] bg-white px-3">
                                <Search
                                    size={15}
                                    color="#587C8D"
                                    strokeWidth={2}
                                />

                                <TextInput
                                    value={
                                        serviceKeyword
                                    }
                                    onChangeText={(value) =>
                                        void handleCategoryInput(
                                            value,
                                        )
                                    }
                                    onFocus={() => {
                                        setShowCategorySuggestions(!serviceType);
                                        if (!serviceKeyword.trim()) void loadHistory("services");
                                    }}
                                    onSubmitEditing={
                                        handleCategorySubmit
                                    }
                                    returnKeyType="search"
                                    autoCorrect={false}
                                    placeholder="Nhập loại dịch vụ..."
                                    placeholderTextColor="#94A3B8"
                                    className="ml-2 h-[42px] min-w-0 flex-1 p-0 text-[11px] font-semibold text-[#172033]"
                                />

                                {isLoadingCategorySuggestions ? (
                                    <ActivityIndicator
                                        size="small"
                                        color="#587C8D"
                                    />
                                ) : serviceKeyword ? (
                                    <Pressable
                                        onPress={
                                            handleClearCategory
                                        }
                                        hitSlop={6}
                                        className="h-7 w-7 items-center justify-center rounded-full active:bg-[#F1F5F9]"
                                    >
                                        <X
                                            size={13}
                                            color="#64748B"
                                        />
                                    </Pressable>
                                ) : null}
                            </View>

                            {showCategorySuggestions &&
                                !isSearching && (
                                    <View
                                        className="absolute left-0 right-0 top-[46px] overflow-hidden rounded-[14px] border border-[#E2E8F0] bg-white"
                                        style={{
                                            zIndex: 500,
                                            elevation: 20,
                                            shadowColor: "#0F172A",
                                            shadowOpacity: 0.14,
                                            shadowRadius: 12,
                                            shadowOffset: {
                                                width: 0,
                                                height: 6,
                                            },
                                        }}
                                    >
                                        {!serviceKeyword.trim() ? (
                                            <HistoryRows title="Tìm kiếm gần đây" items={serviceHistory} loading={serviceHistoryLoading}
                                                onSelect={item => { resetSearchResultsForLocationChange(); categorySearchRequestRef.current++; setServiceType(item.categoryId == null ? "" : String(item.categoryId)); setServiceKeyword(item.categoryName || item.keyword || ""); setShowCategorySuggestions(false); setIsLoadingCategorySuggestions(false); Keyboard.dismiss(); }}
                                                onDelete={id => void changeHistory("services", id)} onClear={() => void changeHistory("services")} />
                                        ) : isLoadingCategorySuggestions ? (
                                            <View className="flex-row items-center px-3 py-3">
                                                <ActivityIndicator
                                                    size="small"
                                                    color="#587C8D"
                                                />

                                                <Text className="ml-2 text-[10px] font-medium text-[#64748B]">
                                                    Đang tìm loại dịch vụ...
                                                </Text>
                                            </View>
                                        ) : categorySuggestions.length >
                                          0 ? (
                                            <ScrollView
                                                keyboardShouldPersistTaps="handled"
                                                showsVerticalScrollIndicator={false}
                                                style={{
                                                    maxHeight: 220,
                                                }}
                                            >
                                                {categorySuggestions.map(
                                                    (
                                                        category,
                                                        index,
                                                    ) => (
                                                        <Pressable
                                                            key={
                                                                category.categoryId ??
                                                                index
                                                            }
                                                            onPress={() =>
                                                                handleSelectCategory(
                                                                    category,
                                                                )
                                                            }
                                                            className="flex-row items-center border-b border-slate-100 px-3 py-3 last:border-b-0 active:bg-[#F5EFEB]"
                                                        >
                                                            <View className="h-8 w-8 items-center justify-center rounded-[10px] bg-[#CBD9E6]/40">
                                                                <Search
                                                                    size={13}
                                                                    color="#2F416D"
                                                                />
                                                            </View>

                                                            <View className="ml-2.5 min-w-0 flex-1">
                                                                <Text
                                                                    numberOfLines={1}
                                                                    className="text-[11px] font-semibold text-[#172033]"
                                                                >
                                                                    {
                                                                        category.name
                                                                    }
                                                                </Text>

                                                                {!!category.parentName && (
                                                                    <Text
                                                                        numberOfLines={1}
                                                                        className="mt-0.5 text-[9px] text-[#94A3B8]"
                                                                    >
                                                                        {
                                                                            category.parentName
                                                                        }
                                                                    </Text>
                                                                )}
                                                            </View>
                                                        </Pressable>
                                                    ),
                                                )}
                                            </ScrollView>
                                        ) : (
                                            <View className="px-3 py-3">
                                                <Text className="text-[10px] text-[#94A3B8]">
                                                    Không tìm thấy loại dịch vụ phù hợp.
                                                </Text>
                                            </View>
                                        )}
                                    </View>
                                )}
                        </View>

                        <Pressable
                            onPress={() => {
                                Keyboard.dismiss();
                                categorySearchRequestRef.current += 1;
                                setShowCategorySuggestions(false);
                                setFilterVisible(
                                    true,
                                );
                            }}
                            className="relative ml-2 h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-white active:bg-[#F1F5F9]"
                        >
                            <SlidersHorizontal
                                size={17}
                                color="#587C8D"
                                strokeWidth={2}
                            />

                            {activeFilter && (
                                <View className="absolute right-[7px] top-[7px] h-[6px] w-[6px] rounded-full bg-[#F59E0B]" />
                            )}
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                Keyboard.dismiss();
                                setShowCategorySuggestions(false);
                                void handleSearch();
                            }}
                            disabled={
                                isSearching ||
                                isLocating ||
                                isResolvingAddress
                            }
                            accessibilityRole="button"
                            accessibilityLabel="Tìm kiếm"
                            className="ml-2 h-[42px] w-[42px] items-center justify-center rounded-[13px] bg-[#CBD9E6] active:opacity-80 disabled:opacity-50"
                        >
                            {isSearching ? (
                                <ActivityIndicator
                                    size="small"
                                    color="#2F416D"
                                />
                            ) : (
                                <Search
                                    size={17}
                                    color="#2F416D"
                                    strokeWidth={2.3}
                                />
                            )}
                        </Pressable>
                    </View>

                    {/* FILTER SUMMARY */}

                    <View className="mt-2 flex-row items-center">
                        <View className="rounded-full bg-white/10 px-2.5 py-1">
                            <Text className="text-[8px] font-semibold text-white/75">
                                {Number(radius) < 1
                                    ? `${Number(radius) * 1000} m`
                                    : `${radius} km`}
                            </Text>
                        </View>

                        <View className="ml-1.5 rounded-full bg-white/10 px-2.5 py-1">
                            <Text className="text-[8px] font-semibold text-white/75">
                                {priceLabel}
                            </Text>
                        </View>

                        {!!serviceType && (
                            <View className="ml-1.5 max-w-[42%] rounded-full bg-white/10 px-2.5 py-1">
                                <Text
                                    numberOfLines={1}
                                    className="text-[8px] font-semibold text-white/75"
                                >
                                    {selectedCategoryLabel}
                                </Text>
                            </View>
                        )}
                    </View>

                    {!!errorMessage && (
                        <View className="mt-2 rounded-xl bg-white/10 px-3 py-2">
                            <Text className="text-[10px] leading-4 text-red-100">
                                {errorMessage}
                            </Text>
                        </View>
                    )}
                </View>

                {draftSearchLocation && (
                    <View className="border-b border-[#E2E8F0] bg-white px-4 py-2.5">
                        <View className="flex-row items-center">
                            <View className="h-8 w-8 items-center justify-center rounded-[10px] bg-orange-50">
                                <MapPin
                                    size={15}
                                    color="#F97316"
                                />
                            </View>

                            <View className="ml-2.5 min-w-0 flex-1">
                                <Text className="text-[8px] font-bold uppercase tracking-[0.08em] text-[#94A3B8]">
                                    Vị trí đang chọn
                                </Text>

                                <Text
                                    numberOfLines={1}
                                    className="mt-0.5 text-[10px] font-semibold text-[#172033]"
                                >
                                    {getLocationDisplayText(
                                        draftSearchLocation,
                                    )}
                                </Text>
                            </View>

                            <Pressable
                                onPress={
                                    handleCancelDraftSearchLocation
                                }
                                className="ml-2 h-8 items-center justify-center rounded-lg border border-[#E2E8F0] px-3 active:bg-slate-50"
                            >
                                <Text className="text-[9px] font-semibold text-[#64748B]">
                                    Hủy
                                </Text>
                            </Pressable>

                            <Pressable
                                onPress={
                                    handleConfirmSearchLocation
                                }
                                disabled={isResolvingAddress}
                                className="ml-2 h-8 flex-row items-center justify-center rounded-lg bg-[#2F416D] px-3 active:opacity-80"
                            >
                                <Check
                                    size={12}
                                    color="#FFFFFF"
                                />

                                <Text className="ml-1 text-[9px] font-semibold text-white">
                                    Chọn vị trí này
                                </Text>
                            </Pressable>
                        </View>

                        {!!addressError && <Text className="mt-1 text-[10px] text-red-500">{addressError}</Text>}
                        <Text className="mt-1.5 text-[8px] text-[#94A3B8]">
                            Bạn có thể kéo ghim cam hoặc chạm vị trí khác trên bản đồ để chỉnh chính xác.
                        </Text>
                    </View>
                )}

                {/* ================================= */}
                {/* MAP */}
                {/* ================================= */}

                <View
                    className="flex-1"
                    style={{ zIndex: 0, overflow: "hidden" }}
                    onLayout={event => setMapHeight(event.nativeEvent.layout.height)}
                >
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
                            searchLocation={
                                activeSearchLocation
                                    ? {
                                        latitude:
                                            activeSearchLocation.latitude,

                                        longitude:
                                            activeSearchLocation.longitude,
                                    }
                                    : null
                            }
                            selectedLocation={
                                draftSearchLocation
                                    ? {
                                        latitude:
                                            draftSearchLocation.latitude,

                                        longitude:
                                            draftSearchLocation.longitude,
                                    }
                                    : null
                            }
                            locationSelectionEnabled

                            radiusKm={
                                Number(
                                    radius,
                                )
                            }
                            markers={mapMarkers}
                            selectedProvider={
                                selectedItem
                            }
                            onMarkerPress={
                                handleSelectCard
                            }
                            onLocationPicked={
                                handleMapLocationPicked
                            }
                            onRecenterPress={
                                handleQuickCurrentLocation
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
                                        onPress={clearMarkerSelection}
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

                                <Text className="mt-2 text-[10px] text-[#64748B]">
                                    {providerTypeLabel(selectedItem.providerType)}
                                    {" · "}
                                    {selectedItem.serviceCount} dịch vụ
                                </Text>

                                <View className="mt-3 flex-row flex-wrap items-center gap-y-1">
                                    <View className="rounded-lg bg-[#F1F5F9] px-2 py-1.5">
                                        <Text className="text-[9px] text-[#64748B]">
                                            {formatRouteDistance(selectedItem.routeDistanceKm)}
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
                                        className={`ml-2 rounded-lg px-2 py-1.5 ${selectedItem.isOpen
                                            ? "bg-emerald-50"
                                            : "bg-slate-100"
                                            }`}
                                    >
                                        <Text
                                            className={`text-[9px] font-medium ${selectedItem.isOpen
                                                ? "text-emerald-600"
                                                : "text-slate-500"
                                                }`}
                                        >
                                            {selectedItem.isOpen === true
                                                ? "Đang mở"
                                                : selectedItem.isOpen === false
                                                    ? "Đã đóng"
                                                    : "Chưa rõ giờ mở cửa"}
                                        </Text>
                                    </View>
                                </View>

                                <View className="mt-3 flex-row items-center border-t border-slate-100 pt-3">
                                    <View className="flex-1">
                                        <Text className="text-[9px] text-[#94A3B8]">
                                            Giá dịch vụ từ
                                        </Text>

                                        <Text className="mt-0.5 text-[14px] font-semibold text-[#DC2626]">
                                            {formatMinimumPrice(selectedItem.priceMin)}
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
                        availableHeight={mapHeight}
                        totalProviders={pageInfo?.totalProviders}
                        totalServices={pageInfo?.totalServices}
                        hasMoreProviders={!!pageInfo?.providers.hasNext && !pagingExpired}
                        hasMoreServices={!!pageInfo?.services.hasNext && !pagingExpired}
                        loadingMore={loadingMore}
                        pageErrors={pageErrors}
                        pagingExpired={pagingExpired}
                        onLoadMore={type => void loadMoreMapResults(type)}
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

                <AddressSearchModal
                    visible={
                        addressVisible
                    }
                    query={
                        addressQuery
                    }
                    currentAddress={
                        currentAddress
                    }
                    suggestions={
                        addressSuggestions
                    }
                    loading={
                        isAddressLoading
                    }
                    resolving={
                        isResolvingAddress
                    }
                    error={
                        addressError
                    }
                    onQueryChange={
                        handleAddressQueryChange
                    }
                    onClose={
                        closeAddressSearch
                    }
                    onUseCurrent={() =>
                        void handleUseCurrentAddress()
                    }
                    onSearch={() =>
                        void handleFindTypedAddress()
                    }
                    onSelect={(suggestion) =>
                        void handleSelectAddressSuggestion(
                            suggestion,
                        )
                    }
                    history={addressHistory}
                    historyLoading={addressHistoryLoading}
                    onHistorySelect={item => { if (item.latitude != null && item.longitude != null) { setDraftLocation(item, item.formattedAddress); closeAddressSearch(); } }}
                    onHistoryDelete={id => void changeHistory("addresses", id)}
                    onHistoryClear={() => void changeHistory("addresses")}
                />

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
                    onRadiusChange={value => {
                        if (value !== radius) resetSearchResultsForLocationChange();
                        setRadius(value);
                    }}
                    onPriceChange={value => {
                        if (value !== priceRange) resetSearchResultsForLocationChange();
                        setPriceRange(value);
                    }}
                />

                </View>
            </TouchableWithoutFeedback>
        </UserLayout>
    );
}

// =====================================================
// ADDRESS SEARCH MODAL
// =====================================================

function AddressSearchModal({
    visible,
    query,
    currentAddress,
    suggestions,
    loading,
    resolving,
    error,
    onQueryChange,
    onClose,
    onUseCurrent,
    onSearch,
    onSelect,
    history, historyLoading, onHistorySelect, onHistoryDelete, onHistoryClear,
}: {
    visible: boolean;
    query: string;
    currentAddress: string;
    suggestions: AddressSuggestion[];
    loading: boolean;
    resolving: boolean;
    error: string;
    onQueryChange: (
        value: string,
    ) => void;
    onClose: () => void;
    onUseCurrent: () => void;
    onSearch: () => void;
    onSelect: (
        suggestion:
            AddressSuggestion,
    ) => void;
    history: any[];
    historyLoading: boolean;
    onHistorySelect: (item: any) => void;
    onHistoryDelete: (id: number | string) => void;
    onHistoryClear: () => void;
}) {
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
            <KeyboardAvoidingView
                behavior={
                    Platform.OS ===
                    "ios"
                        ? "padding"
                        : undefined
                }
                className="flex-1"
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
                        className="max-h-[82%] rounded-t-[28px] bg-white pb-6"
                    >
                        <View className="items-center pb-2 pt-2">
                            <View className="h-1 w-10 rounded-full bg-slate-300" />
                        </View>

                        <View className="flex-row items-center px-4 pb-3 pt-1">
                            <View className="flex-1">
                                <Text className="text-[15px] font-semibold text-[#172033]">
                                    Chọn vị trí tìm kiếm
                                </Text>

                                <Text className="mt-0.5 text-[10px] text-[#94A3B8]">
                                    Nhập địa chỉ, dùng GPS hoặc chạm bản đồ để chọn
                                </Text>
                            </View>

                            <Pressable
                                onPress={
                                    onClose
                                }
                                className="h-8 w-8 items-center justify-center rounded-lg bg-slate-100"
                            >
                                <X
                                    size={17}
                                    color="#64748B"
                                />
                            </Pressable>
                        </View>

                        <View className="px-4">
                            <View className="h-12 flex-row items-center rounded-[15px] border border-[#D9E2E8] bg-[#F8FAFC] px-3">
                                <Search
                                    size={17}
                                    color="#587C8D"
                                />

                                <TextInput
                                    value={
                                        query
                                    }
                                    onChangeText={
                                        onQueryChange
                                    }
                                    onSubmitEditing={
                                        onSearch
                                    }
                                    returnKeyType="search"
                                    autoFocus
                                    placeholder="Nhập số nhà, tên đường, khu vực..."
                                    placeholderTextColor="#94A3B8"
                                    className="ml-2 flex-1 text-[12px] text-[#172033]"
                                />

                                {!!query && (
                                    <Pressable
                                        onPress={() =>
                                            onQueryChange(
                                                "",
                                            )
                                        }
                                        className="h-7 w-7 items-center justify-center rounded-full active:bg-slate-200"
                                    >
                                        <X
                                            size={14}
                                            color="#64748B"
                                        />
                                    </Pressable>
                                )}

                                <Pressable
                                    onPress={
                                        onSearch
                                    }
                                    disabled={
                                        resolving
                                    }
                                    className="ml-1 h-8 w-8 items-center justify-center rounded-[10px] bg-[#2F416D] disabled:opacity-50"
                                >
                                    {resolving ? (
                                        <ActivityIndicator
                                            size="small"
                                            color="#FFFFFF"
                                        />
                                    ) : (
                                        <Search
                                            size={14}
                                            color="#FFFFFF"
                                        />
                                    )}
                                </Pressable>
                            </View>
                        </View>

                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            showsVerticalScrollIndicator={
                                false
                            }
                            contentContainerStyle={{
                                paddingHorizontal:
                                    16,
                                paddingTop:
                                    12,
                            }}
                        >
                            <Pressable
                                onPress={
                                    onUseCurrent
                                }
                                disabled={
                                    resolving
                                }
                                className="flex-row items-center rounded-[16px] border border-[#E2E8F0] bg-white p-3 active:bg-[#F8FAFC] disabled:opacity-60"
                            >
                                <View className="h-10 w-10 items-center justify-center rounded-[13px] bg-[#CBD9E6]/40">
                                    <LocateFixed
                                        size={18}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="ml-3 min-w-0 flex-1">
                                    <Text className="text-[11px] font-semibold text-[#172033]">
                                        Vị trí hiện tại
                                    </Text>

                                    <Text
                                        numberOfLines={2}
                                        className="mt-0.5 text-[9px] leading-4 text-[#94A3B8]"
                                    >
                                        {currentAddress ||
                                            "Sử dụng GPS của thiết bị"}
                                    </Text>
                                </View>

                                <LocateFixed
                                    size={15}
                                    color="#587C8D"
                                />
                            </Pressable>

                            {!query.trim() && (
                                <HistoryRows title="Địa chỉ gần đây" items={history} loading={historyLoading}
                                    onSelect={onHistorySelect} onDelete={onHistoryDelete} onClear={onHistoryClear} address />
                            )}
                            {loading && (
                                <View className="items-center py-5">
                                    <ActivityIndicator
                                        size="small"
                                        color="#2F416D"
                                    />

                                    <Text className="mt-2 text-[9px] text-[#94A3B8]">
                                        Đang tìm địa chỉ...
                                    </Text>
                                </View>
                            )}

                            {!loading &&
                                suggestions.length >
                                    0 && (
                                    <View className="mt-3 overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white">
                                        {suggestions.map(
                                            (
                                                suggestion,
                                                index,
                                            ) => (
                                                <Pressable
                                                    key={
                                                        suggestion.placeId ||
                                                        String(index)
                                                    }
                                                    onPress={() =>
                                                        onSelect(
                                                            suggestion,
                                                        )
                                                    }
                                                    className={`flex-row items-start px-3 py-3 active:bg-[#F8FAFC] ${
                                                        index <
                                                        suggestions.length -
                                                            1
                                                            ? "border-b border-slate-100"
                                                            : ""
                                                    }`}
                                                >
                                                    <View className="mt-0.5 h-8 w-8 items-center justify-center rounded-[10px] bg-[#F1F5F9]">
                                                        <MapPin
                                                            size={14}
                                                            color="#587C8D"
                                                        />
                                                    </View>

                                                    <View className="ml-2.5 min-w-0 flex-1">
                                                        <Text
                                                            numberOfLines={1}
                                                            className="text-[11px] font-semibold text-[#172033]"
                                                        >
                                                            {suggestion.mainText ||
                                                                suggestion.description ||
                                                                "Địa chỉ"}
                                                        </Text>

                                                        {!!suggestion.secondaryText && (
                                                            <Text
                                                                numberOfLines={2}
                                                                className="mt-0.5 text-[9px] leading-4 text-[#94A3B8]"
                                                            >
                                                                {suggestion.secondaryText}
                                                            </Text>
                                                        )}

                                                        {suggestion.distanceMeters !=
                                                            null && (
                                                            <Text className="mt-1 text-[8px] font-medium text-[#587C8D]">
                                                                Cách bạn khoảng {(
                                                                    Number(
                                                                        suggestion.distanceMeters,
                                                                    ) /
                                                                    1000
                                                                ).toFixed(1)} km
                                                            </Text>
                                                        )}
                                                    </View>
                                                </Pressable>
                                            ),
                                        )}
                                    </View>
                                )}

                            {!loading &&
                                query.trim()
                                    .length >=
                                    3 &&
                                suggestions.length ===
                                    0 &&
                                !error && (
                                    <View className="items-center px-4 py-6">
                                        <MapPin
                                            size={22}
                                            color="#CBD5E1"
                                        />

                                        <Text className="mt-2 text-center text-[10px] leading-4 text-[#94A3B8]">
                                            Chưa có gợi ý phù hợp. Bạn có thể bấm nút tìm để lấy vị trí gần đúng nhất.
                                        </Text>
                                    </View>
                                )}

                            {!!error && (
                                <View className="mt-3 rounded-xl bg-red-50 px-3 py-2.5">
                                    <Text className="text-[10px] leading-4 text-red-500">
                                        {error}
                                    </Text>
                                </View>
                            )}
                        </ScrollView>
                    </Pressable>
                </Pressable>
            </KeyboardAvoidingView>
        </Modal>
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
                        ? "h-[42px] flex-row items-center px-3 active:bg-[#F8FAFC]"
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
                                            className={`border-b border-slate-100 px-4 py-4 ${active
                                                ? "bg-[#CBD9E6]/25"
                                                : "bg-white"
                                                }`}
                                        >
                                            <View className="flex-row items-center">
                                                <Text
                                                    className={`flex-1 text-[12px] ${active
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
                                Khoảng cách tối đa từ vị trí tìm kiếm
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
                                                className={`mb-2 mr-2 flex-row items-center rounded-xl border px-3.5 py-2.5 ${active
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
                                                    className={`text-[11px] font-medium ${active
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
                                                className={`mb-2 flex-row items-center rounded-xl border px-3.5 py-3 ${active
                                                    ? "border-[#2F416D] bg-[#CBD9E6]/25"
                                                    : "border-[#E2E8F0] bg-white"
                                                    }`}
                                            >
                                                <View
                                                    className={`h-5 w-5 items-center justify-center rounded-full border ${active
                                                        ? "border-[#2F416D] bg-[#2F416D]"
                                                        : "border-[#CBD5E1]"
                                                        }`}
                                                >
                                                    {active && (
                                                        <View className="h-1.5 w-1.5 rounded-full bg-white" />
                                                    )}
                                                </View>

                                                <Text
                                                    className={`ml-3 flex-1 text-[11px] ${active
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

function HistoryRows({title,items,loading,onSelect,onDelete,onClear,address=false}: {title:string;items:any[];loading:boolean;onSelect:(item:any)=>void;onDelete:(id:number|string)=>void;onClear:()=>void;address?:boolean}) {
    return <View className="mt-1 bg-white">
        <View className="flex-row items-center justify-between px-3 py-2">
            <Text className="text-[11px] font-semibold text-[#587C8D]">{title}</Text>
            {items.length > 0 && <Pressable onPress={onClear}><Text className="text-[10px] text-[#587C8D]">Xóa tất cả</Text></Pressable>}
        </View>
        {loading ? <ActivityIndicator color="#587C8D" /> : items.length === 0 ? <Text className="px-3 py-3 text-[10px] text-slate-400">Chưa có lịch sử</Text> : <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="always" style={{maxHeight: 200}}>
            {items.map(item => <View key={String(item.historyId)} className="flex-row items-center border-t border-slate-100 px-3 py-1">
                <Pressable onPress={()=>onSelect(item)} className="flex-1 flex-row items-center py-2">
                    {address ? <MapPin size={13} color="#587C8D"/> : <Search size={13} color="#587C8D"/>}
                    <Text numberOfLines={2} className="ml-2 flex-1 text-[11px] text-[#2F416D]">{address ? item.formattedAddress : item.categoryName || item.keyword}</Text>
                </Pressable>
                <Pressable onPress={()=>onDelete(item.historyId)} hitSlop={6} className="p-2"><X size={13} color="#64748B"/></Pressable>
            </View>)}
        </ScrollView>}
    </View>;
}
