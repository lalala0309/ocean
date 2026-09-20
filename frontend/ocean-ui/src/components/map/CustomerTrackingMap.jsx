import { useEffect, useMemo, useRef, useState } from "react";

import {
    ScanSearch,
    Navigation,
    MapPin,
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

const OSRM_CALL_INTERVAL_MS = 30000;

/*
 * Giống LiveTrackingMap: nếu marker đã đi ít nhất 20m so với điểm bắt đầu
 * của tuyến OSRM hiện tại, gọi lại OSRM để phần đường đã đi phía sau biến mất.
 */
const OSRM_RECALCULATE_DISTANCE_METERS = 20;

/**
 * Không dùng duration cứng 4500ms nữa.
 * Bên khách sẽ tự đo khoảng thời gian giữa 2 lần nhận GPS qua WebSocket.
 */
const DEFAULT_ANIM_DURATION_MS = 800;
const MIN_ANIM_DURATION_MS = 250;
const MAX_ANIM_DURATION_MS = 1200;
const ANIM_ARRIVE_EARLY_MS = 80;

/**
 * Nếu khoảng cách quá nhỏ thì không cần animate,
 * ép marker vào đúng vị trí để tránh rung/khựng.
 */
const STOP_SNAP_DISTANCE_METERS = 2;

/**
 * Sync React state khoảng 5 lần/giây.
 * Marker vẫn chạy mượt bằng Leaflet setLatLng trực tiếp.
 */
const STATE_SYNC_INTERVAL_MS = 200;

function lerpLatLng(from, to, t) {
  return [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
  ];
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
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

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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
        position:absolute;width:26px;height:26px;left:0;top:0;
        border-radius:9999px;background:rgba(37,99,235,.24);
        animation:oceanPulse 1.8s infinite ease-in-out;
      "></div>
      <div style="
        position:absolute;width:16px;height:16px;left:5px;top:5px;
        border-radius:9999px;background:#2563eb;border:2.5px solid #fff;
        box-shadow:0 2px 8px rgba(37,99,235,.5);box-sizing:border-box;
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
      0% { transform: scale(.6); opacity: 0.9; }
      80% { transform: scale(2.4); opacity: 0; }
      100% { transform: scale(2.4); opacity: 0; }
    }
  `;
  document.head.appendChild(style);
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
  }, [viewMode, focusToken, map]);

  useEffect(() => {
    if (viewMode !== "provider" || !displayedMoverPosition) return;
    if (isPanningRef.current) return;

    const bounds = map.getBounds();
    const safeBounds = bounds.pad(-0.2);

    if (!safeBounds.contains(displayedMoverPosition)) {
      isPanningRef.current = true;

      /**
       * Không animate camera khi marker gần ra khỏi khung.
       * Như vậy animation marker không bị chồng với animation bản đồ.
       */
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
    const timer1 = setTimeout(() => map.invalidateSize(), 150);
    const timer2 = setTimeout(() => map.invalidateSize(), 500);

    return () => {
      clearTimeout(timer1);
      clearTimeout(timer2);
    };
  }, [map]);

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
            className="text-rose-600"
        />
      </button>
    </div>
  );
}

function extractCustomerPosition(initData) {
  const lat =
    initData?.customerLatitude ??
    initData?.customerLat ??
    initData?.booking?.customerLatitude ??
    initData?.booking?.customerLat;

  const lng =
    initData?.customerLongitude ??
    initData?.customerLng ??
    initData?.booking?.customerLongitude ??
    initData?.booking?.customerLng;

  if (lat == null || lng == null) return null;

  const latitude = Number(lat);
  const longitude = Number(lng);

  if (Number.isNaN(latitude) || Number.isNaN(longitude)) return null;

  return [latitude, longitude];
}

export default function CustomerTrackingMap({ bookingId, booking, onClose }) {
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("Đang khởi tạo bản đồ theo dõi");

  const [customerPosition, setCustomerPosition] = useState(null);
  const [moverPosition, setMoverPosition] = useState(null);
  const [displayedMoverPosition, setDisplayedMoverPosition] = useState(null);

  const [latestLocation, setLatestLocation] = useState(null);
  const [routePolyline, setRoutePolyline] = useState([]);
  const [routeInfo, setRouteInfo] = useState(null);

  const lastRouteCallRef = useRef(0);
  const lastRouteOriginRef = useRef(null);
  const latestRouteRequestIdRef = useRef(0);
  const customerPositionRef = useRef(null);

  /**
   * Nguồn GPS authoritative gần nhất nhận từ Map Service.
   * Dùng để nhận biết đúng thời điểm chuyển DEMO -> REAL.
   */
  const activeGpsSourceRef = useRef("WAITING");
  const lastAcceptedLocationTimeRef = useRef(0);

  const [viewMode, setViewMode] = useState("overview");
  const [focusToken, setFocusToken] = useState(0);
  const autoFocusDoneRef = useRef(false);

  const moverMarkerRef = useRef(null);
  const moverAnimRafRef = useRef(null);
  const displayedMoverPositionRef = useRef(null);

  /**
   * Lưu target cuối cùng server gửi.
   * Dùng cho trường hợp stopped không có latitude/longitude.
   */
  const lastTargetMoverPositionRef = useRef(null);

  /**
   * Lưu thời điểm nhận gói GPS trước đó từ WebSocket.
   * Dùng để tính animation duration tự động.
   */
  const lastLocationReceiveTimeRef = useRef(null);

  const resolvedBookingId = useMemo(() => {
    return bookingId ?? booking?.bookingId ?? booking?.id ?? booking?.orderId;
  }, [bookingId, booking]);

  const switchViewMode = (mode) => {
    setViewMode(mode);
    setFocusToken((prev) => prev + 1);
  };

  const getStatusBadgeClass = (statusText) => {
    if (
      statusText.includes("Đã kết nối") ||
      statusText.includes("realtime")
    ) {
      return "bg-emerald-50 text-emerald-700 border border-emerald-200";
    }

    if (
      statusText.includes("kết thúc") ||
      statusText.includes("Lỗi") ||
      statusText.includes("chưa đăng nhập") ||
      statusText.includes("Không thể") ||
      statusText.includes("Không có") ||
      statusText.includes("Thiếu")
    ) {
      return "bg-rose-50 text-rose-700 border border-rose-200";
    }

    return "bg-amber-50 text-amber-700 border border-amber-200";
  };

  const updateRoute = async (fromPosition, toPosition, force = false) => {
    if (!fromPosition || !toPosition) return;

    const normalizedFromPosition = [
      Number(fromPosition[0]),
      Number(fromPosition[1]),
    ];

    const normalizedToPosition = [
      Number(toPosition[0]),
      Number(toPosition[1]),
    ];

    if (
      !Number.isFinite(normalizedFromPosition[0]) ||
      !Number.isFinite(normalizedFromPosition[1]) ||
      !Number.isFinite(normalizedToPosition[0]) ||
      !Number.isFinite(normalizedToPosition[1])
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
      now - lastRouteCallRef.current >= OSRM_CALL_INTERVAL_MS;

    const movedEnoughToRecalculate =
      movedSinceLastRoute >= OSRM_RECALCULATE_DISTANCE_METERS;

    if (
      !force &&
      !routeIntervalElapsed &&
      !movedEnoughToRecalculate
    ) {
      return;
    }

    lastRouteCallRef.current = now;
    lastRouteOriginRef.current = normalizedFromPosition;

    const requestId = latestRouteRequestIdRef.current + 1;
    latestRouteRequestIdRef.current = requestId;

    try {
      const result = await getRouteFromOSRM({
        fromLatitude: normalizedFromPosition[0],
        fromLongitude: normalizedFromPosition[1],
        toLatitude: normalizedToPosition[0],
        toLongitude: normalizedToPosition[1],
      });

      if (requestId !== latestRouteRequestIdRef.current) {
        console.log("Bỏ qua phản hồi OSRM cũ:", requestId);
        return;
      }

      setRoutePolyline(result.polyline || []);

      setRouteInfo({
        distanceKm: (Number(result.distanceMeters) / 1000).toFixed(2),
        durationMinutes: Math.ceil(Number(result.durationSeconds) / 60),
      });
    } catch (error) {
      if (requestId === latestRouteRequestIdRef.current) {
        console.error("Lỗi OSRM:", error);
      }
    }
  };

  const forceMoverToPosition = (position) => {
    if (!position) return;

    if (moverAnimRafRef.current) {
      cancelAnimationFrame(moverAnimRafRef.current);
      moverAnimRafRef.current = null;
    }

    if (moverMarkerRef.current) {
      moverMarkerRef.current.setLatLng(position);
    }

    displayedMoverPositionRef.current = position;
    lastTargetMoverPositionRef.current = position;

    setDisplayedMoverPosition(position);
    setMoverPosition(position);
  };

  /**
   * Tính thời lượng animation dựa trên thời gian thực tế giữa 2 lần nhận GPS.
   *
   * Ví dụ:
   * - Nếu WebSocket nhận mỗi 800ms, animation khoảng 720ms.
   * - Nếu mạng chậm 1500ms, giới hạn max 1200ms để không chạy quá ì.
   * - Nếu gói đến quá nhanh 100ms, giới hạn min 250ms để không bị giật.
   */
  const calculateAdaptiveDuration = () => {
    const now = performance.now();

    if (!lastLocationReceiveTimeRef.current) {
      lastLocationReceiveTimeRef.current = now;
      return DEFAULT_ANIM_DURATION_MS;
    }

    const realInterval = now - lastLocationReceiveTimeRef.current;
    lastLocationReceiveTimeRef.current = now;

    return clamp(
      realInterval - ANIM_ARRIVE_EARLY_MS,
      MIN_ANIM_DURATION_MS,
      MAX_ANIM_DURATION_MS
    );
  };

  /**
   * Animate marker khách tới vị trí nhân viên mới nhất.
   *
   * Điểm quan trọng:
   * - Duration không còn đoán cứng.
   * - Mỗi lần nhận WebSocket mới, duration tự khớp theo nhịp dữ liệu thật.
   * - Nếu đang animate mà nhận điểm mới, huỷ animation cũ và chạy tiếp
   *   từ vị trí đang hiển thị.
   */
  const animateMoverTo = (targetPosition, options = {}) => {
    if (!targetPosition) return;

    const {
      forceFinish = false,
      durationMs = calculateAdaptiveDuration(),
    } = options;

    lastTargetMoverPositionRef.current = targetPosition;

    if (moverAnimRafRef.current) {
      cancelAnimationFrame(moverAnimRafRef.current);
      moverAnimRafRef.current = null;
    }

    const fromPosition =
      displayedMoverPositionRef.current || moverPosition || targetPosition;

    const distanceMeters = calculateDistanceMeters(fromPosition, targetPosition);

    if (!moverMarkerRef.current || distanceMeters <= STOP_SNAP_DISTANCE_METERS) {
      forceMoverToPosition(targetPosition);

      if (forceFinish) {
        setStatus("Tracking đã kết thúc");
      }

      return;
    }

    const duration = forceFinish
      ? clamp(distanceMeters * 80, 350, 1600)
      : durationMs;

    const startTime = performance.now();
    let lastStateSyncTime = 0;

    const tick = (now) => {
      let t = (now - startTime) / duration;
      if (t >= 1) t = 1;

      const currentPosition = lerpLatLng(fromPosition, targetPosition, t);

      if (moverMarkerRef.current) {
        moverMarkerRef.current.setLatLng(currentPosition);
      }

      displayedMoverPositionRef.current = currentPosition;

      if (now - lastStateSyncTime >= STATE_SYNC_INTERVAL_MS || t === 1) {
        lastStateSyncTime = now;
        setDisplayedMoverPosition(currentPosition);
      }

      if (t < 1) {
        moverAnimRafRef.current = requestAnimationFrame(tick);
      } else {
        moverAnimRafRef.current = null;

        displayedMoverPositionRef.current = targetPosition;
        setMoverPosition(targetPosition);
        setDisplayedMoverPosition(targetPosition);

        if (forceFinish) {
          setStatus("Tracking đã kết thúc");
        }
      }
    };

    moverAnimRafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    let mounted = true;

    const initCustomerTracking = async () => {
      try {
        setLoading(true);

        if (!resolvedBookingId) {
          setStatus("Thiếu bookingId");
          return;
        }

        const token = localStorage.getItem("token");

        if (!token) {
          setStatus("Bạn chưa đăng nhập");
          return;
        }

        const initData = await getTrackingInit(resolvedBookingId);

        if (!mounted) return;

        console.log("CUSTOMER MAP INIT:", initData);

        const initialCustomerPosition = extractCustomerPosition(initData);

        if (initialCustomerPosition) {
          customerPositionRef.current = initialCustomerPosition;
          setCustomerPosition(initialCustomerPosition);
        } else {
          console.warn(
            "API tracking init chưa trả customerLatitude/customerLongitude:",
            initData
          );
          setStatus("Đang chờ vị trí khách hàng đã lưu trong đơn");
        }

        if (initData?.latestLocation) {
          try {
            const parsed =
              typeof initData.latestLocation === "string"
                ? JSON.parse(initData.latestLocation)
                : initData.latestLocation;

            const initialGpsSource = String(parsed?.source || "WAITING")
              .trim()
              .toUpperCase();

            activeGpsSourceRef.current = initialGpsSource;

            const initialLocationTime = parsed?.updatedAt
              ? Date.parse(parsed.updatedAt)
              : Number(parsed?.timestamp ?? parsed?.sentAt ?? 0);

            if (Number.isFinite(initialLocationTime) && initialLocationTime > 0) {
              lastAcceptedLocationTimeRef.current = initialLocationTime;
            }

            setLatestLocation(parsed);

            if (parsed?.latitude != null && parsed?.longitude != null) {
              const initialMoverPosition = [
                Number(parsed.latitude),
                Number(parsed.longitude),
              ];

              forceMoverToPosition(initialMoverPosition);

              if (initialCustomerPosition) {
                updateRoute(initialMoverPosition, initialCustomerPosition, true);
              }
            }
          } catch (error) {
            console.error("Không parse được latestLocation:", error);
          }
        }

        connectMapSocket({
          token,
          bookingId: resolvedBookingId,

          onConnected: () => {
            console.log("CustomerTrackingMap WebSocket connected");
            setStatus("Đã kết nối realtime");
          },

          onLocation: (data) => {
            console.log("CUSTOMER MAP NHẬN GPS NHÂN VIÊN:", data);

            const responseGpsSource = String(data?.source || "WAITING")
              .trim()
              .toUpperCase();

            const previousGpsSource = activeGpsSourceRef.current;

            /*
             * WebSocket có thể giao gói DEMO/REAL không đúng thứ tự khi vừa
             * tắt Demo. Chỉ nhận gói mới hơn gói authoritative gần nhất.
             * Nhờ vậy gói DEMO cũ không thể kéo marker quay ngược trở lại.
             */
            const locationTime = data?.updatedAt
              ? Date.parse(data.updatedAt)
              : Number(data?.timestamp ?? data?.sentAt ?? 0);

            const comparableLocationTime = Number.isFinite(locationTime)
              ? locationTime
              : 0;

            if (
              comparableLocationTime > 0 &&
              comparableLocationTime <= lastAcceptedLocationTimeRef.current
            ) {
              console.log("Bỏ qua gói GPS cũ hoặc trùng thời gian:", data);
              return;
            }

            if (
              responseGpsSource === "DEMO" &&
              previousGpsSource === "REAL" &&
              comparableLocationTime === 0
            ) {
              console.log("Bỏ qua gói DEMO không có timestamp sau GPS thật");
              return;
            }

            if (comparableLocationTime > 0) {
              lastAcceptedLocationTimeRef.current = comparableLocationTime;
            }

            const switchedFromDemoToReal =
              previousGpsSource === "DEMO" && responseGpsSource === "REAL";

            activeGpsSourceRef.current = responseGpsSource;

            if (data.latitude != null && data.longitude != null) {
              const receivedPosition = [
                Number(data.latitude),
                Number(data.longitude),
              ];

              lastTargetMoverPositionRef.current = receivedPosition;
              setLatestLocation(data);

              /**
               * Nếu server báo stopped và có vị trí:
               * marker chạy tới đúng vị trí cuối rồi mới hiện kết thúc.
               */
              if (data.stopped) {
                animateMoverTo(receivedPosition, { forceFinish: true });
                return;
              }

              /*
               * Đồng bộ đúng với LiveTrackingMap:
               * - DEMO -> REAL: hủy animation Demo và nhảy ngay về GPS thật.
               * - Zoom lại vào người thực hiện.
               * - Gọi OSRM bắt buộc từ GPS thật, không bị throttle 30 giây.
               */
              if (switchedFromDemoToReal) {
                lastLocationReceiveTimeRef.current = null;
                forceMoverToPosition(receivedPosition);
                switchViewMode("provider");

                updateRoute(
                  receivedPosition,
                  customerPositionRef.current,
                  true
                );

                setStatus("Đã trở về vị trí GPS thật realtime");
                return;
              }

              /*
               * Cùng một nguồn GPS thì marker tiếp tục chuyển động mượt như cũ.
               * Tuyến OSRM luôn lấy đúng vị trí authoritative vừa nhận.
               */
              animateMoverTo(receivedPosition);

              updateRoute(
                receivedPosition,
                customerPositionRef.current,
                false
              );

              if (responseGpsSource === "DEMO") {
                setStatus("Đang theo dõi Demo GPS realtime");
              } else if (responseGpsSource === "REAL") {
                setStatus("Đã nhận GPS thật realtime");
              }

              return;
            }

            /**
             * Nếu stopped không kèm latitude/longitude:
             * dùng target cuối cùng đã lưu.
             */
            if (data.stopped) {
              animateMoverTo(lastTargetMoverPositionRef.current, {
                forceFinish: true,
              });
              return;
            }

            setLatestLocation(data);
          },

          onError: (error) => {
            console.error("CustomerTrackingMap WS error:", error);
            setStatus("Lỗi kết nối realtime");
          },
        });
      } catch (error) {
        console.error("CUSTOMER TRACKING INIT ERROR:", error);
        setStatus("Không thể khởi tạo bản đồ theo dõi");
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    lastRouteCallRef.current = 0;
    lastRouteOriginRef.current = null;
    latestRouteRequestIdRef.current += 1;

    initCustomerTracking();

    return () => {
      mounted = false;

      if (moverAnimRafRef.current) {
        cancelAnimationFrame(moverAnimRafRef.current);
        moverAnimRafRef.current = null;
      }

      latestRouteRequestIdRef.current += 1;
      activeGpsSourceRef.current = "WAITING";
      lastAcceptedLocationTimeRef.current = 0;

      disconnectMapSocket();
    };
  }, [resolvedBookingId, booking]);

  useEffect(() => {
    if (autoFocusDoneRef.current) return;
    if (!customerPosition || !moverPosition) return;

    autoFocusDoneRef.current = true;

    const timer = setTimeout(() => {
      switchViewMode("provider");
    }, 1800);

    return () => clearTimeout(timer);
  }, [customerPosition, moverPosition]);

  const renderContent = () => {
    if (loading) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-slate-50 p-6 text-sm text-slate-500 shadow-inner">
          <div className="mb-3 h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="font-medium">Đang tải bản đồ theo dõi...</p>
        </div>
      );
    }

    if (!customerPosition && !moverPosition) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl bg-amber-50/50 border border-amber-100 p-6 text-center shadow-sm">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-xl font-bold text-amber-600">
            !
          </div>
          <p className="text-sm font-semibold text-amber-700">
            Đang chờ dữ liệu bản đồ
          </p>
          <p className="mt-1 max-w-xs text-xs text-amber-500">
            Chưa có vị trí khách hàng đã lưu hoặc vị trí nhân viên.
          </p>
        </div>
      );
    }

    const center = customerPosition || moverPosition;

    return (
      <div className="flex h-full w-full flex-col bg-slate-50/30 font-sans">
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
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-100 bg-slate-50/50 p-1.5">
              <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-rose-100 text-xs">
                📍
              </div>
              <div className="overflow-hidden">
                <p className="text-[9px] font-medium uppercase leading-none tracking-wider text-slate-400">
                  Điểm đến
                </p>
                <p className="mt-0.5 truncate font-semibold text-slate-700">
                  {customerPosition ? "Vị trí khách đã đặt" : "Chưa có"}
                </p>
              </div>
            </div>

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

        <div className="relative z-10 min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md">
          <MapFocusControls
            viewMode={viewMode}
            hasMover={!!moverPosition}
            hasCustomer={!!customerPosition}
            onFocusOverview={() => switchViewMode("overview")}
            onFocusProvider={() => switchViewMode("provider")}
            onFocusCustomer={() => switchViewMode("customer")}
          />

          <MapContainer attributionControl={false} center={center} zoom={15} className="h-full w-full">
            <ResizeMapWhenReady />

            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {customerPosition && (
              <Marker position={customerPosition} icon={customerIcon}>
                <Popup>
                  <div className="p-0.5 text-xs">
                    <p className="font-bold text-slate-800">
                      Vị trí khách đã đặt
                    </p>
                    <p className="mt-0.5 text-slate-500">
                      Đây là tọa độ được lưu lúc khách tạo đơn.
                    </p>
                  </div>
                </Popup>
              </Marker>
            )}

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
                        Vận tốc: {(latestLocation.speed * 3.6).toFixed(1)} km/h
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
              moverPosition &&
              customerPosition && (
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
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm">
      <div className="flex h-[90vh] w-[94vw] max-w-[1200px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex shrink-0 items-center justify-between bg-[#2F416D] px-5 py-3.5 text-white shadow-md">
          <div>
            <p className="text-sm font-bold">Theo dõi nhân viên</p>
            <p className="text-[11px] text-white/70">
              Mã đơn: #{resolvedBookingId || "—"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/20"
          >
            Đóng
          </button>
        </div>

        <div className="min-h-0 flex-1 p-3">{renderContent()}</div>
      </div>
    </div>
  );
}