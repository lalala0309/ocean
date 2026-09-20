import {
    Check,
    ChevronDown,
    LocateFixed,
    MapPin,
    Search,
    X,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import RadarMap from "../../components/map/RadarMap";
import ServiceSheet from "../../components/ServiceSheet";
import { resolveApiUrl } from "../../utils/apiUrl";
import {
    getMapSearchCategories,
    searchMapCategories,
    searchProvidersForMap,
} from "../../api/searchApi";

import {
    autocompleteAddress,
    forwardGeocode,
    getPlaceDetail,
    reverseGeocode,
} from "../../api/GeocodingApi";

// =========================================================
// CONSTANTS
// =========================================================

const DEFAULT_AVATAR =
    "https://cdn-icons-png.flaticon.com/512/149/149071.png";

const DEFAULT_SERVICE_IMAGE =
    "https://cdn-icons-png.flaticon.com/512/3004/3004613.png";

// =========================================================
// GPS CONFIG
// =========================================================

// Nếu browser trả accuracy > 500m thì xem là vị trí kém.
const MAX_ACCEPTED_ACCURACY_METERS = 500;

// Nếu vị trí mới nhảy hơn 1km so với vị trí trước,
// ta sẽ kiểm tra kỹ accuracy.
const SUSPICIOUS_JUMP_METERS = 1000;

// Nếu nhảy > 1km nhưng accuracy > 100m
// thì không tin tọa độ mới.
const MAX_ACCURACY_FOR_BIG_JUMP = 100;

// =========================================================
// FILTER SELECT
// =========================================================

const FilterSelect = ({
    label,
    value,
    onChange,
    options,
    className = "",
}) => {
    return (
        <div
            className={`min-w-0 ${className}`}
        >
            <label
                className="
                    mb-1
                    block
                    text-[10px]
                    font-extrabold
                    uppercase
                    tracking-[0.08em]
                    text-[#587C8D]
                "
            >
                {label}
            </label>

            <div className="relative">
                <select
                    value={value}
                    onChange={(e) =>
                        onChange(
                            e.target.value
                        )
                    }
                    className="
                        w-full
                        h-11
                        appearance-none
                        bg-white
                        border
                        border-[#D9E2E8]
                        rounded-xl
                        pl-3
                        pr-9
                        text-xs
                        font-bold
                        text-[#2F416D]
                        outline-none
                        cursor-pointer
                        shadow-sm
                        transition-all
                        hover:border-[#AFC2CC]
                        focus:border-[#587C8D]
                        focus:ring-2
                        focus:ring-[#587C8D]/10
                    "
                >
                    {options.map(
                        ({
                            value:
                                optionValue,

                            label:
                                optionLabel,
                        }) => (
                            <option
                                key={
                                    optionValue
                                }
                                value={
                                    optionValue
                                }
                            >
                                {
                                    optionLabel
                                }
                            </option>
                        )
                    )}
                </select>

                <ChevronDown
                    size={14}
                    className="
                        absolute
                        right-3
                        top-1/2
                        -translate-y-1/2
                        text-[#587C8D]
                        pointer-events-none
                    "
                />
            </div>
        </div>
    );
};

// =========================================================
// RADIUS SLIDER
// 0.5 -> 10 KM
// STEP: 0.5 KM
// =========================================================

const RadiusSlider = ({
    value,
    onChange,
    min = 0.5,
    max = 10,
    step = 0.5,
}) => {
    const numericValue =
        Math.max(
            min,
            Math.min(
                Number(value) ||
                    min,
                max
            )
        );

    const percentage =
        ((numericValue -
            min) /
            (max - min)) *
        100;

    return (
        <div className="min-w-0">
            <div
                className="
                    mb-1
                    flex
                    items-center
                    justify-between
                    gap-2
                "
            >
                <label
                    className="
                        text-[10px]
                        font-extrabold
                        uppercase
                        tracking-[0.08em]
                        text-[#587C8D]
                    "
                >
                    Bán kính
                </label>

                <span
                    className="
                        text-[10px]
                        font-extrabold
                        text-[#2F416D]
                    "
                >
                    {numericValue} km
                </span>
            </div>

            <div
                className="
                    h-11
                    rounded-xl
                    border
                    border-[#D9E2E8]
                    bg-white
                    px-3
                    shadow-sm
                    flex
                    items-center
                    transition-all
                    focus-within:border-[#587C8D]
                    focus-within:ring-2
                    focus-within:ring-[#587C8D]/10
                "
            >
                <div
                    className="
                        relative
                        flex-1
                        h-full
                        flex
                        items-center
                    "
                >
                    <div
                        className="
                            absolute
                            left-0
                            right-0
                            h-[3px]
                            rounded-full
                            bg-[#DCE5EA]
                            pointer-events-none
                        "
                    />

                    <div
                        className="
                            absolute
                            left-0
                            h-[3px]
                            rounded-full
                            bg-[#2F416D]
                            pointer-events-none
                        "
                        style={{
                            width:
                                `${percentage}%`,
                        }}
                    />

                    <input
                        type="range"
                        min={min}
                        max={max}
                        step={step}
                        value={
                            numericValue
                        }
                        onChange={(e) =>
                            onChange(
                                e.target
                                    .value
                            )
                        }
                        aria-label="Bán kính tìm kiếm"
                        className="
                            relative
                            z-10
                            w-full
                            h-6
                            appearance-none
                            bg-transparent
                            cursor-pointer
                            outline-none

                            [&::-webkit-slider-runnable-track]:
                            bg-transparent

                            [&::-webkit-slider-runnable-track]:
                            h-[3px]

                            [&::-webkit-slider-thumb]:
                            appearance-none

                            [&::-webkit-slider-thumb]:
                            w-[15px]

                            [&::-webkit-slider-thumb]:
                            h-[15px]

                            [&::-webkit-slider-thumb]:
                            rounded-full

                            [&::-webkit-slider-thumb]:
                            bg-[#2F416D]

                            [&::-webkit-slider-thumb]:
                            border-[3px]

                            [&::-webkit-slider-thumb]:
                            border-white

                            [&::-webkit-slider-thumb]:
                            shadow-[0_1px_4px_rgba(47,65,109,0.28)]

                            [&::-moz-range-track]:
                            background:transparent

                            [&::-moz-range-track]:
                            height:3px

                            [&::-moz-range-thumb]:
                            width:15px

                            [&::-moz-range-thumb]:
                            height:15px

                            [&::-moz-range-thumb]:
                            border-radius:9999px

                            [&::-moz-range-thumb]:
                            background:#2F416D

                            [&::-moz-range-thumb]:
                            border-[3px]

                            [&::-moz-range-thumb]:
                            border-white
                        "
                    />
                </div>
            </div>
        </div>
    );
};

// =========================================================
// USER LOCATION - SAVED
// =========================================================

const getSavedUserLocation =
    () => {
        try {
            const raw =
                localStorage.getItem(
                    "userLocation"
                );

            if (!raw) {
                return null;
            }

            const parsed =
                JSON.parse(
                    raw
                );

            const longitude =
                Number(
                    parsed?.longitude
                );

            const latitude =
                Number(
                    parsed?.latitude
                );

            if (
                Number.isFinite(
                    longitude
                ) &&
                Number.isFinite(
                    latitude
                )
            ) {
                return [
                    longitude,
                    latitude,
                ];
            }
        } catch (error) {
            console.warn(
                "Không đọc được userLocation:",
                error
            );
        }

        return null;
    };

// =========================================================
// SAVE LOCATION
// =========================================================

const saveUserLocation = ({
    longitude,
    latitude,
    accuracy,
}) => {
    localStorage.setItem(
        "userLocation",
        JSON.stringify({
            longitude,
            latitude,
        })
    );

    // Lưu thêm metadata phục vụ debug.
    localStorage.setItem(
        "userLocationMeta",
        JSON.stringify({
            accuracy:
                accuracy ??
                null,

            savedAt:
                Date.now(),
        })
    );
};

// =========================================================
// DISTANCE BETWEEN TWO GPS POINTS
// =========================================================

const calculateDistanceMeters = (
    lon1,
    lat1,
    lon2,
    lat2
) => {
    const earthRadius =
        6371000;

    const toRadians =
        (value) =>
            (
                value *
                Math.PI
            ) /
            180;

    const dLat =
        toRadians(
            lat2 -
                lat1
        );

    const dLon =
        toRadians(
            lon2 -
                lon1
        );

    const a =
        Math.sin(
            dLat / 2
        ) **
            2 +
        Math.cos(
            toRadians(
                lat1
            )
        ) *
            Math.cos(
                toRadians(
                    lat2
                )
            ) *
            Math.sin(
                dLon / 2
            ) **
                2;

    const c =
        2 *
        Math.atan2(
            Math.sqrt(
                a
            ),

            Math.sqrt(
                1 - a
            )
        );

    return (
        earthRadius *
        c
    );
};

// =========================================================
// BROWSER LOCATION
// =========================================================

const getCurrentBrowserLocation =
    () =>
        new Promise(
            (
                resolve,
                reject
            ) => {
                if (
                    !navigator.geolocation
                ) {
                    reject(
                        new Error(
                            "Trình duyệt không hỗ trợ định vị."
                        )
                    );

                    return;
                }

                navigator.geolocation.getCurrentPosition(
                    (
                        position
                    ) => {
                        const {
                            longitude,
                            latitude,
                            accuracy,
                        } =
                            position.coords;

                        const gps =
                            {
                                longitude:
                                    Number(
                                        longitude
                                    ),

                                latitude:
                                    Number(
                                        latitude
                                    ),

                                accuracy:
                                    Number(
                                        accuracy
                                    ),
                            };

                        console.log(
                            "===== GPS RESULT =====",
                            gps
                        );

                        resolve(
                            gps
                        );
                    },

                    (
                        error
                    ) => {
                        reject(
                            error
                        );
                    },

                    {
                        // Yêu cầu độ chính xác cao nếu thiết bị hỗ trợ.
                        enableHighAccuracy:
                            true,

                        // Cho GPS thêm thời gian.
                        timeout:
                            15000,

                        // Cho phép browser dùng kết quả tốt
                        // trong vòng 10 giây gần nhất.
                        maximumAge:
                            10000,
                    }
                );
            }
        );

// =========================================================
// PRICE FILTER
// =========================================================

const getPriceFilter = (
    priceRange
) => {
    if (
        priceRange ===
        "low"
    ) {
        return {
            minPrice:
                null,

            maxPrice:
                150000,
        };
    }

    if (
        priceRange ===
        "mid"
    ) {
        return {
            minPrice:
                150000,

            maxPrice:
                300000,
        };
    }

    if (
        priceRange ===
        "high"
    ) {
        return {
            minPrice:
                300000,

            maxPrice:
                null,
        };
    }

    return {
        minPrice:
            null,

        maxPrice:
            null,
    };
};

// =========================================================
// PROVIDER PACKAGES
// =========================================================

const getProviderPackages = (
    provider
) => {
    const packages =
        provider.packages ||
        provider.services ||
        provider.servicePackages ||
        provider.serviceItems ||
        provider.providerServices ||
        [];

    return Array.isArray(
        packages
    )
        ? packages
        : [];
};

// =========================================================
// NORMALIZE SERVICE
// =========================================================

const normalizeServicePackage = (
    pkg,
    provider,
    categoryMap = {}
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

    const imageUrl =
        resolveApiUrl(
            pkg.serviceImageUrl ||
                pkg.service
                    ?.imageUrl ||
                pkg.imageUrl ||
                pkg.packageImageUrl ||
                provider.serviceImageUrl
        ) ||
        DEFAULT_SERVICE_IMAGE;

    const priceValue =
        Number(
            pkg.basePrice ??
                pkg.price ??
                pkg.minPrice ??
                provider.minPrice ??
                0
        );

    const distanceKm =
        Number(
            provider.distanceKm ??
                0
        );

    const categoryName =
        categoryMap[
            pkg.categoryId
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

        image:
            imageUrl,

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
                resolveApiUrl(
                    provider.avatarUrl
                ) ||
                DEFAULT_AVATAR,

            verified:
                true,
        },

        location:
            `Cách vị trí tìm kiếm ${distanceKm.toFixed(
                2
            )} km`,

        rating:
            Number(
                pkg.ratingAvg ??
                    provider.ratingAvg ??
                    0
            ).toFixed(
                1
            ),

        reviewCount:
            provider.ratingCount ||
            0,

        price:
            priceValue
                ? `${priceValue.toLocaleString(
                      "vi-VN"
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

// =========================================================
// GROUP SERVICES BY LOWEST PRICE
// =========================================================

const groupServicesByLowestPrice =
    (
        services
    ) => {
        const map =
            new Map();

        services.forEach(
            (
                service
            ) => {
                const key =
                    `${service.providerId}-${
                        service.serviceId ||
                        service.serviceName
                    }`;

                const currentPrice =
                    Number(
                        service.basePrice ||
                            0
                    );

                const oldService =
                    map.get(
                        key
                    );

                const oldPrice =
                    Number(
                        oldService
                            ?.basePrice ||
                            0
                    );

                if (
                    !oldService ||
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

                            badge:
                                service.badge,

                            price:
                                currentPrice
                                    ? `${currentPrice.toLocaleString(
                                          "vi-VN"
                                      )}đ`
                                    : "Liên hệ",

                            basePrice:
                                currentPrice,
                        }
                    );
                }
            }
        );

        return Array.from(
            map.values()
        );
    };

// =========================================================
// MAIN COMPONENT
// =========================================================

export default function ServiceBookingMap() {
    const mapInstanceRef =
        useRef(null);

    const headerRef =
        useRef(null);

    const searchInputRef =
        useRef(null);

    const addressInputRef =
        useRef(null);

    const addressAbortRef =
        useRef(null);

    const mapReverseAbortRef =
        useRef(null);

    const skipNextAddressAutocompleteRef =
        useRef(false);

    // =====================================================
    // LOCATION REF
    // =====================================================

    // Quan trọng:
    // ref luôn chứa vị trí tốt mới nhất.
    // Khi async GPS chạy, không bị lấy state cũ.
    const userLocationRef =
        useRef(
            getSavedUserLocation()
        );

    // =====================================================
    // FILTER
    // =====================================================

    const [
        serviceType,
        setServiceType,
    ] =
        useState("");

    const [
        serviceKeyword,
        setServiceKeyword,
    ] =
        useState("");

    const [
        categorySuggestions,
        setCategorySuggestions,
    ] =
        useState([]);

    const [
        showSuggestions,
        setShowSuggestions,
    ] =
        useState(false);

    const [
        isLoadingSuggestions,
        setIsLoadingSuggestions,
    ] =
        useState(false);

    const [
        categoryOptions,
        setCategoryOptions,
    ] =
        useState([
            {
                value:
                    "",

                label:
                    "Loại dịch vụ",
            },
        ]);

    // =====================================================
    // RADIUS
    // =====================================================

    const [
        radius,
        setRadius,
    ] =
        useState("3");

    const [
        priceRange,
        setPriceRange,
    ] =
        useState(
            "all"
        );

    // =====================================================
    // STATUS
    // =====================================================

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

    // =====================================================
    // RESULTS
    // =====================================================

    const [
        filteredProviders,
        setFilteredProviders,
    ] =
        useState([]);

    const [
        filteredServices,
        setFilteredServices,
    ] =
        useState([]);

    const [
        selectedItem,
        setSelectedItem,
    ] =
        useState(null);

    const [
        errorMessage,
        setErrorMessage,
    ] =
        useState("");

    // =====================================================
    // LOCATION
    // =====================================================

    const [
        userLocation,
        setUserLocation,
    ] =
        useState(
            () =>
                getSavedUserLocation()
        );

    /*
     * Khi bấm nút "Về vị trí hiện tại", giữ tâm radar tại GPS hiện tại.
     * State riêng này ngăn effect searchCenter kéo radar trở lại
     * địa chỉ tìm kiếm cũ ngay sau khi userLocation cập nhật.
     */
    const [
        radarCenterOverride,
        setRadarCenterOverride,
    ] =
        useState(null);

    // =====================================================
    // ADDRESS / SEARCH LOCATION
    // =====================================================

    const [
        currentAddress,
        setCurrentAddress,
    ] =
        useState("");

    const [
        addressKeyword,
        setAddressKeyword,
    ] =
        useState("");

    const [
        addressSuggestions,
        setAddressSuggestions,
    ] =
        useState([]);

    const [
        showAddressSuggestions,
        setShowAddressSuggestions,
    ] =
        useState(false);

    const [
        isLoadingAddressSuggestions,
        setIsLoadingAddressSuggestions,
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

    // Vị trí đang xem/chỉnh nhưng chưa xác nhận.
    const [
        draftSearchLocation,
        setDraftSearchLocation,
    ] =
        useState(null);

    // Vị trí đã xác nhận và sẽ dùng để search provider.
    const [
        confirmedSearchLocation,
        setConfirmedSearchLocation,
    ] =
        useState(null);

    // =====================================================
    // CATEGORY MAP
    // =====================================================

    const [
        categoryMap,
        setCategoryMap,
    ] =
        useState({});

    // =====================================================
    // SYNC LOCATION REF
    // =====================================================

    useEffect(() => {
        userLocationRef.current =
            userLocation;
    }, [userLocation]);

    // =====================================================
    // ADDRESS HELPERS
    // =====================================================

    const getLocationDisplayText =
        (location) => {
            if (!location) {
                return "";
            }

            if (
                location.formattedAddress
            ) {
                return (
                    location.formattedAddress
                );
            }

            if (location.address) {
                return (
                    location.address
                );
            }

            if (location.name) {
                return (
                    location.name
                );
            }

            const longitude =
                Number(
                    location.longitude
                );

            const latitude =
                Number(
                    location.latitude
                );

            if (
                Number.isFinite(
                    longitude
                ) &&
                Number.isFinite(
                    latitude
                )
            ) {
                return `${latitude.toFixed(
                    6
                )}, ${longitude.toFixed(
                    6
                )}`;
            }

            return "";
        };

    const resetSearchResultsForLocationChange =
        () => {
            setFilteredProviders(
                []
            );

            setFilteredServices(
                []
            );

            setSelectedItem(
                null
            );

            setHasSearched(
                false
            );
        };

    const focusMapToLocation =
        (
            location
        ) => {
            const longitude =
                Number(
                    location
                        ?.longitude
                );

            const latitude =
                Number(
                    location
                        ?.latitude
                );

            if (
                !Number.isFinite(
                    longitude
                ) ||
                !Number.isFinite(
                    latitude
                ) ||
                !mapInstanceRef.current ||
                !window.ol
            ) {
                return;
            }

            /*
             * Chỉ đổi tâm bản đồ, KHÔNG ép zoom lớn.
             * Zoom hiện tại đang được RadiusSlider/RadarMap quản lý,
             * nên radar giữ kích thước trực quan như trước.
             */
            mapInstanceRef.current
                .getView()
                .animate({
                    center:
                        window.ol.proj.fromLonLat(
                            [
                                longitude,
                                latitude,
                            ]
                        ),

                    duration:
                        450,
                });
        };

    const loadCurrentAddress =
        async (
            longitude,
            latitude
        ) => {
            try {
                const result =
                    await reverseGeocode({
                        latitude,
                        longitude,
                    });

                const displayAddress =
                    getLocationDisplayText(
                        result
                    );

                setCurrentAddress(
                    displayAddress
                );

                return (
                    displayAddress
                );
            } catch (
                error
            ) {
                console.error(
                    "REVERSE CURRENT LOCATION ERROR:",
                    error
                );

                // Reverse lỗi không được làm hỏng GPS hiện tại.
                return "";
            }
        };

    const applyDraftSearchLocation =
        (
            location,
            fallbackAddress = "",
            shouldFocusMap = true
        ) => {
            const longitude =
                Number(
                    location
                        ?.longitude
                );

            const latitude =
                Number(
                    location
                        ?.latitude
                );

            if (
                !Number.isFinite(
                    longitude
                ) ||
                !Number.isFinite(
                    latitude
                )
            ) {
                setAddressError(
                    "Vị trí được chọn không có tọa độ hợp lệ."
                );

                return;
            }

            const formattedAddress =
                getLocationDisplayText(
                    location
                ) ||
                fallbackAddress ||
                `${latitude.toFixed(
                    6
                )}, ${longitude.toFixed(
                    6
                )}`;

            const normalizedLocation =
                {
                    ...location,

                    longitude,

                    latitude,

                    formattedAddress,
                };

            setRadarCenterOverride(
                null
            );

            skipNextAddressAutocompleteRef.current =
                true;

            setAddressKeyword(
                formattedAddress
            );

            setDraftSearchLocation(
                normalizedLocation
            );

            setIsAddressDirty(
                false
            );

            setAddressSuggestions(
                []
            );

            setShowAddressSuggestions(
                false
            );

            setAddressError(
                ""
            );

            resetSearchResultsForLocationChange();

            if (
                shouldFocusMap
            ) {
                focusMapToLocation(
                    normalizedLocation
                );
            }
        };

    // =====================================================
    // ADDRESS AUTOCOMPLETE
    // =====================================================

    useEffect(() => {
        if (
            skipNextAddressAutocompleteRef.current
        ) {
            skipNextAddressAutocompleteRef.current =
                false;

            return;
        }

        const keyword =
            addressKeyword.trim();

        if (
            keyword.length <
            3
        ) {
            addressAbortRef.current
                ?.abort();

            setAddressSuggestions(
                []
            );

            setIsLoadingAddressSuggestions(
                false
            );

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
                        setIsLoadingAddressSuggestions(
                            true
                        );

                        setAddressError(
                            ""
                        );

                        const location =
                            userLocationRef.current;

                        const latitude =
                            Array.isArray(
                                location
                            )
                                ? location[
                                      1
                                  ]
                                : null;

                        const longitude =
                            Array.isArray(
                                location
                            )
                                ? location[
                                      0
                                  ]
                                : null;

                        const data =
                            await autocompleteAddress({
                                input:
                                    keyword,

                                latitude,

                                longitude,

                                signal:
                                    controller.signal,
                            });

                        setAddressSuggestions(
                            Array.isArray(
                                data
                            )
                                ? data
                                : []
                        );

                        setShowAddressSuggestions(
                            true
                        );
                    } catch (
                        error
                    ) {
                        if (
                            error
                                ?.name ===
                                "CanceledError" ||
                            error
                                ?.name ===
                                "AbortError" ||
                            error
                                ?.code ===
                                "ERR_CANCELED"
                        ) {
                            return;
                        }

                        console.error(
                            "ADDRESS AUTOCOMPLETE ERROR:",
                            error
                        );

                        setAddressSuggestions(
                            []
                        );

                        setAddressError(
                            error
                                ?.response
                                ?.data
                                ?.message ||
                                "Không lấy được gợi ý địa chỉ."
                        );
                    } finally {
                        if (
                            addressAbortRef.current ===
                            controller
                        ) {
                            setIsLoadingAddressSuggestions(
                                false
                            );
                        }
                    }
                },

                350
            );

        return () => {
            clearTimeout(
                timer
            );
        };
    }, [
        addressKeyword,
    ]);

    // =====================================================
    // INITIAL LOAD
    // =====================================================

    useEffect(() => {
        loadCategories();

        const savedLocation =
            getSavedUserLocation();

        if (
            savedLocation
        ) {
            userLocationRef.current =
                savedLocation;

            setUserLocation(
                savedLocation
            );

            const [
                longitude,
                latitude,
            ] =
                savedLocation;

            loadCurrentAddress(
                longitude,
                latitude
            ).then(
                (
                    address
                ) => {
                    if (
                        !address
                    ) {
                        return;
                    }

                    skipNextAddressAutocompleteRef.current =
                        true;

                    setAddressKeyword(
                        address
                    );
                }
            );

            return;
        }

        requestCurrentLocation(
            false
        );

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // =====================================================
    // CLOSE SUGGESTIONS
    // =====================================================

    useEffect(() => {
        const handleClickOutside =
            (
                event
            ) => {
                if (
                    searchInputRef.current &&
                    !searchInputRef.current.contains(
                        event.target
                    )
                ) {
                    setShowSuggestions(
                        false
                    );
                }

                if (
                    addressInputRef.current &&
                    !addressInputRef.current.contains(
                        event.target
                    )
                ) {
                    setShowAddressSuggestions(
                        false
                    );
                }
            };

        document.addEventListener(
            "mousedown",
            handleClickOutside
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
        };
    }, []);

    // =====================================================
    // CLEANUP GEOCODING REQUESTS
    // =====================================================

    useEffect(() => {
        return () => {
            addressAbortRef.current
                ?.abort();

            mapReverseAbortRef.current
                ?.abort();
        };
    }, []);

    // =====================================================
    // LOAD CATEGORIES
    // =====================================================

    const loadCategories =
        async () => {
            try {
                const data =
                    await getMapSearchCategories();

                const categories =
                    Array.isArray(
                        data
                    )
                        ? data
                        : [];

                const options =
                    categories
                        .filter(
                            (
                                item
                            ) =>
                                item &&
                                item.parentId ==
                                    null
                        )
                        .map(
                            (
                                item
                            ) => ({
                                value:
                                    String(
                                        item.categoryId
                                    ),

                                label:
                                    item.name,
                            })
                        );

                setCategoryOptions([
                    {
                        value:
                            "",

                        label:
                            "Loại dịch vụ",
                    },

                    ...options,
                ]);

                const map =
                    {};

                categories.forEach(
                    (
                        item
                    ) => {
                        if (
                            item &&
                            item.categoryId !=
                                null
                        ) {
                            map[
                                item.categoryId
                            ] =
                                item.name;
                        }
                    }
                );

                setCategoryMap(
                    map
                );
            } catch (
                error
            ) {
                console.error(
                    "Lỗi tải danh mục dịch vụ:",
                    error
                );
            }
        };

    // =====================================================
    // SEARCH CATEGORY SUGGESTIONS
    // =====================================================

    const handleCategoryInput =
        async (
            value
        ) => {
            setServiceKeyword(
                value
            );

            if (
                !value.trim()
            ) {
                setServiceType(
                    ""
                );

                setCategorySuggestions(
                    []
                );

                setShowSuggestions(
                    false
                );

                return;
            }

            setServiceType(
                ""
            );

            try {
                setIsLoadingSuggestions(
                    true
                );

                const data =
                    await searchMapCategories(
                        value
                    );

                const suggestions =
                    Array.isArray(
                        data
                    )
                        ? data
                        : [];

                setCategorySuggestions(
                    suggestions
                );

                setShowSuggestions(
                    true
                );
            } catch (
                error
            ) {
                console.error(
                    "Lỗi tìm gợi ý danh mục:",
                    error
                );

                setCategorySuggestions(
                    []
                );

                setShowSuggestions(
                    true
                );
            } finally {
                setIsLoadingSuggestions(
                    false
                );
            }
        };

    // =====================================================
    // SELECT CATEGORY
    // =====================================================

    const handleSelectCategory =
        (
            category
        ) => {
            if (
                !category
            ) {
                return;
            }

            const categoryId =
                category.categoryId;

            const categoryName =
                category.name;

            setServiceType(
                categoryId !=
                    null
                    ? String(
                          categoryId
                      )
                    : ""
            );

            setServiceKeyword(
                categoryName ||
                    ""
            );

            setCategorySuggestions(
                []
            );

            setShowSuggestions(
                false
            );

            setErrorMessage(
                ""
            );
        };

    // =====================================================
    // CLEAR CATEGORY
    // =====================================================

    const handleClearCategory =
        () => {
            setServiceType(
                ""
            );

            setServiceKeyword(
                ""
            );

            setCategorySuggestions(
                []
            );

            setShowSuggestions(
                false
            );

            searchInputRef.current
                ?.querySelector(
                    "input"
                )
                ?.focus();
        };

    // =====================================================
    // KEYBOARD CATEGORY
    // =====================================================

    const handleCategoryKeyDown =
        (
            event
        ) => {
            if (
                event.key ===
                "Enter"
            ) {
                event.preventDefault();

                if (
                    categorySuggestions.length >
                    0
                ) {
                    handleSelectCategory(
                        categorySuggestions[
                            0
                        ]
                    );
                }

                return;
            }

            if (
                event.key ===
                "Escape"
            ) {
                setShowSuggestions(
                    false
                );
            }
        };

    // =====================================================
    // REQUEST CURRENT LOCATION
    // =====================================================

    const requestCurrentLocation =
        async (
            showError = true
        ) => {
            try {
                setIsLocating(
                    true
                );

                const gps =
                    await getCurrentBrowserLocation();

                const {
                    longitude,
                    latitude,
                    accuracy,
                } =
                    gps;

                const currentLocation =
                    userLocationRef.current;

                console.log(
                    "GPS accuracy:",
                    accuracy,
                    "m"
                );

                // =================================================
                // GPS QUÁ KÉM
                // =================================================

                if (
                    currentLocation &&
                    Number.isFinite(
                        accuracy
                    ) &&
                    accuracy >
                        MAX_ACCEPTED_ACCURACY_METERS
                ) {
                    console.warn(
                        "Bỏ GPS vì accuracy quá thấp:",
                        accuracy,
                        "m"
                    );

                    return (
                        currentLocation
                    );
                }

                // =================================================
                // GPS NHẢY XA BẤT THƯỜNG
                // =================================================

                if (
                    currentLocation
                ) {
                    const [
                        oldLongitude,
                        oldLatitude,
                    ] =
                        currentLocation;

                    const movedMeters =
                        calculateDistanceMeters(
                            oldLongitude,
                            oldLatitude,
                            longitude,
                            latitude
                        );

                    console.log(
                        "GPS moved:",
                        movedMeters.toFixed(
                            1
                        ),
                        "m"
                    );

                    if (
                        movedMeters >
                            SUSPICIOUS_JUMP_METERS &&
                        Number.isFinite(
                            accuracy
                        ) &&
                        accuracy >
                            MAX_ACCURACY_FOR_BIG_JUMP
                    ) {
                        console.warn(
                            "Bỏ GPS nhảy bất thường:",
                            {
                                movedMeters,
                                accuracy,
                            }
                        );

                        return (
                            currentLocation
                        );
                    }
                }

                // =================================================
                // GPS HỢP LỆ
                // =================================================

                const acceptedLocation =
                    [
                        longitude,
                        latitude,
                    ];

                saveUserLocation({
                    longitude,
                    latitude,
                    accuracy,
                });

                userLocationRef.current =
                    acceptedLocation;

                setUserLocation(
                    acceptedLocation
                );

                /*
                 * GPS thật -> tên đường.
                 *
                 * Reverse chạy nền. Nếu Goong lỗi,
                 * GPS/search cũ vẫn tiếp tục hoạt động.
                 */
                loadCurrentAddress(
                    longitude,
                    latitude
                ).then(
                    (
                        address
                    ) => {
                        if (
                            !address ||
                            confirmedSearchLocation ||
                            draftSearchLocation ||
                            isAddressDirty
                        ) {
                            return;
                        }

                        skipNextAddressAutocompleteRef.current =
                            true;

                        setAddressKeyword(
                            address
                        );
                    }
                );

                setErrorMessage(
                    ""
                );

                return (
                    acceptedLocation
                );
            } catch (
                error
            ) {
                console.error(
                    "Không lấy được vị trí hiện tại:",
                    error
                );

                // =================================================
                // FALLBACK VỊ TRÍ TỐT TRƯỚC ĐÓ
                // =================================================

                const fallback =
                    userLocationRef.current ||
                    getSavedUserLocation();

                if (
                    fallback
                ) {
                    console.warn(
                        "Dùng lại vị trí trước đó:",
                        fallback
                    );

                    return (
                        fallback
                    );
                }

                if (
                    showError
                ) {
                    setErrorMessage(
                        "Không lấy được vị trí hiện tại. Vui lòng cho phép trình duyệt truy cập vị trí."
                    );
                }

                return null;
            } finally {
                setIsLocating(
                    false
                );
            }
        };

    // =====================================================
    // ADDRESS INPUT
    // =====================================================

    const handleAddressInputChange =
        (
            value
        ) => {
            setAddressKeyword(
                value
            );

            setAddressError(
                ""
            );

            setDraftSearchLocation(
                null
            );

            setAddressSuggestions(
                []
            );

            setShowAddressSuggestions(
                true
            );

            if (
                !value.trim()
            ) {
                setIsAddressDirty(
                    false
                );

                setConfirmedSearchLocation(
                    null
                );

                setAddressSuggestions(
                    []
                );

                resetSearchResultsForLocationChange();

                return;
            }

            setIsAddressDirty(
                true
            );
        };

    // =====================================================
    // USE CURRENT LOCATION
    // =====================================================

    const handleUseCurrentLocation =
        async () => {
            try {
                setIsResolvingAddress(
                    true
                );

                setAddressError(
                    ""
                );

                let location =
                    userLocationRef.current;

                if (
                    !location
                ) {
                    location =
                        await requestCurrentLocation(
                            true
                        );
                }

                if (
                    !location
                ) {
                    return;
                }

                const [
                    longitude,
                    latitude,
                ] =
                    location;

                let displayAddress =
                    currentAddress;

                if (
                    !displayAddress
                ) {
                    displayAddress =
                        await loadCurrentAddress(
                            longitude,
                            latitude
                        );
                }

                applyDraftSearchLocation(
                    {
                        longitude,

                        latitude,

                        formattedAddress:
                            displayAddress ||
                            "Vị trí hiện tại",
                    },

                    "Vị trí hiện tại"
                );
            } catch (
                error
            ) {
                console.error(
                    "USE CURRENT LOCATION ERROR:",
                    error
                );

                setAddressError(
                    "Không thể sử dụng vị trí hiện tại."
                );
            } finally {
                setIsResolvingAddress(
                    false
                );
            }
        };

    // =====================================================
    // SELECT GOONG SUGGESTION
    // =====================================================

    const handleSelectAddressSuggestion =
        async (
            suggestion
        ) => {
            if (
                !suggestion
                    ?.placeId
            ) {
                return;
            }

            try {
                setIsResolvingAddress(
                    true
                );

                setAddressError(
                    ""
                );

                addressAbortRef.current
                    ?.abort();

                const location =
                    await getPlaceDetail(
                        suggestion.placeId
                    );

                applyDraftSearchLocation(
                    location,
                    suggestion.description
                );
            } catch (
                error
            ) {
                if (
                    error
                        ?.name ===
                        "CanceledError" ||
                    error
                        ?.name ===
                        "AbortError" ||
                    error
                        ?.code ===
                        "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "PLACE DETAIL ERROR:",
                    error
                );

                setAddressError(
                    error
                        ?.response
                        ?.data
                        ?.message ||
                        "Không lấy được chi tiết địa chỉ."
                );
            } finally {
                setIsResolvingAddress(
                    false
                );
            }
        };

    // =====================================================
    // FORWARD GEOCODE FALLBACK
    // =====================================================

    const handleFindAddress =
        async () => {
            const keyword =
                addressKeyword.trim();

            if (
                !keyword
            ) {
                setAddressError(
                    "Vui lòng nhập địa chỉ."
                );

                return;
            }

            try {
                setIsResolvingAddress(
                    true
                );

                setAddressError(
                    ""
                );

                setShowAddressSuggestions(
                    false
                );

                addressAbortRef.current
                    ?.abort();

                /*
                 * Nếu autocomplete đã có kết quả,
                 * ưu tiên kết quả đầu tiên.
                 */
                if (
                    addressSuggestions.length >
                    0
                ) {
                    const firstSuggestion =
                        addressSuggestions[
                            0
                        ];

                    const location =
                        await getPlaceDetail(
                            firstSuggestion.placeId
                        );

                    applyDraftSearchLocation(
                        location,
                        firstSuggestion.description
                    );

                    return;
                }

                /*
                 * Không có suggestion:
                 * dùng forward geocode để lấy best match.
                 */
                const location =
                    await forwardGeocode(
                        keyword
                    );

                applyDraftSearchLocation(
                    location,
                    keyword
                );
            } catch (
                error
            ) {
                if (
                    error
                        ?.name ===
                        "CanceledError" ||
                    error
                        ?.name ===
                        "AbortError" ||
                    error
                        ?.code ===
                        "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "FORWARD GEOCODE ERROR:",
                    error
                );

                setAddressError(
                    error
                        ?.response
                        ?.data
                        ?.message ||
                        "Không tìm thấy địa chỉ phù hợp."
                );
            } finally {
                setIsResolvingAddress(
                    false
                );
            }
        };

    // =====================================================
    // ADDRESS KEYBOARD
    // =====================================================

    const handleAddressKeyDown =
        (
            event
        ) => {
            if (
                event.key ===
                "Enter"
            ) {
                event.preventDefault();

                handleFindAddress();

                return;
            }

            if (
                event.key ===
                "Escape"
            ) {
                setShowAddressSuggestions(
                    false
                );
            }
        };

    // =====================================================
    // CONFIRM SEARCH LOCATION
    // =====================================================

    const handleConfirmSearchLocation =
        () => {
            if (
                !draftSearchLocation
            ) {
                return;
            }

            setConfirmedSearchLocation(
                draftSearchLocation
            );

            setDraftSearchLocation(
                null
            );

            setIsAddressDirty(
                false
            );

            setAddressError(
                ""
            );

            setErrorMessage(
                ""
            );
        };

    // =====================================================
    // CANCEL DRAFT SEARCH LOCATION
    // =====================================================

    const handleCancelDraftLocation =
        () => {
            setDraftSearchLocation(
                null
            );

            setIsAddressDirty(
                false
            );

            const fallbackLocation =
                confirmedSearchLocation;

            const fallbackAddress =
                fallbackLocation
                    ? getLocationDisplayText(
                          fallbackLocation
                      )
                    : currentAddress;

            skipNextAddressAutocompleteRef.current =
                true;

            setAddressKeyword(
                fallbackAddress ||
                ""
            );

            setAddressError(
                ""
            );

            if (
                fallbackLocation
            ) {
                focusMapToLocation(
                    fallbackLocation
                );
            } else if (
                Array.isArray(
                    userLocationRef.current
                )
            ) {
                const [
                    longitude,
                    latitude,
                ] =
                    userLocationRef.current;

                focusMapToLocation(
                    {
                        longitude,
                        latitude,
                    },

                    14
                );
            }
        };

    // =====================================================
    // CLEAR ADDRESS
    // =====================================================

    const handleClearAddress =
        () => {
            addressAbortRef.current
                ?.abort();

            mapReverseAbortRef.current
                ?.abort();

            setAddressKeyword(
                ""
            );

            setAddressSuggestions(
                []
            );

            setShowAddressSuggestions(
                true
            );

            setDraftSearchLocation(
                null
            );

            setConfirmedSearchLocation(
                null
            );

            setIsAddressDirty(
                false
            );

            setAddressError(
                ""
            );

            resetSearchResultsForLocationChange();

            addressInputRef.current
                ?.querySelector(
                    "input"
                )
                ?.focus();
        };

    // =====================================================
    // PICK / DRAG LOCATION ON MAP
    // =====================================================

    const handleMapLocationPicked =
        async ({
            longitude,
            latitude,
        }) => {
            const safeLongitude =
                Number(
                    longitude
                );

            const safeLatitude =
                Number(
                    latitude
                );

            if (
                !Number.isFinite(
                    safeLongitude
                ) ||
                !Number.isFinite(
                    safeLatitude
                )
            ) {
                return;
            }

            mapReverseAbortRef.current
                ?.abort();

            const controller =
                new AbortController();

            mapReverseAbortRef.current =
                controller;

            const rawLocation =
                {
                    longitude:
                        safeLongitude,

                    latitude:
                        safeLatitude,

                    formattedAddress:
                        `${safeLatitude.toFixed(
                            6
                        )}, ${safeLongitude.toFixed(
                            6
                        )}`,
                };

            /*
             * Đặt marker ngay để UI phản hồi tức thì.
             * Reverse geocode cập nhật địa chỉ sau.
             */
            applyDraftSearchLocation(
                rawLocation,
                "",
                false
            );

            try {
                setIsResolvingAddress(
                    true
                );

                const location =
                    await reverseGeocode({
                        latitude:
                            safeLatitude,

                        longitude:
                            safeLongitude,

                        signal:
                            controller.signal,
                    });

                if (
                    mapReverseAbortRef.current !==
                    controller
                ) {
                    return;
                }

                applyDraftSearchLocation(
                    location,
                    getLocationDisplayText(
                        rawLocation
                    ),
                    false
                );
            } catch (
                error
            ) {
                if (
                    error
                        ?.name ===
                        "CanceledError" ||
                    error
                        ?.name ===
                        "AbortError" ||
                    error
                        ?.code ===
                        "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "REVERSE PICKED LOCATION ERROR:",
                    error
                );

                /*
                 * Reverse lỗi vẫn giữ tọa độ để khách
                 * có thể xác nhận vị trí chính xác trên map.
                 */
                setAddressError(
                    "Không lấy được tên đường tại vị trí này. Bạn vẫn có thể chọn tọa độ hiện tại."
                );
            } finally {
                if (
                    mapReverseAbortRef.current ===
                    controller
                ) {
                    setIsResolvingAddress(
                        false
                    );
                }
            }
        };

    // =====================================================
    // SEARCH PROVIDERS
    // =====================================================

    const handleSearch =
        async () => {
            try {
                setRadarCenterOverride(
                    null
                );

                setIsSearching(
                    true
                );

                setSelectedItem(
                    null
                );

                setErrorMessage(
                    ""
                );

                setShowSuggestions(
                    false
                );

                setShowAddressSuggestions(
                    false
                );

                // =================================================
                // XÁC ĐỊNH TÂM TÌM KIẾM
                // =================================================

                if (
                    isAddressDirty
                ) {
                    setHasSearched(
                        true
                    );

                    setErrorMessage(
                        "Bạn đã nhập địa chỉ nhưng chưa chọn một địa chỉ phù hợp."
                    );

                    return;
                }

                if (
                    draftSearchLocation
                ) {
                    setHasSearched(
                        true
                    );

                    setErrorMessage(
                        'Vui lòng bấm "Chọn vị trí này" trước khi tìm nhà cung cấp.'
                    );

                    return;
                }

                let currentLocation =
                    null;

                /*
                 * Ưu tiên vị trí đã được khách xác nhận.
                 */
                if (
                    confirmedSearchLocation
                ) {
                    currentLocation =
                        [
                            Number(
                                confirmedSearchLocation.longitude
                            ),

                            Number(
                                confirmedSearchLocation.latitude
                            ),
                        ];
                } else {
                    /*
                     * Không chọn địa chỉ khác:
                     * giữ hành vi cũ và dùng GPS thật.
                     */
                    currentLocation =
                        await requestCurrentLocation(
                            false
                        );

                    if (
                        !currentLocation &&
                        userLocationRef.current
                    ) {
                        currentLocation =
                            userLocationRef.current;
                    }
                }

                if (
                    !currentLocation
                ) {
                    setHasSearched(
                        true
                    );

                    setErrorMessage(
                        "Không xác định được vị trí tìm kiếm."
                    );

                    return;
                }

                const [
                    longitude,
                    latitude,
                ] =
                    currentLocation;

                const {
                    minPrice,
                    maxPrice,
                } =
                    getPriceFilter(
                        priceRange
                    );

                // =================================================
                // PAYLOAD
                // =================================================

                const payload =
                    {
                        longitude,

                        latitude,

                        serviceCategoryId:
                            serviceType
                                ? Number(
                                      serviceType
                                  )
                                : null,

                        radiusKm:
                            Number(
                                radius
                            ),

                        minPrice,

                        maxPrice,
                    };

                console.log(
                    "================================"
                );

                console.log(
                    "MAP SEARCH PAYLOAD"
                );

                console.log(
                    payload
                );

                console.log(
                    "================================"
                );

                const result =
                    await searchProvidersForMap(
                        payload
                    );

                console.log(
                    "===== MAP PROVIDERS RESULT =====",
                    result
                );

                const resultList =
                    Array.isArray(
                        result
                    )
                        ? result
                        : [];

                // =================================================
                // NORMALIZE SERVICES
                // =================================================

                const rawServices =
                    resultList.flatMap(
                        (
                            provider
                        ) =>
                            getProviderPackages(
                                provider
                            ).map(
                                (
                                    pkg
                                ) =>
                                    normalizeServicePackage(
                                        pkg,
                                        provider,
                                        categoryMap
                                    )
                            )
                    );

                const groupedServices =
                    groupServicesByLowestPrice(
                        rawServices
                    );

                // =================================================
                // NORMALIZE PROVIDERS
                // =================================================

                const providers =
                    resultList
                        .filter(
                            (
                                item
                            ) =>
                                item.longitude !=
                                    null &&
                                item.latitude !=
                                    null
                        )
                        .map(
                            (
                                item
                            ) => {
                                const rawProviderServices =
                                    getProviderPackages(
                                        item
                                    ).map(
                                        (
                                            pkg
                                        ) =>
                                            normalizeServicePackage(
                                                pkg,
                                                item,
                                                categoryMap
                                            )
                                    );

                                const providerServices =
                                    groupServicesByLowestPrice(
                                        rawProviderServices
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

                                    lon:
                                        Number(
                                            item.longitude
                                        ),

                                    lat:
                                        Number(
                                            item.latitude
                                        ),

                                    longitude:
                                        Number(
                                            item.longitude
                                        ),

                                    latitude:
                                        Number(
                                            item.latitude
                                        ),

                                    distance:
                                        Number(
                                            item.distanceKm ??
                                                0
                                        ),

                                    distanceKm:
                                        Number(
                                            item.distanceKm ??
                                                0
                                        ),

                                    priceMin:
                                        Number(
                                            item.minPrice ??
                                                0
                                        ),

                                    minPrice:
                                        Number(
                                            item.minPrice ??
                                                0
                                        ),

                                    rating:
                                        Number(
                                            item.ratingAvg ??
                                                0
                                        ),

                                    ratingAvg:
                                        Number(
                                            item.ratingAvg ??
                                                0
                                        ),

                                    ratingCount:
                                        Number(
                                            item.ratingCount ??
                                                0
                                        ),

                                    avatar:
                                        resolveApiUrl(
                                            item.avatarUrl
                                        ) ||
                                        DEFAULT_AVATAR,

                                    avatarUrl:
                                        resolveApiUrl(
                                            item.avatarUrl
                                        ) ||
                                        DEFAULT_AVATAR,

                                    // =========================================
                                    // PROVIDER MAP STATUS
                                    // =========================================

                                    isOpen:
                                        Boolean(
                                            item.isOpen
                                        ),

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
                            }
                        );

                // =================================================
                // UPDATE UI
                // =================================================

                setFilteredProviders(
                    providers
                );

                setFilteredServices(
                    groupedServices
                );

                setHasSearched(
                    true
                );

                if (
                    providers.length ===
                        0 &&
                    groupedServices.length ===
                        0
                ) {
                    setErrorMessage(
                        "Không tìm thấy nhà cung cấp hoặc dịch vụ phù hợp trong khu vực này."
                    );
                }
            } catch (
                error
            ) {
                console.error(
                    "Lỗi quét nhà cung cấp:",
                    error
                );

                console.error(
                    "Response:",
                    error
                        ?.response
                        ?.data
                );

                setFilteredProviders(
                    []
                );

                setFilteredServices(
                    []
                );

                setHasSearched(
                    true
                );

                setErrorMessage(
                    "Không thể quét nhà cung cấp dịch vụ. Vui lòng thử lại."
                );
            } finally {
                setIsSearching(
                    false
                );
            }
        };

    // =====================================================
    // SELECT CARD
    // =====================================================

    const handleSelectCard =
        (
            item
        ) => {
            if (
                !item
            ) {
                return;
            }

            setSelectedItem(
                item
            );

            if (
                item.type ===
                    "provider" &&
                mapInstanceRef.current &&
                window.ol &&
                item.lon !=
                    null &&
                item.lat !=
                    null
            ) {
                mapInstanceRef.current
                    .getView()
                    .animate({
                        center:
                            window.ol.proj.fromLonLat(
                                [
                                    item.lon,
                                    item.lat,
                                ]
                            ),

                        zoom:
                            15.5,

                        duration:
                            450,
                    });
            }
        };

    // =====================================================
    // RECENTER TO CURRENT LOCATION - INSTANT / SMOOTH
    // =====================================================

    const handleRecenterToCurrentLocation =
        () => {
            /*
             * Không xin GPS mới ở đây.
             *
             * Nút này hoạt động giống nút "Hủy" vị trí:
             * dùng ngay vị trí tốt nhất đang có trong ref/state/localStorage,
             * nên phản hồi tức thì và không phải chờ navigator.geolocation.
             */
            const location =
                userLocationRef.current ||
                userLocation ||
                getSavedUserLocation();

            if (
                !Array.isArray(
                    location
                ) ||
                location.length < 2
            ) {
                setErrorMessage(
                    "Chưa có vị trí hiện tại để điều hướng."
                );

                return null;
            }

            const longitude =
                Number(
                    location[0]
                );

            const latitude =
                Number(
                    location[1]
                );

            if (
                !Number.isFinite(
                    longitude
                ) ||
                !Number.isFinite(
                    latitude
                )
            ) {
                return null;
            }

            /*
             * Hủy toàn bộ vị trí khác đã chọn.
             */
            addressAbortRef.current
                ?.abort();

            mapReverseAbortRef.current
                ?.abort();

            setDraftSearchLocation(
                null
            );

            setConfirmedSearchLocation(
                null
            );

            setIsAddressDirty(
                false
            );

            setAddressSuggestions(
                []
            );

            setShowAddressSuggestions(
                false
            );

            setAddressError(
                ""
            );

            setErrorMessage(
                ""
            );

            setSelectedItem(
                null
            );

            /*
             * Thanh địa chỉ đổi ngay về vị trí hiện tại.
             * Không chờ reverse geocode nên nút phản hồi tức thì.
             *
             * currentAddress là địa chỉ GPS thật đã tải trước đó.
             */
            skipNextAddressAutocompleteRef.current =
                true;

            setAddressKeyword(
                currentAddress ||
                    "Vị trí hiện tại"
            );

            /*
             * Kết quả cũ thuộc tâm tìm kiếm trước -> xóa ngay.
             */
            resetSearchResultsForLocationChange();

            /*
             * Radar bám GPS hiện tại ngay lập tức.
             */
            setRadarCenterOverride([
                longitude,
                latitude,
            ]);

            /*
             * Nếu trước đó chưa lấy được tên đường,
             * reverse geocode chạy NỀN sau khi UI đã cập nhật.
             * Không await -> không làm nút bị loading/chậm.
             */
            if (!currentAddress) {
                loadCurrentAddress(
                    longitude,
                    latitude
                ).then(
                    (address) => {
                        if (!address) {
                            return;
                        }

                        skipNextAddressAutocompleteRef.current =
                            true;

                        setAddressKeyword(
                            address
                        );
                    }
                );
            }

            return [
                longitude,
                latitude,
            ];
        };

    // =====================================================
    // ACTIVE SEARCH LOCATION FOR MAP
    // =====================================================

    const activeSearchLocation =
        draftSearchLocation ||
        confirmedSearchLocation;

    const mapSearchCenter =
        useMemo(
            () => {
                if (
                    Array.isArray(
                        radarCenterOverride
                    ) &&
                    radarCenterOverride.length >=
                        2
                ) {
                    return [
                        Number(
                            radarCenterOverride[
                                0
                            ]
                        ),

                        Number(
                            radarCenterOverride[
                                1
                            ]
                        ),
                    ];
                }

                return activeSearchLocation
                    ? [
                          Number(
                              activeSearchLocation.longitude
                          ),

                          Number(
                              activeSearchLocation.latitude
                          ),
                      ]
                    : null;
            },

            [
                radarCenterOverride,
                activeSearchLocation
                    ?.longitude,
                activeSearchLocation
                    ?.latitude,
            ]
        );

    // =========================================================
    // RENDER
    // =========================================================

    return (
        <div
            className="
                flex
                flex-col
                h-full
                bg-[#F5EFEB]
                font-sans
                overflow-hidden
            "
        >
            {/* =================================================
                HEADER
            ================================================= */}

            <header
                ref={
                    headerRef
                }
                className="
                    bg-white
                    border-b
                    border-[#CBD9E6]
                    shadow-sm
                    px-3
                    sm:px-4
                    py-3
                    z-50
                    shrink-0
                "
            >
                <div
                    className="
                        max-w-7xl
                        mx-auto
                    "
                >
                    {/* TITLE */}

                    <div
                        className="
                            mb-2.5
                            flex
                            items-end
                            justify-between
                            gap-3
                        "
                    >
                        <div>
                            <h1
                                className="
                                    text-[15px]
                                    font-extrabold
                                    text-[#2F416D]
                                    tracking-tight
                                "
                            >
                                Tìm dịch vụ quanh bạn
                            </h1>
{/* 
                            <p
                                className="
                                    hidden
                                    sm:block
                                    mt-0.5
                                    text-[11px]
                                    font-medium
                                    text-[#7B909C]
                                "
                            >
                                Chọn vị trí, dịch vụ và phạm vi tìm kiếm
                            </p> */}
                        </div>
                    </div>

                    {/* FILTERS */}

                    <div
                        className="
                            grid
                            grid-cols-1
                            sm:grid-cols-2
                            xl:grid-cols-[minmax(300px,1.7fr)_minmax(210px,1.1fr)_minmax(190px,1fr)_140px_auto]
                            items-end
                            gap-2
                            rounded-2xl
                            border
                            border-[#E1E8EC]
                            bg-[#F8FAFB]
                            p-2.5
                        "
                    >
                        {/* ADDRESS SEARCH */}

                        <div
                            ref={
                                addressInputRef
                            }
                            className="
                                relative
                                min-w-0
                            "
                        >
                            <label
                                className="
                                    mb-1
                                    block
                                    text-[10px]
                                    font-extrabold
                                    uppercase
                                    tracking-[0.08em]
                                    text-[#587C8D]
                                "
                            >
                                Địa chỉ
                            </label>

                            <div className="relative w-full">
                                <MapPin
                                    size={15}
                                    className="
                                        absolute
                                        left-3
                                        top-1/2
                                        -translate-y-1/2
                                        text-[#587C8D]
                                        pointer-events-none
                                    "
                                />

                                <input
                                    type="text"
                                    value={
                                        addressKeyword
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        handleAddressInputChange(
                                            event
                                                .target
                                                .value
                                        )
                                    }
                                    onFocus={() =>
                                        setShowAddressSuggestions(
                                            true
                                        )
                                    }
                                    onKeyDown={
                                        handleAddressKeyDown
                                    }
                                    placeholder="Nhập địa chỉ tìm kiếm..."
                                    autoComplete="off"
                                    className="
                                        w-full
                                        h-11
                                        bg-white
                                        border
                                        border-[#D9E2E8]
                                        rounded-xl
                                        pl-9
                                        pr-[68px]
                                        text-xs
                                        font-semibold
                                        shadow-sm
                                        text-[#2F416D]
                                        placeholder:text-[#8FA2AD]
                                        outline-none
                                        hover:border-[#AFC2CC]
                                        focus:border-[#587C8D]
                                        focus:ring-2
                                        focus:ring-[#587C8D]/10
                                        transition-all
                                    "
                                />

                                {addressKeyword && (
                                    <button
                                        type="button"
                                        onClick={
                                            handleClearAddress
                                        }
                                        className="
                                            absolute
                                            right-9
                                            top-1/2
                                            -translate-y-1/2
                                            w-5
                                            h-5
                                            rounded-full
                                            flex
                                            items-center
                                            justify-center
                                            text-[#587C8D]
                                            hover:bg-[#CBD9E6]
                                            transition
                                        "
                                        title="Xóa địa chỉ"
                                        aria-label="Xóa địa chỉ"
                                    >
                                        <X
                                            size={12}
                                        />
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={
                                        handleFindAddress
                                    }
                                    disabled={
                                        isResolvingAddress
                                    }
                                    className="
                                        absolute
                                        right-1
                                        top-1/2
                                        -translate-y-1/2
                                        w-8
                                        h-8
                                        rounded-lg
                                        flex
                                        items-center
                                        justify-center
                                        bg-[#2F416D]
                                        text-white
                                        hover:bg-[#587C8D]
                                        disabled:opacity-50
                                        transition
                                    "
                                    title="Tìm địa chỉ"
                                    aria-label="Tìm địa chỉ"
                                >
                                    <Search
                                        size={13}
                                        className={
                                            isResolvingAddress
                                                ? "animate-pulse"
                                                : ""
                                        }
                                    />
                                </button>
                            </div>

                            {showAddressSuggestions && (
                                <div
                                    className="
                                        absolute
                                        top-full
                                        left-0
                                        right-0
                                        mt-1
                                        bg-white
                                        border
                                        border-[#CBD9E6]
                                        rounded-xl
                                        shadow-xl
                                        overflow-hidden
                                        z-[10000]
                                    "
                                >
                                    <button
                                        type="button"
                                        onClick={
                                            handleUseCurrentLocation
                                        }
                                        disabled={
                                            isResolvingAddress
                                        }
                                        className="
                                            w-full
                                            text-left
                                            px-3
                                            py-2.5
                                            border-b
                                            border-gray-100
                                            hover:bg-[#F5EFEB]
                                            disabled:opacity-60
                                            transition
                                        "
                                    >
                                        <div
                                            className="
                                                flex
                                                items-start
                                                gap-2
                                            "
                                        >
                                            <div
                                                className="
                                                    w-7
                                                    h-7
                                                    rounded-lg
                                                    bg-[#CBD9E6]/50
                                                    flex
                                                    items-center
                                                    justify-center
                                                    shrink-0
                                                "
                                            >
                                                <LocateFixed
                                                    size={14}
                                                    className="text-[#2F416D]"
                                                />
                                            </div>

                                            <div className="min-w-0">
                                                <p
                                                    className="
                                                        text-xs
                                                        font-bold
                                                        text-[#2F416D]
                                                    "
                                                >
                                                    Vị trí hiện tại
                                                </p>

                                                {currentAddress && (
                                                    <p
                                                        className="
                                                            mt-0.5
                                                            text-[10px]
                                                            text-[#8FA2AD]
                                                            line-clamp-2
                                                        "
                                                    >
                                                        {
                                                            currentAddress
                                                        }
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </button>

                                    {isLoadingAddressSuggestions && (
                                        <div
                                            className="
                                                px-3
                                                py-3
                                                text-xs
                                                text-[#587C8D]
                                                font-semibold
                                            "
                                        >
                                            Đang tìm địa chỉ...
                                        </div>
                                    )}

                                    {!isLoadingAddressSuggestions &&
                                        addressSuggestions.length >
                                            0 && (
                                            <div
                                                className="
                                                    max-h-64
                                                    overflow-y-auto
                                                "
                                            >
                                                {addressSuggestions.map(
                                                    (
                                                        suggestion,
                                                        index
                                                    ) => (
                                                        <button
                                                            key={
                                                                suggestion.placeId ||
                                                                index
                                                            }
                                                            type="button"
                                                            onClick={() =>
                                                                handleSelectAddressSuggestion(
                                                                    suggestion
                                                                )
                                                            }
                                                            className="
                                                                w-full
                                                                text-left
                                                                px-3
                                                                py-2.5
                                                                border-b
                                                                border-gray-100
                                                                last:border-b-0
                                                                hover:bg-[#F5EFEB]
                                                                transition
                                                            "
                                                        >
                                                            <div
                                                                className="
                                                                    flex
                                                                    items-start
                                                                    gap-2
                                                                "
                                                            >
                                                                <MapPin
                                                                    size={14}
                                                                    className="
                                                                        mt-0.5
                                                                        shrink-0
                                                                        text-[#587C8D]
                                                                    "
                                                                />

                                                                <div className="min-w-0">
                                                                    <p
                                                                        className="
                                                                            text-xs
                                                                            font-bold
                                                                            text-[#2F416D]
                                                                        "
                                                                    >
                                                                        {
                                                                            suggestion.mainText ||
                                                                            suggestion.description
                                                                        }
                                                                    </p>

                                                                    {suggestion.secondaryText && (
                                                                        <p
                                                                            className="
                                                                                mt-0.5
                                                                                text-[10px]
                                                                                text-[#8FA2AD]
                                                                            "
                                                                        >
                                                                            {
                                                                                suggestion.secondaryText
                                                                            }
                                                                        </p>
                                                                    )}

                                                                    {suggestion.distanceMeters !=
                                                                        null && (
                                                                        <p
                                                                            className="
                                                                                mt-1
                                                                                text-[10px]
                                                                                text-[#587C8D]
                                                                            "
                                                                        >
                                                                            Cách vị trí hiện tại khoảng{" "}
                                                                            {(
                                                                                Number(
                                                                                    suggestion.distanceMeters
                                                                                ) /
                                                                                1000
                                                                            ).toFixed(
                                                                                1
                                                                            )}{" "}
                                                                            km
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </button>
                                                    )
                                                )}
                                            </div>
                                        )}

                                    {!isLoadingAddressSuggestions &&
                                        addressKeyword.trim()
                                            .length >=
                                            3 &&
                                        addressSuggestions.length ===
                                            0 &&
                                        !addressError && (
                                            <div
                                                className="
                                                    px-3
                                                    py-3
                                                    text-xs
                                                    text-gray-400
                                                    font-semibold
                                                "
                                            >
                                                Không có gợi ý. Bấm nút tìm để tìm vị trí gần đúng nhất.
                                            </div>
                                        )}

                                    {addressError && (
                                        <div
                                            className="
                                                px-3
                                                py-2
                                                text-[11px]
                                                font-semibold
                                                text-red-500
                                            "
                                        >
                                            {
                                                addressError
                                            }
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* SERVICE SEARCH */}

                        <div
                            ref={
                                searchInputRef
                            }
                            className="
                                relative
                                min-w-0
                            "
                        >
                            <label
                                className="
                                    mb-1
                                    block
                                    text-[10px]
                                    font-extrabold
                                    uppercase
                                    tracking-[0.08em]
                                    text-[#587C8D]
                                "
                            >
                                Loại dịch vụ
                            </label>

                            <div className="relative w-full">
                                <Search
                                    size={14}
                                    className="
                                        absolute
                                        left-3
                                        top-1/2
                                        -translate-y-1/2
                                        text-[#7B909C]
                                        pointer-events-none
                                    "
                                />

                                <input
                                    type="text"
                                    value={
                                        serviceKeyword
                                    }
                                    onChange={(e) =>
                                        handleCategoryInput(
                                            e
                                                .target
                                                .value
                                        )
                                    }
                                    onFocus={() => {
                                        if (
                                            serviceKeyword.trim()
                                        ) {
                                            setShowSuggestions(
                                                true
                                            );
                                        }
                                    }}
                                    onKeyDown={
                                        handleCategoryKeyDown
                                    }
                                    placeholder="Nhập loại dịch vụ..."
                                    autoComplete="off"
                                    className="
                                        w-full
                                        h-11
                                        bg-white
                                        border
                                        border-[#D9E2E8]
                                        rounded-xl
                                        pl-9
                                        pr-9
                                        text-xs
                                        font-semibold
                                        shadow-sm
                                        text-[#2F416D]
                                        placeholder:text-[#8FA2AD]
                                        outline-none
                                        hover:border-[#AFC2CC]
                                        focus:border-[#587C8D]
                                        focus:ring-2
                                        focus:ring-[#587C8D]/10
                                        transition-all
                                    "
                                />

                                {serviceKeyword && (
                                    <button
                                        type="button"
                                        onClick={
                                            handleClearCategory
                                        }
                                        className="
                                            absolute
                                            right-2
                                            top-1/2
                                            -translate-y-1/2
                                            w-5
                                            h-5
                                            rounded-full
                                            flex
                                            items-center
                                            justify-center
                                            text-[#587C8D]
                                            hover:bg-[#CBD9E6]
                                            transition
                                        "
                                    >
                                        <X
                                            size={
                                                13
                                            }
                                        />
                                    </button>
                                )}
                            </div>

                            {/* SUGGESTIONS */}

                            {showSuggestions && (
                                <div
                                    className="
                                        absolute
                                        top-full
                                        left-0
                                        right-0
                                        mt-1
                                        bg-white
                                        border
                                        border-[#CBD9E6]
                                        rounded-xl
                                        shadow-xl
                                        overflow-hidden
                                        z-[9999]
                                    "
                                >
                                    {isLoadingSuggestions ? (
                                        <div
                                            className="
                                                px-3
                                                py-3
                                                text-xs
                                                text-[#587C8D]
                                                font-semibold
                                            "
                                        >
                                            Đang tìm gợi ý...
                                        </div>
                                    ) : categorySuggestions.length >
                                      0 ? (
                                        <div
                                            className="
                                                max-h-64
                                                overflow-y-auto
                                            "
                                        >
                                            {categorySuggestions.map(
                                                (
                                                    category,
                                                    index
                                                ) => (
                                                    <button
                                                        type="button"
                                                        key={
                                                            category.categoryId ??
                                                            index
                                                        }
                                                        onClick={() =>
                                                            handleSelectCategory(
                                                                category
                                                            )
                                                        }
                                                        className="
                                                            w-full
                                                            text-left
                                                            px-3
                                                            py-2.5
                                                            hover:bg-[#F5EFEB]
                                                            transition
                                                            border-b
                                                            border-gray-100
                                                            last:border-b-0
                                                        "
                                                    >
                                                        <div
                                                            className="
                                                                flex
                                                                items-center
                                                                gap-2
                                                            "
                                                        >
                                                            <div
                                                                className="
                                                                    w-7
                                                                    h-7
                                                                    rounded-lg
                                                                    bg-[#CBD9E6]/50
                                                                    flex
                                                                    items-center
                                                                    justify-center
                                                                    shrink-0
                                                                "
                                                            >
                                                                <Search
                                                                    size={
                                                                        13
                                                                    }
                                                                    className="text-[#2F416D]"
                                                                />
                                                            </div>

                                                            <div className="min-w-0">
                                                                <p
                                                                    className="
                                                                        text-xs
                                                                        font-bold
                                                                        text-[#2F416D]
                                                                        truncate
                                                                    "
                                                                >
                                                                    {
                                                                        category.name
                                                                    }
                                                                </p>

                                                                {category.parentName && (
                                                                    <p
                                                                        className="
                                                                            text-[10px]
                                                                            text-[#8FA2AD]
                                                                            truncate
                                                                        "
                                                                    >
                                                                        {
                                                                            category.parentName
                                                                        }
                                                                    </p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </button>
                                                )
                                            )}
                                        </div>
                                    ) : (
                                        <div
                                            className="
                                                px-3
                                                py-3
                                                text-xs
                                                text-gray-400
                                                font-semibold
                                            "
                                        >
                                            Không tìm thấy loại
                                            dịch vụ phù hợp
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* RADIUS */}

                        <RadiusSlider
                            value={
                                radius
                            }
                            onChange={
                                setRadius
                            }
                        />

                        {/* PRICE */}

                        <FilterSelect
                            className="min-w-0"
                            label="Mức giá"
                            value={
                                priceRange
                            }
                            onChange={
                                setPriceRange
                            }
                            options={[
                                {
                                    value:
                                        "all",
                                    label:
                                        "Mọi giá",
                                },
                                {
                                    value:
                                        "low",
                                    label:
                                        "< 150k",
                                },
                                {
                                    value:
                                        "mid",
                                    label:
                                        "150–300k",
                                },
                                {
                                    value:
                                        "high",
                                    label:
                                        "> 300k",
                                },
                            ]}
                        />

                        {/* SEARCH BUTTON */}

                        <div
                            className="
                                flex
                                items-end
                                sm:col-span-2
                                xl:col-span-1
                            "
                        >
                            <button
                                type="button"
                                onClick={
                                    handleSearch
                                }
                                disabled={
                                    isSearching ||
                                    isLocating ||
                                    isResolvingAddress
                                }
                                aria-label="Tìm nhà cung cấp"
                                title="Tìm nhà cung cấp"
                                className="
                                    h-11
                                    w-full
                                    xl:w-auto
                                    min-w-[104px]
                                    px-4
                                    bg-[#2F416D]
                                    hover:bg-[#3E557F]
                                    disabled:opacity-50
                                    text-white
                                    rounded-xl
                                    flex
                                    items-center
                                    justify-center
                                    gap-2
                                    text-xs
                                    font-extrabold
                                    transition-all
                                    shadow-sm
                                    active:scale-[0.98]
                                "
                            >
                                <Search
                                    size={15}
                                    className={
                                        isSearching
                                            ? "animate-pulse"
                                            : ""
                                    }
                                />

                                <span>
                                    {isSearching
                                        ? "Đang tìm"
                                        : "Tìm kiếm"}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* SEARCH LOCATION CONFIRM */}

                {draftSearchLocation && (
                    <div
                        className="
                            max-w-7xl
                            mx-auto
                            mt-2
                            flex
                            flex-col
                            sm:flex-row
                            sm:items-center
                            sm:justify-between
                            gap-2
                            rounded-xl
                            border
                            border-[#E1E8EC]
                            bg-[#F8FAFB]
                            px-3
                            py-2
                        "
                    >
                        <div
                            className="
                                flex
                                items-start
                                gap-2
                                min-w-0
                            "
                        >
                            <MapPin
                                size={16}
                                className="
                                    mt-0.5
                                    shrink-0
                                    text-[#F97316]
                                "
                            />

                            <div className="min-w-0">
                                <p
                                    className="
                                        text-[10px]
                                        font-bold
                                        text-[#587C8D]
                                    "
                                >
                                    Vị trí đang chọn
                                </p>

                                <p
                                    className="
                                        text-xs
                                        font-bold
                                        text-[#2F416D]
                                        break-words
                                    "
                                >
                                    {
                                        getLocationDisplayText(
                                            draftSearchLocation
                                        )
                                    }
                                </p>

                                <p
                                    className="
                                        mt-0.5
                                        text-[10px]
                                        text-[#8FA2AD]
                                    "
                                >
                                    Có thể bấm vị trí khác trên bản đồ hoặc kéo ghim cam để chỉnh chính xác.
                                </p>
                            </div>
                        </div>

                        <div
                            className="
                                flex
                                gap-2
                                shrink-0
                            "
                        >
                            <button
                                type="button"
                                onClick={
                                    handleCancelDraftLocation
                                }
                                className="
                                    h-8
                                    px-3
                                    rounded-lg
                                    border
                                    border-[#CBD9E6]
                                    bg-white
                                    text-[11px]
                                    font-bold
                                    text-[#587C8D]
                                    hover:bg-gray-50
                                    transition
                                "
                            >
                                Hủy
                            </button>

                            <button
                                type="button"
                                onClick={
                                    handleConfirmSearchLocation
                                }
                                className="
                                    h-8
                                    px-3
                                    rounded-lg
                                    bg-[#2F416D]
                                    text-white
                                    text-[11px]
                                    font-bold
                                    flex
                                    items-center
                                    gap-1
                                    hover:bg-[#587C8D]
                                    transition
                                "
                            >
                                <Check
                                    size={13}
                                />

                                Chọn vị trí này
                            </button>
                        </div>
                    </div>
                )}

                {!draftSearchLocation &&
                    confirmedSearchLocation && (
                        <div
                            className="
                                max-w-7xl
                                mx-auto
                                mt-2
                                flex
                                items-start
                                gap-2
                                text-[11px]
                                font-semibold
                                text-[#2F416D]
                            "
                        >
                            <Check
                                size={14}
                                className="
                                    mt-0.5
                                    shrink-0
                                    text-green-600
                                "
                            />

                            <span>
                                Đang tìm quanh:{" "}
                                <b>
                                    {
                                        getLocationDisplayText(
                                            confirmedSearchLocation
                                        )
                                    }
                                </b>
                            </span>
                        </div>
                    )}

                {addressError &&
                    !showAddressSuggestions && (
                        <div
                            className="
                                max-w-7xl
                                mx-auto
                                mt-2
                                text-[11px]
                                font-semibold
                                text-red-500
                            "
                        >
                            {
                                addressError
                            }
                        </div>
                    )}

                {/* ERROR */}

                {errorMessage && (
                    <div
                        className="
                            max-w-7xl
                            mx-auto
                            mt-2
                            text-[11px]
                            font-semibold
                            text-red-500
                        "
                    >
                        {
                            errorMessage
                        }
                    </div>
                )}
            </header>

            {/* =================================================
                MAP
            ================================================= */}

            <div
                className="
                    flex-1
                    relative
                    min-h-0
                    overflow-hidden
                    lg:flex
                    lg:flex-row
                    lg:items-stretch
                "
            >
                <div
                    className="
                        h-[80vh]
                        flex-1
                        min-w-0
                        relative
                        overflow-hidden
                    "
                >
                    {userLocation ? (
                        <RadarMap
                            userLocation={
                                userLocation
                            }
                            searchCenter={
                                mapSearchCenter
                            }
                            selectedLocation={
                                activeSearchLocation
                            }
                            selectedLocationDraggable={
                                Boolean(
                                    draftSearchLocation
                                )
                            }
                            radiusKm={
                                Number(
                                    radius
                                )
                            }
                            isScanning={
                                isSearching
                            }
                            onRecenter={
                                handleRecenterToCurrentLocation
                            }
                            markers={
                                filteredProviders
                            }
                            onLocationPicked={
                                handleMapLocationPicked
                            }
                            onMarkerClick={(
                                item
                            ) => {
                                if (
                                    item
                                ) {
                                    handleSelectCard(
                                        item
                                    );
                                } else {
                                    setSelectedItem(
                                        null
                                    );
                                }
                            }}
                            onMapReady={(
                                map
                            ) => {
                                mapInstanceRef.current =
                                    map;
                            }}
                        />
                    ) : (
                        <div
                            className="
                                h-full
                                flex
                                items-center
                                justify-center
                                bg-[#F5EFEB]
                            "
                        >
                            <div
                                className="
                                    bg-white
                                    border
                                    border-[#CBD9E6]
                                    rounded-2xl
                                    p-5
                                    shadow-md
                                    text-center
                                    max-w-sm
                                "
                            >
                                <p
                                    className="
                                        text-sm
                                        font-bold
                                        text-[#2F416D]
                                    "
                                >
                                    Cần vị trí hiện tại
                                    để quét dịch vụ gần
                                    bạn.
                                </p>

                                <button
                                    type="button"
                                    onClick={() =>
                                        requestCurrentLocation(
                                            true
                                        )
                                    }
                                    disabled={
                                        isLocating
                                    }
                                    className="
                                        mt-4
                                        bg-[#2F416D]
                                        hover:bg-[#587C8D]
                                        disabled:opacity-50
                                        text-white
                                        text-xs
                                        font-bold
                                        px-4
                                        py-2
                                        rounded-xl
                                    "
                                >
                                    {isLocating
                                        ? "Đang lấy vị trí..."
                                        : "Lấy vị trí hiện tại"}
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* =================================================
                    SERVICE SHEET
                ================================================= */}

                <ServiceSheet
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
                    onClearSelection={() =>
                        setSelectedItem(
                            null
                        )
                    }
                    headerHeight={
                        headerRef.current
                            ?.offsetHeight ??
                        72
                    }
                />
            </div>
        </div>
    );
}