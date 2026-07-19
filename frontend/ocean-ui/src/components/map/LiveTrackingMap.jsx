import { useEffect, useRef, useState } from "react";
import {
  LocateFixed,
  UserRound,
  Clock3,
  Route,
  ScanSearch,
  Navigation,
  MapPin,
  Plus, 
  Minus
} from "lucide-react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Polyline,
  useMap,
  useMapEvents,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { getTrackingInit } from "../../api/MapTrackingApi";
import { getRouteFromOSRM } from "../../api/OsrmApi";
import {
  connectMapSocket,
  disconnectMapSocket,
  sendGpsLocation,
} from "../../api/mapTrackingSocket";

const GPS_SEND_INTERVAL_MS = 5000;
const MIN_DISTANCE_TO_SEND_METERS = 5;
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

  const R = 6371000;
  const toRad = (value) => (value * Math.PI) / 180;

  const lat1 = toRad(from[0]);
  const lat2 = toRad(to[0]);

  const dLat = toRad(to[0] - from[0]);
  const dLng = toRad(to[1] - from[1]);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) *
      Math.cos(lat2) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
}

function simplifyRoutePoints(routePoints, minDistanceMeters = 3) {
  if (!routePoints || routePoints.length < 2) return routePoints || [];

  const simplified = [routePoints[0]];

  for (let i = 1; i < routePoints.length; i++) {
    const prev = simplified[simplified.length - 1];
    const current = routePoints[i];

    if (calculateDistanceMeters(prev, current) >= minDistanceMeters) {
      simplified.push(current);
    }
  }

  const lastOriginal = routePoints[routePoints.length - 1];
  const lastSimplified = simplified[simplified.length - 1];

  if (lastSimplified !== lastOriginal) {
    simplified.push(lastOriginal);
  }

  return simplified;
}

function buildSmoothRoutePoints(routePoints, stepMeters = 5) {
  if (!routePoints || routePoints.length < 2) return [];

  const cleanedPoints = simplifyRoutePoints(routePoints, 3);

  if (cleanedPoints.length < 2) return cleanedPoints;

  const smoothPoints = [];

  for (let i = 0; i < cleanedPoints.length - 1; i++) {
    const start = cleanedPoints[i];
    const end = cleanedPoints[i + 1];

    const distance = calculateDistanceMeters(start, end);
    const steps = Math.max(1, Math.ceil(distance / stepMeters));

    for (let j = 0; j < steps; j++) {
      const t = j / steps;

      const lat = start[0] + (end[0] - start[0]) * t;
      const lng = start[1] + (end[1] - start[1]) * t;

      smoothPoints.push([lat, lng]);
    }
  }

  smoothPoints.push(cleanedPoints[cleanedPoints.length - 1]);

  return smoothPoints;
}

function findNearestRouteIndex(routePoints, position) {
  if (!routePoints || routePoints.length === 0 || !position) return 0;

  let nearestIndex = 0;
  let nearestDistance = Infinity;

  for (let i = 0; i < routePoints.length; i++) {
    const distance = calculateDistanceMeters(routePoints[i], position);

    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestIndex = i;
    }
  }

  return Math.min(nearestIndex, Math.max(0, routePoints.length - 2));
}

/**
 * QUAN TRỌNG:
 * Effect fly-to CHỈ được phép chạy khi viewMode hoặc focusToken đổi
 * (tức là khi người dùng chủ động bấm nút chuyển view).
 *
 * Trước đây effect này có thêm customerPosition, moverPosition vào
 * dependency array. Vì moverPosition được cập nhật liên tục (mỗi 5s khi
 * có GPS thật, và mỗi ~200ms khi bật Demo GPS), effect bị chạy lại liên
 * tục => map.flyTo()/flyToBounds() bị gọi lại liên tục => camera luôn bị
 * kéo về zoom mặc định, đè lên thao tác zoom tay của người dùng, gây cảm
 * giác "zoom vào rồi tự thu lại" và bản đồ bị rung/giật.
 *
 * Vì vậy dependency array ở đây CHỈ giữ [viewMode, focusToken, map],
 * giống hệt bên CustomerTrackingMap.
 */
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
    if (!customerPosition && !moverPosition) return;

    if (viewMode === "overview") {
      if (customerPosition && moverPosition) {
        map.flyToBounds(L.latLngBounds([customerPosition, moverPosition]), {
          padding: [90, 90],
          maxZoom: 16,
          duration: 0.9,
          easeLinearity: 0.25,
        });
      } else {
        map.flyTo(moverPosition || customerPosition, 16, {
          duration: 0.8,
          easeLinearity: 0.25,
        });
      }
      return;
    }

    if (viewMode === "customer" && customerPosition) {
      map.flyTo(customerPosition, 16, {
        duration: 0.8,
        easeLinearity: 0.25,
      });
      return;
    }

    if (viewMode === "provider" && moverPosition) {
      map.flyTo(moverPosition, 16, {
        duration: 0.8,
        easeLinearity: 0.25,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode, focusToken, map]);

  useEffect(() => {
    if (viewMode !== "provider" || !displayedMoverPosition) return;
    if (isPanningRef.current) return;

    const bounds = map.getBounds();
    const safeBounds = bounds.pad(-0.2);

    if (!safeBounds.contains(displayedMoverPosition)) {
      isPanningRef.current = true;

      map.panTo(displayedMoverPosition, {
        animate: false,
      });

      isPanningRef.current = false;
    }
  }, [displayedMoverPosition, viewMode, map]);

  return null;
}

function ResizeMapWhenReady() {
  const map = useMap();

  useEffect(() => {
    const timer1 = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    const timer2 = setTimeout(() => {
      map.invalidateSize();
    }, 500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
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
      clearTimeout(singleClickTimerRef.current);
      singleClickTimerRef.current = null;
    }

    if (focusProviderTimerRef.current) {
      clearTimeout(focusProviderTimerRef.current);
      focusProviderTimerRef.current = null;
    }
  };

  useMapEvents({
    click: () => {
      if (!hasMover || !hasCustomer) return;

      clearTimers();

      singleClickTimerRef.current = setTimeout(() => {
        onFocusOverview();

        focusProviderTimerRef.current = setTimeout(() => {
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
/**
 * ĐÃ XOÁ: MapClickFocusController
 *
 * Component này trước đây bắt sự kiện click trên toàn bản đồ để tự đổi
 * viewMode. Nhưng khi người dùng double-click để zoom, Leaflet vẫn phát
 * ra sự kiện "click" ngay trước "dblclick" => handler này chạy trước,
 * tăng focusToken => MapViewController gọi flyTo/flyToBounds => camera
 * bị kéo về preset zoom, đè lên animation zoom mà người dùng vừa thực
 * hiện. Đây là nguyên nhân chính khiến "phóng to nó cứ tự thu lại".
 *
 * Việc đổi view giờ chỉ còn thực hiện qua các nút trong MapFocusControls,
 * giống hệt bên CustomerTrackingMap.
 */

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
        title="Theo dõi vị trí của bạn"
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
        title="Vị trí khách hàng"
        onClick={onFocusCustomer}
        disabled={!hasCustomer}
        className={`flex h-[34px] w-[34px] items-center justify-center text-[16px] transition disabled:cursor-not-allowed disabled:opacity-40 ${
          viewMode === "customer"
            ? "bg-[#2F416D] text-white"
            : "bg-white text-slate-700 hover:bg-slate-100"
        }`}
      >
        <MapPin size={13} className="text-rose-600" />
      </button>
    </div>
  );
}

export default function LiveTrackingMap({
  bookingId,
  role = "CUSTOMER",
  onArrivalEligibilityChange,
}) {
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("Đang khởi tạo Map Live");

  const [customerPosition, setCustomerPosition] = useState(null);
  const [moverPosition, setMoverPosition] = useState(null);
  const [displayedMoverPosition, setDisplayedMoverPosition] = useState(null);
  const [latestLocation, setLatestLocation] = useState(null);

  const [routePolyline, setRoutePolyline] = useState([]);
  const [routeInfo, setRouteInfo] = useState(null);

  const [demoGpsMode, setDemoGpsMode] = useState(false);

  const [viewMode, setViewMode] = useState("overview");
  const [focusToken, setFocusToken] = useState(0);
  const autoFocusDoneRef = useRef(false);

  const watchIdRef = useRef(null);
  const lastSendTimeRef = useRef(0);
  const lastSentPositionRef = useRef(null);
  const lastRouteCallRef = useRef(0);
  const customerPositionRef = useRef(null);
  const demoSmoothRouteRef = useRef([]);

  const demoRafIdRef = useRef(null);
  const demoStepRef = useRef(0);
  const demoSegmentStartTimeRef = useRef(0);
  const demoGpsModeRef = useRef(false);
  const demoLastSendRef = useRef(0);
  const moverMarkerRef = useRef(null);

  const normalizedRole = String(role || "")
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
    normalizedRole === "SERVICE_PROVIDER_INDIVIDUAL";

  const canSendGps =
    isStaff ||
    isIndividualProvider;

  useEffect(() => {
    demoGpsModeRef.current = demoGpsMode;
  }, [demoGpsMode]);


  useEffect(() => {
    if (!latestLocation) {
      onArrivalEligibilityChange?.({
        allowed: false,
        distanceMeters: null,
        accuracy: null,
        updatedAt: null,
      });

      return;
    }

    const allowed =
      latestLocation.withinArrivalRadius === true &&
      latestLocation.accuracy != null &&
      Number(latestLocation.accuracy) <= 100;

    onArrivalEligibilityChange?.({
      allowed,
      distanceMeters:
        latestLocation.distanceToCustomerMeters ?? null,
      accuracy:
        latestLocation.accuracy ?? null,
      updatedAt:
        latestLocation.updatedAt ?? null,
    });
  }, [latestLocation, onArrivalEligibilityChange]);

  const switchViewMode = (mode) => {
    setViewMode(mode);
    setFocusToken((prev) => prev + 1);
  };

  const getStatusBadgeClass = (statusText) => {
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
      statusText.includes("chưa đăng nhập")
    ) {
      return "bg-rose-50 text-rose-700 border border-rose-200";
    }

    return "bg-amber-50 text-amber-700 border border-amber-200";
  };

  const updateRoute = async (fromPosition, toPosition, force = false) => {
    try {
      if (!fromPosition || !toPosition) return;

      const now = Date.now();

      if (!force && now - lastRouteCallRef.current < OSRM_CALL_INTERVAL_MS) {
        console.log("OSRM SKIP - chưa đủ thời gian gọi lại");
        return;
      }

      lastRouteCallRef.current = now;

      const result = await getRouteFromOSRM({
        fromLatitude: fromPosition[0],
        fromLongitude: fromPosition[1],
        toLatitude: toPosition[0],
        toLongitude: toPosition[1],
      });

      setRoutePolyline(result.polyline);

      setRouteInfo({
        distanceKm: (result.distanceMeters / 1000).toFixed(2),
        durationMinutes: Math.ceil(result.durationSeconds / 60),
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
    logLabel = "LIVE MAP GỬI GPS:",
  }) => {
    const newMoverPosition = [
      Number(latitude),
      Number(longitude),
    ];

    const payload = {
      bookingId,
      latitude: newMoverPosition[0],
      longitude: newMoverPosition[1],
      accuracy:
        accuracy === null || accuracy === undefined
          ? null
          : Number(accuracy),
      speed,
      heading,
    };

    setMoverPosition(newMoverPosition);
    setDisplayedMoverPosition(newMoverPosition);

    lastSentPositionRef.current =
      newMoverPosition;

    lastSendTimeRef.current = Date.now();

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
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      console.log("Đã dừng watch GPS");
    }
  };

  const stopDemoGpsMovement = () => {
    if (demoRafIdRef.current) {
      cancelAnimationFrame(demoRafIdRef.current);
      demoRafIdRef.current = null;
    }

    demoStepRef.current = 0;
    demoSmoothRouteRef.current = [];

    setDemoGpsMode(false);
    demoGpsModeRef.current = false;

    if (!loading) {
      setStatus("Đã kết nối realtime");
    }

    console.log("Đã tắt Demo GPS");

    if (canSendGps && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const realLatitude = Number(position.coords.latitude);
          const realLongitude = Number(position.coords.longitude);

          sendPositionToTracking({
            latitude: realLatitude,
            longitude: realLongitude,
            accuracy: position.coords.accuracy,
            speed: position.coords.speed,
            heading: position.coords.heading,
            logLabel: "GPS THẬT SAU KHI TẮT DEMO:",
          });

          console.log("Đã gửi lại vị trí thật sau khi tắt Demo GPS:", {
            realLatitude,
            realLongitude,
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
    if (!canSendGps) return;

    if (!routePolyline || routePolyline.length === 0) {
      setStatus("Chưa có tuyến đường OSRM để chạy Demo GPS");
      console.warn("Không có routePolyline để demo");
      return;
    }

    if (demoRafIdRef.current) {
      cancelAnimationFrame(demoRafIdRef.current);
      demoRafIdRef.current = null;
    }

    demoSmoothRouteRef.current = buildSmoothRoutePoints(
      routePolyline,
      DEMO_SMOOTH_STEP_METERS
    );

    if (demoSmoothRouteRef.current.length < 2) {
      setStatus("Không nội suy được tuyến đường để Demo GPS");
      return;
    }

    const markerLatLng = moverMarkerRef.current?.getLatLng?.();

    const currentPosition = markerLatLng
      ? [Number(markerLatLng.lat), Number(markerLatLng.lng)]
      : moverPosition;

    demoStepRef.current = findNearestRouteIndex(
      demoSmoothRouteRef.current,
      currentPosition
    );

    demoSegmentStartTimeRef.current = performance.now();
    demoLastSendRef.current = 0;
    setDemoGpsMode(true);
    demoGpsModeRef.current = true;
    setStatus("Đã bật Demo GPS");

    const maybeSendToServer = (latitude, longitude) => {
      const now = Date.now();
      if (now - demoLastSendRef.current < DEMO_SEND_INTERVAL_MS) return;

      demoLastSendRef.current = now;
      const newMoverPosition = [latitude, longitude];
      lastSentPositionRef.current = newMoverPosition;

      const payload = {
        bookingId,
        latitude,
        longitude,
        accuracy: 5,
        speed: 2,
        heading: 90,
      };

      console.log("DEMO GPS THEO OSRM GỬI:", payload);
      sendGpsLocation(payload);
    };

    const STATE_SYNC_INTERVAL_MS = 200;
    let lastStateSyncTime = 0;

    const tick = (now) => {
      const smoothPoints = demoSmoothRouteRef.current;
      const index = demoStepRef.current;

      if (index >= smoothPoints.length - 1) {
        stopDemoGpsMovement();
        setStatus("Demo GPS đã chạy hết tuyến");
        return;
      }

      const from = smoothPoints[index];
      const to = smoothPoints[index + 1];

      const elapsed = now - demoSegmentStartTimeRef.current;
      let t = elapsed / DEMO_POINT_DURATION_MS;

      if (t >= 1) {
        t = 1;
        demoStepRef.current += 1;
        demoSegmentStartTimeRef.current = now;
      }

      const [latitude, longitude] = lerpLatLng(from, to, t);
      const currentMoverPosition = [latitude, longitude];

      if (moverMarkerRef.current) {
        moverMarkerRef.current.setLatLng(currentMoverPosition);
      }

      if (now - lastStateSyncTime >= STATE_SYNC_INTERVAL_MS) {
        lastStateSyncTime = now;

        setMoverPosition(currentMoverPosition);
        setDisplayedMoverPosition(currentMoverPosition);
        setLatestLocation((previous) => ({
          ...previous,
          bookingId,
          latitude,
          longitude,
          speed: 2,
          heading: 90,
          updatedAt: new Date().toISOString(),
        }));
      }

      maybeSendToServer(latitude, longitude);

      demoRafIdRef.current = requestAnimationFrame(tick);
    };

    demoRafIdRef.current = requestAnimationFrame(tick);
  };

  const toggleDemoGpsMode = () => {
    if (demoGpsMode) {
      stopDemoGpsMovement();
    } else {
      startDemoGpsMovement();
    }
  };

  const startWatchGps = () => {
    if (!navigator.geolocation) {
      setStatus("Trình duyệt không hỗ trợ GPS");
      return;
    }

    if (watchIdRef.current !== null) {
      console.log("GPS đã được watch rồi");
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        if (demoGpsModeRef.current) {
          console.log("Đang bật Demo GPS nên bỏ qua GPS thật");
          return;
        }

        const now = Date.now();

        const newMoverPosition = [
          Number(position.coords.latitude),
          Number(position.coords.longitude),
        ];

        console.log("GPS CALLBACK THẬT:", {
          latitude: newMoverPosition[0],
          longitude: newMoverPosition[1],
          accuracy: position.coords.accuracy,
          speed: position.coords.speed,
          heading: position.coords.heading,
        });

        if (now - lastSendTimeRef.current < GPS_SEND_INTERVAL_MS) {
          console.log("GPS SKIP - chưa đủ thời gian");
          return;
        }

        const distanceFromLastSent = calculateDistanceMeters(
          lastSentPositionRef.current,
          newMoverPosition
        );

        console.log("GPS DISTANCE CHECK:", {
          distanceFromLastSent,
          requiredMeters: MIN_DISTANCE_TO_SEND_METERS,
        });

        if (
          lastSentPositionRef.current &&
          distanceFromLastSent < MIN_DISTANCE_TO_SEND_METERS
        ) {
          console.log("GPS SKIP - chưa đủ khoảng cách");
          return;
        }

        sendPositionToTracking({
          latitude: newMoverPosition[0],
          longitude: newMoverPosition[1],
          accuracy: position.coords.accuracy,
          speed: position.coords.speed,
          heading: position.coords.heading,
          logLabel: "LIVE MAP GỬI GPS THẬT:",
        });
      },
      (error) => {
        console.error("Lỗi GPS:", error);

        if (!demoGpsModeRef.current) {
          setStatus("Không lấy được GPS");
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 10000,
      }
    );
  };

  useEffect(() => {
    let mounted = true;

    const initMapLive = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setStatus("Bạn chưa đăng nhập");
          setLoading(false);
          return;
        }

        const initData = await getTrackingInit(bookingId);

        if (!mounted) return;

        console.log("MAP INIT:", initData);

        let initialCustomerPosition = null;

        if (
          initData.customerLatitude != null &&
          initData.customerLongitude != null
        ) {
          initialCustomerPosition = [
            Number(initData.customerLatitude),
            Number(initData.customerLongitude),
          ];

          customerPositionRef.current = initialCustomerPosition;
          setCustomerPosition(initialCustomerPosition);
        }

        if (initData.latestLocation) {
          try {
            const parsed = JSON.parse(initData.latestLocation);

            console.log("LATEST LOCATION FROM REDIS:", parsed);

            setLatestLocation(parsed);

            if (parsed.latitude != null && parsed.longitude != null) {
              const initialMoverPosition = [
                Number(parsed.latitude),
                Number(parsed.longitude),
              ];

              setMoverPosition(initialMoverPosition);
              setDisplayedMoverPosition(initialMoverPosition);

              if (canSendGps) {
                lastSentPositionRef.current = initialMoverPosition;
              }

              updateRoute(initialMoverPosition, initialCustomerPosition, true);
            }
          } catch (error) {
            console.error("Không parse được latestLocation:", error);
          }
        }

        connectMapSocket({
          token,
          bookingId,

          onConnected: () => {
            console.log("LiveTrackingMap WebSocket connected");
            setStatus("Đã kết nối realtime");

            if (canSendGps) {
              console.log("BẮT ĐẦU WATCH GPS");
              startWatchGps();
            } else {
              console.log("Role CUSTOMER chỉ nhận GPS, không gửi GPS");
            }
          },

          onLocation: (data) => {
            console.log("LIVE MAP NHẬN GPS:", data);

            if (data.stopped) {
              setStatus("Tracking đã kết thúc");
              return;
            }

            setLatestLocation(data);

            if (
              !demoGpsModeRef.current &&
              data.latitude != null &&
              data.longitude != null
            ) {
              const newMoverPosition = [
                Number(data.latitude),
                Number(data.longitude),
              ];

              setMoverPosition(newMoverPosition);
              setDisplayedMoverPosition(newMoverPosition);

              updateRoute(
                newMoverPosition,
                customerPositionRef.current,
                false
              );
            }
          },

          onError: (error) => {
            console.error("LiveTrackingMap WS error:", error);
            setStatus("Lỗi kết nối realtime");
          },
        });

        setLoading(false);
      } catch (error) {
        console.error(error);
        setStatus("Không thể khởi tạo Map Live");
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
  }, [bookingId, role]);

  useEffect(() => {
    if (autoFocusDoneRef.current) return;
    if (!customerPosition || !moverPosition) return;

    autoFocusDoneRef.current = true;
    switchViewMode("overview");

    const timer = setTimeout(() => {
      switchViewMode("provider");
    }, 1800);

    return () => clearTimeout(timer);
  }, [customerPosition, moverPosition]);

  if (loading) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-slate-50 p-6 text-sm text-slate-500 shadow-inner">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent mb-3" />
        <p className="font-medium">Đang tải cấu hình bản đồ Live...</p>
      </div>
    );
  }

  if (!customerPosition) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-rose-50/50 border border-rose-100 p-6 text-center shadow-sm">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-100">
          <MapPin
              size={24}
              className="text-rose-600"
          />
        </div>
        <p className="text-sm font-semibold text-rose-700">
          Thiếu thông tin vị trí
        </p>
        <p className="text-xs text-rose-500 mt-1 max-w-xs">
          Không có vị trí đích của khách hàng để khởi tạo bản đồ.
        </p>
      </div>
    );
  }

  const center = moverPosition || customerPosition;

  return (
    <div className="flex h-full w-full flex-col font-sans bg-slate-50/30">
      <div className="mb-2 shrink-0 rounded-xl border border-slate-200/80 bg-white p-2.5 shadow-sm backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="flex h-1.5 w-1.5 rounded-full bg-blue-600 animate-pulse" />
            <h2 className="text-sm font-semibold text-slate-800 tracking-tight">
              Bản đồ chỉ đường
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {canSendGps && (
              <button
                type="button"
                onClick={toggleDemoGpsMode}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold shadow-sm transition-all ${
                  demoGpsMode
                    ? "bg-rose-600 text-white hover:bg-rose-700"
                    : "bg-blue-600 text-white hover:bg-blue-700"
                }`}
              >
                {demoGpsMode ? "Tắt Demo GPS" : "Bật Demo GPS"}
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

        <div className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4 text-[11px]">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-rose-100 text-xs">
              <MapPin size={13} className="text-rose-600" />
            </div>
            <div className="overflow-hidden">
              <p className="text-[9px] uppercase tracking-wider text-slate-400 font-medium leading-none">
                Điểm đến
              </p>
              <p className="truncate font-semibold text-slate-700 mt-0.5">
                Khách hàng
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400 opacity-60"></span>
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-blue-600"></span>
              </span>
            </div>
            <div className="overflow-hidden">
              <p className="text-[9px] uppercase tracking-wider text-slate-400 font-medium leading-none">
                Đối tượng
              </p>
              <p className="truncate font-semibold text-slate-700 mt-0.5">
                {isCustomer
                  ? "Người thực hiện"
                  : isStaff
                    ? "Nhân viên"
                    : "Nhà cung cấp"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-indigo-50 text-indigo-600">
              <Clock3
                  size={13}
                  className="text-indigo-600"
              />
            </div>
            <div className="overflow-hidden">
              <p className="text-[9px] uppercase tracking-wider text-slate-400 font-medium leading-none">
                Cập nhật cuối
              </p>
              <p className="truncate font-medium text-slate-700 mt-0.5">
                {latestLocation?.updatedAt ? latestLocation.updatedAt : "Chờ..."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-emerald-50 text-emerald-600">
              <Route
                  size={13}
                  className="text-emerald-600"
              />
            </div>
            <div className="overflow-hidden">
              <p className="text-[9px] uppercase tracking-wider text-slate-400 font-medium leading-none">
                Lộ trình
              </p>
              <p className="truncate font-semibold text-slate-700 mt-0.5">
                {routeInfo
                  ? `${routeInfo.distanceKm} km (${routeInfo.durationMinutes} ph)`
                  : "Đang tính..."}
              </p>
            </div>
          </div>
        </div>

        {canSendGps && demoGpsMode && (
          <p className="mt-2 rounded-lg bg-blue-50 px-3 py-1.5 text-[11px] font-medium text-blue-700 border border-blue-100">
            Demo GPS đang bật: marker trượt mượt liên tục (requestAnimationFrame)
            dọc theo tuyến đường OSRM, trong khi vị trí thật sự gửi lên server
            vẫn theo nhịp 5s như GPS thật. Khi tắt demo, GPS thật sẽ tiếp tục
            cập nhật khi trình duyệt có callback mới.
          </p>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md relative z-10">
        <MapFocusControls
          viewMode={viewMode}
          hasMover={!!moverPosition}
          hasCustomer={!!customerPosition}
          onFocusOverview={() => switchViewMode("overview")}
          onFocusProvider={() => switchViewMode("provider")}
          onFocusCustomer={() => switchViewMode("customer")}
        />

        {canSendGps &&
          latestLocation?.distanceToCustomerMeters != null && (
            <div className="pointer-events-none absolute bottom-4 left-4 z-[1000] min-w-[190px] rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-xl backdrop-blur-sm">
              <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                Đến điểm hẹn
              </p>

              {latestLocation?.withinArrivalRadius === true &&
              Number(latestLocation?.accuracy) <= 100 ? (
                <div className="mt-1.5">
                  <p className="text-sm font-bold text-emerald-600">
                    Đã đến nơi
                  </p>

                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Có thể bấm "Báo đã đến"
                  </p>
                </div>
              ) : (
                <div className="mt-1.5">
                  <p className="text-lg font-bold text-slate-800">
                    {Math.max(
                      0,
                      Number(latestLocation.distanceToCustomerMeters) - 300
                    ) >= 1000
                      ? `${(
                          Math.max(
                            0,
                            Number(latestLocation.distanceToCustomerMeters) - 300
                          ) / 1000
                        ).toFixed(2)} km`
                      : `${Math.ceil(
                          Math.max(
                            0,
                            Number(latestLocation.distanceToCustomerMeters) - 300
                          )
                        )} m`}
                  </p>

                  <p className="mt-0.5 text-[11px] text-slate-500">
                    Còn lại để đến điểm hẹn
                  </p>

                  {latestLocation?.accuracy != null &&
                    Number(latestLocation.accuracy) > 100 && (
                      <p className="mt-1 text-[10px] font-medium text-rose-600">
                        GPS chưa đủ chính xác
                      </p>
                    )}
                </div>
              )}
            </div>
  )}
        <MapContainer center={center} zoom={15} className="h-full w-full">
          <ResizeMapWhenReady />

          <MapClickFocusSequence
            hasMover={!!moverPosition}
            hasCustomer={!!customerPosition}
            onFocusOverview={() => switchViewMode("overview")}
            onFocusProvider={() => switchViewMode("provider")}
          />

          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <Marker position={customerPosition} icon={customerIcon}>
            <Popup>
              <div className="text-xs p-0.5">
                <p className="font-bold text-slate-800">
                  <div className="flex items-center gap-1">
                    <MapPin
                        size={14}
                        className="text-rose-600"
                    />
                    <span className="font-bold text-slate-800">
                        Vị trí khách hàng
                    </span>
                </div>
                </p>
                <p className="text-slate-500 mt-0.5">
                  Điểm đến nhận diện trên hệ thống.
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
                <div className="text-xs p-0.5">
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
                  {latestLocation?.speed != null && (
                    <p className="text-slate-500 text-[11px] mt-0.5">
                      Vận tốc: {(latestLocation.speed * 3.6).toFixed(1)} km/h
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
              positions={routePolyline}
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
                positions={[moverPosition, customerPosition]}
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