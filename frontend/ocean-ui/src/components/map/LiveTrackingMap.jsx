import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
    Clock3,
    MapPin,
    Navigation,
    Route,
    ScanSearch,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
    MapContainer,
    Marker,
    Polyline,
    Popup,
    TileLayer,
    useMap,
    useMapEvents,
} from "react-leaflet";

import { getTrackingInit } from "../../api/MapTrackingApi";
import { getRouteFromOSRM } from "../../api/OsrmApi";
import {
    connectMapSocket,
    disconnectMapSocket,
    sendGpsLocation,
} from "../../api/mapTrackingSocket";

const GPS_SEND_INTERVAL_MS = 1000;
const MIN_DISTANCE_TO_SEND_METERS = 2;
const GPS_FORCE_SEND_INTERVAL_MS = 5000;

const OSRM_CALL_INTERVAL_MS = 30000;

const DEMO_POINT_DURATION_MS = 300;
const DEMO_SMOOTH_STEP_METERS = 8;
const DEMO_SEND_INTERVAL_MS = 800;

function lerpLatLng(from, to, t) {
    return [
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t,
    ];
}

const customerIcon = new L.Icon({
    iconUrl:
        "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
    shadowUrl:
        "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41],
});

const moverIcon = L.divIcon({
    className: "",
    html: `
    <div style="position:relative;width:26px;height:26px;">
      <div style="
        position:absolute;
        width:26px;
        height:26px;
        left:0;
        top:0;
        border-radius:9999px;
        background:rgba(37,99,235,.24);
        animation:oceanPulse 1.8s infinite ease-in-out;
      "></div>

      <div style="
        position:absolute;
        width:16px;
        height:16px;
        left:5px;
        top:5px;
        border-radius:9999px;
        background:#2563eb;
        border:2.5px solid #fff;
        box-shadow:0 2px 8px rgba(37,99,235,.5);
        box-sizing:border-box;
      "></div>
    </div>
  `,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
    popupAnchor: [0, -14],
});

if (
    typeof document !== "undefined" &&
    !document.getElementById("ocean-map-pulse-style")
) {
    const style = document.createElement("style");
    style.id = "ocean-map-pulse-style";
    style.innerHTML = `
    @keyframes oceanPulse {
      0% {
        transform: scale(.6);
        opacity: 0.9;
      }
      80% {
        transform: scale(2.4);
        opacity: 0;
      }
      100% {
        transform: scale(2.4);
        opacity: 0;
      }
    }
  `;
    document.head.appendChild(style);
}

function calculateDistanceMeters(from, to) {
    if (!from || !to) return Infinity;

    const earthRadiusMeters = 6371000;
    const toRadians = (value) => (value * Math.PI) / 180;

    const latitude1 = toRadians(from[0]);
    const latitude2 = toRadians(to[0]);

    const latitudeDifference = toRadians(to[0] - from[0]);
    const longitudeDifference = toRadians(to[1] - from[1]);

    const haversineValue =
        Math.sin(latitudeDifference / 2) *
        Math.sin(latitudeDifference / 2) +
        Math.cos(latitude1) *
        Math.cos(latitude2) *
        Math.sin(longitudeDifference / 2) *
        Math.sin(longitudeDifference / 2);

    const angularDistance =
        2 *
        Math.atan2(
            Math.sqrt(haversineValue),
            Math.sqrt(1 - haversineValue)
        );

    return earthRadiusMeters * angularDistance;
}

function simplifyRoutePoints(
    routePoints,
    minDistanceMeters = 3
) {
    if (!routePoints || routePoints.length < 2) {
        return routePoints || [];
    }

    const simplifiedPoints = [routePoints[0]];

    for (
        let index = 1;
        index < routePoints.length;
        index += 1
    ) {
        const previousPoint =
            simplifiedPoints[simplifiedPoints.length - 1];

        const currentPoint = routePoints[index];

        if (
            calculateDistanceMeters(
                previousPoint,
                currentPoint
            ) >= minDistanceMeters
        ) {
            simplifiedPoints.push(currentPoint);
        }
    }

    const lastOriginalPoint =
        routePoints[routePoints.length - 1];

    const lastSimplifiedPoint =
        simplifiedPoints[simplifiedPoints.length - 1];

    if (lastSimplifiedPoint !== lastOriginalPoint) {
        simplifiedPoints.push(lastOriginalPoint);
    }

    return simplifiedPoints;
}

function buildSmoothRoutePoints(
    routePoints,
    stepMeters = 5
) {
    if (!routePoints || routePoints.length < 2) {
        return [];
    }

    const cleanedPoints =
        simplifyRoutePoints(routePoints, 3);

    if (cleanedPoints.length < 2) {
        return cleanedPoints;
    }

    const smoothPoints = [];

    for (
        let index = 0;
        index < cleanedPoints.length - 1;
        index += 1
    ) {
        const startPoint = cleanedPoints[index];
        const endPoint = cleanedPoints[index + 1];

        const distanceMeters =
            calculateDistanceMeters(
                startPoint,
                endPoint
            );

        const numberOfSteps = Math.max(
            1,
            Math.ceil(distanceMeters / stepMeters)
        );

        for (
            let stepIndex = 0;
            stepIndex < numberOfSteps;
            stepIndex += 1
        ) {
            const interpolationRatio =
                stepIndex / numberOfSteps;

            smoothPoints.push(
                lerpLatLng(
                    startPoint,
                    endPoint,
                    interpolationRatio
                )
            );
        }
    }

    smoothPoints.push(
        cleanedPoints[cleanedPoints.length - 1]
    );

    return smoothPoints;
}

function findNearestRouteIndex(
    routePoints,
    position
) {
    if (
        !routePoints ||
        routePoints.length === 0 ||
        !position
    ) {
        return 0;
    }

    let nearestIndex = 0;
    let nearestDistance = Infinity;

    for (
        let index = 0;
        index < routePoints.length;
        index += 1
    ) {
        const distance =
            calculateDistanceMeters(
                routePoints[index],
                position
            );

        if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestIndex = index;
        }
    }

    return Math.min(
        nearestIndex,
        Math.max(0, routePoints.length - 2)
    );
}

function MapViewController({
    customerPosition,
    moverPosition,
    displayedMoverPosition,
    viewMode,
    focusToken,
}) {
    const map = useMap();
    const isPanningRef = useRef(false);

    useEffect(() => {
        if (!customerPosition && !moverPosition) {
            return;
        }

        if (viewMode === "overview") {
            if (customerPosition && moverPosition) {
                map.flyToBounds(
                    L.latLngBounds([
                        customerPosition,
                        moverPosition,
                    ]),
                    {
                        padding: [90, 90],
                        maxZoom: 16,
                        duration: 0.9,
                        easeLinearity: 0.25,
                    }
                );
            } else {
                map.flyTo(
                    moverPosition || customerPosition,
                    16,
                    {
                        duration: 0.8,
                        easeLinearity: 0.25,
                    }
                );
            }

            return;
        }

        if (
            viewMode === "customer" &&
            customerPosition
        ) {
            map.flyTo(customerPosition, 16, {
                duration: 0.8,
                easeLinearity: 0.25,
            });

            return;
        }

        if (
            viewMode === "provider" &&
            moverPosition
        ) {
            map.flyTo(moverPosition, 16, {
                duration: 0.8,
                easeLinearity: 0.25,
            });
        }

        // Chỉ chạy khi người dùng chủ động đổi chế độ xem.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [viewMode, focusToken, map]);

    useEffect(() => {
        if (
            viewMode !== "provider" ||
            !displayedMoverPosition ||
            isPanningRef.current
        ) {
            return;
        }

        const mapBounds = map.getBounds();
        const safeBounds = mapBounds.pad(-0.2);

        if (
            !safeBounds.contains(
                displayedMoverPosition
            )
        ) {
            isPanningRef.current = true;

            map.panTo(displayedMoverPosition, {
                animate: false,
            });

            isPanningRef.current = false;
        }
    }, [
        displayedMoverPosition,
        viewMode,
        map,
    ]);

    return null;
}

function ResizeMapWhenReady() {
    const map = useMap();

    useEffect(() => {
        const firstTimer = setTimeout(() => {
            map.invalidateSize();
        }, 150);

        const secondTimer = setTimeout(() => {
            map.invalidateSize();
        }, 500);

        return () => {
            clearTimeout(firstTimer);
            clearTimeout(secondTimer);
        };
    }, [map]);

    return null;
}

function MapClickFocusSequence({
    hasMover,
    hasCustomer,
    onFocusOverview,
    onFocusProvider,
}) {
    const singleClickTimerRef = useRef(null);
    const focusProviderTimerRef = useRef(null);

    const clearTimers = () => {
        if (singleClickTimerRef.current) {
            clearTimeout(
                singleClickTimerRef.current
            );

            singleClickTimerRef.current = null;
        }

        if (focusProviderTimerRef.current) {
            clearTimeout(
                focusProviderTimerRef.current
            );

            focusProviderTimerRef.current = null;
        }
    };

    useMapEvents({
        click: () => {
            if (!hasMover || !hasCustomer) {
                return;
            }

            clearTimers();

            singleClickTimerRef.current =
                setTimeout(() => {
                    onFocusOverview();

                    focusProviderTimerRef.current =
                        setTimeout(() => {
                            onFocusProvider();
                        }, 1800);
                }, 220);
        },

        dblclick: () => {
            clearTimers();
        },
    });

    useEffect(() => {
        return () => {
            clearTimers();
        };
    }, []);

    return null;
}

function MapFocusControls({
    viewMode,
    hasMover,
    hasCustomer,
    onFocusOverview,
    onFocusProvider,
    onFocusCustomer,
}) {
    return (
        <div className="absolute left-[10px] top-[82px] z-[1000] flex flex-col overflow-hidden rounded-md border border-slate-300 bg-white shadow-md">
            <button
                type="button"
                title="Xem cả hai vị trí"
                onClick={onFocusOverview}
                disabled={!hasMover || !hasCustomer}
                className={`flex h-[34px] w-[34px] items-center justify-center border-b border-slate-200 text-[16px] transition disabled:cursor-not-allowed disabled:opacity-40 ${viewMode === "overview"
                    ? "bg-[#2F416D] text-white"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                    }`}
            >
                <ScanSearch size={18} />
            </button>

            <button
                type="button"
                title="Theo dõi vị trí của bạn"
                onClick={onFocusProvider}
                disabled={!hasMover}
                className={`flex h-[34px] w-[34px] items-center justify-center border-b border-slate-200 text-[16px] transition disabled:cursor-not-allowed disabled:opacity-40 ${viewMode === "provider"
                    ? "bg-[#2F416D] text-white"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                    }`}
            >
                <Navigation size={18} />
            </button>

            <button
                type="button"
                title="Vị trí khách hàng"
                onClick={onFocusCustomer}
                disabled={!hasCustomer}
                className={`flex h-[34px] w-[34px] items-center justify-center text-[16px] transition disabled:cursor-not-allowed disabled:opacity-40 ${viewMode === "customer"
                    ? "bg-[#2F416D] text-white"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                    }`}
            >
                <MapPin
                    size={13}
                    className="text-rose-600"
                />
            </button>
        </div>
    );
}

export default function LiveTrackingMap({
    bookingId,
    role = "CUSTOMER",
    onArrivalEligibilityChange,
}) {
    const [loading, setLoading] =
        useState(true);

    const [status, setStatus] =
        useState("Đang khởi tạo Map Live");

    const [
        customerPosition,
        setCustomerPosition,
    ] = useState(null);

    const [
        moverPosition,
        setMoverPosition,
    ] = useState(null);

    const [
        displayedMoverPosition,
        setDisplayedMoverPosition,
    ] = useState(null);

    const [
        latestLocation,
        setLatestLocation,
    ] = useState(null);

    const [
        routePolyline,
        setRoutePolyline,
    ] = useState([]);

    const [routeInfo, setRouteInfo] =
        useState(null);

    const [demoGpsMode, setDemoGpsMode] =
        useState(false);

    /*
     * WAITING: chưa có phản hồi GPS thật mới.
     * REAL: dữ liệu mới nhất đến từ GPS thật.
     * DEMO: dữ liệu mới nhất đến từ Demo GPS.
     *
     * Chỉ REAL mới được phép bật nút xác nhận đến nơi.
     */
    const [gpsSource, setGpsSource] =
        useState("WAITING");

    const [viewMode, setViewMode] =
        useState("overview");

    const [focusToken, setFocusToken] =
        useState(0);

    const autoFocusDoneRef = useRef(false);
    const watchIdRef = useRef(null);
    const lastSendTimeRef = useRef(0);
    const lastSentPositionRef = useRef(null);
    const lastRouteCallRef = useRef(0);
    const customerPositionRef = useRef(null);
    const demoSmoothRouteRef = useRef([]);
    const demoRafIdRef = useRef(null);
    const demoStepRef = useRef(0);
    const demoSegmentStartTimeRef =
        useRef(0);

    const demoGpsModeRef = useRef(false);
    const demoLastSendRef = useRef(0);
    const moverMarkerRef = useRef(null);

    /*
     * Ghi nhận loại GPS vừa gửi gần nhất.
     * Dùng để không cho dữ liệu Demo mở nút xác nhận.
     */
    const lastSentGpsSourceRef =
        useRef("WAITING");

    const normalizedRole = String(
        role || ""
    )
        .trim()
        .toUpperCase();

    const isCustomer =
        normalizedRole === "CUSTOMER" ||
        normalizedRole === "USER";

    const isStaff =
        normalizedRole === "STAFF" ||
        normalizedRole === "SERVICE_STAFF";

    const isIndividualProvider =
        normalizedRole === "PROVIDER" ||
        normalizedRole === "INDIVIDUAL" ||
        normalizedRole ===
        "SERVICE_PROVIDER_INDIVIDUAL";

    const canSendGps =
        isStaff || isIndividualProvider;

    useEffect(() => {
        demoGpsModeRef.current =
            demoGpsMode;
    }, [demoGpsMode]);

    /*
     * LiveTrackingMap chỉ gửi kết quả lên component cha.
     *
     * Quy tắc:
     * - GPS thật mới được phép bật nút xác nhận đến nơi.
     * - Demo GPS chỉ dùng để mô phỏng di chuyển.
     * - Dữ liệu Redis cũ không được dùng để bật nút.
     */
    useEffect(() => {
        if (!latestLocation) {
            onArrivalEligibilityChange?.({
                allowed: false,
                distanceMeters: null,
                accuracy: null,
                updatedAt: null,
                reason: "Đang chờ vị trí GPS thật",
            });

            return;
        }

        const isRealGpsResult =
            gpsSource === "REAL" &&
            demoGpsMode === false;

        const backendAllowed =
            latestLocation.arrivalAllowed ===
            true;

        let reason =
            latestLocation.arrivalReason ??
            "Đang kiểm tra vị trí";

        if (demoGpsMode || gpsSource === "DEMO") {
            reason =
                "Demo GPS chỉ dùng để mô phỏng di chuyển. Hãy tắt Demo và chờ GPS thật để xác nhận đến nơi";
        } else if (gpsSource === "WAITING") {
            reason =
                "Đang xác minh vị trí GPS mới";
        }

        onArrivalEligibilityChange?.({
            allowed:
                isRealGpsResult &&
                backendAllowed,

            distanceMeters:
                latestLocation
                    .distanceToCustomerMeters ??
                null,

            accuracy:
                latestLocation.accuracy ?? null,

            updatedAt:
                latestLocation.updatedAt ?? null,

            reason,
        });
    }, [
        latestLocation,
        gpsSource,
        demoGpsMode,
        onArrivalEligibilityChange,
    ]);

    const switchViewMode = (mode) => {
        setViewMode(mode);
        setFocusToken(
            (previousValue) =>
                previousValue + 1
        );
    };

    const getStatusBadgeClass = (
        statusText
    ) => {
        if (
            statusText.includes("Đã kết nối") ||
            statusText.includes("realtime") ||
            statusText.includes("Demo")
        ) {
            return "bg-emerald-50 text-emerald-700 border border-emerald-200";
        }

        if (
            statusText.includes("kết thúc") ||
            statusText.includes("Lỗi") ||
            statusText.includes(
                "chưa đăng nhập"
            )
        ) {
            return "bg-rose-50 text-rose-700 border border-rose-200";
        }

        return "bg-amber-50 text-amber-700 border border-amber-200";
    };

    const updateRoute = async (
        fromPosition,
        toPosition,
        force = false
    ) => {
        try {
            if (!fromPosition || !toPosition) {
                return;
            }

            const now = Date.now();

            if (
                !force &&
                now - lastRouteCallRef.current <
                OSRM_CALL_INTERVAL_MS
            ) {
                console.log(
                    "OSRM SKIP - chưa đủ thời gian gọi lại"
                );

                return;
            }

            lastRouteCallRef.current = now;

            const result =
                await getRouteFromOSRM({
                    fromLatitude: fromPosition[0],
                    fromLongitude: fromPosition[1],
                    toLatitude: toPosition[0],
                    toLongitude: toPosition[1],
                });

            setRoutePolyline(
                result.polyline || []
            );

            setRouteInfo({
                distanceKm: (
                    result.distanceMeters / 1000
                ).toFixed(2),

                durationMinutes: Math.ceil(
                    result.durationSeconds / 60
                ),
            });
        } catch (error) {
            console.error("Lỗi OSRM:", error);
        }
    };

    const sendPositionToTracking = ({
        latitude,
        longitude,
        accuracy = null,
        speed = null,
        heading = null,
        source = "REAL",
        logLabel = "LIVE MAP GỬI GPS:",
    }) => {
        const newMoverPosition = [
            Number(latitude),
            Number(longitude),
        ];

        const payload = {
            bookingId,

            latitude:
                newMoverPosition[0],

            longitude:
                newMoverPosition[1],

            accuracy:
                accuracy === null ||
                    accuracy === undefined
                    ? null
                    : Number(accuracy),

            speed:
                speed === null ||
                    speed === undefined
                    ? null
                    : Number(speed),

            heading:
                heading === null ||
                    heading === undefined
                    ? null
                    : Number(heading),

            source,
        };

        lastSentGpsSourceRef.current =
            source;

        if (source === "REAL") {
            setStatus(
                "Đang gửi GPS thật"
            );
        }

        console.log(logLabel, {
            ...payload,
            source,
        });

        /*
         * Marker được cập nhật ngay bằng GPS local để chuyển động không bị chậm.
         *
         * Tuy nhiên frontend KHÔNG tự tính arrivalAllowed.
         * Khi gửi GPS thật mới, tạm khóa nút và chờ Map Service
         * trả kết quả chính thức qua WebSocket.
         */
        setMoverPosition(
            newMoverPosition
        );

        setDisplayedMoverPosition(
            newMoverPosition
        );

        lastSentPositionRef.current =
            newMoverPosition;

        lastSendTimeRef.current =
            Date.now();

        if (source === "REAL") {
            setGpsSource("WAITING");

            setLatestLocation((previous) =>
                previous
                    ? {
                        ...previous,
                        latitude:
                            newMoverPosition[0],
                        longitude:
                            newMoverPosition[1],
                        accuracy:
                            payload.accuracy,
                        speed:
                            payload.speed,
                        heading:
                            payload.heading,
                        arrivalAllowed: false,
                        arrivalReason:
                            "Đang xác minh vị trí GPS mới",
                    }
                    : {
                        bookingId,
                        latitude:
                            newMoverPosition[0],
                        longitude:
                            newMoverPosition[1],
                        accuracy:
                            payload.accuracy,
                        speed:
                            payload.speed,
                        heading:
                            payload.heading,
                        arrivalAllowed: false,
                        arrivalReason:
                            "Đang xác minh vị trí GPS mới",
                        source: "REAL",
                        updatedAt: null,
                    }
            );

            setStatus(
                "Đang xác minh vị trí GPS"
            );
        }

        if (!demoGpsModeRef.current) {
            updateRoute(
                newMoverPosition,
                customerPositionRef.current,
                false
            );
        }

        sendGpsLocation(payload);
    };

    const stopWatchGps = () => {
        if (watchIdRef.current === null) {
            return;
        }

        navigator.geolocation.clearWatch(
            watchIdRef.current
        );

        watchIdRef.current = null;

        console.log(
            "Đã dừng watch GPS"
        );
    };

    const stopDemoGpsMovement = () => {
        if (demoRafIdRef.current) {
            cancelAnimationFrame(
                demoRafIdRef.current
            );

            demoRafIdRef.current = null;
        }

        demoStepRef.current = 0;
        demoSmoothRouteRef.current = [];

        setDemoGpsMode(false);
        demoGpsModeRef.current = false;

        /*
         * Sau khi tắt Demo, không giữ quyền xác nhận
         * từ bản tin Demo trước đó.
         */
        setGpsSource("WAITING");
        lastSentGpsSourceRef.current =
            "WAITING";

        setLatestLocation((previous) =>
            previous
                ? {
                    ...previous,
                    arrivalAllowed: false,
                    arrivalReason:
                        "Đang xác minh vị trí GPS mới",
                }
                : previous
        );

        if (!loading) {
            setStatus(
                "Đã kết nối realtime"
            );
        }

        console.log("Đã tắt Demo GPS");

        if (
            canSendGps &&
            navigator.geolocation
        ) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const realLatitude = Number(
                        position.coords.latitude
                    );

                    const realLongitude = Number(
                        position.coords.longitude
                    );

                    sendPositionToTracking({
                        latitude: realLatitude,
                        longitude: realLongitude,
                        accuracy:
                            position.coords.accuracy,
                        speed:
                            position.coords.speed,
                        heading:
                            position.coords.heading,
                        source: "REAL",
                        logLabel:
                            "GPS THẬT SAU KHI TẮT DEMO:",
                    });
                },
                (error) => {
                    console.warn(
                        "Không lấy được GPS thật sau khi tắt Demo:",
                        error
                    );

                    setStatus(
                        error?.code === 1
                            ? "Chưa được cấp quyền vị trí"
                            : "Chưa lấy lại được GPS thật"
                    );
                },
                {
                    enableHighAccuracy: true,
                    maximumAge: 2000,
                    timeout: 10000,
                }
            );
        }
    };

    const startDemoGpsMovement = () => {
        if (!canSendGps) {
            return;
        }

        if (
            !routePolyline ||
            routePolyline.length === 0
        ) {
            setStatus(
                "Chưa có tuyến đường OSRM để chạy Demo GPS"
            );

            console.warn(
                "Không có routePolyline để demo"
            );

            return;
        }

        if (demoRafIdRef.current) {
            cancelAnimationFrame(
                demoRafIdRef.current
            );

            demoRafIdRef.current = null;
        }

        demoSmoothRouteRef.current =
            buildSmoothRoutePoints(
                routePolyline,
                DEMO_SMOOTH_STEP_METERS
            );

        if (
            demoSmoothRouteRef.current.length < 2
        ) {
            setStatus(
                "Không nội suy được tuyến đường để Demo GPS"
            );

            return;
        }

        const markerLatLng =
            moverMarkerRef.current?.getLatLng?.();

        const currentPosition =
            markerLatLng
                ? [
                    Number(markerLatLng.lat),
                    Number(markerLatLng.lng),
                ]
                : moverPosition;

        demoStepRef.current =
            findNearestRouteIndex(
                demoSmoothRouteRef.current,
                currentPosition
            );

        demoSegmentStartTimeRef.current =
            performance.now();

        demoLastSendRef.current = 0;

        setDemoGpsMode(true);
        demoGpsModeRef.current = true;

        setGpsSource("DEMO");
        lastSentGpsSourceRef.current =
            "DEMO";

        setStatus("Đã bật Demo GPS");

        const maybeSendToServer = (
            latitude,
            longitude
        ) => {
            const now = Date.now();

            if (
                now - demoLastSendRef.current <
                DEMO_SEND_INTERVAL_MS
            ) {
                return;
            }

            demoLastSendRef.current = now;

            const newMoverPosition = [
                latitude,
                longitude,
            ];

            lastSentPositionRef.current =
                newMoverPosition;

            lastSendTimeRef.current = now;

            lastSentGpsSourceRef.current =
                "DEMO";

            const payload = {
                bookingId,
                latitude,
                longitude,
                accuracy: 5,
                speed: 2,
                heading: 90,
                source: "DEMO",
            };

            console.log(
                "DEMO GPS THEO OSRM GỬI:",
                payload
            );

            sendGpsLocation(payload);
        };

        const stateSyncIntervalMs = 200;
        let lastStateSyncTime = 0;

        const tick = (currentTime) => {
            const smoothPoints =
                demoSmoothRouteRef.current;

            const currentIndex =
                demoStepRef.current;

            if (
                currentIndex >=
                smoothPoints.length - 1
            ) {
                stopDemoGpsMovement();

                setStatus(
                    "Demo GPS đã chạy hết tuyến"
                );

                return;
            }

            const fromPoint =
                smoothPoints[currentIndex];

            const toPoint =
                smoothPoints[currentIndex + 1];

            const elapsedMilliseconds =
                currentTime -
                demoSegmentStartTimeRef.current;

            let interpolationRatio =
                elapsedMilliseconds /
                DEMO_POINT_DURATION_MS;

            if (interpolationRatio >= 1) {
                interpolationRatio = 1;

                demoStepRef.current += 1;

                demoSegmentStartTimeRef.current =
                    currentTime;
            }

            const [
                latitude,
                longitude,
            ] = lerpLatLng(
                fromPoint,
                toPoint,
                interpolationRatio
            );

            const currentMoverPosition = [
                latitude,
                longitude,
            ];

            if (moverMarkerRef.current) {
                moverMarkerRef.current.setLatLng(
                    currentMoverPosition
                );
            }

            if (
                currentTime -
                lastStateSyncTime >=
                stateSyncIntervalMs
            ) {
                lastStateSyncTime =
                    currentTime;

                setMoverPosition(
                    currentMoverPosition
                );

                setDisplayedMoverPosition(
                    currentMoverPosition
                );
            }

            /*
             * Không tự gán arrivalAllowed ở frontend.
             * Chờ WebSocket trả kết quả do Map Service tính.
             */
            maybeSendToServer(
                latitude,
                longitude
            );

            demoRafIdRef.current =
                requestAnimationFrame(tick);
        };

        demoRafIdRef.current =
            requestAnimationFrame(tick);
    };

    const toggleDemoGpsMode = () => {
        if (demoGpsMode) {
            stopDemoGpsMovement();
            return;
        }

        startDemoGpsMovement();
    };

    const startWatchGps = () => {
        if (!navigator.geolocation) {
            setStatus(
                "Trình duyệt không hỗ trợ GPS"
            );

            return;
        }

        if (watchIdRef.current !== null) {
            console.log(
                "GPS đã được watch rồi"
            );

            return;
        }

        watchIdRef.current =
            navigator.geolocation.watchPosition(
                (position) => {
                    if (
                        demoGpsModeRef.current
                    ) {
                        console.log(
                            "Đang bật Demo GPS nên bỏ qua GPS thật"
                        );

                        return;
                    }

                    setStatus(
                        "Đã nhận GPS thật"
                    );

                    const now = Date.now();

                    const newMoverPosition = [
                        Number(
                            position.coords.latitude
                        ),
                        Number(
                            position.coords.longitude
                        ),
                    ];

                    console.log(
                        "GPS CALLBACK THẬT:",
                        {
                            latitude:
                                newMoverPosition[0],

                            longitude:
                                newMoverPosition[1],

                            accuracy:
                                position.coords.accuracy,

                            speed:
                                position.coords.speed,

                            heading:
                                position.coords.heading,
                        }
                    );

                    const elapsedSinceLastSend =
                        now -
                        lastSendTimeRef.current;

                    if (
                        elapsedSinceLastSend <
                        GPS_SEND_INTERVAL_MS
                    ) {
                        return;
                    }

                    const neverSentBefore =
                        !lastSentPositionRef.current;

                    const distanceFromLastSent =
                        neverSentBefore
                            ? Infinity
                            : calculateDistanceMeters(
                                lastSentPositionRef.current,
                                newMoverPosition
                            );

                    const movedEnough =
                        distanceFromLastSent >=
                        MIN_DISTANCE_TO_SEND_METERS;

                    const forceSendBecauseGpsNeedsRefresh =
                        elapsedSinceLastSend >=
                        GPS_FORCE_SEND_INTERVAL_MS;

                    console.log(
                        "GPS SEND DECISION:",
                        {
                            elapsedSinceLastSend,
                            distanceFromLastSent,
                            neverSentBefore,
                            movedEnough,
                            forceSendBecauseGpsNeedsRefresh,
                        }
                    );

                    if (
                        !neverSentBefore &&
                        !movedEnough &&
                        !forceSendBecauseGpsNeedsRefresh
                    ) {
                        return;
                    }

                    sendPositionToTracking({
                        latitude:
                            newMoverPosition[0],

                        longitude:
                            newMoverPosition[1],

                        accuracy:
                            position.coords.accuracy,

                        speed:
                            position.coords.speed,

                        heading:
                            position.coords.heading,

                        source: "REAL",

                        logLabel:
                            "LIVE MAP GỬI GPS THẬT:",
                    });
                },
                (error) => {
                    console.error(
                        "Lỗi GPS:",
                        error
                    );

                    if (
                        !demoGpsModeRef.current
                    ) {
                        setStatus(
                            `Không lấy được GPS: ${error.message}`
                        );
                    }
                },
                {
                    enableHighAccuracy: true,
                    maximumAge: 1000,
                    timeout: 10000,
                }
            );
    };

    useEffect(() => {
        let mounted = true;

        const initMapLive = async () => {
            try {
                const token =
                    localStorage.getItem("token");

                if (!token) {
                    setStatus(
                        "Bạn chưa đăng nhập"
                    );

                    setLoading(false);
                    return;
                }

                const initData =
                    await getTrackingInit(
                        bookingId
                    );

                if (!mounted) {
                    return;
                }

                console.log(
                    "MAP INIT:",
                    initData
                );

                let initialCustomerPosition =
                    null;

                if (
                    initData.customerLatitude !=
                    null &&
                    initData.customerLongitude !=
                    null
                ) {
                    initialCustomerPosition = [
                        Number(
                            initData.customerLatitude
                        ),
                        Number(
                            initData.customerLongitude
                        ),
                    ];

                    customerPositionRef.current =
                        initialCustomerPosition;

                    setCustomerPosition(
                        initialCustomerPosition
                    );
                }

                if (initData.latestLocation) {
                    try {
                        const parsed =
                            typeof initData.latestLocation ===
                                "string"
                                ? JSON.parse(
                                    initData.latestLocation
                                )
                                : initData.latestLocation;

                        console.log(
                            "LATEST LOCATION FROM REDIS:",
                            parsed
                        );

                        /*
                         * GPS Redis chỉ dùng để đặt marker ban đầu.
                         * Không dùng arrivalAllowed cũ để bật nút sau reload.
                         */
                        setGpsSource("WAITING");
                        lastSentGpsSourceRef.current =
                            "WAITING";

                        setLatestLocation({
                            ...parsed,
                            arrivalAllowed: false,
                            arrivalReason:
                                "Đang chờ cập nhật GPS mới",
                        });

                        if (
                            parsed.latitude != null &&
                            parsed.longitude != null
                        ) {
                            const initialMoverPosition =
                                [
                                    Number(
                                        parsed.latitude
                                    ),
                                    Number(
                                        parsed.longitude
                                    ),
                                ];

                            setMoverPosition(
                                initialMoverPosition
                            );

                            setDisplayedMoverPosition(
                                initialMoverPosition
                            );

                            /*
                             * Khách hàng chỉ nhận GPS nên có thể giữ
                             * điểm Redis làm điểm hiển thị.
                             *
                             * Người thực hiện không gán lastSentPositionRef
                             * để GPS thật đầu tiên được gửi ngay sau reload.
                             */
                            if (!canSendGps) {
                                lastSentPositionRef.current =
                                    initialMoverPosition;
                            }

                            updateRoute(
                                initialMoverPosition,
                                initialCustomerPosition,
                                true
                            );
                        }
                    } catch (error) {
                        console.error(
                            "Không parse được latestLocation:",
                            error
                        );
                    }
                }

                connectMapSocket({
                    token,
                    bookingId,

                    onConnected: () => {
                        console.log(
                            "LiveTrackingMap WebSocket connected"
                        );

                        setStatus(
                            "Đã kết nối realtime"
                        );

                        if (canSendGps) {
                            startWatchGps();
                        }
                    },

                    onLocation: (data) => {
                        console.log(
                            "LIVE MAP NHẬN GPS:",
                            data
                        );

                        if (data.stopped) {
                            setStatus(
                                "Tracking đã kết thúc"
                            );

                            setLatestLocation(null);
                            setGpsSource("WAITING");
                            lastSentGpsSourceRef.current =
                                "WAITING";

                            onArrivalEligibilityChange?.({
                                allowed: false,
                                distanceMeters: null,
                                accuracy: null,
                                updatedAt: null,
                                reason:
                                    "Tracking đã kết thúc",
                            });

                            return;
                        }

                        /*
                         * Kết quả WebSocket là nguồn chính xác:
                         * distance, accuracy, arrivalAllowed, arrivalReason.
                         *
                         * Tuy nhiên, chỉ phản hồi tương ứng với GPS thật
                         * mới được phép bật nút xác nhận.
                         */
                        const responseGpsSource =
                            String(
                                data.source || "WAITING"
                            )
                                .trim()
                                .toUpperCase();

                        setGpsSource(
                            responseGpsSource
                        );

                        if (
                            responseGpsSource ===
                            "REAL"
                        ) {
                            setStatus(
                                "Đã nhận GPS thật realtime"
                            );
                        } else if (
                            responseGpsSource ===
                            "DEMO"
                        ) {
                            setStatus(
                                "Đang chạy Demo GPS"
                            );
                        }

                        setLatestLocation(data);

                        if (
                            data.latitude != null &&
                            data.longitude != null
                        ) {
                            const newMoverPosition = [
                                Number(data.latitude),
                                Number(data.longitude),
                            ];

                            setMoverPosition(
                                newMoverPosition
                            );

                            setDisplayedMoverPosition(
                                newMoverPosition
                            );

                            updateRoute(
                                newMoverPosition,
                                customerPositionRef.current,
                                false
                            );
                        }
                    },

                    onError: (error) => {
                        console.error(
                            "LiveTrackingMap WS error:",
                            error
                        );

                        setStatus(
                            "Lỗi kết nối realtime"
                        );
                    },
                });

                setLoading(false);
            } catch (error) {
                console.error(error);

                setStatus(
                    "Không thể khởi tạo Map Live"
                );

                setLoading(false);
            }
        };

        initMapLive();

        return () => {
            mounted = false;

            stopWatchGps();
            stopDemoGpsMovement();
            disconnectMapSocket();
        };

        // bookingId/role đổi thì khởi tạo lại map.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [bookingId, role]);

    useEffect(() => {
        if (
            autoFocusDoneRef.current ||
            !customerPosition ||
            !moverPosition
        ) {
            return;
        }

        autoFocusDoneRef.current = true;

        switchViewMode("overview");

        const focusTimer = setTimeout(() => {
            switchViewMode("provider");
        }, 1800);

        return () => {
            clearTimeout(focusTimer);
        };
    }, [
        customerPosition,
        moverPosition,
    ]);

    if (loading) {
        return (
            <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-slate-50 p-6 text-sm text-slate-500 shadow-inner">
                <div className="mb-3 h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />

                <p className="font-medium">
                    Đang tải cấu hình bản đồ
                    Live...
                </p>
            </div>
        );
    }

    if (!customerPosition) {
        return (
            <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border border-rose-100 bg-rose-50/50 p-6 text-center shadow-sm">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100">
                    <MapPin
                        size={24}
                        className="text-rose-600"
                    />
                </div>

                <p className="text-sm font-semibold text-rose-700">
                    Thiếu thông tin vị trí
                </p>

                <p className="mt-1 max-w-xs text-xs text-rose-500">
                    Không có vị trí đích của
                    khách hàng để khởi tạo bản
                    đồ.
                </p>
            </div>
        );
    }

    const center =
        moverPosition ||
        customerPosition;

    const isArrivalAllowed =
        gpsSource === "REAL" &&
        demoGpsMode === false &&
        latestLocation?.arrivalAllowed ===
        true;

    return (
        <div className="flex h-full w-full flex-col bg-slate-50/30 font-sans">
            <div className="mb-2 shrink-0 rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-sm backdrop-blur-md">
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                        <span className="flex h-1.5 w-1.5 animate-pulse rounded-full bg-blue-600" />

                        <h2 className="text-sm font-semibold tracking-tight text-slate-800">
                            Bản đồ chỉ đường
                        </h2>
                    </div>

                    <div className="flex items-center gap-2">
                        {canSendGps && (
                            <button
                                type="button"
                                onClick={
                                    toggleDemoGpsMode
                                }
                                className={`rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm transition-all ${demoGpsMode
                                    ? "bg-rose-600 text-white hover:bg-rose-700"
                                    : "bg-blue-600 text-white hover:bg-blue-700"
                                    }`}
                            >
                                {demoGpsMode
                                    ? "Tắt Demo GPS"
                                    : "Bật Demo GPS"}
                            </button>
                        )}

                        <div
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold shadow-sm transition-all duration-300 ${getStatusBadgeClass(
                                status
                            )}`}
                        >
                            {status}
                        </div>
                    </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px] sm:grid-cols-4">
                    <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-rose-100">
                            <MapPin
                                size={13}
                                className="text-rose-600"
                            />
                        </div>

                        <div className="overflow-hidden">
                            <p className="text-[9px] font-medium uppercase leading-none tracking-wider text-slate-400">
                                Điểm đến
                            </p>

                            <p className="mt-0.5 truncate font-semibold text-slate-700">
                                Khách hàng
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center">
                            <span className="relative flex h-2.5 w-2.5">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-60" />
                                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-blue-600" />
                            </span>
                        </div>

                        <div className="overflow-hidden">
                            <p className="text-[9px] font-medium uppercase leading-none tracking-wider text-slate-400">
                                Đối tượng
                            </p>

                            <p className="mt-0.5 truncate font-semibold text-slate-700">
                                {isCustomer
                                    ? "Người thực hiện"
                                    : isStaff
                                        ? "Nhân viên"
                                        : "Nhà cung cấp"}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-indigo-50">
                            <Clock3
                                size={13}
                                className="text-indigo-600"
                            />
                        </div>

                        <div className="overflow-hidden">
                            <p className="text-[9px] font-medium uppercase leading-none tracking-wider text-slate-400">
                                Cập nhật cuối
                            </p>

                            <p className="mt-0.5 truncate font-medium text-slate-700">
                                {latestLocation?.updatedAt
                                    ? latestLocation.updatedAt
                                    : "Chờ..."}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-emerald-50">
                            <Route
                                size={13}
                                className="text-emerald-600"
                            />
                        </div>

                        <div className="overflow-hidden">
                            <p className="text-[9px] font-medium uppercase leading-none tracking-wider text-slate-400">
                                Lộ trình
                            </p>

                            <p className="mt-0.5 truncate font-semibold text-slate-700">
                                {routeInfo
                                    ? `${routeInfo.distanceKm} km (${routeInfo.durationMinutes} ph)`
                                    : "Đang tính..."}
                            </p>
                        </div>
                    </div>
                </div>

                {canSendGps &&
                    demoGpsMode && (
                        <p className="mt-2 rounded-lg border border-blue-100 bg-blue-50 px-3 py-1.5 text-[11px] font-medium text-blue-700">
                            Demo GPS đang bật:
                            marker di chuyển dọc tuyến
                            OSRM và gửi GPS mô phỏng
                            về Map Service khoảng mỗi
                            0,8 giây.
                        </p>
                    )}
            </div>

            <div className="relative z-10 min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
                <MapFocusControls
                    viewMode={viewMode}
                    hasMover={Boolean(
                        moverPosition
                    )}
                    hasCustomer={Boolean(
                        customerPosition
                    )}
                    onFocusOverview={() =>
                        switchViewMode("overview")
                    }
                    onFocusProvider={() =>
                        switchViewMode("provider")
                    }
                    onFocusCustomer={() =>
                        switchViewMode("customer")
                    }
                />

                {canSendGps &&
                    latestLocation
                        ?.distanceToCustomerMeters !=
                    null && (
                        <div className="pointer-events-none absolute bottom-4 left-4 z-[1000] min-w-[210px] rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-sm">

                            {isArrivalAllowed ? (
                                <div className="mt-1.5">
                                    <p className="text-sm font-bold text-emerald-600">
                                        Đủ điều kiện báo đã
                                        đến
                                    </p>

                                    <p className="mt-0.5 text-[11px] text-slate-500">
                                        Khoảng cách:{" "}
                                        {Math.round(
                                            Number(
                                                latestLocation
                                                    .distanceToCustomerMeters
                                            )
                                        )}{" "}
                                        m
                                    </p>

                                    {latestLocation
                                        ?.accuracy != null && (
                                            <p className="mt-0.5 text-[11px] text-slate-500">
                                                Sai số GPS:{" "}
                                                {Math.round(
                                                    Number(
                                                        latestLocation
                                                            .accuracy
                                                    )
                                                )}{" "}
                                                m
                                            </p>
                                        )}
                                </div>
                            ) : (
                                <div className="mt-1.5">
                                    <p className="text-sm font-bold text-slate-800">
                                        Chưa đủ điều kiện
                                    </p>

                                    <p className="mt-1 text-[11px] leading-4 text-slate-500">
                                        {demoGpsMode ||
                                            gpsSource === "DEMO"
                                            ? "Demo GPS chỉ dùng để mô phỏng di chuyển. Tắt Demo và chờ GPS thật để xác nhận đến nơi"
                                            : gpsSource ===
                                                "WAITING"
                                                ? "Đang xác minh vị trí GPS mới"
                                                : latestLocation
                                                    ?.arrivalReason ||
                                                "Đang kiểm tra vị trí GPS"}
                                    </p>

                                    <p className="mt-1 text-[10px] text-slate-400">
                                        Khoảng cách hiện tại:{" "}
                                        {Math.round(
                                            Number(
                                                latestLocation
                                                    .distanceToCustomerMeters
                                            )
                                        )}{" "}
                                        m
                                    </p>

                                    {latestLocation
                                        ?.accuracy != null && (
                                            <p className="mt-0.5 text-[10px] text-slate-400">
                                                Sai số GPS:{" "}
                                                {Math.round(
                                                    Number(
                                                        latestLocation
                                                            .accuracy
                                                    )
                                                )}{" "}
                                                m
                                            </p>
                                        )}
                                </div>
                            )}
                        </div>
                    )}

                <MapContainer
                    center={center}
                    zoom={15}
                    className="h-full w-full"
                >
                    <ResizeMapWhenReady />

                    <MapClickFocusSequence
                        hasMover={Boolean(
                            moverPosition
                        )}
                        hasCustomer={Boolean(
                            customerPosition
                        )}
                        onFocusOverview={() =>
                            switchViewMode(
                                "overview"
                            )
                        }
                        onFocusProvider={() =>
                            switchViewMode(
                                "provider"
                            )
                        }
                    />

                    <TileLayer
                        attribution="&copy; OpenStreetMap contributors"
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    <Marker
                        position={customerPosition}
                        icon={customerIcon}
                    >
                        <Popup>
                            <div className="p-0.5 text-xs">
                                <div className="flex items-center gap-1">
                                    <MapPin
                                        size={14}
                                        className="text-rose-600"
                                    />

                                    <span className="font-bold text-slate-800">
                                        Vị trí khách hàng
                                    </span>
                                </div>

                                <p className="mt-0.5 text-slate-500">
                                    Điểm đến nhận diện
                                    trên hệ thống.
                                </p>
                            </div>
                        </Popup>
                    </Marker>

                    {moverPosition && (
                        <Marker
                            position={moverPosition}
                            icon={moverIcon}
                            ref={moverMarkerRef}
                        >
                            <Popup>
                                <div className="p-0.5 text-xs">
                                    <div className="flex items-center gap-1">
                                        <Navigation
                                            size={14}
                                            className="text-blue-600"
                                        />

                                        <span className="font-bold text-blue-600">
                                            {isCustomer
                                                ? "Người thực hiện đang di chuyển"
                                                : isStaff
                                                    ? "Vị trí nhân viên"
                                                    : "Vị trí nhà cung cấp"}
                                        </span>
                                    </div>

                                    {latestLocation
                                        ?.speed != null && (
                                            <p className="mt-0.5 text-[11px] text-slate-500">
                                                Vận tốc:{" "}
                                                {(
                                                    Number(
                                                        latestLocation
                                                            .speed
                                                    ) * 3.6
                                                ).toFixed(1)}{" "}
                                                km/h
                                            </p>
                                        )}

                                    {demoGpsMode && (
                                        <p className="mt-1 text-[11px] font-semibold text-blue-600">
                                            Đang chạy Demo GPS
                                        </p>
                                    )}
                                </div>
                            </Popup>
                        </Marker>
                    )}

                    {routePolyline.length > 0 ? (
                        <Polyline
                            positions={
                                routePolyline
                            }
                            pathOptions={{
                                color: "#2563eb",
                                weight: 5,
                                opacity: 0.85,
                                lineCap: "round",
                                lineJoin: "round",
                            }}
                        />
                    ) : (
                        moverPosition && (
                            <Polyline
                                positions={[
                                    moverPosition,
                                    customerPosition,
                                ]}
                                pathOptions={{
                                    color: "#2563eb",
                                    weight: 5,
                                    opacity: 0.85,
                                    lineCap: "round",
                                    lineJoin: "round",
                                }}
                            />
                        )
                    )}

                    <MapViewController
                        customerPosition={
                            customerPosition
                        }
                        moverPosition={
                            moverPosition
                        }
                        displayedMoverPosition={
                            displayedMoverPosition
                        }
                        viewMode={viewMode}
                        focusToken={focusToken}
                    />
                </MapContainer>
            </div>
        </div>
    );
}
