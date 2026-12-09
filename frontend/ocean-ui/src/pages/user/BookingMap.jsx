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

import {
    clearMapAddressHistory,
    clearMapServiceHistory,
    deleteMapAddressHistory,
    deleteMapServiceHistory,
    getMapSearchCategories,
    saveMapAddressHistory,
    saveMapServiceHistory,
    searchMapCategories,
    startPagedMapSearch,
    getPagedMapResults,
    getPagedMapProvider
} from "../../api/SearchApi";
import RadarMap from "../../components/map/RadarMap";
import ServiceSheet from "../../components/ServiceSheet";
import { resolveApiUrl } from "../../utils/apiUrl";

import {
    getCachedMapAddressHistory,
    getCachedMapServiceHistory,
    invalidateMapAddressHistoryCache,
    invalidateMapServiceHistoryCache,
} from "../../api/searchHistoryCache";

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
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef(null);

    const selectedOption =
        options.find((option) => option.value === value) ||
        options[0];

    // Đóng dropdown khi bấm ra ngoài
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);

        return () => {
            document.removeEventListener(
                "mousedown",
                handleClickOutside
            );
        };
    }, []);

    const handleSelect = (optionValue) => {
        onChange(optionValue);
        setIsOpen(false);
    };

    return (
        <div
            ref={dropdownRef}
            className={`relative min-w-0 ${isOpen ? "z-[100]" : "z-auto"
                } ${className}`}
            onKeyDown={(event) => {
                if (event.key === "Escape") {
                    setIsOpen(false);
                }
            }}
        >
            <label className="mb-0.5 block text-[12px] font-bold uppercase tracking-[0.04em] leading-5 text-[#587C8D]">
                {label}
            </label>

            {/* Ô chọn mức giá */}
            <button
                type="button"
                onClick={() => setIsOpen((prev) => !prev)}
                aria-haspopup="listbox"
                aria-expanded={isOpen}
                className={`
                    flex h-9 w-full items-center justify-between
                    gap-2 rounded-xl border bg-white
                    px-3 text-left text-[12px] font-medium
                    text-[#2F416D] shadow-sm outline-none
                    transition-all duration-200
                    hover:border-[#AFC2CC]
                    focus-visible:ring-2 focus-visible:ring-[#587C8D]/20
                    ${isOpen
                        ? "border-[#587C8D] ring-2 ring-[#587C8D]/10"
                        : "border-[#D9E2E8]"
                    }
                `}
            >
                <span className="truncate">
                    {selectedOption?.label || "Mọi mức giá"}
                </span>

                <ChevronDown
                    size={14}
                    className={`
                        shrink-0 text-[#587C8D]
                        transition-transform duration-200
                        ${isOpen ? "rotate-180" : ""}
                    `}
                />
            </button>

            {/* Danh sách mức giá */}
            {isOpen && (
                <div
                    role="listbox"
                    aria-label={label}
                    className="
                        absolute left-0 right-0 top-full
                        z-[10001]
                        mt-1.5
                        overflow-hidden
                        rounded-xl
                        border border-[#DDE5EC]
                        bg-white
                        p-1
                        shadow-[0_12px_32px_rgba(47,65,109,0.16)]
                    "
                >
                    {options.map((option) => {
                        const isSelected = value === option.value;

                        return (
                            <button
                                key={option.value}
                                type="button"
                                role="option"
                                aria-selected={isSelected}
                                onClick={() => handleSelect(option.value)}
                                className={`
                                    flex w-full items-center justify-between
                                    gap-2 rounded-lg px-3 py-2.5
                                    text-left text-[12px]
                                    transition-colors
                                    ${isSelected
                                        ? "bg-[#EEF3FA] font-semibold text-[#2F416D]"
                                        : "font-medium text-[#425777] hover:bg-[#F5F7FA]"
                                    }
                                `}
                            >
                                <span className="whitespace-nowrap">
                                    {option.label}
                                </span>

                                {isSelected && (
                                    <Check
                                        size={14}
                                        className="shrink-0 text-[#2F416D]"
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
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
                    gap-3
                "
            >
                <label
                    className="
                        mb-0.5
                        block
                        text-[12px]
                        font-bold
                        uppercase
                        tracking-[0.04em]
                        leading-5
                        text-[#587C8D]
                    "
                >
                    Bán kính
                </label>

                <span
                    className="
                        inline-flex shrink-0 items-center
                        rounded-md bg-[#EAF2FF]
                        px-2 py-0.5
                        text-[11px] font-bold
                        tabular-nums text-[#2563EB]
                    "
                >
                    {numericValue} km
                </span>
            </div>

            <div
                className="
                    h-9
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


const getPriceFilter = (priceRange) => {
    switch (priceRange) {
        case "under_200k":
            return {
                minPrice: null,
                maxPrice: 199999,
            };

        case "200k_500k":
            return {
                minPrice: 200000,
                maxPrice: 499999,
            };

        case "500k_1m":
            return {
                minPrice: 500000,
                maxPrice: 999999,
            };

        case "from_1m":
            return {
                minPrice: 1000000,
                maxPrice: null,
            };

        case "all":
        default:
            return {
                minPrice: null,
                maxPrice: null,
            };
    }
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


    const rawRouteDistance = provider.routeDistanceKm;

    const routeDistanceKm =
        rawRouteDistance != null &&
            rawRouteDistance !== "" &&
            Number.isFinite(Number(rawRouteDistance)) &&
            Number(rawRouteDistance) >= 0
            ? Number(rawRouteDistance)
            : null;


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
            routeDistanceKm !== null
                ? `Cách vị trí tìm kiếm ${routeDistanceKm.toFixed(2)} km đường đi`
                : "Chưa xác định khoảng cách đường đi",


        rating:
            Number(
                pkg.ratingAvg ??
                provider.ratingAvg ??
                0
            ).toFixed(1),
        bookingCount:
            pkg.bookingCount != null &&
                Number.isFinite(Number(pkg.bookingCount))
                ? Number(pkg.bookingCount)
                : null,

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


        // Khoảng cách đường đi dùng trên card dịch vụ.
        distance: routeDistanceKm,
        routeDistanceKm,

        // Giữ khoảng cách đường thẳng để tương thích.
        distanceKm: provider.distanceKm ?? null,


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
                    `${service.providerId}-${service.serviceId ||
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

const normalizeMapRows = (resultList, categoryMap) => {
            const normalizedProviders =
                resultList.map((provider) => {
                    const rawProviderServices =
                        getProviderPackages(provider)

                            .map((pkg) =>
                                normalizeServicePackage(
                                    pkg,
                                    provider,
                                    categoryMap
                                )
                            );

                    const providerServices =
                        groupServicesByLowestPrice(
                            rawProviderServices
                        );

                    return {
                        provider,

                        rawProviderServices,

                        providerServices,
                    };
                });

            // =================================================
            // GROUP ALL SERVICES
            // =================================================

            const rawServices =
                normalizedProviders.flatMap(
                    (entry) =>
                        entry.rawProviderServices
                );

            const groupedServices =
                groupServicesByLowestPrice(
                    rawServices
                );

            // =================================================
            // NORMALIZE PROVIDERS
            // =================================================

            const providers =
                normalizedProviders

                    .filter(({ provider }) =>
                        provider.longitude != null &&
                        provider.latitude != null
                    )

                    .map(({
                        provider: item,
                        providerServices,
                    }) => {
                        const avatarUrl =
                            resolveApiUrl(
                                item.avatarUrl
                            ) ||
                            DEFAULT_AVATAR;

                        const minPrice =
                            Number(
                                item.minPrice ?? 0
                            );

                        const rating =
                            Number(
                                item.ratingAvg ?? 0
                            );

                        return {
                            id:
                                item.providerId,

                            providerId:
                                item.providerId,

                            userId:
                                item.userId,

                            providerType:
                                item.providerType ?? null,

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

                            // Khoảng cách đường chim bay.

                            distanceKm:
                                item.distanceKm ?? null,

                            // Khoảng cách đường đi thực tế.

                            routeDistanceKm:
                                item.routeDistanceKm ?? null,

                            distance:
                                item.routeDistanceKm ?? null,

                            priceMin:
                                minPrice,

                            minPrice,

                            rating,

                            ratingAvg:
                                rating,

                            ratingCount:
                                Number(
                                    item.ratingCount ?? 0
                                ),

                            avatar:
                                avatarUrl,

                            avatarUrl,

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
                                item.serviceCount ?? providerServices.length,

                            type:
                                "provider",

                            verified:
                                true,
                        };
                    });

    return { providers, services: groupedServices };
};

const MAP_SEARCH_STORAGE_KEY = "ocean_map_search_session_v2";

// Only use browser snapshots for the same account. The server still verifies JWT ownership.
const getMapSessionOwner = () => {
    const token = localStorage.getItem("token");
    if (!token) return "guest";
    try {
        const body = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
        const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body), c => c.charCodeAt(0))));
        const id = claims.authId ?? claims.sub;
        return id == null ? null : `auth:${id}`;
    } catch { return null; }
};

const getSavedMapSearch = () => {
    try {
        const raw = sessionStorage.getItem(MAP_SEARCH_STORAGE_KEY);
        if (!raw) return null;

        const data = JSON.parse(raw);

        if (
            !data ||
            getMapSessionOwner() == null ||
            data.ownerKey !== getMapSessionOwner() ||
            data.hasSearched !== true ||
            !Array.isArray(data.filteredProviders) ||
            !Array.isArray(data.filteredServices)
        ) {
            return null;
        }

        return data;
    } catch (error) {
        console.warn("Không đọc được kết quả tìm kiếm đã lưu:", error);
        return null;
    }
};

export default function ServiceBookingMap() {
    const savedMapSearch = useMemo(() => getSavedMapSearch(), []);
    const mapInstanceRef =
        useRef(null);

    const headerRef =
        useRef(null);

    const [
        headerHeight,
        setHeaderHeight,
    ] = useState(72);

    const searchInputRef =
        useRef(null);

    // Tránh kết quả gợi ý cũ ghi đè gợi ý mới
    const categoryRequestIdRef = useRef(0);
    const categoryAbortRef = useRef(null);

    // =========================================================
    // MAP SEARCH REQUEST MANAGEMENT
    // =========================================================

    const mapSearchAbortRef = useRef(null);

    const mapSearchRequestIdRef = useRef(0);

    const mapSearchRunningRef = useRef(false);

    const gpsRequestRef = useRef(null);

    // Không tải gợi ý lại khi khách vừa chọn danh mục
    const skipNextCategorySuggestionRef = useRef(false);
    const addressInputRef =
        useRef(null);

    const addressAbortRef = useRef(null);
    const addressAutocompleteTimerRef = useRef(null);
    // Đánh dấu phiên gợi ý địa chỉ hiện tại
    const addressSuggestionRequestIdRef = useRef(0);
    const mapReverseAbortRef =
        useRef(null);

    const skipNextAddressAutocompleteRef =
        useRef(false);

    // =====================================================
    // FILTER
    // =====================================================

    // Lịch sử chỉ giữ ở state, dữ liệu gốc thuộc SEARCH-SERVICE.
    const [recentServiceHistory, setRecentServiceHistory] = useState([]);
    const [recentAddressHistory, setRecentAddressHistory] = useState([]);
    const [loadingServiceHistory, setLoadingServiceHistory] = useState(false);
    const [loadingAddressHistory, setLoadingAddressHistory] = useState(false);
    const serviceHistoryRequestRef = useRef(0);
    const addressHistoryRequestRef = useRef(0);
    const historyTokenRef = useRef(null);

    const getHistoryToken = () => localStorage.getItem("token") || null;

    // =====================================================
    // LOAD MAP SERVICE HISTORY
    // =====================================================

    const loadServiceHistory = async ({
        force = false,
    } = {}) => {
        syncHistoryAccount();

        const token = getHistoryToken();

        const requestId =
            ++serviceHistoryRequestRef.current;

        if (!token) {
            setRecentServiceHistory([]);

            setLoadingServiceHistory(false);

            return;
        }

        if (force) {
            invalidateMapServiceHistoryCache();
        }

        const isCurrentRequest = () => {
            return (
                requestId ===
                serviceHistoryRequestRef.current &&

                token === getHistoryToken()
            );
        };

        setLoadingServiceHistory(true);

        try {
            const records =
                await getCachedMapServiceHistory();

            if (!isCurrentRequest()) {
                return;
            }

            setRecentServiceHistory(
                Array.isArray(records)
                    ? records
                    : []
            );
        } catch (error) {
            if (!isCurrentRequest()) {
                return;
            }

            setRecentServiceHistory([]);

            console.warn(
                "Không tải được lịch sử dịch vụ:",
                error
            );
        } finally {
            if (isCurrentRequest()) {
                setLoadingServiceHistory(false);
            }
        }
    };

    // =====================================================
    // LOAD MAP ADDRESS HISTORY
    // =====================================================

    const loadAddressHistory = async ({
        force = false,
    } = {}) => {
        syncHistoryAccount();

        const token = getHistoryToken();

        const requestId =
            ++addressHistoryRequestRef.current;

        if (!token) {
            setRecentAddressHistory([]);

            setLoadingAddressHistory(false);

            return;
        }

        if (force) {
            invalidateMapAddressHistoryCache();
        }

        const isCurrentRequest = () => {
            return (
                requestId ===
                addressHistoryRequestRef.current &&

                token === getHistoryToken()
            );
        };

        setLoadingAddressHistory(true);

        try {
            const records =
                await getCachedMapAddressHistory();

            if (!isCurrentRequest()) {
                return;
            }

            setRecentAddressHistory(
                Array.isArray(records)
                    ? records
                    : []
            );
        } catch (error) {
            if (!isCurrentRequest()) {
                return;
            }

            setRecentAddressHistory([]);

            console.warn(
                "Không tải được lịch sử địa chỉ:",
                error
            );
        } finally {
            if (isCurrentRequest()) {
                setLoadingAddressHistory(false);
            }
        }
    };

    // =====================================================
    // SYNC HISTORY ACCOUNT
    // =====================================================

    const syncHistoryAccount = () => {
        const token = getHistoryToken();

        if (
            historyTokenRef.current !== token
        ) {
            historyTokenRef.current = token;

            serviceHistoryRequestRef.current += 1;

            addressHistoryRequestRef.current += 1;

            setRecentServiceHistory([]);

            setRecentAddressHistory([]);

            setLoadingServiceHistory(false);

            setLoadingAddressHistory(false);
        }
    };

    const [serviceType, setServiceType] = useState(
        () => savedMapSearch?.serviceType ?? ""
    );

    const [serviceKeyword, setServiceKeyword] = useState(
        () => savedMapSearch?.serviceKeyword ?? ""
    );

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
        useState(
            () =>
                !serviceType &&
                Boolean(serviceKeyword.trim())
        );

    // =====================================================
    // RADIUS
    // =====================================================

    const [radius, setRadius] = useState(
        () => savedMapSearch?.radius ?? "3"
    );

    const [priceRange, setPriceRange] = useState(
        () => savedMapSearch?.priceRange ?? "all"
    );


    // =====================================================
    // STATUS
    // =====================================================

    const [hasSearched, setHasSearched] = useState(
        () => savedMapSearch?.hasSearched ?? false
    );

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
    const [mapMarkers, setMapMarkers] = useState(() => savedMapSearch?.mapMarkers ?? []);
    const [pageInfo, setPageInfo] = useState(() => savedMapSearch?.pageInfo ?? null);
    const [pagingPaused, setPagingPaused] = useState(() => savedMapSearch?.pagingPaused ?? false);
    const pageRequestsRef = useRef({});
    const [loadingMore, setLoadingMore] = useState({});
    const [pageErrors, setPageErrors] = useState({});
    const cancelPages = () => {
        Object.values(pageRequestsRef.current).forEach(controller => controller.abort());
        pageRequestsRef.current = {};
        setLoadingMore({});
        setPageErrors({});
    };

    const [filteredProviders, setFilteredProviders] = useState(
        () => savedMapSearch?.filteredProviders ?? []
    );

    const [filteredServices, setFilteredServices] = useState(
        () => savedMapSearch?.filteredServices ?? []
    );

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

    const userLocationRef = useRef(userLocation);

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
    const [currentAddress, setCurrentAddress] = useState(
        () => savedMapSearch?.currentAddress ?? ""
    );

    const [addressKeyword, setAddressKeyword] = useState(
        () => savedMapSearch?.addressKeyword ?? ""
    );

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
    const [confirmedSearchLocation, setConfirmedSearchLocation] = useState(
        () => savedMapSearch?.confirmedSearchLocation ?? null
    );

    // =====================================================
    // CATEGORY MAP
    // =====================================================

    const [
        categoryMap,
        setCategoryMap,
    ] =
        useState({});


    useEffect(() => {
        try {
            if (isSearching) return;

            if (!hasSearched) {
                sessionStorage.removeItem(MAP_SEARCH_STORAGE_KEY);
                return;
            }

            const ownerKey = getMapSessionOwner();
            if (ownerKey == null) return;
            const snapshot = {
                ownerKey,
                hasSearched,
                serviceType,
                serviceKeyword,
                radius,
                priceRange,
                filteredProviders,
                filteredServices,
                mapMarkers,
                pageInfo,
                pagingPaused,
                currentAddress,
                addressKeyword,
                confirmedSearchLocation,
            };

            sessionStorage.setItem(
                MAP_SEARCH_STORAGE_KEY,
                JSON.stringify(snapshot)
            );
        } catch (error) {
            console.warn("Không lưu được phiên tìm kiếm:", error);
        }
    }, [
        isSearching,
        hasSearched,
        serviceType,
        serviceKeyword,
        radius,
        priceRange,
        filteredProviders,
        filteredServices,
        mapMarkers,
        pageInfo,
        pagingPaused,
        currentAddress,
        addressKeyword,
        confirmedSearchLocation,
    ]);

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


    // =========================================================
    // CANCEL CURRENT MAP SEARCH
    // =========================================================

    const cancelCurrentMapSearch = () => {
        setPagingPaused(true);
        cancelPages();
        mapSearchRequestIdRef.current += 1;

        mapSearchAbortRef.current?.abort();

        mapSearchAbortRef.current = null;

        mapSearchRunningRef.current = false;

        setIsSearching(false);
    };

    // =========================================================
    // RESET SEARCH RESULTS WHEN LOCATION CHANGES
    // =========================================================

    const resetSearchResultsForLocationChange = () => {
        cancelCurrentMapSearch();

        setMapMarkers([]);
        setPageInfo(null);
        setFilteredProviders([]);

        setFilteredServices([]);

        setSelectedItem(null);

        setHasSearched(false);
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

    // Địa chỉ từ lịch sử vẫn phải qua bước "Chọn vị trí này".
    const handleSelectAddressHistory = (item) => {
        if (!item) return;
        const latitude = Number(item.latitude);
        const longitude = Number(item.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
            latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
            setAddressError("Tọa độ địa chỉ trong lịch sử không hợp lệ.");
            return;
        }
        cancelAddressAutocomplete();
        applyDraftSearchLocation({
            latitude,
            longitude,
            formattedAddress: item.formattedAddress,
            placeId: item.placeId || null,
        }, item.formattedAddress);
    };

    const handleDeleteAddressHistory = async (
        historyId
    ) => {
        const token = getHistoryToken();

        if (!token) {
            return;
        }

        try {
            await deleteMapAddressHistory(historyId);

            if (token !== getHistoryToken()) {
                return;
            }

            await loadAddressHistory({
                force: true,
            });
        } catch (error) {
            console.error(
                "Không thể xóa lịch sử địa chỉ:",
                error
            );

            setAddressError(
                "Không thể xóa lịch sử địa chỉ. Vui lòng thử lại."
            );
        }
    };

    const handleClearAddressHistory = async () => {
        const token = getHistoryToken();

        if (!token) {
            return;
        }

        try {
            await clearMapAddressHistory();

            if (token !== getHistoryToken()) {
                return;
            }

            await loadAddressHistory({
                force: true,
            });
        } catch (error) {
            console.error(
                "Không thể xóa lịch sử địa chỉ:",
                error
            );

            setAddressError(
                "Không thể xóa lịch sử địa chỉ. Vui lòng thử lại."
            );
        }
    };

    // =====================================================
    // CANCEL ADDRESS AUTOCOMPLETE
    // =====================================================

    const cancelAddressAutocomplete = () => {

        addressSuggestionRequestIdRef.current += 1;

        if (
            addressAutocompleteTimerRef.current !== null
        ) {

            clearTimeout(
                addressAutocompleteTimerRef.current
            );

            addressAutocompleteTimerRef.current =
                null;
        }

        addressAbortRef.current?.abort();

        addressAbortRef.current = null;

        setIsLoadingAddressSuggestions(false);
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

        if (keyword.length < 3) {
            return;
        }

        const controller =
            new AbortController();

        addressAbortRef.current =
            controller;

        const requestId =
            ++addressSuggestionRequestIdRef.current;

        const isCurrentRequest = () => {

            return (
                !controller.signal.aborted &&
                requestId ===
                addressSuggestionRequestIdRef.current
            );
        };


        const timer = setTimeout(async () => {

            if (
                addressAutocompleteTimerRef.current ===
                timer
            ) {

                addressAutocompleteTimerRef.current =
                    null;
            }

            if (!isCurrentRequest()) {
                return;
            }

            try {

                setIsLoadingAddressSuggestions(true);

                setAddressError("");

                const location =
                    userLocationRef.current;

                const latitude =
                    Array.isArray(location)
                        ? location[1]
                        : null;

                const longitude =
                    Array.isArray(location)
                        ? location[0]
                        : null;

                const data =
                    await autocompleteAddress({

                        input: keyword,

                        latitude,

                        longitude,

                        signal:
                            controller.signal,
                    });


                if (!isCurrentRequest()) {
                    return;
                }

                setAddressSuggestions(

                    Array.isArray(data)

                        ? data

                        : []
                );

            } catch (error) {

                if (
                    !isCurrentRequest() ||
                    error?.name === "CanceledError" ||
                    error?.name === "AbortError" ||
                    error?.code === "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "ADDRESS AUTOCOMPLETE ERROR:",
                    error
                );

                setAddressSuggestions([]);

                setAddressError(
                    error?.response?.data?.message ||
                    "Không lấy được gợi ý địa chỉ."
                );

            } finally {

                if (isCurrentRequest()) {

                    setIsLoadingAddressSuggestions(false);
                }

                if (
                    addressAbortRef.current ===
                    controller
                ) {

                    addressAbortRef.current =
                        null;
                }
            }

        }, 350);


        addressAutocompleteTimerRef.current =
            timer;


        return () => {

            clearTimeout(timer);

            controller.abort();

            if (
                addressAutocompleteTimerRef.current ===
                timer
            ) {

                addressAutocompleteTimerRef.current =
                    null;
            }

            if (
                addressAbortRef.current ===
                controller
            ) {

                addressAbortRef.current =
                    null;
            }
        };

    }, [addressKeyword]);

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
            // Hủy gợi ý dịch vụ.

            categoryRequestIdRef.current += 1;

            categoryAbortRef.current?.abort();

            // Hủy gợi ý địa chỉ.

            addressSuggestionRequestIdRef.current += 1;

            addressAbortRef.current?.abort();

            // Hủy reverse geocoding.

            mapReverseAbortRef.current?.abort();

            // Hủy tải trang tiếp theo khi unmount.
            Object.values(pageRequestsRef.current).forEach(controller => controller.abort());
            pageRequestsRef.current = {};

            // Hủy tìm kiếm chính thức.

            mapSearchRequestIdRef.current += 1;

            mapSearchAbortRef.current?.abort();

            mapSearchAbortRef.current = null;

            mapSearchRunningRef.current = false;

            // Không cho lịch sử đang tải cập nhật
            // component đã unmount.

            serviceHistoryRequestRef.current += 1;

            addressHistoryRequestRef.current += 1;
        };
    }, []);

    // =====================================================
    // LOAD CATEGORIES
    // =====================================================

    useEffect(() => {

        let active = true;

        getMapSearchCategories()

            .then((data) => {

                if (!active) {
                    return;
                }

                const categories =
                    Array.isArray(data)
                        ? data
                        : [];

                const map = {};

                categories.forEach((item) => {

                    if (
                        item &&
                        item.categoryId != null
                    ) {

                        map[item.categoryId] =
                            item.name;
                    }
                });

                setCategoryMap(map);
            })

            .catch((error) => {

                if (!active) {
                    return;
                }

                console.error(
                    "Lỗi tải danh mục dịch vụ:",
                    error
                );
            });

        return () => {

            active = false;
        };

    }, []);

    const handleCategoryInput = (value) => {

        // Hủy lượt tìm kiếm đang sử dụng từ khóa cũ.

        cancelCurrentMapSearch();

        categoryRequestIdRef.current += 1;

        categoryAbortRef.current?.abort();

        setServiceKeyword(value);

        setServiceType("");

        setErrorMessage("");

        setCategorySuggestions([]);

        setIsLoadingSuggestions(
            Boolean(value.trim())
        );

        setShowSuggestions(true);
    };


    // =====================================================
    // LOAD CATEGORY SUGGESTIONS
    // =====================================================

    useEffect(() => {

        categoryAbortRef.current?.abort();

        categoryAbortRef.current = null;

        if (
            skipNextCategorySuggestionRef.current
        ) {

            skipNextCategorySuggestionRef.current =
                false;

            return;
        }

        const keyword =
            serviceKeyword.trim();

        if (
            serviceType ||
            !keyword
        ) {
            return;
        }

        const controller =
            new AbortController();

        categoryAbortRef.current =
            controller;

        const requestId =
            ++categoryRequestIdRef.current;

        let cancelled = false;

        const isCurrentRequest = () => {

            return (
                !cancelled &&
                !controller.signal.aborted &&
                requestId ===
                categoryRequestIdRef.current
            );
        };


        const timer = setTimeout(async () => {

            if (!isCurrentRequest()) {
                return;
            }

            try {

                const data =
                    await searchMapCategories(
                        keyword,
                        {
                            signal:
                                controller.signal,
                        }
                    );

                if (!isCurrentRequest()) {
                    return;
                }

                setCategorySuggestions(

                    Array.isArray(data)

                        ? data

                        : []
                );

            } catch (error) {

                if (
                    !isCurrentRequest() ||
                    error?.code === "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "Lỗi tải gợi ý danh mục:",
                    error
                );

                setCategorySuggestions([]);

            } finally {

                if (isCurrentRequest()) {

                    setIsLoadingSuggestions(false);
                }

                if (
                    categoryAbortRef.current ===
                    controller
                ) {

                    categoryAbortRef.current =
                        null;
                }
            }

        }, 300);


        return () => {

            cancelled = true;

            clearTimeout(timer);

            controller.abort();

            if (
                categoryAbortRef.current ===
                controller
            ) {

                categoryAbortRef.current =
                    null;
            }
        };

    }, [
        serviceKeyword,
        serviceType,
    ]);

    // =====================================================
    // SELECT CATEGORY
    // =====================================================
    const handleSelectCategory = (category) => {
        if (!category?.name) return;

        cancelCurrentMapSearch();

        categoryRequestIdRef.current += 1;
        categoryAbortRef.current?.abort();

        skipNextCategorySuggestionRef.current = true;

        setServiceType("");
        setServiceKeyword(category.name);

        setCategorySuggestions([]);
        setShowSuggestions(false);
        setIsLoadingSuggestions(false);
        setErrorMessage("");
    };


    const handleSelectServiceHistory = (item) => {
        if (!item) {
            return;
        }

        cancelCurrentMapSearch();

        categoryRequestIdRef.current += 1;

        categoryAbortRef.current?.abort();

        skipNextCategorySuggestionRef.current = true;

        setServiceType(
            item.categoryId != null
                ? String(item.categoryId)
                : ""
        );

        setServiceKeyword(
            item.categoryName ||
            item.keyword ||
            ""
        );

        setCategorySuggestions([]);

        setIsLoadingSuggestions(false);

        setShowSuggestions(false);

        setErrorMessage("");
    };

    const handleDeleteServiceHistory = async (
        historyId
    ) => {
        const token = getHistoryToken();

        if (!token) {
            return;
        }

        try {
            await deleteMapServiceHistory(historyId);

            if (token !== getHistoryToken()) {
                return;
            }

            await loadServiceHistory({
                force: true,
            });
        } catch (error) {
            console.error(
                "Không thể xóa lịch sử dịch vụ:",
                error
            );

            setErrorMessage(
                "Không thể xóa lịch sử dịch vụ. Vui lòng thử lại."
            );
        }
    };

    const handleClearServiceHistory = async () => {
        const token = getHistoryToken();

        if (!token) {
            return;
        }

        try {
            await clearMapServiceHistory();

            if (token !== getHistoryToken()) {
                return;
            }

            await loadServiceHistory({
                force: true,
            });
        } catch (error) {
            console.error(
                "Không thể xóa lịch sử dịch vụ:",
                error
            );

            setErrorMessage(
                "Không thể xóa lịch sử dịch vụ. Vui lòng thử lại."
            );
        }
    };

    // =====================================================
    // CLEAR CATEGORY
    // =====================================================
    const handleClearCategory = () => {
        cancelCurrentMapSearch();

        categoryRequestIdRef.current += 1;

        categoryAbortRef.current?.abort();

        setServiceType("");

        setServiceKeyword("");

        setCategorySuggestions([]);

        setShowSuggestions(false);

        setIsLoadingSuggestions(false);

        setErrorMessage("");

        searchInputRef.current
            ?.querySelector("input")
            ?.focus();
    };


    // =====================================================
    // KEYBOARD CATEGORY
    // =====================================================


    const handleCategoryKeyDown = (event) => {
        if (event.key === "Enter") {
            if (event.nativeEvent?.isComposing) {
                return;
            }

            event.preventDefault();
            setShowSuggestions(false);

            // Enter tương đương nhấn nút tìm kiếm
            handleSearch();
            return;
        }

        if (event.key === "Escape") {
            setShowSuggestions(false);
        }
    };

    // =========================================================
    // SHARED GPS REQUEST
    // =========================================================

    const getSharedBrowserLocation = async () => {
        // Nếu đang lấy GPS, dùng chung request hiện tại.

        if (gpsRequestRef.current) {
            return gpsRequestRef.current;
        }

        const request =
            getCurrentBrowserLocation();

        gpsRequestRef.current = request;

        try {
            return await request;
        } finally {
            if (
                gpsRequestRef.current === request
            ) {
                gpsRequestRef.current = null;
            }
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
                    await getSharedBrowserLocation();

                const {
                    longitude,
                    latitude,
                    accuracy,
                } =
                    gps;

                const currentLocation =
                    userLocationRef.current;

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
    // INITIAL LOAD
    // =====================================================

    useEffect(() => {

        if (savedMapSearch?.hasSearched) {
            return;
        }

        let active = true;

        const timer = setTimeout(() => {

            if (!active) {
                return;
            }

            const savedLocation =
                getSavedUserLocation();

            if (savedLocation) {

                userLocationRef.current =
                    savedLocation;

                setUserLocation(
                    savedLocation
                );

                const [
                    longitude,
                    latitude,
                ] = savedLocation;

                loadCurrentAddress(
                    longitude,
                    latitude
                )
                    .then((address) => {

                        if (
                            !active ||
                            !address
                        ) {
                            return;
                        }

                        skipNextAddressAutocompleteRef.current =
                            true;

                        setAddressKeyword(
                            address
                        );
                    });

                return;
            }

            void requestCurrentLocation(
                false
            );

        }, 0);

        return () => {

            active = false;

            clearTimeout(timer);
        };

        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);


    // =====================================================
    // ADDRESS INPUT
    // =====================================================

    const handleAddressInputChange = (value) => {
        cancelCurrentMapSearch();

        cancelAddressAutocomplete();

        setAddressKeyword(value);

        setAddressError("");

        setDraftSearchLocation(null);

        setAddressSuggestions([]);

        setIsLoadingAddressSuggestions(false);

        setShowAddressSuggestions(true);

        if (!value.trim()) {
            setIsAddressDirty(false);

            setConfirmedSearchLocation(null);

            resetSearchResultsForLocationChange();

            return;
        }

        setIsAddressDirty(true);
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

                cancelAddressAutocomplete();

                const location =
                    await getPlaceDetail(
                        suggestion.placeId
                    );

                applyDraftSearchLocation(
                    { ...location, placeId: location?.placeId || suggestion.placeId },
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

                cancelAddressAutocomplete();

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

    const handleConfirmSearchLocation = () => {
        const location =
            draftSearchLocation;

        if (!location) {
            return;
        }

        // Xác nhận vị trí tìm kiếm.

        setConfirmedSearchLocation(location);

        setDraftSearchLocation(null);

        setIsAddressDirty(false);

        setAddressError("");

        setErrorMessage("");

        // Chỉ lưu lịch sử khi khách chủ động xác nhận.

        const tokenAtConfirmation =
            getHistoryToken();

        const formattedAddress =
            getLocationDisplayText(location);

        const latitude =
            Number(location.latitude);

        const longitude =
            Number(location.longitude);

        if (
            !tokenAtConfirmation ||
            !formattedAddress ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude)
        ) {
            return;
        }

        saveMapAddressHistory({
            formattedAddress,

            placeId:
                location.placeId || null,

            latitude,

            longitude,
        })
            .then(() => {
                if (
                    tokenAtConfirmation ===
                    getHistoryToken()
                ) {
                    return loadAddressHistory({
                        force: true,
                    });
                }
            })
            .catch((error) => {
                console.warn(
                    "Không thể lưu lịch sử địa chỉ:",
                    error
                );
            });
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
            cancelAddressAutocomplete();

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

    // =========================================================
    // SEARCH PROVIDERS
    // =========================================================

    const handleSearch = async () => {
        // Ngăn nhiều lượt tìm kiếm chạy đồng thời
        // khi khách nhấn Enter hoặc nút tìm liên tục.

        if (
            mapSearchRunningRef.current ||
            isLocating ||
            isResolvingAddress
        ) {
            return;
        }

        // =====================================================
        // KIỂM TRA TỪ KHÓA
        // =====================================================

        const keyword =
            serviceKeyword.trim();

        if (!keyword && !serviceType) {
            setErrorMessage(
                "Vui lòng nhập tên hoặc loại dịch vụ cần tìm."
            );

            searchInputRef.current
                ?.querySelector("input")
                ?.focus();

            return;
        }

        // =====================================================
        // QUẢN LÝ REQUEST
        // =====================================================

        setPagingPaused(true);
        cancelPages();
        mapSearchAbortRef.current?.abort();

        const controller =
            new AbortController();

        mapSearchAbortRef.current =
            controller;

        const requestId =
            ++mapSearchRequestIdRef.current;

        mapSearchRunningRef.current = true;

        const historyTokenForSearch =
            getHistoryToken();

        const isCurrentRequest = () => {
            return (
                !controller.signal.aborted &&

                requestId ===
                mapSearchRequestIdRef.current &&

                historyTokenForSearch ===
                getHistoryToken()
            );
        };

        try {
            // =================================================
            // ĐÓNG GỢI Ý DỊCH VỤ
            // =================================================

            categoryRequestIdRef.current += 1;

            categoryAbortRef.current?.abort();

            setShowSuggestions(false);

            setCategorySuggestions([]);

            setIsLoadingSuggestions(false);

            // =================================================
            // ĐÓNG GỢI Ý ĐỊA CHỈ
            // =================================================

            cancelAddressAutocomplete();

            setShowAddressSuggestions(false);

            setAddressSuggestions([]);

            setIsLoadingAddressSuggestions(false);

            searchInputRef.current
                ?.querySelector("input")
                ?.blur();

            addressInputRef.current
                ?.querySelector("input")
                ?.blur();

            // =================================================
            // UPDATE SEARCH STATUS
            // =================================================
            cancelAddressAutocomplete();
            setRadarCenterOverride(null);

            setIsSearching(true);

            setSelectedItem(null);

            setErrorMessage("");

            // =================================================
            // KIỂM TRA ĐỊA CHỈ TÌM KIẾM
            // =================================================

            if (isAddressDirty) {
                setHasSearched(true);

                setErrorMessage(
                    "Bạn đã nhập địa chỉ nhưng chưa chọn một địa chỉ phù hợp."
                );

                return;
            }

            if (draftSearchLocation) {
                setHasSearched(true);

                setErrorMessage(
                    'Vui lòng bấm "Chọn vị trí này" trước khi tìm nhà cung cấp.'
                );

                return;
            }

            // =================================================
            // XÁC ĐỊNH TÂM TÌM KIẾM
            // =================================================

            let currentLocation = null;

            if (confirmedSearchLocation) {
                currentLocation = [
                    Number(
                        confirmedSearchLocation.longitude
                    ),

                    Number(
                        confirmedSearchLocation.latitude
                    ),
                ];
            } else {
                // Giữ nguyên cơ chế GPS thật.
                // Không sử dụng tọa độ cache thay thế
                // cho yêu cầu định vị hiện tại.

                currentLocation =
                    await requestCurrentLocation(false);

                if (!isCurrentRequest()) {
                    return;
                }

                if (
                    !currentLocation &&
                    userLocationRef.current
                ) {
                    currentLocation =
                        userLocationRef.current;
                }
            }

            if (!isCurrentRequest()) {
                return;
            }

            if (!currentLocation) {
                setHasSearched(true);

                setErrorMessage(
                    "Không xác định được vị trí tìm kiếm."
                );

                return;
            }

            const [
                longitude,
                latitude,
            ] = currentLocation;

            const {
                minPrice,
                maxPrice,
            } = getPriceFilter(priceRange);

            // =================================================
            // SEARCH PAYLOAD
            // =================================================

            const payload = {
                longitude,
                latitude,

                serviceCategoryId: null,
                keyword: keyword || null,

                radiusKm: Number(radius),
                minPrice,
                maxPrice,
                sort: "BEST_MATCH",
            };

            // =================================================
            // CALL SEARCH API
            // =================================================

            const result =
                await startPagedMapSearch(
                    payload,
                    {
                        signal: controller.signal,
                    }
                );

            if (!isCurrentRequest()) {
                return;
            }


            // =================================================
            // NORMALIZE SERVICES
            //
            // Mỗi package chỉ được chuẩn hóa một lần.
            // =================================================

            const providers = normalizeMapRows(result.providers.content, categoryMap).providers;
            const groupedServices = normalizeMapRows(result.services.content, categoryMap).services;
            const markers = normalizeMapRows(result.markers, categoryMap).providers;
            // =================================================
            // CHECK REQUEST BEFORE UPDATE UI
            // =================================================

            if (!isCurrentRequest()) {
                return;
            }

            setMapMarkers(markers);
            setPagingPaused(false);
            setPageInfo({ searchId: result.searchId,
                totalProviders: result.totalProviders, totalServices: result.totalServices,
                providers: { page: result.providers.page, hasNext: result.providers.hasNext },
                services: { page: result.services.page, hasNext: result.services.hasNext } });
            setFilteredProviders(providers);

            setFilteredServices(
                groupedServices
            );

            setHasSearched(true);

            if (
                providers.length === 0 &&
                groupedServices.length === 0
            ) {
                setErrorMessage(
                    "Không tìm thấy nhà cung cấp hoặc dịch vụ phù hợp trong khu vực này."
                );
            }

            // =================================================
            // SAVE SEARCH HISTORY
            //
            // Không chờ lưu lịch sử để hiển thị kết quả.
            // =================================================

            const tokenAtSearch =
                historyTokenForSearch;

            if (
                tokenAtSearch &&
                tokenAtSearch === getHistoryToken()
            ) {
                const selectedCategoryId =
                    serviceType
                        ? Number(serviceType)
                        : null;

                saveMapServiceHistory({
                    keyword:
                        selectedCategoryId
                            ? null
                            : keyword,

                    categoryId:
                        selectedCategoryId,

                    categoryName:
                        selectedCategoryId
                            ? (
                                categoryMap[selectedCategoryId] ||
                                keyword
                            )
                            : null,

                    resultCount:
                        result.totalServices,
                })
                    .then(() => {
                        if (
                            tokenAtSearch ===
                            getHistoryToken()
                        ) {
                            return loadServiceHistory({
                                force: true,
                            });
                        }
                    })
                    .catch((error) => {
                        console.warn(
                            "Không thể lưu lịch sử dịch vụ:",
                            error
                        );
                    });
            }
        } catch (error) {
            // Request bị hủy không phải lỗi tìm kiếm.

            if (
                !isCurrentRequest() ||
                error?.code === "ERR_CANCELED" ||
                error?.name === "CanceledError" ||
                error?.name === "AbortError"
            ) {
                return;
            }

            console.error(
                "Lỗi quét nhà cung cấp:",
                error
            );

            setMapMarkers([]);
            setPageInfo(null);
            setFilteredProviders([]);

            setFilteredServices([]);

            setHasSearched(true);

            setErrorMessage(
                "Không thể quét nhà cung cấp dịch vụ. Vui lòng thử lại."
            );
        } finally {
            // Chỉ request hiện tại được phép
            // thay đổi trạng thái loading.

            if (
                requestId ===
                mapSearchRequestIdRef.current
            ) {
                mapSearchRunningRef.current =
                    false;

                setIsSearching(false);
            }

            if (
                mapSearchAbortRef.current ===
                controller
            ) {
                mapSearchAbortRef.current =
                    null;
            }
        }
    };
    const loadMoreMapResults = async (type) => {
        if (pagingPaused || mapSearchRunningRef.current || !pageInfo?.searchId || !pageInfo[type]?.hasNext || isSearching ||
            pageRequestsRef.current[type] || pageErrors[type]) return;
        const controller = new AbortController();
        pageRequestsRef.current[type] = controller;
        const searchId = pageInfo.searchId;
        const generation = mapSearchRequestIdRef.current;
        const token = getHistoryToken();
        const isCurrent = () => !controller.signal.aborted &&
            generation === mapSearchRequestIdRef.current && token === getHistoryToken() &&
            pageRequestsRef.current[type] === controller;
        setLoadingMore(old => ({ ...old, [type]: true }));
        try {
            const response = await getPagedMapResults(searchId, type, pageInfo[type].page + 1, { signal: controller.signal });
            if (!isCurrent()) return;
            const normalized = normalizeMapRows(response.content, categoryMap);
            const setItems = type === "providers" ? setFilteredProviders : setFilteredServices;
            setItems(old => {
                const key = item => type === "providers" ? String(item.providerId) : `${item.providerId}-${item.serviceId ?? item.serviceName}`;
                const unique = new Map(old.map(item => [key(item), item]));
                normalized[type].forEach(item => unique.set(key(item), item));
                return [...unique.values()];
            });
            setPageInfo(old => old?.searchId === searchId ? { ...old, [type]: { page: response.page, hasNext: response.hasNext } } : old);
        } catch (error) {
            if (isCurrent()) setPageErrors(old => ({ ...old, [type]: error?.response?.status === 410
                ? "Phiên tìm kiếm đã hết hạn. Vui lòng tìm lại."
                : "Không tải được kết quả tiếp theo. Vui lòng tìm lại." }));
        } finally {
            if (pageRequestsRef.current[type] === controller) {
                delete pageRequestsRef.current[type];
                setLoadingMore(old => ({ ...old, [type]: false }));
            }
        }
    };

    const clearMarkerSelection = () => {
        pageRequestsRef.current.marker?.abort();
        delete pageRequestsRef.current.marker;
        setSelectedItem(null);
    };

    const enrichSelectedMarker = async (item) => {
        pageRequestsRef.current.marker?.abort();
        delete pageRequestsRef.current.marker;
        const existing = filteredProviders.find(p => p.providerId === item.providerId);
        if (existing) { setSelectedItem(existing); return; }
        if (!pageInfo?.searchId) return;
        const controller = new AbortController();
        pageRequestsRef.current.marker = controller;
        const token = getHistoryToken();
        const generation = mapSearchRequestIdRef.current;
        try {
            const row = await getPagedMapProvider(pageInfo.searchId, item.providerId, { signal: controller.signal });
            if (controller.signal.aborted || pageRequestsRef.current.marker !== controller ||
                token !== getHistoryToken() || generation !== mapSearchRequestIdRef.current) return;
            const normalized = normalizeMapRows([row], categoryMap).providers[0];
            if (normalized) setSelectedItem(old => old?.providerId === item.providerId ? normalized : old);
        } catch (error) {
            if (!controller.signal.aborted) console.warn("Không tải được chi tiết marker:", error);
        } finally {
            if (pageRequestsRef.current.marker === controller) delete pageRequestsRef.current.marker;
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

            setSelectedItem(item);
            if (item.type === "provider") void enrichSelectedMarker(item);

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

            cancelAddressAutocomplete();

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

    const activeLongitude =
        activeSearchLocation?.longitude;

    const activeLatitude =
        activeSearchLocation?.latitude;

    const hasActiveSearchLocation =
        Boolean(activeSearchLocation);


    const mapSearchCenter = useMemo(() => {

        if (
            Array.isArray(radarCenterOverride) &&
            radarCenterOverride.length >= 2
        ) {

            return [

                Number(
                    radarCenterOverride[0]
                ),

                Number(
                    radarCenterOverride[1]
                ),
            ];
        }

        if (!hasActiveSearchLocation) {
            return null;
        }

        return [

            Number(activeLongitude),

            Number(activeLatitude),
        ];

    }, [
        radarCenterOverride,
        hasActiveSearchLocation,
        activeLongitude,
        activeLatitude,
    ]);

    // =====================================================
    // OBSERVE HEADER HEIGHT
    // =====================================================

    useEffect(() => {

        const header =
            headerRef.current;

        if (!header) {
            return;
        }

        const observer =
            new ResizeObserver(() => {

                const nextHeight =
                    header.offsetHeight;

                setHeaderHeight(
                    nextHeight
                );
            });

        observer.observe(header);

        return () => {

            observer.disconnect();
        };

    }, []);
    // =========================================================
    // RENDER
    // =========================================================

    return (
        <div
            className="
                flex
                flex-col
                h-full
                min-h-0
                min-w-0
                bg-[#F5EFEB]
                font-sans
                overflow-hidden
            "
        >
            {/* =================================================
                HEADER
            ================================================= */}

            <header
                ref={headerRef}
                className="
                    relative
                    z-[100]
                    shrink-0
                    border-b
                    border-[#CBD9E6]
                    bg-white
                    px-3
                    py-3
                    shadow-sm
                    sm:px-4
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
                                    text-[18px]
                                    font-bold
                                    tracking-tight
                                    text-[#2F416D]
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
                            xl:grid-cols-[minmax(300px,1.7fr)_minmax(210px,1.1fr)_minmax(190px,1fr)_175px_auto]
                            items-end
                            gap-x-2
                            gap-y-1
                            rounded-2xl
                            border
                            border-[#E1E8EC]
                            bg-[#F8FAFB]
                            px-2.5
                            py-1.5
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
                                    mb-0.5
                                    block
                                    text-[12px]
                                    font-bold
                                    uppercase
                                    tracking-[0.04em]
                                    leading-5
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
                                    onFocus={() => {
                                        syncHistoryAccount();
                                        setShowAddressSuggestions(true);
                                        loadAddressHistory();
                                    }}
                                    onKeyDown={
                                        handleAddressKeyDown
                                    }
                                    placeholder="Nhập địa chỉ tìm kiếm..."
                                    autoComplete="off"
                                    className="
                                        w-full
                                        h-9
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

                            {showAddressSuggestions && !isSearching && (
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

                                    {/* Địa chỉ gần đây: không trộn với Goong khi khách đang gõ. */}
                                    {!isAddressDirty && getHistoryToken() && (
                                        <div className="border-b border-[#E8EDF1]">
                                            <div className="flex items-center justify-between px-3 py-2">
                                                <span className="text-[11px] font-bold text-[#587C8D]">Địa chỉ gần đây</span>
                                                {recentAddressHistory.length > 0 && (
                                                    <button type="button" onClick={handleClearAddressHistory}
                                                        className="text-[10px] font-semibold text-[#587C8D] hover:text-red-500">
                                                        Xóa tất cả
                                                    </button>
                                                )}
                                            </div>
                                            {loadingAddressHistory ? (
                                                <p className="px-3 pb-3 text-xs text-[#587C8D]">Đang tải lịch sử...</p>
                                            ) : recentAddressHistory.length === 0 ? (
                                                <p className="px-3 pb-3 text-xs text-[#8FA2AD]">Chưa có địa chỉ gần đây</p>
                                            ) : (
                                                <div className="max-h-52 overflow-y-auto">
                                                    {recentAddressHistory.map((item) => (
                                                        <div key={item.historyId} className="flex items-center gap-1 border-t border-gray-100 px-2 py-1 hover:bg-[#F5EFEB]">
                                                            <button type="button" onClick={() => handleSelectAddressHistory(item)}
                                                                className="flex min-w-0 flex-1 items-start gap-2 rounded-lg px-2 py-2 text-left">
                                                                <MapPin size={14} className="mt-0.5 shrink-0 text-[#587C8D]" />
                                                                <span className="line-clamp-2 text-xs font-medium text-[#2F416D]">{item.formattedAddress}</span>
                                                            </button>
                                                            <button type="button" onClick={() => handleDeleteAddressHistory(item.historyId)}
                                                                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#8FA2AD] hover:bg-red-50 hover:text-red-500"
                                                                title="Xóa khỏi lịch sử" aria-label="Xóa địa chỉ khỏi lịch sử">
                                                                <X size={13} />
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {isAddressDirty && isLoadingAddressSuggestions && (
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

                                    {isAddressDirty && !isLoadingAddressSuggestions &&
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

                                    {isAddressDirty && !isLoadingAddressSuggestions &&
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
                                    mb-0.5
                                    block
                                    text-[12px]
                                    font-bold
                                    uppercase
                                    tracking-[0.04em]
                                    leading-5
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
                                        syncHistoryAccount();
                                        if (!serviceType) setShowSuggestions(true);
                                        loadServiceHistory();
                                    }}
                                    onKeyDown={
                                        handleCategoryKeyDown
                                    }
                                    placeholder="Nhập loại dịch vụ..."
                                    autoComplete="off"
                                    className="
                                        w-full
                                        h-9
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

                            {showSuggestions && !isSearching && (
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
                                    {!serviceKeyword.trim() && !serviceType ? (
                                        <div className="max-h-64 overflow-y-auto">
                                            {getHistoryToken() ? (
                                                <>
                                                    <div className="flex items-center justify-between border-b border-[#E8EDF1] px-3 py-2">
                                                        <span className="text-[11px] font-bold text-[#587C8D]">Tìm kiếm gần đây</span>
                                                        {recentServiceHistory.length > 0 && (
                                                            <button type="button" onClick={handleClearServiceHistory}
                                                                className="text-[10px] font-semibold text-[#587C8D] hover:text-red-500">
                                                                Xóa tất cả
                                                            </button>
                                                        )}
                                                    </div>
                                                    {loadingServiceHistory ? (
                                                        <p className="px-3 py-3 text-xs text-[#587C8D]">Đang tải lịch sử...</p>
                                                    ) : recentServiceHistory.length === 0 ? (
                                                        <p className="px-3 py-3 text-xs text-[#8FA2AD]">Chưa có tìm kiếm gần đây</p>
                                                    ) : (
                                                        recentServiceHistory.map((item) => (
                                                            <div key={item.historyId} className="flex items-center gap-1 border-b border-gray-100 px-2 py-1 last:border-b-0 hover:bg-[#F5EFEB]">
                                                                <button type="button" onClick={() => handleSelectServiceHistory(item)}
                                                                    className="flex min-w-0 flex-1 items-center gap-2 rounded-lg px-2 py-2 text-left">
                                                                    <Search size={14} className="shrink-0 text-[#587C8D]" />
                                                                    <span className="truncate text-xs font-medium text-[#2F416D]">{item.categoryName || item.keyword}</span>
                                                                </button>
                                                                <button type="button" onClick={() => handleDeleteServiceHistory(item.historyId)}
                                                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#8FA2AD] hover:bg-red-50 hover:text-red-500"
                                                                    title="Xóa khỏi lịch sử" aria-label="Xóa dịch vụ khỏi lịch sử">
                                                                    <X size={13} />
                                                                </button>
                                                            </div>
                                                        ))
                                                    )}
                                                </>
                                            ) : (
                                                <p className="px-3 py-3 text-xs text-[#8FA2AD]">Đăng nhập để xem tìm kiếm gần đây</p>
                                            )}
                                        </div>
                                    ) : (
                                        <>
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
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                        {/* RADIUS */}

                        <RadiusSlider
                            value={radius}
                            onChange={(value) => {
                                cancelCurrentMapSearch();

                                setRadius(value);
                            }}
                        />

                        {/* PRICE */}
                        <FilterSelect
                            className="min-w-0"
                            label="Mức giá"
                            value={priceRange}
                            onChange={(value) => {
                                cancelCurrentMapSearch();

                                setPriceRange(value);
                            }}
                            options={[
                                {
                                    value: "all",
                                    label: "Mọi mức giá",
                                },
                                {
                                    value: "under_200k",
                                    label: "Dưới 200.000đ",
                                },
                                {
                                    value: "200k_500k",
                                    label: "200.000đ – 500.000đ",
                                },
                                {
                                    value: "500k_1m",
                                    label: "500.000đ – 1 triệu",
                                },
                                {
                                    value: "from_1m",
                                    label: "Từ 1 triệu",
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
                                    h-9
                                    w-10
                                    w-10
                                    min-w-10
                                    px-0
                                    bg-[#2F416D]
                                    hover:bg-[#3E557F]
                                    disabled:opacity-50
                                    text-white
                                    rounded-xl
                                    flex
                                    items-center
                                    justify-center
                                    gap-2
                                    text-[12px]
                                    font-semibold
                                    transition-all
                                    shadow-sm
                                    active:scale-[0.98]
                                "
                            >
                                <Search
                                    size={18}
                                    strokeWidth={2}
                                    className={isSearching ? "animate-pulse" : ""}
                                />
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
                    flex-[1_1_80vh]
                    h-[80vh]
                    max-h-[80vh]
                    relative
                    min-h-0
                    min-w-0
                    overflow-hidden
                    lg:flex
                    lg:flex-row
                    lg:items-stretch
                "
            >
                <div
                    className="
                        h-full
                        min-h-0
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
                                mapMarkers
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
                                    clearMarkerSelection();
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
                    totalProviders={pageInfo?.totalProviders ?? filteredProviders.length}
                    totalServices={pageInfo?.totalServices ?? filteredServices.length}
                    hasNext={pagingPaused ? null : pageInfo}
                    loadingMore={loadingMore}
                    pageErrors={pageErrors}
                    onLoadMore={loadMoreMapResults}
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
                    onClearSelection={clearMarkerSelection}
                    headerHeight={headerHeight}
                />
            </div>
        </div>
    );
}
