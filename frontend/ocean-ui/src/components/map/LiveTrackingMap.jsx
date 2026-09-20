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
const MIN_DISTANCE_TO_SEND_METERS = 3;
const GPS_FORCE_SEND_INTERVAL_MS = 5000;

/*
 * Điểm GPS đầu tiên thường chưa ổn định. Chỉ nhận điểm đầu tiên
 * khi sai số không vượt quá ngưỡng này.
 */
const INITIAL_GPS_MAX_ACCURACY_METERS = 50;

/*
 * Sau khi đã có điểm GPS đầu tiên ổn định, vẫn bỏ các điểm có
 * sai số lớn hơn ngưỡng backend đang cho phép.
 */
const TRACKING_GPS_MAX_ACCURACY_METERS = 100;

/*
 * Không cập nhật marker khi thiết bị chỉ dao động vài mét tại chỗ.
 */
const MIN_MARKER_MOVE_METERS = 2.5;

const OSRM_CALL_INTERVAL_MS = 30000;
const OSRM_RECALCULATE_DISTANCE_METERS = 20;

/* Redis có TTL dài hơn, nhưng UI chỉ dùng vị trí chưa quá 10 phút. */
const REDIS_DISPLAY_MAX_AGE_MS = 10 * 60 * 1000;

const DEMO_POINT_DURATION_MS = 300;
const DEMO_SMOOTH_STEP_METERS = 8;
const DEMO_SEND_INTERVAL_MS = 800;

/*
 * Thời gian chờ trước khi hiện trạng thái "Đang xác minh vị trí GPS mới".
 * Nếu backend phản hồi nhanh hơn khoảng này, UI sẽ không bị nhấp nháy
 * về trạng thái WAITING mỗi khi gửi 1 điểm GPS mới.
 */
const WAITING_STATE_DELAY_MS = 1500;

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

function isRedisLocationFresh(updatedAt) {
    if (!updatedAt) return false;

    const updatedTime = Date.parse(updatedAt);
    if (!Number.isFinite(updatedTime)) return false;

    const ageMs = Date.now() - updatedTime;

    return ageMs >= 0 && ageMs <= REDIS_DISPLAY_MAX_AGE_MS;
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
    moverName = null,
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
        displayPositionSource,
        setDisplayPositionSource,
    ] = useState("WAITING");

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

    /*
     * Trạng thái khả dụng của GPS trên thiết bị người thực hiện.
     *
     * IDLE: chưa cần GPS (khách hàng chỉ xem bản đồ).
     * WAITING: đang chờ GPS.
     * AVAILABLE: đã nhận GPS hợp lệ.
     * DENIED: người dùng từ chối quyền vị trí.
     * UNAVAILABLE: thiết bị chưa xác định được vị trí.
     * TIMEOUT: GPS phản hồi quá lâu.
     * UNSUPPORTED: trình duyệt không hỗ trợ GPS.
     */
    const [gpsStatus, setGpsStatus] =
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
    const lastRouteOriginRef = useRef(null);
    const customerPositionRef = useRef(null);

    /*
     * Chỉ hiển thị marker người thực hiện sau khi đã nhận được
     * điểm GPS thật đầu tiên đủ chính xác.
     */
    const firstStableRealGpsReceivedRef = useRef(false);
    const firstDisplayedRealGpsRef = useRef(false);
    const demoSmoothRouteRef = useRef([]);
    const demoRafIdRef = useRef(null);
    const demoStepRef = useRef(0);
    const demoSegmentStartTimeRef =
        useRef(0);

    const demoGpsModeRef = useRef(false);
    const demoLastSendRef = useRef(0);
    const moverMarkerRef = useRef(null);

    /*
     * Đánh dấu lúc đang chuyển từ Demo về GPS thật.
     * Dùng để:
     * - Không cho bấm Demo liên tục.
     * - Bỏ qua các gói DEMO cũ còn trên WebSocket.
     */
    const returningToRealGpsRef =
        useRef(false);

    /*
     * Ghi nhận loại GPS vừa gửi gần nhất.
     * Dùng để không cho dữ liệu Demo mở nút xác nhận.
     */
    const lastSentGpsSourceRef =
        useRef("WAITING");

    /*
     * Timer trì hoãn việc chuyển gpsSource sang "WAITING".
     *
     * Mục đích: nếu backend phản hồi nhanh (dưới WAITING_STATE_DELAY_MS),
     * UI giữ nguyên trạng thái cũ, không nhấp nháy về
     * "Đang xác minh vị trí GPS mới" mỗi lần gửi 1 điểm GPS.
     */
    const waitingStateTimeoutRef =
        useRef(null);

    const clearWaitingStateTimeout = () => {
        if (waitingStateTimeoutRef.current) {
            clearTimeout(
                waitingStateTimeoutRef.current
            );

            waitingStateTimeoutRef.current = null;
        }
    };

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

    const isOrganizationProvider =
        normalizedRole === "ORGANIZATION" ||
        normalizedRole ===
        "SERVICE_PROVIDER_ORGANIZATION";

    const isIndividualProvider =
        normalizedRole === "PROVIDER" ||
        normalizedRole === "INDIVIDUAL" ||
        normalizedRole ===
        "SERVICE_PROVIDER_INDIVIDUAL";

    const canSendGps =
        isStaff || isIndividualProvider;

    const getGpsStatusMessage = (
        currentGpsStatus
    ) => {
        switch (currentGpsStatus) {
            case "DENIED":
                return "Bạn chưa cấp quyền truy cập vị trí";
            case "UNAVAILABLE":
                return "Thiết bị chưa xác định được vị trí";
            case "TIMEOUT":
                return "GPS phản hồi quá lâu";
            case "UNSUPPORTED":
                return "Trình duyệt không hỗ trợ định vị GPS";
            case "WAITING":
                return "Đang chờ vị trí GPS";
            default:
                return "";
        }
    };

    useEffect(() => {
        if (!canSendGps) {
            setGpsStatus("IDLE");
        }
    }, [canSendGps]);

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
                reason:
                    canSendGps &&
                        gpsStatus !== "AVAILABLE"
                        ? getGpsStatusMessage(gpsStatus) ||
                        "Đang chờ vị trí GPS thật"
                        : "Đang chờ vị trí GPS thật",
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
        } else if (
            canSendGps &&
            gpsStatus !== "AVAILABLE"
        ) {
            reason =
                getGpsStatusMessage(gpsStatus) ||
                "Đang chờ vị trí GPS thật";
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
        gpsStatus,
        canSendGps,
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

            const movedSinceLastRoute =
                lastRouteOriginRef.current
                    ? calculateDistanceMeters(
                        lastRouteOriginRef.current,
                        fromPosition
                    )
                    : Infinity;

            const routeIntervalElapsed =
                now - lastRouteCallRef.current >=
                OSRM_CALL_INTERVAL_MS;

            const movedEnoughToRecalculate =
                movedSinceLastRoute >=
                OSRM_RECALCULATE_DISTANCE_METERS;

            if (
                !force &&
                !routeIntervalElapsed &&
                !movedEnoughToRecalculate
            ) {
                return;
            }

            lastRouteCallRef.current = now;
            lastRouteOriginRef.current = [
                Number(fromPosition[0]),
                Number(fromPosition[1]),
            ];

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
         * Khi gửi GPS thật mới, chỉ chuyển sang trạng thái "WAITING"
         * (khóa nút) nếu backend chưa phản hồi kịp sau một khoảng
         * thời gian ngắn (WAITING_STATE_DELAY_MS). Nếu backend phản
         * hồi nhanh, onLocation sẽ hủy timer này trước khi nó kịp chạy,
         * giúp UI không nhấp nháy mỗi khi gửi 1 điểm GPS mới.
         */
        setMoverPosition(
            newMoverPosition
        );

        setDisplayedMoverPosition(
            newMoverPosition
        );

        setDisplayPositionSource(
            source === "DEMO" ? "DEMO" : "REAL"
        );

        lastSentPositionRef.current =
            newMoverPosition;

        lastSendTimeRef.current =
            Date.now();

        if (source === "REAL") {
            clearWaitingStateTimeout();

            waitingStateTimeoutRef.current =
                setTimeout(() => {
                    waitingStateTimeoutRef.current =
                        null;

                    setGpsSource("WAITING");

                    setLatestLocation(
                        (previous) =>
                            previous
                                ? {
                                    ...previous,
                                    arrivalAllowed: false,
                                    arrivalReason:
                                        "Đang xác minh vị trí GPS mới",
                                }
                                : previous
                    );

                    setStatus(
                        "Đang xác minh vị trí GPS"
                    );
                }, WAITING_STATE_DELAY_MS);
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
        if (
            returningToRealGpsRef.current
        ) {
            return;
        }

        if (demoRafIdRef.current) {
            cancelAnimationFrame(
                demoRafIdRef.current
            );

            demoRafIdRef.current = null;
        }

        /*
         * Dừng watch GPS cũ trước khi lấy lại vị trí thật.
         * Tránh callback watchPosition chen vào trong lúc chuyển trạng thái.
         */
        stopWatchGps();
        clearWaitingStateTimeout();

        returningToRealGpsRef.current =
            true;

        setGpsStatus("WAITING");
        setGpsSource("WAITING");

        lastSentGpsSourceRef.current =
            "WAITING";

        setStatus(
            "Đang lấy lại vị trí GPS thật"
        );

        setLatestLocation((previous) =>
            previous
                ? {
                    ...previous,
                    arrivalAllowed: false,
                    arrivalReason:
                        "Đang lấy lại vị trí GPS thật",
                }
                : previous
        );

        if (!navigator.geolocation) {
            setDemoGpsMode(false);
            demoGpsModeRef.current = false;

            setGpsStatus("UNSUPPORTED");
            setStatus(
                "Trình duyệt không hỗ trợ GPS"
            );

            returningToRealGpsRef.current =
                false;

            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const realPosition = [
                    Number(
                        position.coords.latitude
                    ),
                    Number(
                        position.coords.longitude
                    ),
                ];

                /*
                 * Không trượt đường thẳng từ điểm Demo về GPS thật.
                 * Marker nhảy ngay về vị trí thật để không chạy lệch khỏi
                 * tuyến OSRM hoặc xuyên qua khu vực không hợp lệ.
                 */
                if (moverMarkerRef.current) {
                    moverMarkerRef.current.setLatLng(
                        realPosition
                    );
                }

                setMoverPosition(
                    realPosition
                );

                setDisplayedMoverPosition(
                    realPosition
                );

                setDisplayPositionSource("REAL");

                lastSentPositionRef.current =
                    realPosition;

                lastSendTimeRef.current =
                    Date.now();

                demoStepRef.current = 0;
                demoSmoothRouteRef.current = [];

                setDemoGpsMode(false);
                demoGpsModeRef.current = false;

                setGpsStatus("AVAILABLE");

                /*
                 * Chờ phản hồi REAL authoritative từ Map Service
                 * trước khi cho phép xác nhận đến nơi.
                 */
                setGpsSource("WAITING");

                lastSentGpsSourceRef.current =
                    "REAL";

                setLatestLocation(
                    (previous) =>
                        previous
                            ? {
                                ...previous,

                                latitude:
                                    realPosition[0],

                                longitude:
                                    realPosition[1],

                                accuracy:
                                    position.coords
                                        .accuracy ?? null,

                                speed:
                                    position.coords
                                        .speed ?? null,

                                heading:
                                    position.coords
                                        .heading ?? null,

                                arrivalAllowed: false,

                                arrivalReason:
                                    "Đang xác minh vị trí GPS thật",
                            }
                            : previous
                );

                /*
                 * Zoom bản đồ về đúng vị trí người thực hiện.
                 */
                switchViewMode("provider");

                /*
                 * Vẽ lại tuyến OSRM từ GPS thật tới khách hàng.
                 * Phần hiển thị Polyline giữ nguyên như code cũ.
                 */
                updateRoute(
                    realPosition,
                    customerPositionRef.current,
                    true
                );

                /*
                 * Gửi GPS thật lên Map Service để phía khách hàng
                 * nhận được cùng tọa độ source=REAL.
                 */
                sendGpsLocation({
                    bookingId,

                    latitude:
                        realPosition[0],

                    longitude:
                        realPosition[1],

                    accuracy:
                        position.coords.accuracy ==
                            null
                            ? null
                            : Number(
                                position.coords.accuracy
                            ),

                    speed:
                        position.coords.speed == null
                            ? null
                            : Number(
                                position.coords.speed
                            ),

                    heading:
                        position.coords.heading ==
                            null
                            ? null
                            : Number(
                                position.coords.heading
                            ),

                    source: "REAL",
                });

                setStatus(
                    "Đã trở về vị trí GPS thật"
                );

                returningToRealGpsRef.current =
                    false;

                /*
                 * Tiếp tục watch GPS thật bình thường.
                 */
                startWatchGps();
            },
            (error) => {
                console.warn(
                    "Không lấy được GPS thật sau khi tắt Demo:",
                    error
                );

                const nextGpsStatus =
                    error?.code === 1
                        ? "DENIED"
                        : error?.code === 3
                            ? "TIMEOUT"
                            : "UNAVAILABLE";

                const message =
                    error?.code === 1
                        ? "Bạn chưa cấp quyền truy cập vị trí"
                        : error?.code === 3
                            ? "GPS phản hồi quá lâu"
                            : "Thiết bị chưa xác định được vị trí";

                setDemoGpsMode(false);
                demoGpsModeRef.current = false;

                setGpsStatus(nextGpsStatus);
                setGpsSource("WAITING");
                setStatus(message);

                returningToRealGpsRef.current =
                    false;

                setLatestLocation(
                    (previous) =>
                        previous
                            ? {
                                ...previous,
                                arrivalAllowed: false,
                                arrivalReason: message,
                            }
                            : previous
                );
            },
            {
                enableHighAccuracy: true,

                /*
                 * Lấy GPS mới, không dùng cache cũ trước Demo.
                 */
                maximumAge: 0,

                timeout: 10000,
            }
        );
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

        clearWaitingStateTimeout();

        setDemoGpsMode(true);
        demoGpsModeRef.current = true;

        setGpsStatus("AVAILABLE");
        setGpsSource("DEMO");
        setDisplayPositionSource("DEMO");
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
        if (
            returningToRealGpsRef.current
        ) {
            return;
        }

        if (demoGpsMode) {
            stopDemoGpsMovement();
            return;
        }

        startDemoGpsMovement();
    };

    const startWatchGps = () => {
        if (!navigator.geolocation) {
            setGpsStatus("UNSUPPORTED");
            setGpsSource("WAITING");
            setStatus("Trình duyệt không hỗ trợ GPS");

            onArrivalEligibilityChange?.({
                allowed: false,
                distanceMeters:
                    latestLocation?.distanceToCustomerMeters ?? null,
                accuracy: latestLocation?.accuracy ?? null,
                updatedAt: latestLocation?.updatedAt ?? null,
                reason: "Trình duyệt không hỗ trợ định vị GPS",
            });

            return;
        }

        if (watchIdRef.current !== null) {
            console.log("GPS đã được watch rồi");
            return;
        }

        setGpsStatus("WAITING");
        setGpsSource("WAITING");
        setStatus("Đang chờ vị trí GPS");

        watchIdRef.current =
            navigator.geolocation.watchPosition(
                (position) => {
                    if (demoGpsModeRef.current) {
                        console.log(
                            "Đang bật Demo GPS nên bỏ qua GPS thật"
                        );
                        return;
                    }

                    const accuracy =
                        position.coords.accuracy == null
                            ? null
                            : Number(position.coords.accuracy);

                    const isFirstDisplayedPoint =
                        !firstDisplayedRealGpsRef.current;

                    const isFirstStablePoint =
                        !firstStableRealGpsReceivedRef.current;

                    const acceptedAccuracyLimit =
                        isFirstStablePoint
                            ? INITIAL_GPS_MAX_ACCURACY_METERS
                            : TRACKING_GPS_MAX_ACCURACY_METERS;

                    const accuracyAccepted =
                        accuracy != null &&
                        Number.isFinite(accuracy) &&
                        accuracy >= 0 &&
                        accuracy <= acceptedAccuracyLimit;

                    /*
                     * Luôn hiển thị vị trí trình duyệt trả về, kể cả khi accuracy kém.
                     * Accuracy chỉ khóa quyền xác nhận đến nơi, không được làm mất marker.
                     */
                    if (accuracyAccepted) {
                        setGpsStatus("AVAILABLE");
                        setStatus("Đã nhận GPS thật");
                    } else {
                        setGpsStatus("WAITING");
                        setStatus(
                            `Đã có vị trí gần đúng, đang chờ GPS chính xác hơn (sai số: ${accuracy == null || !Number.isFinite(accuracy)
                                ? "không xác định"
                                : `${Math.round(accuracy)} m`
                            })`
                        );
                    }

                    const now = Date.now();
                    const newMoverPosition = [
                        Number(position.coords.latitude),
                        Number(position.coords.longitude),
                    ];

                    console.log("GPS CALLBACK THẬT:", {
                        latitude: newMoverPosition[0],
                        longitude: newMoverPosition[1],
                        accuracy,
                        speed: position.coords.speed,
                        heading: position.coords.heading,
                    });

                    const currentDisplayedPosition =
                        lastSentPositionRef.current ||
                        moverPosition;

                    const markerMovedMeters =
                        currentDisplayedPosition
                            ? calculateDistanceMeters(
                                currentDisplayedPosition,
                                newMoverPosition
                            )
                            : Infinity;

                    /*
                     * Điểm đầu tiên ổn định: hiển thị ngay.
                     * Các điểm sau: chỉ cập nhật marker khi thật sự di chuyển,
                     * tránh marker rung do GPS dao động tại chỗ.
                     */
                    if (
                        isFirstDisplayedPoint ||
                        markerMovedMeters >=
                        MIN_MARKER_MOVE_METERS
                    ) {
                        setMoverPosition(newMoverPosition);
                        setDisplayedMoverPosition(
                            newMoverPosition
                        );
                        setDisplayPositionSource("REAL");
                    }

                    if (isFirstDisplayedPoint) {
                        firstDisplayedRealGpsRef.current =
                            true;

                        /*
                         * Hiển thị và tập trung vào vị trí gần đúng ngay khi mở bản đồ,
                         * giống màn hình search. Quyền báo đến vẫn do backend kiểm tra.
                         */
                        switchViewMode("provider");

                        updateRoute(
                            newMoverPosition,
                            customerPositionRef.current,
                            true
                        );
                    }

                    if (
                        accuracyAccepted &&
                        isFirstStablePoint
                    ) {
                        firstStableRealGpsReceivedRef.current =
                            true;
                    }

                    const elapsedSinceLastSend =
                        now - lastSendTimeRef.current;

                    if (elapsedSinceLastSend < GPS_SEND_INTERVAL_MS) {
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
                        distanceFromLastSent >= MIN_DISTANCE_TO_SEND_METERS;

                    const forceSendBecauseGpsNeedsRefresh =
                        elapsedSinceLastSend >= GPS_FORCE_SEND_INTERVAL_MS;

                    if (
                        !neverSentBefore &&
                        !movedEnough &&
                        !forceSendBecauseGpsNeedsRefresh
                    ) {
                        return;
                    }

                    sendPositionToTracking({
                        latitude: newMoverPosition[0],
                        longitude: newMoverPosition[1],
                        accuracy,
                        speed: position.coords.speed,
                        heading: position.coords.heading,
                        source: "REAL",
                        logLabel: "LIVE MAP GỬI GPS THẬT:",
                    });
                },
                (error) => {
                    console.error("Lỗi GPS:", error);

                    if (demoGpsModeRef.current) {
                        return;
                    }

                    let nextGpsStatus = "UNAVAILABLE";
                    let message = "Không thể lấy vị trí hiện tại";

                    if (error.code === 1) {
                        nextGpsStatus = "DENIED";
                        message = "Bạn chưa cấp quyền truy cập vị trí";
                    } else if (error.code === 2) {
                        nextGpsStatus = "UNAVAILABLE";
                        message = "Thiết bị chưa xác định được vị trí";
                    } else if (error.code === 3) {
                        nextGpsStatus = "TIMEOUT";
                        message = "GPS phản hồi quá lâu";
                    }

                    clearWaitingStateTimeout();
                    setGpsStatus(nextGpsStatus);
                    setGpsSource("WAITING");
                    setStatus(message);

                    /*
                     * Không xóa customerPosition nên bản đồ vẫn hiển thị.
                     * Nếu đã có marker người thực hiện, giữ lại như vị trí gần nhất.
                     * Nhưng khóa quyền xác nhận đến nơi.
                     */
                    setLatestLocation((previous) =>
                        previous
                            ? {
                                ...previous,
                                arrivalAllowed: false,
                                arrivalReason: message,
                            }
                            : previous
                    );

                    onArrivalEligibilityChange?.({
                        allowed: false,
                        distanceMeters:
                            latestLocation?.distanceToCustomerMeters ?? null,
                        accuracy: latestLocation?.accuracy ?? null,
                        updatedAt: latestLocation?.updatedAt ?? null,
                        reason: message,
                    });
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
                        clearWaitingStateTimeout();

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
                            const initialMoverPosition = [
                                Number(parsed.latitude),
                                Number(parsed.longitude),
                            ];

                            const redisLocationFresh =
                                isRedisLocationFresh(parsed.updatedAt);

                            /*
                             * Luồng kết hợp:
                             * - Redis còn mới: hiển thị ngay với nhãn "Vị trí gần nhất".
                             * - arrivalAllowed từ Redis luôn bị khóa.
                             * - GPS REAL đầu tiên sẽ thay marker Redis.
                             * - Redis quá 10 phút thì bỏ qua.
                             */
                            if (redisLocationFresh) {
                                setMoverPosition(initialMoverPosition);
                                setDisplayedMoverPosition(initialMoverPosition);
                                setDisplayPositionSource("REDIS");
                                setStatus("Đang hiển thị vị trí gần nhất");

                                if (!canSendGps) {
                                    lastSentPositionRef.current = initialMoverPosition;
                                }

                                updateRoute(
                                    initialMoverPosition,
                                    initialCustomerPosition,
                                    true
                                );
                            } else {
                                setDisplayPositionSource("WAITING");

                                if (canSendGps) {
                                    setStatus("Đang chờ vị trí GPS hiện tại");
                                }
                            }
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

                        /*
                         * Backend đã phản hồi -> hủy timer chuyển sang WAITING
                         * (nếu còn đang chờ) để tránh nhấp nháy UI không cần thiết.
                         */
                        clearWaitingStateTimeout();

                        if (data.stopped) {
                            setStatus(
                                "Tracking đã kết thúc"
                            );

                            setLatestLocation(null);
                            setGpsSource("WAITING");
                            setDisplayPositionSource("WAITING");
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

                        /*
                         * Khi vừa tắt Demo có thể còn gói DEMO cũ trên WebSocket.
                         * Bỏ qua để marker không bị kéo ngược khỏi GPS thật.
                         */
                        if (
                            returningToRealGpsRef.current &&
                            responseGpsSource ===
                            "DEMO"
                        ) {
                            return;
                        }

                        setGpsSource(
                            responseGpsSource
                        );

                        if (
                            responseGpsSource === "REAL" ||
                            responseGpsSource === "DEMO"
                        ) {
                            setDisplayPositionSource(responseGpsSource);
                        }

                        if (
                            responseGpsSource ===
                            "REAL"
                        ) {
                            setGpsStatus("AVAILABLE");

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

        firstStableRealGpsReceivedRef.current =
            false;

        firstDisplayedRealGpsRef.current =
            false;

        setDisplayPositionSource("WAITING");

        lastRouteOriginRef.current = null;

        initMapLive();

        return () => {
            mounted = false;

            stopWatchGps();

            if (demoRafIdRef.current) {
                cancelAnimationFrame(
                    demoRafIdRef.current
                );

                demoRafIdRef.current = null;
            }

            returningToRealGpsRef.current =
                false;

            clearWaitingStateTimeout();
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
                                disabled={
                                    returningToRealGpsRef.current
                                }
                                className={`rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm transition-all disabled:cursor-not-allowed disabled:opacity-60 ${demoGpsMode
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
                                {isOrganizationProvider
                                    ? moverName || "Nhân viên"
                                    : isCustomer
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
                                    : moverPosition
                                        ? "Đang tính..."
                                        : "Chờ GPS"}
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

                <MapContainer
                    attributionControl={false}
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
                        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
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
                                            {displayPositionSource === "REDIS"
                                                ? "Vị trí gần nhất đã lưu"
                                                : isCustomer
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
                        customerPosition={customerPosition}
                        moverPosition={moverPosition}
                        displayedMoverPosition={displayedMoverPosition}
                        viewMode={viewMode}
                        focusToken={focusToken}
                    />
                </MapContainer>
            </div>
        </div>
    );
}
