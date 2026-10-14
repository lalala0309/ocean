
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
    Check,
    ChevronRight,
    CircleHelp,
    Loader2,
    MapPin,
    Navigation2,
    Search,
    X,
} from "lucide-react";

import {
    autocompleteAddress,
    getPlaceDetail,
    reverseGeocode,
} from "../../api/GeocodingApi";

// =====================================================
// CONFIG
// =====================================================

const DEFAULT_CENTER = [105.85244, 21.02851];
const MAX_GPS_ACCURACY = 500;
const BIG_JUMP_METERS = 1000;
const BIG_JUMP_ACCURACY = 100;

let openLayersPromise = null;

const validPoint = (point) => {
    if (point?.latitude == null || point?.longitude == null) {
        return false;
    }

    const lat = Number(point.latitude);
    const lng = Number(point.longitude);

    return (
        Number.isFinite(lat) &&
        Number.isFinite(lng) &&
        lat >= -90 &&
        lat <= 90 &&
        lng >= -180 &&
        lng <= 180
    );
};

const normalizePoint = (point) => ({
    latitude: Number(point.latitude),
    longitude: Number(point.longitude),
});

const addressOf = (data) =>
    data?.formattedAddress ||
    data?.address ||
    data?.description ||
    data?.name ||
    "";

const samePoint = (a, b) =>
    validPoint(a) &&
    validPoint(b) &&
    Number(a.latitude) === Number(b.latitude) &&
    Number(a.longitude) === Number(b.longitude);

// =====================================================
// GPS STORAGE
// =====================================================

const getSavedGps = () => {
    try {
        const raw = localStorage.getItem("userLocation");
        if (!raw) return null;

        const data = JSON.parse(raw);

        return validPoint(data)
            ? normalizePoint(data)
            : null;
    } catch {
        return null;
    }
};

const saveGps = (point) => {
    try {
        localStorage.setItem(
            "userLocation",
            JSON.stringify(normalizePoint(point))
        );
    } catch {
        // Không ảnh hưởng chức năng bản đồ.
    }
};

const calculateDistance = (a, b) => {
    const rad = Math.PI / 180;
    const dLat = (b.latitude - a.latitude) * rad;
    const dLng = (b.longitude - a.longitude) * rad;

    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(a.latitude * rad) *
            Math.cos(b.latitude * rad) *
            Math.sin(dLng / 2) ** 2;

    return 6371000 * 2 * Math.asin(Math.min(1, Math.sqrt(h)));
};

// =====================================================
// OPENLAYERS
// =====================================================

function loadOpenLayers() {
    if (window.ol) return Promise.resolve(window.ol);
    if (openLayersPromise) return openLayersPromise;

    openLayersPromise = new Promise((resolve, reject) => {
        if (!document.querySelector('link[href*="ol@v8.2.0/ol.css"]')) {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.href = "https://cdn.jsdelivr.net/npm/ol@v8.2.0/ol.css";
            document.head.appendChild(link);
        }

        let script = document.querySelector(
            'script[src*="ol@v8.2.0/dist/ol.js"]'
        );

        if (!script) {
            script = document.createElement("script");
            script.src = "https://cdn.jsdelivr.net/npm/ol@v8.2.0/dist/ol.js";
            script.async = true;
            document.body.appendChild(script);
        }

        const startedAt = Date.now();

        const timer = window.setInterval(() => {
            if (window.ol) {
                clearInterval(timer);
                resolve(window.ol);
            } else if (Date.now() - startedAt > 15000) {
                clearInterval(timer);
                reject(new Error("Không thể tải bản đồ."));
            }
        }, 100);
    }).catch((error) => {
        openLayersPromise = null;
        throw error;
    });

    return openLayersPromise;
}

// =====================================================
// MARKER ICON
// =====================================================

function markerIcon() {
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg"
             width="46" height="56" viewBox="0 0 46 56">
            <defs>
                <filter id="s" x="-50%" y="-50%"
                        width="200%" height="200%">
                    <feDropShadow dx="0" dy="3"
                        stdDeviation="3"
                        flood-opacity=".23"/>
                </filter>
            </defs>
            <g filter="url(#s)">
                <path d="M23 2 C11 2 3 11 3 23
                    C3 36 23 53 23 53
                    C23 53 43 36 43 23
                    C43 11 35 2 23 2Z"
                    fill="#F97316"
                    stroke="#FFFFFF"
                    stroke-width="3"/>
                <circle cx="23" cy="22" r="10" fill="#FFFFFF"/>
                <circle cx="23" cy="22" r="5" fill="#F97316"/>
            </g>
        </svg>
    `;

    return "data:image/svg+xml;charset=UTF-8," +
        encodeURIComponent(svg);
};

// =====================================================
// MAP COMPONENT
// =====================================================

function LocationPickerMap({ selectedLocation, onPick }) {
    const elementRef = useRef(null);
    const mapRef = useRef(null);
    const markerRef = useRef(null);
    const translateRef = useRef(null);
    const callbackRef = useRef(onPick);
    const latestPointRef = useRef(selectedLocation);

    const [ready, setReady] = useState(false);
    const [mapError, setMapError] = useState("");

    useEffect(() => {
        callbackRef.current = onPick;
    }, [onPick]);

    useEffect(() => {
        latestPointRef.current = selectedLocation;
    }, [selectedLocation]);

    useEffect(() => {
        let active = true;

        loadOpenLayers()
            .then((ol) => {
                if (!active || !elementRef.current) return;

                const point = latestPointRef.current;

                const center = validPoint(point)
                    ? [Number(point.longitude), Number(point.latitude)]
                    : DEFAULT_CENTER;

                const marker = new ol.Feature();

                marker.setStyle(
                    new ol.style.Style({
                        image: new ol.style.Icon({
                            src: markerIcon(),
                            anchor: [0.5, 1],
                            scale: 0.95,
                        }),
                    })
                );

                if (validPoint(point)) {
                    marker.setGeometry(
                        new ol.geom.Point(
                            ol.proj.fromLonLat(center)
                        )
                    );
                }

                const markerLayer = new ol.layer.Vector({
                    source: new ol.source.Vector({
                        features: [marker],
                    }),
                    zIndex: 20,
                });

                const map = new ol.Map({
                    target: elementRef.current,
                    controls: [],
                    layers: [
                        new ol.layer.Tile({
                            source: new ol.source.OSM(),
                        }),
                        markerLayer,
                    ],
                    view: new ol.View({
                        center: ol.proj.fromLonLat(center),
                        zoom: validPoint(point) ? 17 : 13,
                        minZoom: 7,
                        maxZoom: 20,
                    }),
                });

                const translate = new ol.interaction.Translate({
                    features: new ol.Collection([marker]),
                });

                translate.setActive(validPoint(point));

                let lastDragAt = 0;

                translate.on("translateend", () => {
                    lastDragAt = Date.now();

                    const geometry = marker.getGeometry();
                    if (!geometry) return;

                    const [longitude, latitude] = ol.proj.toLonLat(
                        geometry.getCoordinates()
                    );

                    callbackRef.current?.({
                        latitude,
                        longitude,
                    });
                });

                map.addInteraction(translate);

                map.on("click", (event) => {
                    if (Date.now() - lastDragAt < 300) return;

                    const hitMarker = map.hasFeatureAtPixel(
                        event.pixel,
                        {
                            layerFilter: (layer) =>
                                layer === markerLayer,
                        }
                    );

                    if (hitMarker) return;

                    const [longitude, latitude] =
                        ol.proj.toLonLat(event.coordinate);

                    callbackRef.current?.({
                        latitude,
                        longitude,
                    });
                });

                map.on("pointermove", (event) => {
                    const target = map.getTargetElement();
                    if (!target) return;

                    const hit = map.hasFeatureAtPixel(
                        event.pixel,
                        {
                            layerFilter: (layer) =>
                                layer === markerLayer,
                        }
                    );

                    target.style.cursor = hit ? "grab" : "crosshair";
                });

                mapRef.current = map;
                markerRef.current = marker;
                translateRef.current = translate;

                setReady(true);

                window.requestAnimationFrame(() => {
                    map.updateSize();
                });
            })
            .catch((error) => {
                if (active) setMapError(error.message);
            });

        return () => {
            active = false;

            mapRef.current?.setTarget(null);
            mapRef.current = null;
            markerRef.current = null;
            translateRef.current = null;
        };
    }, []);

    useEffect(() => {
        const map = mapRef.current;
        const marker = markerRef.current;
        const ol = window.ol;

        if (!ready || !map || !marker || !ol) return;

        if (!validPoint(selectedLocation)) {
            marker.setGeometry(undefined);
            translateRef.current?.setActive(false);
            return;
        }

        const center = ol.proj.fromLonLat([
            Number(selectedLocation.longitude),
            Number(selectedLocation.latitude),
        ]);

        marker.setGeometry(new ol.geom.Point(center));
        translateRef.current?.setActive(true);

        map.getView().animate({
            center,
            zoom: Math.max(map.getView().getZoom() || 16, 16),
            duration: 480,
        });
    }, [
        ready,
        selectedLocation?.latitude,
        selectedLocation?.longitude,
    ]);

    return (
        <div className="relative h-full w-full bg-[#F5EFEB]">
            <div ref={elementRef} className="h-full w-full" />

            {!ready && !mapError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#F5EFEB]">
                    <Loader2
                        size={25}
                        className="animate-spin text-[#2F416D]"
                    />

                    <p className="text-xs font-medium text-[#587C8D]">
                        Đang tải bản đồ...
                    </p>
                </div>
            )}

            {mapError && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/95 p-4 text-center text-xs text-red-600">
                    {mapError}
                </div>
            )}
        </div>
    );
}

// =====================================================
// MODAL CONTENT
// =====================================================

function LocationPickerContent({
    initialLocation,
    onClose,
    onConfirm,
}) {
    const hasInitial = validPoint(initialLocation);

    const [selectedLocation, setSelectedLocation] = useState(
        hasInitial ? normalizePoint(initialLocation) : null
    );

    const [selectedAddress, setSelectedAddress] = useState(
        initialLocation?.serviceAddress || ""
    );

    const [currentGps, setCurrentGps] = useState(getSavedGps);
    const [currentAddress, setCurrentAddress] = useState("");

    // Thanh tìm kiếm độc lập với marker.
    const [searchText, setSearchText] = useState("");
    const [suggestions, setSuggestions] = useState([]);
    const [searchFocused, setSearchFocused] = useState(false);
    const [selectedSearchPlaceId, setSelectedSearchPlaceId] =
        useState(null);

    const [searching, setSearching] = useState(false);
    const [locating, setLocating] = useState(false);
    const [resolving, setResolving] = useState(false);
    const [loadingPlace, setLoadingPlace] = useState(false);
    const [error, setError] = useState("");

    // =================================================
    // HELP TOOLTIP STATES
    // =================================================

    const [helpPinned, setHelpPinned] = useState(false);
    const [helpHovered, setHelpHovered] = useState(false);
    const [helpSuppressed, setHelpSuppressed] = useState(false);

    const helpRef = useRef(null);
    const helpPinnedRef = useRef(false);

    // Nếu click lần 2 để đóng khi chuột còn hover,
    // chặn hover mở lại cho đến lần mouseleave tiếp theo.
    const showHelp =
        helpPinned ||
        (helpHovered && !helpSuppressed);

    const handleHelpEnter = () => {
        setHelpHovered(true);
    };

    const handleHelpLeave = () => {
        setHelpHovered(false);
        setHelpSuppressed(false);
    };

    const handleHelpClick = () => {
        if (helpPinnedRef.current) {
            helpPinnedRef.current = false;
            setHelpPinned(false);
            setHelpSuppressed(true);
        } else {
            helpPinnedRef.current = true;
            setHelpPinned(true);
            setHelpSuppressed(false);
        }
    };

    // =================================================
    // ASYNC REFS
    // =================================================

    const mountedRef = useRef(true);
    const gpsRef = useRef(currentGps);
    const gpsAddressRef = useRef("");
    const pointRef = useRef(selectedLocation);

    const reverseControllerRef = useRef(null);
    const reverseVersionRef = useRef(0);
    const selectionVersionRef = useRef(hasInitial ? 1 : 0);
    const placeVersionRef = useRef(0);
    const gpsRequestRef = useRef(0);

    const firstSuggestionRef = useRef(null);
    const searchRequestVersionRef = useRef(0);
    const searchControllerRef = useRef(null);

    // =================================================
    // SELECT POINT / REVERSE GEOCODE
    // =================================================

    const selectPoint = useCallback(
        async (location, knownAddress = "") => {
            if (!validPoint(location)) return;

            const point = normalizePoint(location);
            const version = ++reverseVersionRef.current;

            ++selectionVersionRef.current;
            ++placeVersionRef.current;

            reverseControllerRef.current?.abort();

            pointRef.current = point;
            setSelectedLocation(point);
            setError("");
            setSuggestions([]);
            setSearchFocused(false);

            // Không thay đổi địa chỉ đã tìm trong ô Search.
            if (knownAddress.trim()) {
                const text = knownAddress.trim();

                setSelectedAddress(text);
                setResolving(false);

                if (samePoint(gpsRef.current, point)) {
                    gpsAddressRef.current = text;
                    setCurrentAddress(text);
                }

                return;
            }

            setSelectedAddress("");
            setResolving(true);

            const controller = new AbortController();
            reverseControllerRef.current = controller;

            try {
                const result = await reverseGeocode({
                    latitude: point.latitude,
                    longitude: point.longitude,
                    signal: controller.signal,
                });

                if (
                    !mountedRef.current ||
                    controller.signal.aborted ||
                    version !== reverseVersionRef.current
                ) {
                    return;
                }

                const address = addressOf(result).trim();
                setSelectedAddress(address);

                if (!address) {
                    setError(
                        "Không tìm được địa chỉ tại vị trí này. " +
                        "Hãy thử chọn điểm gần đó."
                    );
                }

                if (samePoint(gpsRef.current, point)) {
                    gpsAddressRef.current = address;
                    setCurrentAddress(address);
                }
            } catch {
                if (
                    mountedRef.current &&
                    version === reverseVersionRef.current &&
                    !controller.signal.aborted
                ) {
                    setError(
                        "Không lấy được địa chỉ. Vui lòng thử lại."
                    );
                }
            } finally {
                if (
                    mountedRef.current &&
                    version === reverseVersionRef.current
                ) {
                    setResolving(false);
                }
            }
        },
        []
    );

    // =================================================
    // GPS
    // =================================================

    const requestGps = useCallback(
        (automatic = false) => {
            const requestId = ++gpsRequestRef.current;
            const selectionAtStart = selectionVersionRef.current;

            if (!navigator.geolocation) {
                setError("Trình duyệt không hỗ trợ định vị.");
                return;
            }

            setLocating(true);
            setError("");

            navigator.geolocation.getCurrentPosition(
                (position) => {
                    if (
                        !mountedRef.current ||
                        requestId !== gpsRequestRef.current
                    ) {
                        return;
                    }

                    setLocating(false);

                    const candidate = {
                        latitude: position.coords.latitude,
                        longitude: position.coords.longitude,
                    };

                    const accuracy = position.coords.accuracy;
                    const previous = gpsRef.current || getSavedGps();

                    let accepted = candidate;

                    if (
                        previous &&
                        Number.isFinite(accuracy) &&
                        accuracy > MAX_GPS_ACCURACY
                    ) {
                        accepted = previous;
                    } else if (previous) {
                        const distance = calculateDistance(
                            previous,
                            candidate
                        );

                        if (
                            distance > BIG_JUMP_METERS &&
                            Number.isFinite(accuracy) &&
                            accuracy > BIG_JUMP_ACCURACY
                        ) {
                            accepted = previous;
                        }
                    }

                    gpsRef.current = accepted;
                    setCurrentGps(accepted);

                    if (accepted === candidate) {
                        saveGps(accepted);
                        gpsAddressRef.current = "";
                        setCurrentAddress("");
                    }

                    if (
                        automatic &&
                        selectionAtStart !== selectionVersionRef.current
                    ) {
                        return;
                    }

                    selectPoint(accepted, gpsAddressRef.current);
                },
                () => {
                    if (
                        !mountedRef.current ||
                        requestId !== gpsRequestRef.current
                    ) {
                        return;
                    }

                    setLocating(false);

                    const fallback = gpsRef.current || getSavedGps();

                    if (fallback) {
                        gpsRef.current = fallback;
                        setCurrentGps(fallback);

                        if (
                            !automatic ||
                            selectionAtStart === selectionVersionRef.current
                        ) {
                            selectPoint(
                                fallback,
                                gpsAddressRef.current
                            );
                        }
                    } else {
                        setError(
                            "Không lấy được GPS. Bạn vẫn có thể tìm kiếm hoặc chọn trên bản đồ."
                        );
                    }
                },
                {
                    enableHighAccuracy: true,
                    timeout: 12000,
                    maximumAge: 10000,
                }
            );
        },
        [selectPoint]
    );

    // =================================================
    // INITIALIZATION
    // =================================================

    useEffect(() => {
        mountedRef.current = true;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const saved = getSavedGps();

        if (saved) {
            gpsRef.current = saved;
            setCurrentGps(saved);

            if (!hasInitial) {
                selectPoint(saved);
            } else {
                reverseGeocode({
                    latitude: saved.latitude,
                    longitude: saved.longitude,
                })
                    .then((result) => {
                        if (!mountedRef.current) return;

                        const address = addressOf(result);
                        gpsAddressRef.current = address;
                        setCurrentAddress(address);
                    })
                    .catch(() => {});
            }
        }

        if (!hasInitial) {
            requestGps(true);
        }

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                onClose();
            }
        };

        document.addEventListener("keydown", handleEscape);

        return () => {
            mountedRef.current = false;
            ++reverseVersionRef.current;
            ++placeVersionRef.current;
            ++gpsRequestRef.current;
            ++searchRequestVersionRef.current;

            reverseControllerRef.current?.abort();
            searchControllerRef.current?.abort();

            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleEscape);
        };

        // Khởi tạo một lần khi mở modal.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // =================================================
    // HELP - CLICK OUTSIDE TO CLOSE
    // =================================================

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                helpRef.current &&
                !helpRef.current.contains(event.target)
            ) {
                helpPinnedRef.current = false;
                setHelpPinned(false);
                setHelpHovered(false);
                setHelpSuppressed(false);
            }
        };

        document.addEventListener(
            "pointerdown",
            handleClickOutside
        );

        return () => {
            document.removeEventListener(
                "pointerdown",
                handleClickOutside
            );
        };
    }, []);

    // =================================================
    // AUTOCOMPLETE
    // =================================================

    const fetchSuggestions = useCallback(
        async (keyword) => {
            const query = keyword.trim();

            if (query.length < 2) {
                setSuggestions([]);
                firstSuggestionRef.current = null;
                return [];
            }

            const version = ++searchRequestVersionRef.current;
            searchControllerRef.current?.abort();

            const controller = new AbortController();
            searchControllerRef.current = controller;

            setSearching(true);

            try {
                const point = pointRef.current;

                const result = await autocompleteAddress({
                    input: query,
                    latitude: point?.latitude,
                    longitude: point?.longitude,
                    signal: controller.signal,
                });

                if (
                    !mountedRef.current ||
                    controller.signal.aborted ||
                    version !== searchRequestVersionRef.current
                ) {
                    return [];
                }

                const items = Array.isArray(result) ? result : [];

                setSuggestions(items);
                firstSuggestionRef.current = items[0] || null;

                return items;
            } catch {
                if (
                    mountedRef.current &&
                    !controller.signal.aborted &&
                    version === searchRequestVersionRef.current
                ) {
                    setSuggestions([]);
                    firstSuggestionRef.current = null;
                }

                return [];
            } finally {
                if (
                    mountedRef.current &&
                    version === searchRequestVersionRef.current
                ) {
                    setSearching(false);
                }
            }
        },
        []
    );

    useEffect(() => {
        if (
            !searchFocused ||
            searchText.trim().length < 2 ||
            selectedSearchPlaceId
        ) {
            setSuggestions([]);
            firstSuggestionRef.current = null;
            return undefined;
        }

        const timer = window.setTimeout(() => {
            fetchSuggestions(searchText);
        }, 350);

        return () => window.clearTimeout(timer);
    }, [
        searchText,
        searchFocused,
        selectedSearchPlaceId,
        fetchSuggestions,
    ]);

    // =================================================
    // CHOOSE SEARCH SUGGESTION
    // =================================================

    const chooseSuggestion = async (item) => {
        if (!item?.placeId) return;

        const version = ++placeVersionRef.current;
        const selectionAtStart = selectionVersionRef.current;

        reverseControllerRef.current?.abort();
        setResolving(false);
        setLoadingPlace(true);
        setError("");

        try {
            const detail = await getPlaceDetail(item.placeId);

            if (
                !mountedRef.current ||
                version !== placeVersionRef.current ||
                selectionAtStart !== selectionVersionRef.current
            ) {
                return;
            }

            if (!validPoint(detail)) {
                throw new Error("Không tìm thấy tọa độ địa điểm.");
            }

            const searchAddress =
                item.description ||
                addressOf(detail) ||
                item.mainText ||
                "";

            const fullAddress =
                addressOf(detail) ||
                item.description ||
                item.mainText ||
                "";

            // Chỉ chọn kết quả Search mới cập nhật ô tìm kiếm.
            setSearchText(searchAddress);
            setSelectedSearchPlaceId(item.placeId);
            setSuggestions([]);
            setSearchFocused(false);
            firstSuggestionRef.current = null;

            selectPoint(detail, fullAddress);
        } catch (err) {
            if (
                mountedRef.current &&
                version === placeVersionRef.current
            ) {
                setError(
                    err?.message ||
                    "Không thể tìm thấy vị trí địa điểm."
                );
            }
        } finally {
            if (mountedRef.current) {
                setLoadingPlace(false);
            }
        }
    };

    // =================================================
    // SEARCH ACTIONS
    // =================================================

    const handleSearch = async () => {
        const keyword = searchText.trim();
        if (!keyword || loadingPlace) return;

        const first = firstSuggestionRef.current;

        if (first?.placeId && !selectedSearchPlaceId) {
            await chooseSuggestion(first);
            return;
        }

        setSelectedSearchPlaceId(null);
        setSearchFocused(true);

        const results = await fetchSuggestions(keyword);

        if (!mountedRef.current || !results.length) return;

        const best = results.find((item) => item?.placeId);
        if (best) await chooseSuggestion(best);
    };

    const clearSearch = () => {
        ++searchRequestVersionRef.current;
        searchControllerRef.current?.abort();

        setSearchText("");
        setSuggestions([]);
        setSearchFocused(false);
        setSelectedSearchPlaceId(null);
        setSearching(false);
        firstSuggestionRef.current = null;
    };

    // =================================================
    // CURRENT LOCATION
    // =================================================

    const backToCurrentLocation = () => {
        setSuggestions([]);
        setSearchFocused(false);

        const gps = gpsRef.current || getSavedGps();

        if (validPoint(gps)) {
            selectPoint(gps, gpsAddressRef.current);
        } else {
            requestGps(false);
        }
    };

    const handleMapPick = (point) => {
        setSuggestions([]);
        setSearchFocused(false);

        // Di chuyển marker không xóa địa chỉ trên Search.
        selectPoint(point);
    };

    const canConfirm =
        validPoint(selectedLocation) &&
        Boolean(selectedAddress.trim()) &&
        selectedAddress.length <= 500 &&
        !resolving &&
        !loadingPlace;

    const confirmLocation = () => {
        if (!canConfirm) return;

        onConfirm({
            latitude: selectedLocation.latitude,
            longitude: selectedLocation.longitude,
            serviceAddress: selectedAddress.trim(),
        });
    };

    // =====================================================
    // RENDER
    // =====================================================

    return createPortal(
        <>
            <style>
                {`
                    @keyframes oceanMapOverlayIn {
                        from { opacity: 0; }
                        to { opacity: 1; }
                    }

                    @keyframes oceanMapModalIn {
                        from {
                            opacity: 0;
                            transform: translateY(14px) scale(.985);
                        }
                        to {
                            opacity: 1;
                            transform: translateY(0) scale(1);
                        }
                    }

                    @keyframes oceanMapFadeUp {
                        from {
                            opacity: 0;
                            transform: translateY(7px);
                        }
                        to {
                            opacity: 1;
                            transform: translateY(0);
                        }
                    }

                    .ocean-map-overlay {
                        animation: oceanMapOverlayIn .22s ease-out both;
                    }

                    .ocean-map-modal {
                        animation: oceanMapModalIn .32s
                            cubic-bezier(.22,1,.36,1) both;
                    }

                    .ocean-map-suggestions {
                        animation: oceanMapFadeUp .18s ease-out both;
                    }

                    .ocean-map-gps-button:hover:not(:disabled),
                    .ocean-map-help-button:hover {
                        transform: translateY(-2px);
                    }

                    .ocean-map-gps-button:active:not(:disabled),
                    .ocean-map-help-button:active {
                        transform: scale(.94);
                    }

                    .ocean-map-confirm-button:hover:not(:disabled) {
                        transform: translateY(-2px) scale(1.045);
                        box-shadow: 0 8px 22px rgba(47,65,109,.30);
                    }

                    .ocean-map-confirm-button:active:not(:disabled) {
                        transform: scale(.94);
                    }

                    .ocean-map-search-button:hover:not(:disabled) {
                        transform: scale(1.07);
                    }

                    .ocean-map-search-button:active:not(:disabled) {
                        transform: scale(.94);
                    }

                    .ocean-map-help-tooltip {
                        transition:
                            opacity .18s ease,
                            transform .18s ease,
                            visibility .18s ease;
                    }

                    @media (prefers-reduced-motion: reduce) {
                        .ocean-map-overlay,
                        .ocean-map-modal,
                        .ocean-map-suggestions {
                            animation: none !important;
                        }

                        .ocean-map-gps-button,
                        .ocean-map-help-button,
                        .ocean-map-confirm-button,
                        .ocean-map-search-button,
                        .ocean-map-help-tooltip {
                            transition: none !important;
                        }
                    }
                `}
            </style>

            {/* BACKDROP */}

            <div className="ocean-map-overlay fixed inset-0 z-[9999] flex items-center justify-center bg-[#17223B]/60 p-2 backdrop-blur-[4px] sm:p-5">
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Chọn vị trí thực hiện dịch vụ"
                    className="ocean-map-modal flex h-[min(94vh,820px)] w-full max-w-4xl flex-col overflow-hidden rounded-[22px] border border-white/80 bg-white shadow-[0_24px_80px_rgba(15,35,65,0.28)]"
                >
                    {/* HEADER */}

                    <div className="flex shrink-0 items-center justify-between border-b border-[#E8EEF4] bg-white px-4 py-3 sm:px-5">
                        <div className="flex min-w-0 items-center gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EEF2F7]">
                                <MapPin
                                    size={18}
                                    strokeWidth={2}
                                    className="text-[#2F416D]"
                                />
                            </div>

                            <div className="min-w-0">
                                <h2 className="truncate text-[13px] font-extrabold text-[#2F416D]">
                                    Chọn vị trí thực hiện dịch vụ
                                </h2>

                                <p className="mt-0.5 text-[10px] text-[#587C8D]">
                                    Tìm địa chỉ hoặc chọn trực tiếp trên bản đồ
                                </p>
                            </div>
                        </div>

                        <button
                            type="button"
                            onClick={onClose}
                            title="Đóng bản đồ"
                            aria-label="Đóng bản đồ"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#7A8FA1] transition-all duration-200 hover:rotate-90 hover:bg-[#F1F5F9] hover:text-[#2F416D]"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* GPS + SEARCH */}

                    <div className="relative z-40 shrink-0 bg-white px-4 py-2.5 sm:px-5">
                        <div className="rounded-[14px] border border-[#D9E6F2] bg-[#FCFDFE] shadow-[0_2px_12px_rgba(47,65,109,0.045)] transition-all duration-200 focus-within:border-[#8BA7C4] focus-within:shadow-[0_0_0_3px_rgba(88,124,141,0.08)]">

                            {/* VỊ TRÍ CỦA BẠN */}

                            <button
                                type="button"
                                onClick={backToCurrentLocation}
                                className="group flex w-full items-center gap-2 rounded-t-[14px] px-3 py-2 text-left transition-colors duration-200 hover:bg-[#F2F6FA]"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="text-[11px] font-bold leading-4 text-[#2F416D]">
                                        Vị trí của bạn
                                    </p>

                                    <p className="truncate text-[10px] leading-4 text-[#587C8D]">
                                        {locating
                                            ? "Đang xác định vị trí..."
                                            : currentAddress ||
                                              (currentGps
                                                  ? "Nhấn để trở về vị trí GPS"
                                                  : "Sử dụng vị trí hiện tại")}
                                    </p>
                                </div>

                                {locating ? (
                                    <Loader2
                                        size={14}
                                        className="shrink-0 animate-spin text-[#587C8D]"
                                    />
                                ) : (
                                    <ChevronRight
                                        size={15}
                                        className="shrink-0 text-[#A0AFBE] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#2F416D]"
                                    />
                                )}
                            </button>

                            <div className="mx-3 h-px bg-[#E8EEF4]" />

                            {/* SEARCH INPUT */}

                            <div className="flex items-center gap-2 rounded-b-[14px] px-3 py-2">
                                <Search
                                    size={16}
                                    strokeWidth={1.9}
                                    className="shrink-0 text-[#7C95A8]"
                                />

                                <input
                                    type="text"
                                    value={searchText}
                                    onFocus={() => setSearchFocused(true)}
                                    onChange={(event) => {
                                        ++searchRequestVersionRef.current;
                                        searchControllerRef.current?.abort();

                                        setSearchText(event.target.value);
                                        setSelectedSearchPlaceId(null);
                                        setSuggestions([]);
                                        setSearchFocused(true);
                                        firstSuggestionRef.current = null;
                                    }}
                                    onKeyDown={(event) => {
                                        if (event.key === "Enter") {
                                            event.preventDefault();
                                            handleSearch();
                                        }

                                        if (event.key === "Escape") {
                                            event.stopPropagation();
                                            setSearchFocused(false);
                                            setSuggestions([]);
                                        }
                                    }}
                                    placeholder="Tìm đường, địa chỉ, địa điểm..."
                                    className="min-w-0 flex-1 bg-transparent py-1 text-[11px] font-medium text-[#2F416D] outline-none placeholder:font-normal placeholder:text-[#9AAABB]"
                                />

                                {(searching || loadingPlace) && (
                                    <Loader2
                                        size={14}
                                        className="shrink-0 animate-spin text-[#587C8D]"
                                    />
                                )}

                                {searchText && (
                                    <button
                                        type="button"
                                        onClick={clearSearch}
                                        title="Xóa địa chỉ tìm kiếm"
                                        aria-label="Xóa tìm kiếm"
                                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#9AAABB] transition-all duration-200 hover:bg-[#E9EFF5] hover:text-[#2F416D]"
                                    >
                                        <X size={13} />
                                    </button>
                                )}

                                {/* SEARCH BUTTON */}

                                <button
                                    type="button"
                                    onClick={handleSearch}
                                    disabled={
                                        !searchText.trim() ||
                                        searching ||
                                        loadingPlace
                                    }
                                    title="Tìm địa chỉ"
                                    aria-label="Tìm địa chỉ trên bản đồ"
                                    className="ocean-map-search-button flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#2F416D] text-white shadow-sm transition-all duration-200 hover:bg-[#3C5480] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                    <Search size={15} strokeWidth={2.2} />
                                </button>
                            </div>
                        </div>

                        {/* GOONG SUGGESTIONS */}

                        {searchFocused && suggestions.length > 0 && (
                            <div className="ocean-map-suggestions absolute left-4 right-4 top-[calc(100%-2px)] z-50 max-h-52 overflow-y-auto rounded-xl border border-[#D9E6F2] bg-white py-1 shadow-[0_12px_30px_rgba(47,65,109,0.15)] sm:left-5 sm:right-5">
                                {suggestions.map((item, index) => (
                                    <button
                                        key={`${item.placeId}-${index}`}
                                        type="button"
                                        onMouseDown={(event) =>
                                            event.preventDefault()
                                        }
                                        onClick={() => chooseSuggestion(item)}
                                        className="group flex w-full items-start gap-2.5 border-b border-[#F1F5F9] px-3 py-2.5 text-left transition-colors duration-150 last:border-0 hover:bg-[#F5F8FB]"
                                    >
                                        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF3F8] text-[#587C8D] transition-colors group-hover:bg-[#DDE8F3]">
                                            <MapPin size={14} />
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <p className="text-[11px] font-semibold text-[#2F416D]">
                                                {item.mainText ||
                                                    item.description}
                                            </p>

                                            {item.secondaryText && (
                                                <p className="mt-0.5 text-[10px] text-[#7A90A2]">
                                                    {item.secondaryText}
                                                </p>
                                            )}
                                        </div>

                                        <ChevronRight
                                            size={14}
                                            className="mt-1 shrink-0 text-[#B4C1CE] transition-transform group-hover:translate-x-0.5"
                                        />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* MAP */}

                    <div className="relative min-h-0 flex-1 overflow-hidden bg-[#F5EFEB]">
                        <LocationPickerMap
                            selectedLocation={selectedLocation}
                            onPick={handleMapPick}
                        />

                        {/* MAP ACTION BUTTONS */}

                        <div className="absolute bottom-5 right-5 z-30 flex flex-col items-center gap-2.5">

                            {/* HELP BUTTON */}

                            <div
                                ref={helpRef}
                                className="relative"
                                onMouseEnter={handleHelpEnter}
                                onMouseLeave={handleHelpLeave}
                            >
                                <button
                                    type="button"
                                    aria-label="Hướng dẫn chọn vị trí trên bản đồ"
                                    aria-expanded={showHelp}
                                    aria-controls="booking-map-help"
                                    onClick={handleHelpClick}
                                    className={`
                                        ocean-map-help-button
                                        flex h-10 w-10
                                        items-center justify-center
                                        rounded-full border
                                        shadow-[0_3px_12px_rgba(47,65,109,0.14)]
                                        transition-all duration-200
                                        focus-visible:outline-none
                                        focus-visible:ring-2
                                        focus-visible:ring-[#587C8D]
                                        active:scale-95
                                        ${
                                            showHelp
                                                ? "border-[#2F416D] bg-[#EEF3F8] text-[#2F416D]"
                                                : "border-[#D9E6F2] bg-white text-[#2F416D] hover:bg-[#F5F8FC]"
                                        }
                                    `}
                                >
                                    <CircleHelp
                                        size={20}
                                        strokeWidth={2}
                                    />
                                </button>

                                {/* TOOLTIP */}

                                <div
                                    id="booking-map-help"
                                    role="tooltip"
                                    aria-hidden={!showHelp}
                                    className={`
                                        ocean-map-help-tooltip
                                        pointer-events-none
                                        absolute
                                        right-[calc(100%+12px)]
                                        top-1/2 z-40
                                        w-[220px]
                                        max-w-[calc(100vw-110px)]
                                        -translate-y-1/2
                                        rounded-xl border
                                        border-[#E2EAF3]
                                        bg-white px-3 py-2.5
                                        text-[11px] leading-[1.6]
                                        text-[#2F416D]
                                        shadow-[0_8px_24px_rgba(47,65,109,0.15)]
                                        ${
                                            showHelp
                                                ? "visible translate-x-0 opacity-100"
                                                : "invisible translate-x-1 opacity-0"
                                        }
                                    `}
                                >
                                    Click vào vị trí trên bản đồ hoặc di chuyển marker để chọn vị trí.

                                    <span className="absolute -right-[5px] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rotate-45 border-r border-t border-[#E2EAF3] bg-white" />
                                </div>
                            </div>

                            {/* GPS BUTTON */}

                            <button
                                type="button"
                                onClick={backToCurrentLocation}
                                disabled={locating}
                                title="Quay về vị trí của bạn"
                                aria-label="Quay về vị trí của bạn"
                                className="ocean-map-gps-button flex h-10 w-10 items-center justify-center rounded-full bg-[#2F416D] text-white shadow-[0_4px_14px_rgba(47,65,109,0.24)] transition-all duration-200 hover:bg-[#3C5480] hover:shadow-[0_6px_18px_rgba(47,65,109,0.30)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#587C8D] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {locating ? (
                                    <Loader2
                                        size={18}
                                        strokeWidth={2}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <Navigation2
                                        size={20}
                                        strokeWidth={2}
                                        fill="none"
                                    />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* SELECTED ADDRESS */}

                    <div className="shrink-0 border-t border-[#E5EDF5] bg-white px-4 py-3 sm:px-5">
                        <div className="flex items-center gap-3">
                            <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFF3E9]">
                                    <MapPin
                                        size={17}
                                        className="text-[#F97316]"
                                    />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="text-[11px] font-bold text-[#2F416D]">
                                        Địa chỉ đang chọn
                                    </p>

                                    <div
                                        aria-live="polite"
                                        className="mt-0.5 text-[11px] leading-relaxed text-[#587C8D]"
                                    >
                                        {resolving ? (
                                            <span className="inline-flex items-center gap-1.5">
                                                <Loader2
                                                    size={12}
                                                    className="animate-spin"
                                                />
                                                Đang xác định địa chỉ...
                                            </span>
                                        ) : (
                                            selectedAddress ||
                                            "Chọn vị trí trên bản đồ để tiếp tục"
                                        )}
                                    </div>

                                    {error && (
                                        <p className="mt-1 text-[10px] text-amber-700">
                                            {error}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {/* CONFIRM BUTTON */}

                            <button
                                type="button"
                                disabled={!canConfirm}
                                onClick={confirmLocation}
                                title="Xác nhận vị trí đã chọn"
                                aria-label="Chọn vị trí này"
                                className="ocean-map-confirm-button flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#2F416D] text-white shadow-[0_4px_12px_rgba(47,65,109,0.20)] transition-all duration-200 hover:bg-[#3C5480] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <Check size={19} strokeWidth={2.6} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </>,
        document.body
    );
}

export default function BookingLocationModal(props) {
    if (!props.open) return null;

    return <LocationPickerContent {...props} />;
}
