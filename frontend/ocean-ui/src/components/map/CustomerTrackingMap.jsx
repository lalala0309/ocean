import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ScanSearch,
    Navigation,
    MapPin,
    MapPinned,
    CheckCircle2,
} from "lucide-react";

import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    Polyline,
    useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { getTrackingInit } from "../../api/MapTrackingApi";
import { getRouteFromOSRM } from "../../api/OsrmApi";

import {
    connectMapSocket,
    disconnectMapSocket,
} from "../../api/mapTrackingSocket";

// ============================================================
// CONSTANTS - GIỮ NGUYÊN
// ============================================================

const OSRM_CALL_INTERVAL_MS = 30000;

const OSRM_RECALCULATE_DISTANCE_METERS = 20;

const DEFAULT_ANIM_DURATION_MS = 800;
const MIN_ANIM_DURATION_MS = 250;
const MAX_ANIM_DURATION_MS = 1200;
const ANIM_ARRIVE_EARLY_MS = 80;

const STOP_SNAP_DISTANCE_METERS = 2;
const STATE_SYNC_INTERVAL_MS = 200;

// ============================================================
// BOOKING STATUS
// ============================================================

const STATUS_LABELS = {
    PENDING: "Chờ nhà cung cấp xác nhận",
    CONFIRMED: "Đã xác nhận",
    ASSIGNED: "Đã phân công",
    ON_THE_WAY: "Nhân viên đang di chuyển",
    ARRIVAL_CONFIRMING: "Chờ xác nhận đã đến",
    ARRIVED: "Nhân viên đã đến nơi",
    IN_PROGRESS: "Đang thực hiện dịch vụ",
    COMPLETION_CONFIRMING: "Chờ nghiệm thu",
    COMPLETED: "Dịch vụ đã hoàn thành",
    CANCELLED: "Đơn đã bị hủy",
    REJECTED: "Đơn đã bị từ chối",
    BOOM: "Không tiếp nhận dịch vụ",
};

// ============================================================
// HELPERS
// ============================================================

function lerpLatLng(from, to, t) {
    return [
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t,
    ];
}

function clamp(value, min, max) {
    return Math.min(
        max,
        Math.max(min, value)
    );
}

function calculateDistanceMeters(from, to) {
    if (!from || !to) {
        return Infinity;
    }

    const R = 6371000;

    const toRad = (value) =>
        (value * Math.PI) / 180;

    const lat1 = toRad(from[0]);
    const lat2 = toRad(to[0]);

    const dLat = toRad(to[0] - from[0]);
    const dLng = toRad(to[1] - from[1]);

    const a =
        Math.sin(dLat / 2) *
            Math.sin(dLat / 2) +
        Math.cos(lat1) *
            Math.cos(lat2) *
            Math.sin(dLng / 2) *
            Math.sin(dLng / 2);

    return (
        R *
        2 *
        Math.atan2(
            Math.sqrt(a),
            Math.sqrt(1 - a)
        )
    );
}

function normalizePosition(latitude, longitude) {
    if (
        latitude == null ||
        longitude == null
    ) {
        return null;
    }

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180 ||
        (lat === 0 && lng === 0)
    ) {
        return null;
    }

    return [lat, lng];
}

function extractCustomerPosition(data) {
    return normalizePosition(
        data?.customerLatitude ??
            data?.customerLat ??
            data?.booking?.customerLatitude ??
            data?.booking?.customerLat,

        data?.customerLongitude ??
            data?.customerLng ??
            data?.booking?.customerLongitude ??
            data?.booking?.customerLng
    );
}

function extractBookingPosition(booking) {
    return normalizePosition(
        booking?.customerLatitude,
        booking?.customerLongitude
    );
}

function parseLocationTimestamp(data) {
    if (!data) {
        return 0;
    }

    if (data.updatedAt) {
        const parsed = Date.parse(
            data.updatedAt
        );

        if (Number.isFinite(parsed)) {
            return parsed;
        }
    }

    const raw =
        data.timestamp ??
        data.sentAt;

    if (raw == null) {
        return 0;
    }

    const timestamp = Number(raw);

    if (!Number.isFinite(timestamp)) {
        return 0;
    }

    return timestamp < 100000000000
        ? timestamp * 1000
        : timestamp;
}

// ============================================================
// MAP ICONS - GIỮ NGUYÊN
// ============================================================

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
        <div style="
            position:relative;
            width:26px;
            height:26px;
        ">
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
    !document.getElementById(
        "ocean-map-pulse-style"
    )
) {
    const style =
        document.createElement("style");

    style.id = "ocean-map-pulse-style";

    style.innerHTML = `
        @keyframes oceanPulse {
            0% {
                transform:scale(.6);
                opacity:0.9;
            }

            80% {
                transform:scale(2.4);
                opacity:0;
            }

            100% {
                transform:scale(2.4);
                opacity:0;
            }
        }
    `;

    document.head.appendChild(style);
}

// ============================================================
// MAP RESIZE - GIỮ NGUYÊN
// ============================================================

function ResizeMapWhenReady() {
    const map = useMap();

    useEffect(() => {
        const timer1 = setTimeout(
            () => map.invalidateSize(),
            150
        );

        const timer2 = setTimeout(
            () => map.invalidateSize(),
            500
        );

        return () => {
            clearTimeout(timer1);
            clearTimeout(timer2);
        };
    }, [map]);

    return null;
}

// ============================================================
// MAP VIEW CONTROLLER - GIỮ NGUYÊN
// ============================================================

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
        if (
            !customerPosition &&
            !moverPosition
        ) {
            return;
        }

        if (viewMode === "overview") {
            if (
                customerPosition &&
                moverPosition
            ) {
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
                    moverPosition ||
                        customerPosition,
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
            map.flyTo(
                customerPosition,
                16,
                {
                    duration: 0.8,
                    easeLinearity: 0.25,
                }
            );

            return;
        }

        if (
            viewMode === "provider" &&
            moverPosition
        ) {
            map.flyTo(
                moverPosition,
                16,
                {
                    duration: 0.8,
                    easeLinearity: 0.25,
                }
            );
        }
    }, [
        viewMode,
        focusToken,
        map,
    ]);

    useEffect(() => {
        if (
            viewMode !== "provider" ||
            !displayedMoverPosition
        ) {
            return;
        }

        if (isPanningRef.current) {
            return;
        }

        const bounds =
            map.getBounds();

        const safeBounds =
            bounds.pad(-0.2);

        if (
            !safeBounds.contains(
                displayedMoverPosition
            )
        ) {
            isPanningRef.current = true;

            map.panTo(
                displayedMoverPosition,
                {
                    animate: false,
                }
            );

            isPanningRef.current = false;
        }
    }, [
        displayedMoverPosition,
        viewMode,
        map,
    ]);

    return null;
}

// ============================================================
// MAP FOCUS CONTROLS - GIỮ NGUYÊN
// ============================================================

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
                disabled={
                    !hasMover ||
                    !hasCustomer
                }
                className={`flex h-[34px] w-[34px] items-center justify-center border-b border-slate-200 text-[16px] transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    viewMode === "overview"
                        ? "bg-[#2F416D] text-white"
                        : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
            >
                <ScanSearch size={18} />
            </button>

            <button
                type="button"
                title="Theo dõi nhân viên"
                onClick={onFocusProvider}
                disabled={!hasMover}
                className={`flex h-[34px] w-[34px] items-center justify-center border-b border-slate-200 text-[16px] transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    viewMode === "provider"
                        ? "bg-[#2F416D] text-white"
                        : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
            >
                <Navigation size={18} />
            </button>

            <button
                type="button"
                title="Vị trí của bạn"
                onClick={onFocusCustomer}
                disabled={!hasCustomer}
                className={`flex h-[34px] w-[34px] items-center justify-center text-[16px] transition disabled:cursor-not-allowed disabled:opacity-40 ${
                    viewMode === "customer"
                        ? "bg-[#2F416D] text-white"
                        : "bg-white text-slate-700 hover:bg-slate-100"
                }`}
            >
                <MapPin
                    size={13}
                    className={
                        viewMode === "customer"
                            ? "text-white"
                            : "text-rose-600"
                    }
                />
            </button>
        </div>
    );
}

// ============================================================
// MỚI: BẢN ĐỒ ĐỊA ĐIỂM THỰC HIỆN
//
// Dùng khi Booking KHÔNG ở ON_THE_WAY.
//
// Không gọi getTrackingInit.
// Không mở WebSocket.
// Không vẽ OSRM.
// Không hiển thị marker nhân viên.
// ============================================================

function BookingLocationMap({
    booking,
    bookingStatus,
}) {
    const position = useMemo(
        () =>
            extractBookingPosition(
                booking
            ),
        [
            booking?.customerLatitude,
            booking?.customerLongitude,
        ]
    );

    const isCompleted =
        bookingStatus === "COMPLETED";

    const statusLabel =
        STATUS_LABELS[bookingStatus] ||
        bookingStatus ||
        "Đang xử lý";

    return (
        <div className="flex h-full w-full flex-col bg-slate-50/30 font-sans">

            {/* THÔNG TIN ĐỊA ĐIỂM - GỌN 1 HÀNG */}

            <div className="mb-2 flex shrink-0 items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3 py-2 shadow-sm">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50">
                    <MapPin
                        size={17}
                        className="text-rose-500"
                    />
                </div>

                <div className="min-w-0 flex-1">
                    <p className="text-[9px] font-semibold uppercase leading-3 tracking-wider text-slate-400">
                        Địa chỉ thực hiện
                    </p>

                    <p
                        className="truncate text-[11px] font-semibold leading-4 text-[#2F416D]"
                        title={booking?.serviceAddress || ""}
                    >
                        {booking?.serviceAddress ||
                            "Chưa có địa chỉ thực hiện dịch vụ"}
                    </p>
                </div>

                <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[9px] font-semibold ${
                        isCompleted
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border border-blue-200 bg-blue-50 text-blue-700"
                    }`}
                >
                    {isCompleted
                        ? "Đã hoàn thành"
                        : statusLabel}
                </span>
            </div>

            {/* BẢN ĐỒ */}

            <div className="relative z-10 min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
                {position ? (
                    <MapContainer
                        key={`${position[0]}-${position[1]}`}
                        center={position}
                        zoom={16}
                        attributionControl={false}
                        className="h-full w-full"
                    >
                        <ResizeMapWhenReady />

                        <TileLayer
                            attribution="&copy; OpenStreetMap contributors"
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />

                        <Marker
                            position={position}
                            icon={customerIcon}
                        >
                            <Popup>
                                <div className="p-1 text-xs">
                                    <p className="font-bold text-[#2F416D]">
                                        Địa điểm thực hiện dịch vụ
                                    </p>

                                    <p className="mt-1 text-slate-500">
                                        {booking?.serviceAddress ||
                                            "Vị trí khách đã đặt"}
                                    </p>
                                </div>
                            </Popup>
                        </Marker>
                    </MapContainer>
                ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-3 bg-slate-50 p-5 text-center">
                        <MapPinned
                            size={35}
                            className="text-slate-300"
                        />

                        <p className="text-sm font-semibold text-[#2F416D]">
                            Chưa có tọa độ địa điểm
                        </p>

                        <p className="max-w-sm text-xs leading-5 text-slate-500">
                            Đơn hàng chưa có tọa độ hợp lệ
                            để hiển thị trên bản đồ.
                        </p>
                    </div>
                )}
            </div>

            {/* TRẠNG THÁI HOÀN THÀNH */}

            {isCompleted && (
                <div className="mt-2 flex shrink-0 items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2">
                    <CheckCircle2
                        size={16}
                        className="shrink-0 text-emerald-600"
                    />

                    <p className="text-[10px] font-medium text-emerald-700">
                        Dịch vụ đã hoàn thành tại địa điểm này.
                    </p>
                </div>
            )}
        </div>
    );
}

// ============================================================
// LIVE TRACKING CONTENT
//
// Giữ chức năng realtime hiện có:
// - Redis init
// - WebSocket
// - DEMO / REAL
// - OSRM
// - Marker animation
// - Map focus
//
// Component này CHỈ được mount khi ON_THE_WAY.
// ============================================================

function CustomerLiveTrackingContent({
    bookingId,
    booking,
}) {
    const [loading, setLoading] =
        useState(true);

    const [status, setStatus] =
        useState(
            "Đang khởi tạo bản đồ theo dõi"
        );

    const [
        customerPosition,
        setCustomerPosition,
    ] = useState(
        () => extractBookingPosition(booking)
    );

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

    const [
        routeInfo,
        setRouteInfo,
    ] = useState(null);

    const lastRouteCallRef =
        useRef(0);

    const lastRouteOriginRef =
        useRef(null);

    const latestRouteRequestIdRef =
        useRef(0);

    const customerPositionRef =
        useRef(
            extractBookingPosition(booking)
        );

    const activeGpsSourceRef =
        useRef("WAITING");

    const lastAcceptedLocationTimeRef =
        useRef(0);

    const [viewMode, setViewMode] =
        useState("overview");

    const [focusToken, setFocusToken] =
        useState(0);

    const autoFocusDoneRef =
        useRef(false);

    const moverMarkerRef =
        useRef(null);

    const moverAnimRafRef =
        useRef(null);

    const displayedMoverPositionRef =
        useRef(null);

    const lastTargetMoverPositionRef =
        useRef(null);

    const lastLocationReceiveTimeRef =
        useRef(null);

    const mountedRef =
        useRef(true);

    const resolvedBookingId =
        bookingId ??
        booking?.bookingId ??
        booking?.id ??
        booking?.orderId;

    // ========================================================
    // SWITCH VIEW MODE
    // ========================================================

    const switchViewMode = (mode) => {
        setViewMode(mode);

        setFocusToken(
            (previous) => previous + 1
        );
    };

    // ========================================================
    // STATUS BADGE
    // ========================================================

    const getStatusBadgeClass = (statusText) => {
        if (
            statusText.includes("Đã kết nối") ||
            statusText.includes("realtime")
        ) {
            return "border border-emerald-200 bg-emerald-50 text-emerald-700";
        }

        if (
            statusText.includes("kết thúc") ||
            statusText.includes("Lỗi") ||
            statusText.includes("chưa đăng nhập") ||
            statusText.includes("Không thể") ||
            statusText.includes("Không có") ||
            statusText.includes("Thiếu")
        ) {
            return "border border-rose-200 bg-rose-50 text-rose-700";
        }

        return "border border-amber-200 bg-amber-50 text-amber-700";
    };

    // ========================================================
    // UPDATE OSRM - GIỮ CÁCH VẼ CŨ
    // ========================================================

    const updateRoute = async (
        fromPosition,
        toPosition,
        force = false
    ) => {
        if (
            !fromPosition ||
            !toPosition
        ) {
            return;
        }

        const normalizedFromPosition = [
            Number(fromPosition[0]),
            Number(fromPosition[1]),
        ];

        const normalizedToPosition = [
            Number(toPosition[0]),
            Number(toPosition[1]),
        ];

        if (
            !Number.isFinite(
                normalizedFromPosition[0]
            ) ||
            !Number.isFinite(
                normalizedFromPosition[1]
            ) ||
            !Number.isFinite(
                normalizedToPosition[0]
            ) ||
            !Number.isFinite(
                normalizedToPosition[1]
            )
        ) {
            return;
        }

        const now = Date.now();

        const movedSinceLastRoute =
            lastRouteOriginRef.current
                ? calculateDistanceMeters(
                    lastRouteOriginRef.current,
                    normalizedFromPosition
                )
                : Infinity;

        const routeIntervalElapsed =
            now -
                lastRouteCallRef.current >=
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

        lastRouteCallRef.current =
            now;

        lastRouteOriginRef.current =
            normalizedFromPosition;

        const requestId =
            latestRouteRequestIdRef.current + 1;

        latestRouteRequestIdRef.current =
            requestId;

        try {
            const result =
                await getRouteFromOSRM({
                    fromLatitude:
                        normalizedFromPosition[0],

                    fromLongitude:
                        normalizedFromPosition[1],

                    toLatitude:
                        normalizedToPosition[0],

                    toLongitude:
                        normalizedToPosition[1],
                });

            if (
                requestId !==
                latestRouteRequestIdRef.current
            ) {
                console.log(
                    "Bỏ qua phản hồi OSRM cũ:",
                    requestId
                );

                return;
            }

            if (!mountedRef.current) {
                return;
            }

            setRoutePolyline(
                result.polyline || []
            );

            setRouteInfo({
                distanceKm: (
                    Number(
                        result.distanceMeters
                    ) / 1000
                ).toFixed(2),

                durationMinutes:
                    Math.ceil(
                        Number(
                            result.durationSeconds
                        ) / 60
                    ),
            });
        } catch (error) {
            if (
                requestId ===
                latestRouteRequestIdRef.current
            ) {
                console.error(
                    "Lỗi OSRM:",
                    error
                );
            }
        }
    };

    // ========================================================
    // FORCE MARKER POSITION
    // ========================================================

    const forceMoverToPosition = (
        position
    ) => {
        if (!position) {
            return;
        }

        if (moverAnimRafRef.current) {
            cancelAnimationFrame(
                moverAnimRafRef.current
            );

            moverAnimRafRef.current = null;
        }

        if (moverMarkerRef.current) {
            moverMarkerRef.current.setLatLng(
                position
            );
        }

        displayedMoverPositionRef.current =
            position;

        lastTargetMoverPositionRef.current =
            position;

        setDisplayedMoverPosition(
            position
        );

        setMoverPosition(
            position
        );
    };

    // ========================================================
    // ADAPTIVE ANIMATION
    // ========================================================

    const calculateAdaptiveDuration = () => {
        const now =
            performance.now();

        if (
            !lastLocationReceiveTimeRef.current
        ) {
            lastLocationReceiveTimeRef.current =
                now;

            return DEFAULT_ANIM_DURATION_MS;
        }

        const realInterval =
            now -
            lastLocationReceiveTimeRef.current;

        lastLocationReceiveTimeRef.current =
            now;

        return clamp(
            realInterval -
                ANIM_ARRIVE_EARLY_MS,

            MIN_ANIM_DURATION_MS,
            MAX_ANIM_DURATION_MS
        );
    };

    // ========================================================
    // ANIMATE MOVER - GIỮ NGUYÊN
    // ========================================================

    const animateMoverTo = (
        targetPosition,
        options = {}
    ) => {
        if (!targetPosition) {
            return;
        }

        const {
            forceFinish = false,
            durationMs = calculateAdaptiveDuration(),
        } = options;

        lastTargetMoverPositionRef.current =
            targetPosition;

        if (
            moverAnimRafRef.current
        ) {
            cancelAnimationFrame(
                moverAnimRafRef.current
            );

            moverAnimRafRef.current = null;
        }

        const fromPosition =
            displayedMoverPositionRef.current ||
            moverPosition ||
            targetPosition;

        const distanceMeters =
            calculateDistanceMeters(
                fromPosition,
                targetPosition
            );

        if (
            !moverMarkerRef.current ||
            distanceMeters <=
                STOP_SNAP_DISTANCE_METERS
        ) {
            forceMoverToPosition(
                targetPosition
            );

            if (forceFinish) {
                setStatus(
                    "Tracking đã kết thúc"
                );
            }

            return;
        }

        const duration =
            forceFinish
                ? clamp(
                    distanceMeters * 80,
                    350,
                    1600
                )
                : durationMs;

        const startTime =
            performance.now();

        let lastStateSyncTime = 0;

        const tick = (now) => {
            let t =
                (now - startTime) /
                duration;

            if (t >= 1) {
                t = 1;
            }

            const currentPosition =
                lerpLatLng(
                    fromPosition,
                    targetPosition,
                    t
                );

            if (
                moverMarkerRef.current
            ) {
                moverMarkerRef.current.setLatLng(
                    currentPosition
                );
            }

            displayedMoverPositionRef.current =
                currentPosition;

            if (
                now -
                    lastStateSyncTime >=
                    STATE_SYNC_INTERVAL_MS ||
                t === 1
            ) {
                lastStateSyncTime =
                    now;

                if (mountedRef.current) {
                    setDisplayedMoverPosition(
                        currentPosition
                    );
                }
            }

            if (t < 1) {
                moverAnimRafRef.current =
                    requestAnimationFrame(
                        tick
                    );
            } else {
                moverAnimRafRef.current =
                    null;

                displayedMoverPositionRef.current =
                    targetPosition;

                if (mountedRef.current) {
                    setMoverPosition(
                        targetPosition
                    );

                    setDisplayedMoverPosition(
                        targetPosition
                    );

                    if (forceFinish) {
                        setStatus(
                            "Tracking đã kết thúc"
                        );
                    }
                }
            }
        };

        moverAnimRafRef.current =
            requestAnimationFrame(
                tick
            );
    };

    // ========================================================
    // INIT CUSTOMER TRACKING + WEBSOCKET
    //
    // Chỉ chạy khi ON_THE_WAY vì component live
    // không được render ở trạng thái khác.
    // ========================================================

    useEffect(() => {
        let mounted = true;

        mountedRef.current = true;

        lastRouteCallRef.current = 0;
        lastRouteOriginRef.current = null;

        latestRouteRequestIdRef.current += 1;

        activeGpsSourceRef.current =
            "WAITING";

        lastAcceptedLocationTimeRef.current = 0;

        const initCustomerTracking =
            async () => {
                try {
                    setLoading(true);

                    if (!resolvedBookingId) {
                        setStatus(
                            "Thiếu bookingId"
                        );

                        return;
                    }

                    const token =
                        localStorage.getItem(
                            "token"
                        );

                    if (!token) {
                        setStatus(
                            "Bạn chưa đăng nhập"
                        );

                        return;
                    }

                    const initData =
                        await getTrackingInit(
                            resolvedBookingId
                        );

                    if (!mounted) {
                        return;
                    }

                    console.log(
                        "CUSTOMER MAP INIT:",
                        initData
                    );

                    const initialCustomerPosition =
                        extractCustomerPosition(
                            initData
                        ) ||
                        customerPositionRef.current;

                    if (
                        initialCustomerPosition
                    ) {
                        customerPositionRef.current =
                            initialCustomerPosition;

                        setCustomerPosition(
                            initialCustomerPosition
                        );
                    } else {
                        setStatus(
                            "Đang chờ vị trí khách hàng đã lưu trong đơn"
                        );
                    }

                    // ====================================
                    // LATEST LOCATION
                    // ====================================

                    if (
                        initData?.latestLocation
                    ) {
                        try {
                            const parsed =
                                typeof initData.latestLocation ===
                                "string"
                                    ? JSON.parse(
                                        initData.latestLocation
                                    )
                                    : initData.latestLocation;

                            const initialGpsSource =
                                String(
                                    parsed?.source ||
                                    "WAITING"
                                )
                                    .trim()
                                    .toUpperCase();

                            activeGpsSourceRef.current =
                                initialGpsSource;

                            const initialLocationTime =
                                parseLocationTimestamp(
                                    parsed
                                );

                            if (
                                initialLocationTime > 0
                            ) {
                                lastAcceptedLocationTimeRef.current =
                                    initialLocationTime;
                            }

                            setLatestLocation(
                                parsed
                            );

                            const initialMoverPosition =
                                normalizePosition(
                                    parsed?.latitude,
                                    parsed?.longitude
                                );

                            if (
                                initialMoverPosition
                            ) {
                                forceMoverToPosition(
                                    initialMoverPosition
                                );

                                if (
                                    initialCustomerPosition
                                ) {
                                    updateRoute(
                                        initialMoverPosition,
                                        initialCustomerPosition,
                                        true
                                    );
                                }
                            }
                        } catch (error) {
                            console.error(
                                "Không parse được latestLocation:",
                                error
                            );
                        }
                    }

                    if (!mounted) {
                        return;
                    }

                    // ====================================
                    // WEBSOCKET - GIỮ NGUYÊN
                    // ====================================

                    connectMapSocket({
                        token,

                        bookingId:
                            resolvedBookingId,

                        onConnected: () => {
                            if (!mounted) {
                                return;
                            }

                            console.log(
                                "CustomerTrackingMap WebSocket connected"
                            );

                            setStatus(
                                "Đã kết nối realtime"
                            );
                        },

                        onLocation: (data) => {
                            if (!mounted) {
                                return;
                            }

                            console.log(
                                "CUSTOMER MAP NHẬN GPS NHÂN VIÊN:",
                                data
                            );

                            // TrackingPublishService cũ
                            // có thể gửi chuỗi STOPPED.
                            if (
                                data ===
                                "TRACKING_STOPPED"
                            ) {
                                setStatus(
                                    "Tracking đã kết thúc"
                                );

                                return;
                            }

                            if (
                                !data ||
                                typeof data !==
                                    "object"
                            ) {
                                return;
                            }

                            const responseGpsSource =
                                String(
                                    data.source ||
                                    "WAITING"
                                )
                                    .trim()
                                    .toUpperCase();

                            const previousGpsSource =
                                activeGpsSourceRef.current;

                            // ============================
                            // KIỂM TRA THỨ TỰ GPS
                            // ============================

                            const comparableLocationTime =
                                parseLocationTimestamp(
                                    data
                                );

                            if (
                                comparableLocationTime >
                                    0 &&
                                comparableLocationTime <=
                                    lastAcceptedLocationTimeRef.current
                            ) {
                                console.log(
                                    "Bỏ qua gói GPS cũ hoặc trùng:",
                                    data
                                );

                                return;
                            }

                            if (
                                responseGpsSource ===
                                    "DEMO" &&
                                previousGpsSource ===
                                    "REAL" &&
                                comparableLocationTime ===
                                    0
                            ) {
                                console.log(
                                    "Bỏ qua gói DEMO không có timestamp sau REAL"
                                );

                                return;
                            }

                            if (
                                comparableLocationTime >
                                0
                            ) {
                                lastAcceptedLocationTimeRef.current =
                                    comparableLocationTime;
                            }

                            const switchedFromDemoToReal =
                                previousGpsSource ===
                                    "DEMO" &&
                                responseGpsSource ===
                                    "REAL";

                            activeGpsSourceRef.current =
                                responseGpsSource;

                            // ============================
                            // POSITION
                            // ============================

                            const receivedPosition =
                                normalizePosition(
                                    data.latitude,
                                    data.longitude
                                );

                            if (
                                receivedPosition
                            ) {
                                lastTargetMoverPositionRef.current =
                                    receivedPosition;

                                setLatestLocation(
                                    data
                                );

                                // ========================
                                // STOPPED
                                // ========================

                                if (data.stopped) {
                                    animateMoverTo(
                                        receivedPosition,
                                        {
                                            forceFinish:
                                                true,
                                        }
                                    );

                                    return;
                                }

                                // ========================
                                // DEMO -> REAL
                                // ========================

                                if (
                                    switchedFromDemoToReal
                                ) {
                                    lastLocationReceiveTimeRef.current =
                                        null;

                                    forceMoverToPosition(
                                        receivedPosition
                                    );

                                    switchViewMode(
                                        "provider"
                                    );

                                    updateRoute(
                                        receivedPosition,
                                        customerPositionRef.current,
                                        true
                                    );

                                    setStatus(
                                        "Đã trở về vị trí GPS thật realtime"
                                    );

                                    return;
                                }

                                // ========================
                                // ANIMATION
                                // ========================

                                animateMoverTo(
                                    receivedPosition
                                );

                                // ========================
                                // OSRM
                                // ========================

                                updateRoute(
                                    receivedPosition,
                                    customerPositionRef.current,
                                    false
                                );

                                if (
                                    responseGpsSource ===
                                    "DEMO"
                                ) {
                                    setStatus(
                                        "Đang theo dõi Demo GPS realtime"
                                    );
                                } else if (
                                    responseGpsSource ===
                                    "REAL"
                                ) {
                                    setStatus(
                                        "Đã nhận GPS thật realtime"
                                    );
                                }

                                return;
                            }

                            // ============================
                            // STOPPED KHÔNG CÓ TỌA ĐỘ
                            // ============================

                            if (data.stopped) {
                                animateMoverTo(
                                    lastTargetMoverPositionRef.current,
                                    {
                                        forceFinish:
                                            true,
                                    }
                                );

                                return;
                            }

                            setLatestLocation(
                                data
                            );
                        },

                        onError: (error) => {
                            console.error(
                                "CustomerTrackingMap WS error:",
                                error
                            );

                            if (mounted) {
                                setStatus(
                                    "Lỗi kết nối realtime"
                                );
                            }
                        },
                    });
                } catch (error) {
                    console.error(
                        "CUSTOMER TRACKING INIT ERROR:",
                        error
                    );

                    if (mounted) {
                        setStatus(
                            "Không thể khởi tạo bản đồ theo dõi"
                        );
                    }
                } finally {
                    if (mounted) {
                        setLoading(false);
                    }
                }
            };

        initCustomerTracking();

        return () => {
            mounted = false;

            mountedRef.current = false;

            if (
                moverAnimRafRef.current
            ) {
                cancelAnimationFrame(
                    moverAnimRafRef.current
                );

                moverAnimRafRef.current = null;
            }

            latestRouteRequestIdRef.current += 1;

            activeGpsSourceRef.current =
                "WAITING";

            lastAcceptedLocationTimeRef.current =
                0;

            disconnectMapSocket();
        };

        // Chỉ thay đổi bookingId mới reconnect.
        // Không phụ thuộc object booking để tránh
        // polling cập nhật làm rớt WebSocket.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resolvedBookingId]);

    // ========================================================
    // AUTO FOCUS - GIỮ NGUYÊN
    // ========================================================

    useEffect(() => {
        if (
            autoFocusDoneRef.current
        ) {
            return undefined;
        }

        if (
            !customerPosition ||
            !moverPosition
        ) {
            return undefined;
        }

        autoFocusDoneRef.current =
            true;

        const timer = setTimeout(
            () => {
                switchViewMode(
                    "provider"
                );
            },
            1800
        );

        return () => {
            clearTimeout(timer);
        };
    }, [
        customerPosition,
        moverPosition,
    ]);

    // ========================================================
    // LOADING
    // ========================================================

    if (loading) {
        return (
            <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-slate-50 p-6 text-sm text-slate-500 shadow-inner">
                <div className="mb-3 h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />

                <p className="font-medium">
                    Đang tải bản đồ theo dõi...
                </p>
            </div>
        );
    }

    // ========================================================
    // WAITING LOCATION
    // ========================================================

    if (
        !customerPosition &&
        !moverPosition
    ) {
        return (
            <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border border-amber-100 bg-amber-50/50 p-6 text-center shadow-sm">

                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-xl font-bold text-amber-600">
                    !
                </div>

                <p className="text-sm font-semibold text-amber-700">
                    Đang chờ dữ liệu bản đồ
                </p>

                <p className="mt-1 max-w-xs text-xs text-amber-500">
                    Chưa có vị trí khách hàng đã lưu
                    hoặc vị trí nhân viên.
                </p>
            </div>
        );
    }

    // ========================================================
    // MAP CONTENT
    // ========================================================

    const center =
        customerPosition ||
        moverPosition;

    return (
        <div className="flex h-full w-full flex-col bg-slate-50/30 font-sans">

            {/* =========================================
                THÔNG TIN REALTIME
            ========================================= */}

            <div className="mb-2 shrink-0 rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-sm backdrop-blur-md">
                <div className="flex items-center justify-between gap-2">

                    <div className="flex items-center gap-1.5">
                        <span className="flex h-1.5 w-1.5 animate-pulse rounded-full bg-blue-600" />

                        <h2 className="text-sm font-semibold tracking-tight text-slate-800">
                            Theo dõi nhân viên
                        </h2>
                    </div>

                    <div
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold shadow-sm transition-all duration-300 ${getStatusBadgeClass(
                            status
                        )}`}
                    >
                        {status}
                    </div>
                </div>

                <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px] sm:grid-cols-4">

                    {/* ĐIỂM ĐẾN */}

                    <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-rose-100 text-xs">
                            📍
                        </div>

                        <div className="overflow-hidden">
                            <p className="text-[9px] font-medium uppercase leading-none tracking-wider text-slate-400">
                                Điểm đến
                            </p>

                            <p className="mt-0.5 truncate font-semibold text-slate-700">
                                {customerPosition
                                    ? "Vị trí khách đã đặt"
                                    : "Chưa có"}
                            </p>
                        </div>
                    </div>

                    {/* ĐỐI TƯỢNG */}

                    <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-blue-50">
                            <span className="relative flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-75" />

                                <span className="relative inline-flex h-2 w-2 rounded-full bg-blue-600" />
                            </span>
                        </div>

                        <div className="overflow-hidden">
                            <p className="text-[9px] font-medium uppercase leading-none tracking-wider text-slate-400">
                                Đối tượng
                            </p>

                            <p className="mt-0.5 truncate font-semibold text-slate-700">
                                Nhà cung cấp / nhân viên
                            </p>
                        </div>
                    </div>

                    {/* CẬP NHẬT CUỐI */}

                    <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-indigo-50 text-indigo-600">
                            ⏱
                        </div>

                        <div className="overflow-hidden">
                            <p className="text-[9px] font-medium uppercase leading-none tracking-wider text-slate-400">
                                Cập nhật cuối
                            </p>

                            <p className="mt-0.5 truncate font-medium text-slate-700">
                                {latestLocation?.updatedAt
                                    ? latestLocation.updatedAt
                                    : "Chờ vị trí..."}
                            </p>
                        </div>
                    </div>

                    {/* LỘ TRÌNH */}

                    <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
                        <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-emerald-50 text-emerald-600">
                            🗺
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
            </div>

            {/* =========================================
                LIVE MAP - GIỮ NGUYÊN
            ========================================= */}

            <div className="relative z-10 min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">

                <MapFocusControls
                    viewMode={viewMode}
                    hasMover={!!moverPosition}
                    hasCustomer={!!customerPosition}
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

                    <TileLayer
                        attribution="&copy; OpenStreetMap contributors"
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />

                    {/* VỊ TRÍ KHÁCH */}

                    {customerPosition && (
                        <Marker
                            position={
                                customerPosition
                            }
                            icon={customerIcon}
                        >
                            <Popup>
                                <div className="p-0.5 text-xs">
                                    <p className="font-bold text-slate-800">
                                        Vị trí khách đã đặt
                                    </p>

                                    <p className="mt-0.5 text-slate-500">
                                        Đây là tọa độ được lưu
                                        lúc khách tạo đơn.
                                    </p>
                                </div>
                            </Popup>
                        </Marker>
                    )}

                    {/* MARKER NHÂN VIÊN */}

                    {moverPosition && (
                        <Marker
                            position={
                                displayedMoverPosition ||
                                moverPosition
                            }
                            icon={moverIcon}
                            ref={moverMarkerRef}
                        >
                            <Popup>
                                <div className="p-0.5 text-xs">
                                    <p className="font-bold text-blue-600">
                                        Nhân viên đang di chuyển
                                    </p>

                                    {latestLocation?.speed != null && (
                                        <p className="mt-0.5 text-[11px] text-slate-500">
                                            Vận tốc:{" "}
                                            {(
                                                latestLocation.speed *
                                                3.6
                                            ).toFixed(1)}{" "}
                                            km/h
                                        </p>
                                    )}
                                </div>
                            </Popup>
                        </Marker>
                    )}

                    {/* =====================================
                        TUYẾN OSRM GỐC
                        KHÔNG THAY ĐỔI MÀU HAY CÁCH VẼ
                    ===================================== */}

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
                        moverPosition &&
                        customerPosition && (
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

                    {/* CAMERA CONTROLLER */}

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

// ============================================================
// MAIN COMPONENT
//
// ON_THE_WAY:
//   CustomerLiveTrackingContent
//
// CÁC TRẠNG THÁI KHÁC:
//   BookingLocationMap
//
// TIMELINE:
//   Render phía dưới bản đồ, cùng một modal.
// ============================================================

export default function CustomerTrackingMap({
    bookingId,
    booking,
    onClose,
    timelineContent = null,
}) {
    const resolvedBookingId =
        bookingId ??
        booking?.bookingId ??
        booking?.id ??
        booking?.orderId;

    const bookingStatus = String(
        booking?.status || ""
    ).toUpperCase();

    // Chỉ trạng thái này mới khởi tạo
    // GPS realtime theo logic backend hiện tại.
    const isLiveTracking =
        bookingStatus === "ON_THE_WAY";

    const modalTitle =
        isLiveTracking
            ? "Theo dõi nhân viên"
            : "Địa điểm thực hiện dịch vụ";

    // ========================================================
    // TRÁNH CUỘN TRANG PHÍA SAU MODAL
    // ========================================================

    useEffect(() => {
        const previousOverflow =
            document.body.style.overflow;

        document.body.style.overflow =
            "hidden";

        return () => {
            document.body.style.overflow =
                previousOverflow;
        };
    }, []);

    // ========================================================
    // ĐÓNG BẰNG ESC
    // ========================================================

    useEffect(() => {
        const handleKeyDown = (event) => {
            if (event.key === "Escape") {
                onClose?.();
            }
        };

        window.addEventListener(
            "keydown",
            handleKeyDown
        );

        return () => {
            window.removeEventListener(
                "keydown",
                handleKeyDown
            );
        };
    }, [onClose]);

    // ========================================================
    // MAP CONTENT
    // ========================================================

    const mapContent = isLiveTracking ? (
        <CustomerLiveTrackingContent
            key={resolvedBookingId}
            bookingId={resolvedBookingId}
            booking={booking}
        />
    ) : (
        <BookingLocationMap
            booking={booking}
            bookingStatus={bookingStatus}
        />
    );

    // ========================================================
    // RENDER MODAL
    // ========================================================

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm">

            <div className="flex h-[90vh] w-[94vw] max-w-[1200px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">

                {/* =====================================
                    HEADER
                ===================================== */}

                <div className="flex shrink-0 items-center justify-between bg-[#2F416D] px-5 py-3.5 text-white shadow-md">
                    <div className="min-w-0">
                        <p className="truncate text-sm font-bold">
                            {modalTitle}
                        </p>

                        <p className="mt-0.5 text-[11px] text-white/70">
                            Mã đơn: #{resolvedBookingId || "—"}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="shrink-0 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/20"
                    >
                        Đóng
                    </button>
                </div>

                {/* =====================================
                    MAP + TIMELINE
                    Desktop: bản đồ trái, Timeline phải.
                    Mobile: bản đồ trên, Timeline dưới.
                    Không can thiệp xử lý realtime của bản đồ.
                ===================================== */}

                {timelineContent ? (
                    <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(300px,52%)_minmax(0,1fr)] gap-0 bg-[#F5F8FC] lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-1">
                        {/* BẢN ĐỒ: GIỮ NGUYÊN TOÀN BỘ CHỨC NĂNG */}
                        <div className="min-h-0 min-w-0 p-2.5 sm:p-3 lg:pr-2">
                            <div className="h-full min-h-0 min-w-0 overflow-hidden rounded-2xl border border-[#E1E9F4] bg-white p-2 shadow-[0_4px_16px_rgba(47,65,109,0.06)] sm:p-2.5">
                                {mapContent}
                            </div>
                        </div>

                        {/* TIMELINE: CUỘN ĐỘC LẬP, KHÔNG ĐÈ LÊN BẢN ĐỒ */}
                        <aside
                            aria-label="Lịch sử trạng thái đơn hàng"
                            className="flex min-h-0 min-w-0 flex-col border-t border-[#E2EAF5] bg-white lg:border-l lg:border-t-0"
                        >
                            {/* Timeline tự có tiêu đề Lịch sử trạng thái.
                                Bỏ header Tiến trình đơn hàng để tiết kiệm không gian. */}
                            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-5">
                                {timelineContent}
                            </div>
                        </aside>
                    </div>
                ) : (
                    <div className="min-h-0 flex-1 bg-[#F5F8FC] p-2.5 sm:p-3">
                        <div className="h-full min-h-0 overflow-hidden rounded-2xl border border-[#E1E9F4] bg-white p-2 shadow-[0_4px_16px_rgba(47,65,109,0.06)] sm:p-2.5">
                            {mapContent}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}