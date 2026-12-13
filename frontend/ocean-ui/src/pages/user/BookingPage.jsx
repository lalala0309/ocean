import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    CalendarDays,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    Clock,
    CreditCard,
    Mail,
    MapPin,
    MapPinned,
    PenLine,
    Phone,
    ReceiptText,
    ShieldCheck,
    Store,
    UserRound,
    Wallet,
    Zap
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import apiClient from "../../api/apiClient";

import {
    checkProviderServiceArea,
    createBooking,
    getCustomerReputation,
    getIndividualScheduledAvailability,
    getInstantAvailability,
    getPaymentByBookingId,
    getProviderAvailableSlots,
    getProviderServiceAreas,
} from "../../api/BookingApi";

import { getCurrentBookingTerms } from "../../api/BookingTermsApi";
import { reverseGeocode } from "../../api/GeocodingApi";
import { getProviderCurrentOpenStatus } from "../../api/ProviderApi";
import BookingLocationModal from "../../components/booking/BookingLocationModal";
import BookingTermsModal from "../../components/booking/BookingTermsModal";
import PaymentQrModal from "../../components/payment/PaymentQrModal";

import { useAuth } from "../../context/AuthContext";
import {
    DISPLAY_TIME_ZONE,
    formatApiDateTime,
    parseApiDateTime,
} from "../../utils/dateTime";

// Múi giờ lịch hẹn của khách hàng.
const BOOKING_SCHEDULE_OFFSET =
    import.meta.env.VITE_BOOKING_SCHEDULE_OFFSET || "+07:00";

// =====================================================
// PHƯƠNG THỨC THANH TOÁN
// =====================================================

const PAYMENT_METHODS = [
    {
        id: "CASH",
        label: "Thanh toán khi hoàn thành",
        icon: Wallet,
        desc: "Trả tiền mặt sau khi dịch vụ hoàn tất",
    },
    {
        id: "SEPAY",
        label: "Chuyển khoản ngân hàng",
        icon: CreditCard,
        desc: "Quét mã QR và chuyển khoản qua SePay",
    },
];

// =====================================================
// HÀM HỖ TRỢ
// =====================================================

const formatMoney = (value) =>
    `${Number(value || 0).toLocaleString("vi-VN")}đ`;


const parsePrice = (value) => {
    if (value == null || value === "") return 0;

    if (typeof value === "number") {
        return Number.isFinite(value) ? value : 0;
    }

    const text = String(value).trim();

    // Ưu tiên định dạng số chuẩn JSON: 200000.00
    if (/^-?\d+(\.\d+)?$/.test(text)) {
        return Number(text);
    }

    // Hỗ trợ định dạng hiển thị Việt Nam:
    // 200.000đ hoặc 200.000,50đ
    const normalized = text
        .replace(/[^\d,.-]/g, "")
        .replace(/\./g, "")
        .replace(",", ".");

    const parsed = Number(normalized);

    return Number.isFinite(parsed) ? parsed : 0;
};


// =====================================================
// KIỂM TRA ĐỊA CHỈ HỢP LỆ
// =====================================================

const isValidBookingLocation = (location) => {
    if (!location || typeof location !== "object") {
        return false;
    }

    const latitude = Number(location.latitude);
    const longitude = Number(location.longitude);

    return (
        location.latitude != null &&
        location.longitude != null &&
        Number.isFinite(latitude) &&
        Number.isFinite(longitude) &&
        latitude >= -90 &&
        latitude <= 90 &&
        longitude >= -180 &&
        longitude <= 180 &&
        typeof location.serviceAddress === "string" &&
        Boolean(location.serviceAddress.trim())
    );
};

// =====================================================
// TRUY CẬP SESSION STORAGE AN TOÀN
// =====================================================

const readSessionJson = (key) => {
    if (!key) return null;

    try {
        const value = sessionStorage.getItem(key);
        return value ? JSON.parse(value) : null;
    } catch (error) {
        console.error("READ SESSION ERROR:", error);
        return null;
    }
};

const saveSessionJson = (key, value) => {
    if (!key) return;

    try {
        sessionStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
        console.error("SAVE SESSION ERROR:", error);
    }
};

const removeSessionItem = (key) => {
    if (!key) return;

    try {
        sessionStorage.removeItem(key);
    } catch (error) {
        console.error("REMOVE SESSION ERROR:", error);
    }
};

// =====================================================
// CALENDAR / MAP - CUSTOMER BOOKING
// =====================================================
const pad2 = (value) => String(value).padStart(2, "0");
const localDateKey = (date) =>
    `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
// Lấy ngày hiện tại theo múi giờ Việt Nam.
const getBookingTodayKey = () => {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: DISPLAY_TIME_ZONE,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const getPart = (type) =>
        parts.find((part) => part.type === type)?.value;

    return `${getPart("year")}-${getPart("month")}-${getPart("day")}`;
};

// Chuyển lịch hẹn thành thời điểm để kiểm tra.
const parseScheduleDateTime = (value) =>
    parseApiDateTime(value, BOOKING_SCHEDULE_OFFSET);

// Tính số phút từ đầu ngày của giờ hẹn.
const getScheduleMinutes = (time) => {
    const [hour, minute] = String(time || "").split(":").map(Number);
    return hour * 60 + minute;
};

// Tạo ngày dùng cho lưới lịch.
const dateFromKey = (key) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(key || ""))) return null;
    const [year, month, day] = key.split("-").map(Number);
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
        ? date : null;
};
const formatBookingDate = (key) => {
    const date = dateFromKey(key);
    return date ? new Intl.DateTimeFormat("vi-VN", {
        weekday: "long", day: "2-digit", month: "2-digit", year: "numeric",
    }).format(date) : "Chưa chọn ngày";
};
const minutesToClock = (minutes) => `${pad2(Math.floor(minutes / 60) % 24)}:${pad2(minutes % 60)}`;
const addMinutesToTime = (time, minutes) => {
    if (!time) return "--:--";
    const [hour, minute] = time.split(":").map(Number);
    const total = hour * 60 + minute + Number(minutes || 0);
    return total >= 1440 ? "Ngày hôm sau" : minutesToClock(total);
};
const BOOKING_TIME_SLOTS = Array.from({ length: 31 }, (_, index) =>
    minutesToClock(8 * 60 + index * 30)
);
// Cùng phiên bản OpenLayers và nguồn OSM với RadarMap.
// Preview chỉ hiển thị vị trí, không có radar và không nhận thao tác kéo bản đồ.
let bookingOlPromise;
const loadBookingOpenLayers = () => {
    const cssUrl = "https://cdn.jsdelivr.net/npm/ol@v8.2.0/ol.css";
    if (!document.querySelector(`link[href="${cssUrl}"]`)) {
        const css = document.createElement("link");
        css.rel = "stylesheet";
        css.href = cssUrl;
        document.head.appendChild(css);
    }
    if (window.ol) return Promise.resolve(window.ol);
    if (!bookingOlPromise) {
        bookingOlPromise = new Promise((resolve, reject) => {
            const url = "https://cdn.jsdelivr.net/npm/ol@v8.2.0/dist/ol.js";
            const script = document.createElement("script");
            script.src = url;
            script.async = true;
            script.onload = () => window.ol ? resolve(window.ol) : reject(new Error("OpenLayers unavailable"));
            script.onerror = () => { script.remove(); reject(new Error("OpenLayers load failed")); };
            document.body.appendChild(script);
        }).catch(error => { bookingOlPromise = null; throw error; });
    }
    return bookingOlPromise;
};

function BookingOpenLayersPreview({ longitude, latitude, hasPoint }) {
    const targetRef = useRef(null);
    const mapRef = useRef(null);
    const markerRef = useRef(null);
    const [ready, setReady] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let active = true;
        let map;
        let observer;
        let pulseOverlay;
        loadBookingOpenLayers().then(ol => {
            if (!active || !targetRef.current) return;
            const marker = new ol.Feature();
            marker.setStyle(new ol.style.Style({
                image: new ol.style.Circle({
                    radius: 10,
                    fill: new ol.style.Fill({ color: "#2563EB" }),
                    stroke: new ol.style.Stroke({ color: "#FFFFFF", width: 3 }),
                }),
            }));
            map = new ol.Map({
                target: targetRef.current,
                controls: [new ol.control.Attribution({ collapsible: false })],
                interactions: [],
                layers: [
                    new ol.layer.Tile({ source: new ol.source.OSM() }),
                    new ol.layer.Vector({ source: new ol.source.Vector({ features: [marker] }) }),
                ],
                view: new ol.View({ center: ol.proj.fromLonLat([108.20, 16.05]), zoom: 5, minZoom: 5, maxZoom: 19 }),
            });
            // CSS pulse follows the map coordinate without re-rendering the map.
            const pulse = document.createElement("div");
            pulse.className = "ocean-booking-location-pulse";
            pulse.setAttribute("aria-hidden", "true");
            pulseOverlay = new ol.Overlay({
                element: pulse,
                positioning: "center-center",
                stopEvent: false,
            });
            map.addOverlay(pulseOverlay);
            marker.set("pulseOverlay", pulseOverlay);
            mapRef.current = map;
            markerRef.current = marker;
            if (typeof ResizeObserver !== "undefined") {
                observer = new ResizeObserver(() => map.updateSize());
                observer.observe(targetRef.current);
            }
            setReady(true);
        }).catch(() => { if (active) setFailed(true); });
        return () => {
            active = false;
            observer?.disconnect();
            if (pulseOverlay) map?.removeOverlay(pulseOverlay);
            map?.setTarget(null);
            map?.dispose();
            mapRef.current = null;
            markerRef.current = null;
        };
    }, []);

    useEffect(() => {
        if (!ready || !mapRef.current || !markerRef.current) return;
        const ol = window.ol;
        const center = ol.proj.fromLonLat(hasPoint ? [longitude, latitude] : [108.20, 16.05]);
        markerRef.current.setGeometry(hasPoint ? new ol.geom.Point(center) : undefined);
        markerRef.current.get("pulseOverlay")?.setPosition(hasPoint ? center : undefined);
        mapRef.current.getView().setCenter(center);
        mapRef.current.getView().setZoom(hasPoint ? 17 : 5);
    }, [ready, longitude, latitude, hasPoint]);

    return (
        <>
            <style>{`
                .ocean-booking-location-pulse {
                    position: relative;
                    width: 20px;
                    height: 20px;
                    pointer-events: none;
                }
                .ocean-booking-location-pulse::before,
                .ocean-booking-location-pulse::after {
                    content: "";
                    position: absolute;
                    inset: 0;
                    border-radius: 50%;
                    border: 1.5px solid rgba(37, 99, 235, 0.65);
                    background: transparent;
                    animation: ocean-booking-location-wave 2.4s ease-out infinite;
                }
                .ocean-booking-location-pulse::after {
                    animation-delay: 1.2s;
                }
                @keyframes ocean-booking-location-wave {
                    0% { transform: scale(1); opacity: 0.8; }
                    100% { transform: scale(2.8); opacity: 0; }
                }
                @media (prefers-reduced-motion: reduce) {
                    .ocean-booking-location-pulse::before,
                    .ocean-booking-location-pulse::after { animation: none; opacity: 0; }
                }
            `}</style>
            <div ref={targetRef} className="h-full w-full" />
            {!ready && <div className="absolute inset-0 flex items-center justify-center bg-[#F3F7FB] text-[11px] font-semibold text-[#587C8D]">
                {failed ? "Không tải được bản đồ. Bạn vẫn có thể chọn địa chỉ." : "Đang tải bản đồ..."}
            </div>}
        </>
    );
}

// Đồng bộ ngưỡng lọc GPS với ServiceBookingMap.
const MAX_ACCEPTED_ACCURACY_METERS = 500;
const SUSPICIOUS_JUMP_METERS = 1000;
const MAX_ACCURACY_FOR_BIG_JUMP = 100;
const calculateDistanceMeters = (lon1, lat1, lon2, lat2) => {
    const rad = value => value * Math.PI / 180;
    const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 +
        Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
};
let bookingGpsRequest;
const getBookingBrowserLocation = () => {
    if (!bookingGpsRequest) {
        bookingGpsRequest = new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(({ coords }) => resolve({
                longitude: Number(coords.longitude), latitude: Number(coords.latitude), accuracy: Number(coords.accuracy),
            }), reject, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
        }).finally(() => { bookingGpsRequest = null; });
    }
    return bookingGpsRequest;
};

// GPS gan nhat chi dung de xem truoc; chi GPS moi duoc xac minh dia chi moi duoc tu chon.
const readLastKnownGps = () => {
    try {
        const saved = JSON.parse(localStorage.getItem("userLocation") || "null");
        if (!saved || saved.latitude == null || saved.longitude == null) return null;
        const latitude = Number(saved.latitude);
        const longitude = Number(saved.longitude);
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
            Math.abs(latitude) > 90 || Math.abs(longitude) > 180 ||
            (latitude === 0 && longitude === 0)) return null;
        return { latitude, longitude };
    } catch {
        return null;
    }
};

function BookingMapPreview({ location, onSelect, onCurrentLocationResolved, disabled }) {
    const confirmed = isValidBookingLocation(location);
    const [gpsPoint, setGpsPoint] = useState(readLastKnownGps);
    const [gpsAddress, setGpsAddress] = useState("");
    const supportsGps =
        Boolean(navigator.geolocation);

    const [gpsLoading, setGpsLoading] =
        useState(
            !confirmed && supportsGps
        );

    const [gpsMessage, setGpsMessage] =
        useState(
            supportsGps
                ? ""
                : "Trình duyệt không hỗ trợ GPS. Hãy chọn địa chỉ."
        );

    const [previousConfirmed, setPreviousConfirmed] =
        useState(confirmed);

    if (previousConfirmed !== confirmed) {

        setPreviousConfirmed(confirmed);

        if (!confirmed) {

            setGpsLoading(supportsGps);

            setGpsMessage(
                supportsGps
                    ? ""
                    : "Trình duyệt không hỗ trợ GPS. Hãy chọn địa chỉ."
            );
        }
    }

    // Chỉ định vị lúc chưa có địa chỉ đã xác nhận.
    useEffect(() => {
        if (confirmed || disabled) return undefined;
        let active = true;
        let controller = null;
        if (!supportsGps) {
            return undefined;
        }

        const resolvePoint = async (point, allowAutoSelect = false) => {
            controller?.abort();
            controller = new AbortController();
            setGpsPoint(point);
            setGpsAddress("");
            setGpsLoading(false);
            try {
                const result = await reverseGeocode({
                    latitude: point.latitude,
                    longitude: point.longitude,
                    signal: controller.signal,
                });
                if (!active || controller.signal.aborted) return;
                const address = result?.formattedAddress || result?.address ||
                    result?.description || result?.name || "";
                const formattedAddress = String(address).trim();
                setGpsAddress(formattedAddress);

                // Chi tu chon GPS vua lay thanh cong, KHONG lay vi tri cache.
                const candidate = {
                    latitude: point.latitude,
                    longitude: point.longitude,
                    serviceAddress: formattedAddress,
                    addressNote: "",
                };
                if (isValidBookingLocation(candidate) && allowAutoSelect) {
                    onCurrentLocationResolved(candidate);
                } else if (!formattedAddress) {
                    setGpsMessage("Chưa xác định được tên địa chỉ. Hãy chọn địa chỉ trên bản đồ.");
                }
            } catch {
                if (active && !controller.signal.aborted) {
                    setGpsMessage("Chưa lấy được tên đường. Bạn có thể chọn địa chỉ.");
                }
            }
        };

        const fallback = (message) => {
            if (!active) return;
            const cached = readLastKnownGps();
            setGpsLoading(false);
            setGpsMessage(cached ? `${message} Đang hiển thị vị trí gần nhất.` : message);
            if (cached) void resolvePoint(cached, false);
        };

        getBookingBrowserLocation().then(point => {
            if (!active) return;
            const { longitude, latitude, accuracy } = point;
            const cached = readLastKnownGps();
            if (!Number.isFinite(longitude) || !Number.isFinite(latitude) ||
                Math.abs(longitude) > 180 || Math.abs(latitude) > 90 ||
                (longitude === 0 && latitude === 0)) {
                fallback("Tọa độ không hợp lệ. Hãy chọn địa chỉ.");
                return;
            }
            if (cached && Number.isFinite(accuracy) && (
                accuracy > MAX_ACCEPTED_ACCURACY_METERS ||
                (accuracy > MAX_ACCURACY_FOR_BIG_JUMP && calculateDistanceMeters(
                    cached.longitude, cached.latitude, longitude, latitude
                ) > SUSPICIOUS_JUMP_METERS)
            )) {
                fallback("Độ chính xác GPS chưa đảm bảo.");
                return;
            }
            try {
                localStorage.setItem("userLocation", JSON.stringify({ longitude, latitude }));
                localStorage.setItem("userLocationMeta", JSON.stringify({
                    accuracy: Number.isFinite(accuracy) ? accuracy : null, savedAt: Date.now(),
                }));
            } catch { /* storage optional */ }
            setGpsMessage("");
            void resolvePoint(point, true);
        }).catch(() => fallback("Không cập nhật được GPS. Hãy chọn địa chỉ nếu cần."));
        return () => { active = false; controller?.abort(); };
    }, [
        confirmed,
        disabled,
        supportsGps,
        onCurrentLocationResolved,
    ]);

    const point = confirmed ? location : gpsPoint;
    const hasPoint = point && Number.isFinite(Number(point.latitude)) &&
        Number.isFinite(Number(point.longitude));
    const address = confirmed ? location.serviceAddress : gpsAddress;

    return (
        <div className="overflow-hidden rounded-xl border border-[#DCE5F1] bg-white">
            <div className="relative h-[160px] overflow-hidden bg-[#F3F7FB] sm:h-[180px]">
                <BookingOpenLayersPreview
                    longitude={Number(point?.longitude)}
                    latitude={Number(point?.latitude)}
                    hasPoint={Boolean(hasPoint)}
                />
                {!hasPoint && gpsLoading && (
                    <div className="pointer-events-none absolute inset-0 z-[2] flex items-center justify-center bg-white/40 text-[11px] font-semibold text-[#587C8D]">
                        Đang xác định vị trí của bạn...
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-2.5 px-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 flex-1 items-start gap-2">
                    <MapPin size={16} className="mt-0.5 shrink-0 text-[#2F416D]" />
                    <div className="min-w-0">
                        <p className="text-[11px] font-bold text-[#203257]">
                            {confirmed ? "Địa điểm thực hiện" : "Vị trí hiện tại · Chưa xác nhận"}
                        </p>
                        <p className="mt-0.5 break-words text-[11px] leading-5 text-[#587C8D]">
                            {address || (gpsLoading ? "Đang lấy địa chỉ..." :
                                gpsMessage || "Chưa xác định được địa chỉ hiện tại.")}
                        </p>
                        {!confirmed && hasPoint && gpsMessage && gpsAddress && (
                            <p className="mt-0.5 text-[10px] text-amber-700">{gpsMessage}</p>
                        )}
                    </div>
                </div>
                <button
                    type="button"
                    disabled={disabled}
                    onClick={onSelect}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#A7C3E4] bg-[#F5F9FF] px-3 py-2 text-[11px] font-bold text-[#2F416D] transition hover:bg-[#EAF3FF] disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <MapPin size={14} />
                    {confirmed ? "Thay đổi địa chỉ" : "Chọn địa chỉ"}
                </button>
            </div>
        </div>
    );
}

function BookingSectionTitle({ icon: Icon, children }) {
    return (
        <div className="mb-3 flex items-center gap-2">
            <Icon size={17} strokeWidth={2} className="shrink-0 text-[#2F416D]" />
            <h2 className="text-[13px] font-extrabold leading-5 text-[#203257]">{children}</h2>
        </div>
    );
}


function ProviderServiceAreas({
    providerId,
    isOutsideArea = false,
}) {
    const MAX_VISIBLE_AREAS = 6;

    const currentProviderId = Number(providerId);

    // =====================================================
    // TRẠNG THÁI HIỂN THỊ
    // =====================================================

    const [expanded, setExpanded] = useState(isOutsideArea);
    const [showAllAreas, setShowAllAreas] = useState(false);
    const [retryKey, setRetryKey] = useState(0);

    // =====================================================
    // DỮ LIỆU KHU VỰC THỰC TẾ
    // =====================================================

    const [data, setData] = useState({
        providerId: isOutsideArea ? currentProviderId : null,
        loading: isOutsideArea && Number.isInteger(currentProviderId) && currentProviderId > 0,
        loaded: false,
        areas: [],
        error: "",
    });

    // =====================================================
    // TỰ ĐỘNG MỞ KHI ĐỊA CHỈ NGOÀI KHU VỰC
    //
    // Trong khu vực: mặc định thu gọn.
    // Ngoài khu vực: tự động mở.
    // Khách vẫn có thể đóng/mở thủ công.
    // =====================================================

    const areaVisibilityKey =
        JSON.stringify([
            isOutsideArea,
            currentProviderId,
        ]);

    const [
        previousAreaVisibilityKey,
        setPreviousAreaVisibilityKey,
    ] = useState(areaVisibilityKey);

    if (
        previousAreaVisibilityKey !==
        areaVisibilityKey
    ) {

        setPreviousAreaVisibilityKey(
            areaVisibilityKey
        );

        setExpanded(isOutsideArea);

        setShowAllAreas(false);
    }

    const areaRequestKey =
        JSON.stringify([
            expanded,
            currentProviderId,
            retryKey,
        ]);

    const [
        previousAreaRequestKey,
        setPreviousAreaRequestKey,
    ] = useState(areaRequestKey);

    if (
        previousAreaRequestKey !==
        areaRequestKey
    ) {

        setPreviousAreaRequestKey(
            areaRequestKey
        );

        if (
            expanded &&
            Number.isInteger(currentProviderId) &&
            currentProviderId > 0
        ) {

            setData({

                providerId:
                    currentProviderId,

                loading: true,

                loaded: false,

                areas: [],

                error: "",
            });
        }
    }

    // =====================================================
    // LẤY DANH SÁCH KHU VỰC
    // =====================================================

    useEffect(() => {
        if (
            !expanded ||
            !Number.isInteger(currentProviderId) ||
            currentProviderId <= 0
        ) {
            return;
        }

        const controller =
            new AbortController();

        let disposed = false;

        const loadAreas = async () => {
            try {
                const areas = await getProviderServiceAreas(
                    currentProviderId,
                    controller.signal
                );

                if (disposed) return;

                if (!Array.isArray(areas)) {
                    throw new Error(
                        "Dữ liệu khu vực không hợp lệ."
                    );
                }

                // Chỉ nhận các khu vực đang hoạt động.
                // Hỗ trợ tên field boolean do Jackson trả về.
                const activeAreas = areas.filter(
                    (area) =>
                        area?.isActive === true ||
                        area?.active === true
                );

                setData({
                    providerId: currentProviderId,
                    loading: false,
                    loaded: true,
                    areas: activeAreas,
                    error: "",
                });
            } catch (error) {
                if (
                    disposed ||
                    controller.signal.aborted ||
                    error?.code === "ERR_CANCELED"
                ) {
                    return;
                }

                setData({
                    providerId: currentProviderId,
                    loading: false,
                    loaded: false,
                    areas: [],
                    error:
                        "Không tải được khu vực phục vụ. Vui lòng thử lại.",
                });
            }
        };

        void loadAreas();

        return () => {
            disposed = true;
            controller.abort();
        };
    }, [expanded, currentProviderId, retryKey]);

    const isCurrentData =
        data.providerId === currentProviderId;

    // =====================================================
    // NHÓM PHƯỜNG/XÃ THEO TỈNH/THÀNH PHỐ
    // =====================================================

    const groupedAreas = useMemo(() => {
        if (!isCurrentData || !data.loaded) {
            return [];
        }

        const provinceMap = new Map();

        data.areas.forEach((area) => {
            if (
                !area?.provinceCode ||
                !area?.communeCode
            ) {
                return;
            }

            const provinceCode = String(
                area.provinceCode
            );

            const communeCode = String(
                area.communeCode
            );

            if (!provinceMap.has(provinceCode)) {
                provinceMap.set(provinceCode, {
                    code: provinceCode,
                    name:
                        area.provinceName ||
                        "Chưa xác định tỉnh/thành phố",
                    communes: new Map(),
                });
            }

            const province = provinceMap.get(
                provinceCode
            );

            province.communes.set(
                communeCode,
                area.communeName ||
                "Chưa xác định phường/xã"
            );
        });

        return Array.from(provinceMap.values()).map(
            (province) => ({
                code: province.code,
                name: province.name,
                communes: Array.from(
                    province.communes.entries()
                ).map(([code, name]) => ({
                    code,
                    name,
                })),
            })
        );
    }, [data, isCurrentData]);

    // =====================================================
    // GIỚI HẠN DANH SÁCH BAN ĐẦU
    // =====================================================

    const totalAreas = groupedAreas.reduce(
        (total, province) =>
            total + province.communes.length,
        0
    );

    const hiddenAreaCount = Math.max(
        totalAreas - MAX_VISIBLE_AREAS,
        0
    );

    const visibleGroupedAreas = useMemo(() => {
        if (showAllAreas) {
            return groupedAreas;
        }

        let remaining = MAX_VISIBLE_AREAS;

        return groupedAreas
            .map((province) => {
                const communes =
                    province.communes.slice(
                        0,
                        remaining
                    );

                remaining -= communes.length;

                return {
                    ...province,
                    communes,
                };
            })
            .filter(
                (province) =>
                    province.communes.length > 0
            );
    }, [groupedAreas, showAllAreas]);

    // =====================================================
    // GIAO DIỆN
    // =====================================================

    return (
        <div
            className={`
                mt-2 overflow-hidden rounded-xl border
                transition-colors duration-200
                ${isOutsideArea
                    ? "border-[#E9AAAA] bg-[#FFF8F8]"
                    : "border-[#DCE5F1] bg-white"
                }
            `}
        >
            {/* =========================================
                HEADER KHU VỰC PHỤC VỤ
            ========================================= */}

            <button
                type="button"
                aria-expanded={expanded}
                onClick={() => {
                    setExpanded((current) => !current);
                    setShowAllAreas(false);
                }}
                className={`
                    flex w-full items-center gap-2.5
                    px-3 py-2.5 text-left
                    transition-colors duration-200
                    ${isOutsideArea
                        ? "hover:bg-[#FFF0F0]"
                        : "hover:bg-[#F8FAFD]"
                    }
                `}
            >
                {/* ICON */}

                <span
                    className={`
                        flex h-9 w-9 shrink-0
                        items-center justify-center
                        rounded-lg
                        ${isOutsideArea
                            ? "bg-[#FCE9E9] text-[#B42318]"
                            : "bg-[#F1F5F9] text-[#587C8D]"
                        }
                    `}
                >
                    <MapPinned
                        size={17}
                        strokeWidth={2}
                    />
                </span>

                {/* NỘI DUNG */}

                <span className="min-w-0 flex-1">
                    <span
                        className={`
                            block text-[12px] font-bold
                            leading-5
                            ${isOutsideArea
                                ? "text-[#B42318]"
                                : "text-[#203257]"
                            }
                        `}
                    >
                        Khu vực phục vụ
                    </span>

                    <span
                        className={`
                            mt-0.5 block
                            text-[10px] leading-4
                            ${isOutsideArea
                                ? "text-[#AA5555]"
                                : "text-[#71829E]"
                            }
                        `}
                    >
                        {isOutsideArea
                            ? "Chọn địa chỉ trong các khu vực bên dưới"
                            : "Các phường, xã nhà cung cấp nhận dịch vụ"}
                    </span>
                </span>

                {/* THAO TÁC MỞ / ĐÓNG */}

                <span
                    className={`
                        inline-flex shrink-0 items-center
                        gap-1 rounded-lg border
                        px-2.5 py-1.5
                        text-[11px] font-semibold
                        ${isOutsideArea
                            ? "border-[#E9AAAA] bg-white text-[#B42318]"
                            : "border-[#DCE5F1] bg-[#F8FAFD] text-[#2F416D]"
                        }
                    `}
                >
                    {expanded ? "Thu gọn" : "Xem"}

                    <ChevronDown
                        size={14}
                        className={`
                            transition-transform duration-200
                            ${expanded ? "rotate-180" : ""}
                        `}
                    />
                </span>
            </button>

            {/* =========================================
                NỘI DUNG MỞ RỘNG
            ========================================= */}

            {expanded && (
                <div className="border-t border-[#E8EEF5] bg-white px-3 py-3">

                    {/* ĐANG TẢI */}

                    {(!isCurrentData || data.loading) && (
                        <p
                            role="status"
                            className="text-[11px] text-[#587C8D]"
                        >
                            Đang tải khu vực phục vụ...
                        </p>
                    )}

                    {/* LỖI API */}

                    {isCurrentData &&
                        !data.loading &&
                        data.error && (
                            <div className="flex items-center justify-between gap-3">
                                <p
                                    role="alert"
                                    className="text-[11px] text-[#B42318]"
                                >
                                    {data.error}
                                </p>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setRetryKey(
                                            (value) => value + 1
                                        )
                                    }
                                    className="shrink-0 rounded-lg border border-[#DCE5F1] px-2.5 py-1.5 text-[10px] font-semibold text-[#2F416D] hover:bg-[#F8FAFD]"
                                >
                                    Thử lại
                                </button>
                            </div>
                        )}

                    {/* CHƯA CÓ KHU VỰC */}

                    {isCurrentData &&
                        data.loaded &&
                        !data.loading &&
                        !data.error &&
                        groupedAreas.length === 0 && (
                            <p className="text-[11px] text-[#71829E]">
                                Nhà cung cấp chưa có khu vực phục vụ đang hoạt động.
                            </p>
                        )}

                    {/* DANH SÁCH KHU VỰC */}

                    {isCurrentData &&
                        data.loaded &&
                        !data.loading &&
                        !data.error &&
                        groupedAreas.length > 0 && (
                            <>
                                <div className="space-y-3">
                                    {visibleGroupedAreas.map(
                                        (province) => (
                                            <div
                                                key={province.code}
                                            >
                                                {/* TỈNH / THÀNH PHỐ */}

                                                <div className="mb-2 flex items-center gap-1.5">
                                                    <MapPin
                                                        size={13}
                                                        className="shrink-0 text-[#587C8D]"
                                                    />

                                                    <span className="text-[11px] font-bold text-[#203257]">
                                                        {province.name}
                                                    </span>

                                                    <span className="rounded-full bg-[#EDF3F8] px-2 py-0.5 text-[9px] font-semibold text-[#587C8D]">
                                                        {
                                                            province.communes.length
                                                        }
                                                    </span>
                                                </div>

                                                {/* PHƯỜNG / XÃ */}

                                                <div className="flex flex-wrap gap-1.5">
                                                    {province.communes.map(
                                                        (commune) => (
                                                            <span
                                                                key={commune.code}
                                                                className="
                                                                    rounded-md
                                                                    border border-[#DCE5F1]
                                                                    bg-[#F8FAFD]
                                                                    px-2.5 py-1.5
                                                                    text-[11px]
                                                                    font-medium
                                                                    text-[#2F416D]
                                                                "
                                                            >
                                                                {commune.name}
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                            </div>
                                        )
                                    )}
                                </div>

                                {/* XEM THÊM / THU GỌN */}

                                {hiddenAreaCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowAllAreas(
                                                (current) => !current
                                            )
                                        }
                                        className="
                                            mt-3 flex w-full items-center
                                            justify-center gap-1.5
                                            rounded-lg border border-[#DCE5F1]
                                            bg-[#F8FAFD]
                                            px-3 py-2
                                            text-[11px] font-semibold
                                            text-[#2F416D]
                                            transition-colors
                                            hover:border-[#CBD9E6]
                                            hover:bg-[#EDF3FB]
                                        "
                                    >
                                        {showAllAreas
                                            ? "Thu gọn danh sách"
                                            : `Xem thêm ${hiddenAreaCount} khu vực`}

                                        <ChevronDown
                                            size={14}
                                            className={`
                                                transition-transform
                                                ${showAllAreas
                                                    ? "rotate-180"
                                                    : ""
                                                }
                                            `}
                                        />
                                    </button>
                                )}
                            </>
                        )}
                </div>
            )}
        </div>
    );
}


// =====================================================
// TRANG XÁC NHẬN ĐẶT DỊCH VỤ
// =====================================================

export default function BookingPage() {
    const navigate = useNavigate();
    const { state } = useLocation();
    const { user } = useAuth();

    const {
        serviceId,
        serviceName,
        serviceImage,
        providerId,
        providerName,
        packageId,
        packageName,
        packagePrice,
        finalPrice,
        hasDiscount: stateHasDiscount,
        discountScope,
        discountType,
        discountValue,
        serviceCategoryName,
        durationMinutes,
        note,
        providerType,
        providerUserId,
    } = state || {};

    // =====================================================
    // THÔNG TIN KHÁCH HÀNG
    // =====================================================

    const [name, setName] =
        useState(user?.fullName || "");

    const [phone, setPhone] =
        useState(user?.phone || "");

    const [email, setEmail] =
        useState(user?.email || "");

    const [payMethod, setPayMethod] = useState("CASH");
    const [petNote, setPetNote] = useState(note || "");

    const [bookingType, setBookingType] = useState(() =>
        state?.initialBookingType === "SCHEDULED"
            ? "SCHEDULED"
            : "INSTANT"
    );

    const [selectedDate, setSelectedDate] = useState("");
    const [selectedTime, setSelectedTime] = useState("");
    const [calendarMonth, setCalendarMonth] = useState(() => {
        const [year, month] = getBookingTodayKey().split("-").map(Number);
        return new Date(year, month - 1, 1);
    });
    const [scheduleChecking, setScheduleChecking] = useState(false);
    const [scheduleValid, setScheduleValid] = useState(false);
    const [scheduleMessage, setScheduleMessage] = useState("");

    // CUSTOMER ONLY: ket qua kiem tra tung o gio bang API Provider HIEN CO.
    // Khong thay doi logic Provider va khong cho khach doi durationMinutes.
    const [slotCheck, setSlotCheck] = useState({
        key: "",
        loading: false,
        values: {},
    });

    // =====================================================
    // ĐIỀU KHOẢN ĐẶT DỊCH VỤ
    // =====================================================

    const [agreed, setAgreed] = useState(false);
    const [terms, setTerms] = useState(null);
    const [termsLoading, setTermsLoading] = useState(true);
    const [termsError, setTermsError] = useState("");
    const [termsModalOpen, setTermsModalOpen] = useState(false);

    // =====================================================
    // ĐIỂM UY TÍN
    // =====================================================

    const [reputation, setReputation] = useState(null);
    const [reputationLoading, setReputationLoading] = useState(true);
    const [bookingError, setBookingError] = useState("");

    // =====================================================
    // TRẠNG THÁI ĐẶT DỊCH VỤ
    // =====================================================
    const [submitting, setSubmitting] = useState(false);
    const submittingRef = useRef(false);
    const [submitted, setSubmitted] = useState(false);
    const [bookingResult, setBookingResult] = useState(null);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [paymentStatus, setPaymentStatus] = useState("UNPAID");
    const [paymentStatusReady, setPaymentStatusReady] = useState(false);
    const [bookingLiveStatus, setBookingLiveStatus] = useState("PENDING");

    // =====================================================
    // ĐỒNG BỘ TRẠNG THÁI THANH TOÁN TỪ BACKEND
    // =====================================================

    useEffect(() => {
        if (!submitted || payMethod !== "SEPAY" || !bookingResult?.bookingId) {
            return;
        }

        let disposed = false;
        let activeRequest = false;

        const syncPayment = async () => {
            if (activeRequest || disposed) return;
            activeRequest = true;
            try {
                const payment = await getPaymentByBookingId(
                    bookingResult.bookingId
                );
                if (disposed) return;
                const status = String(payment?.status || "").toUpperCase();
                if (status) {
                    setPaymentStatus(status);
                    setPaymentStatusReady(true);
                }
            } catch (error) {
                // Không cho phép thanh toán lại khi chưa xác minh được trạng thái.
                console.error("GET PAYMENT STATUS ERROR:", error);
            } finally {
                activeRequest = false;
            }
        };

        syncPayment();
        const intervalId = window.setInterval(syncPayment, 4000);
        const onFocus = () => syncPayment();
        window.addEventListener("focus", onFocus);

        return () => {
            disposed = true;
            window.clearInterval(intervalId);
            window.removeEventListener("focus", onFocus);
        };
    }, [submitted, payMethod, bookingResult?.bookingId, paymentModalOpen]);

    // =====================================================
    // ĐỊA CHỈ THỰC HIỆN DỊCH VỤ
    // =====================================================

    const [locationModalOpen, setLocationModalOpen] = useState(false);
    const [selectedLocation, setSelectedLocation] = useState(null);
    const [locationRestored, setLocationRestored] = useState(false);
    // GPS moi duoc xac minh ten dia chi; khong dung GPS cache de tao booking.
    const [gpsLocationCandidate, setGpsLocationCandidate] = useState(null);
    const [areaCheck, setAreaCheck] = useState({
        key: "",
        status: "idle",
        result: null,
        error: "",
    });

    const locationStorageKey = user?.authId
        ? `ocean_booking_location_${user.authId}`
        : null;

    const [
        previousLocationStorageKey,
        setPreviousLocationStorageKey,
    ] = useState(locationStorageKey);

    if (
        previousLocationStorageKey !==
        locationStorageKey
    ) {

        setPreviousLocationStorageKey(
            locationStorageKey
        );

        setLocationRestored(false);

        setSelectedLocation(null);

        setGpsLocationCandidate(null);
    }

    // =====================================================
    // KHÓA LƯU ĐỊA CHỈ
    // =====================================================


    // =====================================================
    // KHÓA LƯU ĐỒNG Ý ĐIỀU KHOẢN
    //
    // Phân biệt theo:
    // - Khách hàng
    // - Nhà cung cấp
    // - Dịch vụ
    // - Gói đã chọn
    // =====================================================

    const termsStorageKey =
        user?.authId &&
            providerId != null &&
            serviceId != null &&
            packageId != null
            ? [
                "ocean_booking_terms",
                user.authId,
                providerId,
                serviceId,
                packageId,
            ].join("_")
            : null;

    // =====================================================
    // CUỘN LÊN ĐẦU TRANG
    // =====================================================

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    // =====================================================
    // THÔNG TIN TÀI KHOẢN
    // =====================================================

    const accountInfoKey =
        JSON.stringify([
            user?.authId ?? null,
            user?.fullName || "",
            user?.phone || "",
            user?.email || "",
        ]);

    const [
        previousAccountInfoKey,
        setPreviousAccountInfoKey,
    ] = useState(accountInfoKey);

    if (
        previousAccountInfoKey !==
        accountInfoKey
    ) {

        setPreviousAccountInfoKey(
            accountInfoKey
        );

        setName(
            user?.fullName || ""
        );

        setPhone(
            user?.phone || ""
        );

        setEmail(
            user?.email || ""
        );
    }

    useEffect(() => {

        if (!locationStorageKey) {
            return;
        }

        let active = true;

        const timer = window.setTimeout(() => {

            if (!active) {
                return;
            }

            try {

                const parsedLocation =
                    readSessionJson(
                        locationStorageKey
                    );

                if (!parsedLocation) {
                    return;
                }

                if (
                    isValidBookingLocation(
                        parsedLocation
                    )
                ) {

                    setSelectedLocation({

                        latitude:
                            Number(
                                parsedLocation.latitude
                            ),

                        longitude:
                            Number(
                                parsedLocation.longitude
                            ),

                        serviceAddress:
                            parsedLocation.serviceAddress.trim(),

                        addressNote:
                            parsedLocation.addressNote || "",
                    });

                } else {

                    removeSessionItem(
                        locationStorageKey
                    );
                }

            } finally {

                if (active) {

                    setLocationRestored(true);
                }
            }

        }, 0);

        return () => {

            active = false;

            window.clearTimeout(timer);
        };

    }, [locationStorageKey]);

    // =====================================================
    // AUTO SELECT VERIFIED GPS LOCATION
    // =====================================================

    const canAutoSelectGps =

        locationRestored &&

        !selectedLocation &&

        isValidBookingLocation(
            gpsLocationCandidate
        ) &&

        Boolean(locationStorageKey);


    if (canAutoSelectGps) {

        setSelectedLocation({

            latitude:
                Number(
                    gpsLocationCandidate.latitude
                ),

            longitude:
                Number(
                    gpsLocationCandidate.longitude
                ),

            serviceAddress:
                gpsLocationCandidate.serviceAddress.trim(),

            addressNote: "",
        });
    }


    useEffect(() => {

        if (
            !locationRestored ||
            !locationStorageKey ||
            submitted ||
            !isValidBookingLocation(selectedLocation)
        ) {
            return;
        }

        saveSessionJson(
            locationStorageKey,
            selectedLocation
        );

    }, [
        locationRestored,
        locationStorageKey,
        selectedLocation,
        submitted,
    ]);

    // =====================================================
    // LƯU ĐỊA CHỈ KHÁCH XÁC NHẬN
    // =====================================================

    const handleConfirmLocation = (value) => {
        if (!isValidBookingLocation(value)) {
            alert("Địa chỉ thực hiện dịch vụ không hợp lệ.");
            return;
        }

        const locationData = {
            latitude: Number(value.latitude),
            longitude: Number(value.longitude),
            serviceAddress: value.serviceAddress.trim(),
            addressNote: value.addressNote || "",
        };

        setSelectedLocation(locationData);

        saveSessionJson(
            locationStorageKey,
            locationData
        );

        setLocationModalOpen(false);
    };

    // =====================================================
    // XÓA ĐỊA CHỈ LƯU TẠM
    // =====================================================

    const clearSavedLocation = () => {
        removeSessionItem(locationStorageKey);
    };

    // =====================================================
    // LẤY ĐIỂM UY TÍN
    // =====================================================

    useEffect(() => {
        let cancelled = false;
        const controller = new AbortController();

        const loadReputation = async () => {
            if (!user?.authId) {
                setReputationLoading(false);
                setBookingError(
                    "Không tìm thấy thông tin tài khoản."
                );
                return;
            }

            try {
                setReputationLoading(true);
                setBookingError("");

                const data = await getCustomerReputation(
                    user.authId,
                    { signal: controller.signal }
                );

                if (cancelled) return;

                setReputation(data);

                if (data?.codAllowed === false) {
                    setPayMethod((current) =>
                        current === "CASH"
                            ? "SEPAY"
                            : current
                    );
                }
            } catch (error) {
                if (cancelled) return;

                console.error(
                    "LOAD REPUTATION ERROR:",
                    error
                );

                setReputation(null);

                setBookingError(
                    "Không thể kiểm tra quyền đặt dịch vụ."
                );
            } finally {
                if (!cancelled) {
                    setReputationLoading(false);
                }
            }
        };

        loadReputation();

        return () => {
            cancelled = true;
            controller.abort();
        };
    }, [user?.authId]);

    // =====================================================
    // LẤY VÀ KHÔI PHỤC ĐIỀU KHOẢN
    //
    // Không tự đặt agreed = false sau khi
    // tải API thành công.
    //
    // Chỉ giữ tick khi:
    // - Đã xác nhận trước đó
    // - Đúng phiên bản hiện hành
    // - Đúng nội dung điều khoản
    // =====================================================

    useEffect(() => {
        let cancelled = false;

        const loadTerms = async () => {
            try {
                setTermsLoading(true);
                setTermsError("");

                const data = await getCurrentBookingTerms();

                if (cancelled) return;

                if (
                    data?.type !== "BOOKING_NOW" ||
                    !data?.version ||
                    !data?.content
                ) {
                    throw new Error(
                        "Dữ liệu điều khoản không hợp lệ."
                    );
                }

                setTerms(data);

                const savedAcceptance = readSessionJson(
                    termsStorageKey
                );

                const isAccepted =
                    savedAcceptance?.accepted === true &&
                    savedAcceptance?.type === data.type &&
                    savedAcceptance?.version === data.version &&
                    savedAcceptance?.content === data.content;

                setAgreed(isAccepted);

                if (
                    termsStorageKey &&
                    savedAcceptance &&
                    !isAccepted
                ) {
                    removeSessionItem(termsStorageKey);
                }
            } catch (error) {
                if (cancelled) return;

                console.error(
                    "LOAD BOOKING TERMS ERROR:",
                    error
                );

                setTerms(null);
                setAgreed(false);

                setTermsError(
                    "Không tải được điều khoản. Vui lòng tải lại trang."
                );
            } finally {
                if (!cancelled) {
                    setTermsLoading(false);
                }
            }
        };

        loadTerms();

        return () => {
            cancelled = true;
        };
    }, [termsStorageKey]);

    // =====================================================
    // GIÁ DỊCH VỤ
    // =====================================================

    const originalPrice = parsePrice(packagePrice);

    const discountedPrice = parsePrice(finalPrice);

    const hasDiscount =
        Boolean(stateHasDiscount) &&
        originalPrice > discountedPrice &&
        discountedPrice >= 0;

    const discountAmount = hasDiscount
        ? originalPrice - discountedPrice
        : 0;

    const serviceFinal = hasDiscount
        ? discountedPrice
        : originalPrice;

    const totalFinal = serviceFinal;

    // =====================================================
    // ĐIỀU KIỆN ĐẶT DỊCH VỤ
    // =====================================================

    const isBookingBlocked =
        reputation?.bookingBlocked === true;

    const isCodAllowed =
        reputation?.codAllowed !== false;

    const hasValidBookingData =
        Boolean(serviceId) &&
        Boolean(providerId) &&
        Boolean(packageId) &&
        totalFinal > 0;

    const hasValidLocation =
        locationRestored &&
        isValidBookingLocation(selectedLocation);


    // =====================================================
    // KEY CỦA LẦN KIỂM TRA KHU VỰC HIỆN TẠI
    // =====================================================

    const areaLatitude =
        hasValidLocation
            ? Number(selectedLocation.latitude)
            : null;

    const areaLongitude =
        hasValidLocation
            ? Number(selectedLocation.longitude)
            : null;


    const areaCheckKey =
        hasValidLocation && providerId

            ? [
                providerId,
                areaLatitude,
                areaLongitude,
            ].join("|")

            : "";


    if (areaCheck.key !== areaCheckKey) {

        setAreaCheck({

            key: areaCheckKey,

            status:
                areaCheckKey
                    ? "checking"
                    : "idle",

            result: null,

            error: "",
        });
    }

    // =====================================================
    // TỰ ĐỘNG KIỂM TRA KHU VỰC KHI ĐỔI ĐỊA ĐIỂM
    // =====================================================

    // =====================================================
    // TỰ ĐỘNG KIỂM TRA KHU VỰC KHI ĐỔI ĐỊA ĐIỂM
    // =====================================================

    useEffect(() => {

        if (!areaCheckKey) {
            return;
        }

        const controller =
            new AbortController();

        let disposed = false;


        checkProviderServiceArea({

            providerId,

            latitude: areaLatitude,

            longitude: areaLongitude,

            signal:
                controller.signal,
        })

            .then((result) => {

                if (
                    disposed ||
                    controller.signal.aborted
                ) {
                    return;
                }

                if (
                    result?.serviceable === true
                ) {

                    setAreaCheck({

                        key: areaCheckKey,

                        status: "allowed",

                        result,

                        error: "",
                    });

                } else {

                    setAreaCheck({

                        key: areaCheckKey,

                        status: "blocked",

                        result,

                        error:
                            result?.message ||
                            "Nhà cung cấp không phục vụ tại địa điểm này.",
                    });
                }
            })

            .catch((error) => {

                if (
                    disposed ||
                    controller.signal.aborted ||
                    error?.code === "ERR_CANCELED"
                ) {
                    return;
                }

                const message =

                    error?.response?.data?.message ||

                    error?.response?.data?.detail ||

                    "Không thể kiểm tra khu vực phục vụ. Vui lòng thử lại.";


                setAreaCheck({

                    key: areaCheckKey,

                    status: "error",

                    result: null,

                    error: message,
                });
            });


        return () => {

            disposed = true;

            controller.abort();
        };

    }, [
        areaCheckKey,
        providerId,
        areaLatitude,
        areaLongitude,
    ]);

    const hasAcceptedTerms =
        agreed &&
        Boolean(terms?.version) &&
        !termsLoading &&
        !termsError;

    // Tạo dữ liệu lịch hẹn gửi Backend.
    const scheduledTime = bookingType === "SCHEDULED" && selectedDate && selectedTime
        ? `${selectedDate}T${selectedTime}:00` : null;
    const hasValidSchedule = bookingType === "INSTANT" ||
        (Boolean(scheduledTime) && scheduleValid && !scheduleChecking);
    const normalizedProviderType = String(providerType || "").toUpperCase();
    const scheduleProviderId = Number(providerUserId);

    const isIndividualProvider =
        normalizedProviderType === "INDIVIDUAL";

    const canCheckInstantAvailability =

        isIndividualProvider &&

        Boolean(providerId) &&

        Number.isInteger(
            Number(durationMinutes)
        ) &&

        Number(durationMinutes) > 0;


    const instantAvailabilityKey =
        JSON.stringify([
            isIndividualProvider,
            providerId,
            durationMinutes,
        ]);


    const [
        instantAvailability,
        setInstantAvailability,
    ] = useState(null);

    const [
        instantAvailabilityLoading,
        setInstantAvailabilityLoading,
    ] = useState(
        canCheckInstantAvailability
    );

    const [
        previousInstantAvailabilityKey,
        setPreviousInstantAvailabilityKey,
    ] = useState(instantAvailabilityKey);


    if (
        previousInstantAvailabilityKey !==
        instantAvailabilityKey
    ) {

        setPreviousInstantAvailabilityKey(
            instantAvailabilityKey
        );

        setInstantAvailability(null);

        setInstantAvailabilityLoading(
            canCheckInstantAvailability
        );
    }

    useEffect(() => {
        if (!canCheckInstantAvailability) {
            return;
        }

        let active = true;

        let activeRequest = false;

        const controller =
            new AbortController();

        const checkAvailability = async () => {

            if (
                !active ||
                activeRequest
            ) {
                return;
            }

            const duration =
                Number(durationMinutes);

            activeRequest = true;

            try {

                const result =
                    await getInstantAvailability(
                        providerId,
                        duration,
                        {
                            signal:
                                controller.signal,
                        }
                    );

                if (
                    !active ||
                    controller.signal.aborted
                ) {
                    return;
                }

                const available =
                    result?.available === true;

                setInstantAvailability({

                    ...result,

                    available,
                });

                if (!available) {

                    setBookingType((current) =>

                        current === "INSTANT"

                            ? "SCHEDULED"

                            : current
                    );
                }

            } catch (error) {

                if (
                    !active ||
                    controller.signal.aborted ||
                    error?.code === "ERR_CANCELED"
                ) {
                    return;
                }

                console.error(
                    "INSTANT AVAILABILITY ERROR:",
                    error
                );

                setInstantAvailability({

                    available: false,

                    reason:
                        "Không thể kiểm tra lịch bận. Vui lòng thử lại.",
                });

                setBookingType((current) =>

                    current === "INSTANT"

                        ? "SCHEDULED"

                        : current
                );

            } finally {

                activeRequest = false;

                if (
                    active &&
                    !controller.signal.aborted
                ) {

                    setInstantAvailabilityLoading(false);
                }
            }
        };

        void checkAvailability();

        const intervalId = window.setInterval(
            checkAvailability,
            15000
        );

        const handleFocus = () => {
            void checkAvailability();
        };

        window.addEventListener("focus", handleFocus);

        return () => {

            active = false;

            controller.abort();

            window.clearInterval(intervalId);

            window.removeEventListener(
                "focus",
                handleFocus
            );
        };
    }, [
        providerId,
        durationMinutes,
        canCheckInstantAvailability,
    ]);

    const isInstantBlocked =
        isIndividualProvider &&
        (
            instantAvailabilityLoading ||
            instantAvailability?.available !== true
        );


    // =====================================================
    // PROVIDER TỔ CHỨC - KIỂM TRA GIỜ HOẠT ĐỘNG
    // =====================================================

    const isOrganizationProvider =
        normalizedProviderType === "ORGANIZATION";

    const canCheckOrganizationOpen =

        isOrganizationProvider &&

        Number.isInteger(
            scheduleProviderId
        ) &&

        scheduleProviderId > 0;


    const organizationOpenKey =
        JSON.stringify([
            isOrganizationProvider,
            scheduleProviderId,
        ]);


    const [
        organizationCurrentOpen,
        setOrganizationCurrentOpen,
    ] = useState(null);

    const [
        organizationOpenLoading,
        setOrganizationOpenLoading,
    ] = useState(
        canCheckOrganizationOpen
    );

    const [
        previousOrganizationOpenKey,
        setPreviousOrganizationOpenKey,
    ] = useState(organizationOpenKey);


    if (
        previousOrganizationOpenKey !==
        organizationOpenKey
    ) {

        setPreviousOrganizationOpenKey(
            organizationOpenKey
        );

        setOrganizationCurrentOpen(null);

        setOrganizationOpenLoading(
            canCheckOrganizationOpen
        );
    }

    useEffect(() => {
        if (!canCheckOrganizationOpen) {
            return;
        }

        let active = true;
        let activeRequest = false;

        const checkOrganizationOpen = async () => {
            if (!active || activeRequest) return;
            activeRequest = true;

            try {
                const result = await getProviderCurrentOpenStatus(
                    scheduleProviderId
                );

                if (!active) return;

                const isOpen = result === true || result === "true";
                setOrganizationCurrentOpen(isOpen);

                if (!isOpen) {
                    setBookingType(current =>
                        current === "INSTANT" ? "SCHEDULED" : current
                    );
                }
            } catch (error) {
                if (!active) return;

                console.error("CHECK ORGANIZATION OPEN ERROR:", error);
                setOrganizationCurrentOpen(null);
                setBookingType(current =>
                    current === "INSTANT" ? "SCHEDULED" : current
                );
            } finally {
                activeRequest = false;
                if (active) setOrganizationOpenLoading(false);
            }
        };

        void checkOrganizationOpen();

        const refreshOrganizationOpen = () => {
            if (!active || activeRequest) return;
            setOrganizationOpenLoading(true);
            void checkOrganizationOpen();
        };

        const intervalId = window.setInterval(refreshOrganizationOpen, 30000);
        window.addEventListener("focus", refreshOrganizationOpen);

        return () => {
            active = false;
            window.clearInterval(intervalId);
            window.removeEventListener("focus", refreshOrganizationOpen);
        };
    }, [canCheckOrganizationOpen, scheduleProviderId]);

    // Provider tổ chức chỉ được Đặt ngay khi đang mở cửa.
    const isOrganizationInstantBlocked =
        isOrganizationProvider &&
        (
            organizationOpenLoading ||
            organizationCurrentOpen !== true
        );

    // Hai loại Provider có điều kiện riêng.
    const isInstantBookingUnavailable =
        isInstantBlocked ||
        isOrganizationInstantBlocked;


    const isValidSlotLocally = (dateKey, time) => {
        if (!dateKey || !Number.isFinite(Number(durationMinutes)) ||
            Number(durationMinutes) <= 0) return false;
        const start = parseScheduleDateTime(`${dateKey}T${time}:00`);
        if (!start || start.getTime() <= Date.now()) return false;
        const [hour, minute] = time.split(":").map(Number);
        return hour * 60 + minute + Number(durationMinutes) <= 1440;
    };

    // Key kem provider/ngay/thoi luong: khong dung ket qua cu khi doi goi/ngay.
    const slotCheckKey = [
        scheduleProviderId, selectedDate, Number(durationMinutes), normalizedProviderType,
    ].join("|");

    // =====================================================
    // CUSTOMER - DANH SACH GIO KHA DUNG CUA TO CHUC
    // Mot request/ngay/goi; giu nguyen luong Provider ca nhan.
    // =====================================================
    const canLoadAvailableSlots =
        bookingType === "SCHEDULED" &&
        Boolean(selectedDate) &&
        normalizedProviderType === "ORGANIZATION" &&
        Number.isInteger(scheduleProviderId) &&
        scheduleProviderId > 0 &&
        Number.isFinite(Number(durationMinutes)) &&
        Number(durationMinutes) > 0;

    const slotRequestKey = canLoadAvailableSlots ? slotCheckKey : "";
    const [previousSlotRequestKey, setPreviousSlotRequestKey] = useState(null);

    if (previousSlotRequestKey !== slotRequestKey) {
        setPreviousSlotRequestKey(slotRequestKey);
        setSlotCheck({
            key: slotRequestKey,
            loading: Boolean(slotRequestKey),
            values: {},
        });
    }

    useEffect(() => {
        if (!canLoadAvailableSlots) return;

        const controller = new AbortController();
        let disposed = false;

        const loadAvailableSlots = async () => {
            try {
                const data = await getProviderAvailableSlots({
                    providerUserId: scheduleProviderId,
                    date: selectedDate,
                    durationMinutes: Number(durationMinutes),
                    signal: controller.signal,
                });

                if (disposed) return;

                if (!Array.isArray(data?.availableSlots)) {
                    throw new Error("Du lieu available-slots khong hop le");
                }

                const availableSet = new Set(data.availableSlots);
                const values = {};
                BOOKING_TIME_SLOTS.forEach((time) => {
                    values[time] = availableSet.has(time)
                        ? "available"
                        : "unavailable";
                });

                setSlotCheck({ key: slotCheckKey, loading: false, values });
            } catch (error) {
                if (disposed || controller.signal.aborted) return;
                console.error("GET AVAILABLE SLOTS ERROR:", error);
                const values = {};
                BOOKING_TIME_SLOTS.forEach((time) => {
                    values[time] = "error";
                });
                setSlotCheck({ key: slotCheckKey, loading: false, values });
            }
        };

        void loadAvailableSlots();
        return () => {
            disposed = true;
            controller.abort();
        };
    }, [
        canLoadAvailableSlots,
        selectedDate,
        durationMinutes,
        scheduleProviderId,
        slotCheckKey,
    ]);


    // RESET INVALID SELECTED TIME
    if (bookingType === "SCHEDULED" && selectedTime) {
        const invalidLocalSlot = !isValidSlotLocally(selectedDate, selectedTime);
        const invalidProviderSlot =
            normalizedProviderType === "ORGANIZATION" &&
            slotCheck.key === slotCheckKey &&
            !slotCheck.loading &&
            slotCheck.values[selectedTime] !== "available";

        if (invalidLocalSlot || invalidProviderSlot) {
            setSelectedTime("");
        }
    }

    // Xác minh lịch theo đúng hình thức, loại nhà cung cấp và thời lượng.
    const scheduleValidationKey = JSON.stringify([
        bookingType, scheduledTime, durationMinutes,
        normalizedProviderType, scheduleProviderId, providerId, selectedTime,
    ]);

    const [previousScheduleValidationKey, setPreviousScheduleValidationKey] = useState(null);

    if (previousScheduleValidationKey !== scheduleValidationKey) {
        setPreviousScheduleValidationKey(scheduleValidationKey);
        setScheduleValid(false);
        setScheduleChecking(false);

        if (bookingType !== "SCHEDULED") {
            setScheduleMessage("");
        } else if (!scheduledTime) {
            setScheduleMessage("Hãy chọn ngày và giờ bắt đầu.");
        } else {
            const selected = parseScheduleDateTime(scheduledTime);
            const duration = Number(durationMinutes);

            if (!selected || selected.getTime() <= Date.now()) {
                setScheduleMessage("Vui lòng chọn thời gian trong tương lai.");
            } else if (!Number.isFinite(duration) || duration <= 0) {
                setScheduleMessage("Gói dịch vụ chưa có thời lượng hợp lệ.");
            } else if (getScheduleMinutes(selectedTime) + duration > 1440) {
                setScheduleMessage("Dịch vụ phải hoàn thành trong cùng ngày.");
            } else if (normalizedProviderType !== "ORGANIZATION" && normalizedProviderType !== "INDIVIDUAL") {
                setScheduleMessage("Thiếu loại nhà cung cấp. Vui lòng quay lại trang dịch vụ.");
            } else if (normalizedProviderType === "ORGANIZATION" &&
                (!Number.isInteger(scheduleProviderId) || scheduleProviderId <= 0)) {
                setScheduleMessage("Thiếu mã tài khoản nhà cung cấp. Vui lòng quay lại trang dịch vụ.");
            } else {
                setScheduleChecking(true);
                setScheduleMessage(normalizedProviderType === "INDIVIDUAL"
                    ? "Đang kiểm tra lịch hẹn..."
                    : "Đang kiểm tra giờ hoạt động...");
            }
        }
    }

    useEffect(() => {
        if (bookingType !== "SCHEDULED" || !scheduledTime) return;

        const selected = parseScheduleDateTime(scheduledTime);
        const duration = Number(durationMinutes);

        if (!selected || selected.getTime() <= Date.now() ||
            !Number.isFinite(duration) || duration <= 0 ||
            getScheduleMinutes(selectedTime) + duration > 1440) {
            return;
        }

        if (normalizedProviderType !== "ORGANIZATION" && normalizedProviderType !== "INDIVIDUAL") return;

        if (normalizedProviderType === "INDIVIDUAL") {
            const controller = new AbortController();
            let disposed = false;

            const checkIndividualSchedule = async () => {
                try {
                    const result =
                        await getIndividualScheduledAvailability({
                            providerId,
                            scheduledTime,
                            durationMinutes: Number(durationMinutes),
                            signal: controller.signal,
                        });

                    if (disposed) return;

                    const available = result?.available === true;

                    setScheduleValid(available);

                    setScheduleMessage(
                        available
                            ? "Chưa phát hiện lịch đã xác nhận trùng giờ. " +
                            "Nhà cung cấp sẽ xác nhận yêu cầu sau."
                            : result?.reason ||
                            "Khung giờ đã có lịch hẹn. " +
                            "Vui lòng chọn thời gian khác."
                    );
                } catch (error) {
                    if (disposed || controller.signal.aborted) return;

                    console.error(
                        "CHECK INDIVIDUAL SCHEDULE ERROR:",
                        error
                    );

                    setScheduleValid(false);
                    setScheduleMessage(
                        "Không thể kiểm tra lịch hẹn. " +
                        "Vui lòng thử lại."
                    );
                } finally {
                    if (!disposed) {
                        setScheduleChecking(false);
                    }
                }
            };

            void checkIndividualSchedule();

            return () => {
                disposed = true;
                controller.abort();
            };
        }

        if (!Number.isInteger(scheduleProviderId) || scheduleProviderId <= 0) {
            return;
        }
        const controller =
            new AbortController();

        let disposed = false;

        (async () => {
            try {
                const response = await apiClient.get(
                    `/api/providers/working-hours/${scheduleProviderId}/scheduled-availability`,
                    {
                        params: {
                            scheduledTime,

                            durationMinutes:
                                Number(durationMinutes),
                        },

                        signal:
                            controller.signal,
                    }
                );

                if (disposed) return;

                const available =
                    response.data === true ||
                    response.data === "true";

                setScheduleValid(available);
                setScheduleMessage(
                    available
                        ? ""
                        : `Khung giờ ${selectedTime}–${addMinutesToTime(
                            selectedTime,
                            durationMinutes
                        )} không khả dụng theo lịch làm việc của nhà cung cấp. `
                        + `Dịch vụ cần ${Number(durationMinutes)} phút để hoàn thành. `
                        + "Vui lòng chọn giờ bắt đầu sớm hơn hoặc một ngày khác."
                );
            } catch (error) {
                if (
                    disposed ||
                    controller.signal.aborted ||
                    error?.code === "ERR_CANCELED"
                ) {
                    return;
                }

                console.error("CHECK SCHEDULE ERROR:", error);

                setScheduleValid(false);
                setScheduleMessage(
                    "Không kiểm tra được lịch làm việc. Vui lòng thử lại."
                );

            } finally {
                if (!disposed) {
                    setScheduleChecking(false);
                }
            }
        })();
        return () => {

            disposed = true;

            controller.abort();
        };
    }, [bookingType, scheduledTime, durationMinutes, normalizedProviderType, scheduleProviderId, providerId, selectedTime]);

    const calendarDays = useMemo(() => {
        const year = calendarMonth.getFullYear();
        const month = calendarMonth.getMonth();
        const firstOffset = (new Date(year, month, 1).getDay() + 6) % 7;
        const count = new Date(year, month + 1, 0).getDate();
        return [...Array(firstOffset).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
    }, [calendarMonth]);
    const todayKey = getBookingTodayKey();

    const canSubmit =
        Boolean(name.trim()) &&
        Boolean(phone.trim()) &&
        Boolean(email.trim()) &&
        hasValidBookingData &&
        hasValidLocation &&
        areaCheck.key === areaCheckKey &&
        areaCheck.status === "allowed" &&
        hasAcceptedTerms &&
        hasValidSchedule &&
        (bookingType !== "INSTANT" || !isInstantBookingUnavailable) &&
        (bookingType !== "SCHEDULED" || normalizedProviderType !== "ORGANIZATION" ||
            (slotCheck.key === slotCheckKey && !slotCheck.loading &&
                slotCheck.values[selectedTime] === "available")) &&
        reputation !== null &&
        !reputationLoading &&
        !isBookingBlocked &&
        !submitting &&
        (payMethod !== "CASH" || isCodAllowed);

    // =====================================================
    // XỬ LÝ ĐỒNG Ý ĐIỀU KHOẢN
    // =====================================================

    const handleAgreeTerms = () => {
        if (
            termsLoading ||
            termsError ||
            !terms?.version ||
            !terms?.content
        ) {
            return;
        }

        // Hiển thị tick ngay trên trang
        setAgreed(true);

        // Lưu đồng ý vào phiên trình duyệt
        saveSessionJson(
            termsStorageKey,
            {
                accepted: true,
                type: terms.type,
                version: terms.version,
                content: terms.content,
            }
        );

        // Đóng modal
        setTermsModalOpen(false);
    };

    // =====================================================
    // XÓA XÁC NHẬN ĐIỀU KHOẢN TẠM
    // =====================================================

    const clearSavedTerms = () => {
        removeSessionItem(termsStorageKey);
    };


    const validateAvailabilityBeforeBooking = async () => {
        const duration = Number(durationMinutes);

        if (!Number.isInteger(duration) || duration <= 0) {
            throw new Error(
                "Thời lượng gói dịch vụ không hợp lệ."
            );
        }

        if (bookingType === "INSTANT") {
            // Provider cá nhân: kiểm tra trạng thái bận
            // và lịch SCHEDULED đã xác nhận sắp tới.
            if (normalizedProviderType === "INDIVIDUAL") {
                const result = await getInstantAvailability(
                    providerId,
                    duration
                );

                if (result?.available !== true) {
                    throw new Error(
                        result?.reason ||
                        "Nhà cung cấp không thể nhận đơn Đặt ngay. " +
                        "Vui lòng chọn Đặt lịch."
                    );
                }
            }

            // Provider tập thể chưa có API kiểm tra
            // tổng hợp nhân viên khả dụng.
            // Không tự suy luận available = true.
            return;
        }

        if (bookingType !== "SCHEDULED") {
            throw new Error("Hình thức đặt không hợp lệ.");
        }

        if (
            !scheduledTime ||
            !selectedDate ||
            !selectedTime ||
            !isValidSlotLocally(selectedDate, selectedTime)
        ) {
            throw new Error(
                "Thời gian đặt lịch không còn hợp lệ. " +
                "Vui lòng chọn lại."
            );
        }

        if (normalizedProviderType === "ORGANIZATION") {
            if (
                !Number.isInteger(scheduleProviderId) ||
                scheduleProviderId <= 0
            ) {
                throw new Error(
                    "Không xác định được tài khoản nhà cung cấp."
                );
            }

            // Kiểm tra lại lịch hoạt động với backend.
            const availability = await apiClient.get(
                `/api/providers/working-hours/${scheduleProviderId}/scheduled-availability`,
                {
                    params: {
                        scheduledTime,
                        durationMinutes: duration,
                    },
                }
            );

            const isAvailable =
                availability.data === true ||
                availability.data === "true";

            if (!isAvailable) {
                throw new Error(
                    "Thời gian đã chọn không còn phù hợp với " +
                    "lịch hoạt động của nhà cung cấp."
                );
            }

            // Kiểm tra lại danh sách khung giờ.
            const slots = await getProviderAvailableSlots({
                providerUserId: scheduleProviderId,
                date: selectedDate,
                durationMinutes: duration,
            });

            if (!Array.isArray(slots?.availableSlots)) {
                throw new Error(
                    "Không thể xác minh các khung giờ đặt lịch."
                );
            }

            const selectedMinutes =
                Number(selectedTime.split(":")[0]) * 60 +
                Number(selectedTime.split(":")[1]);

            const slotExists = slots.availableSlots.some((slot) => {
                const parts = String(slot).split(":").map(Number);

                return (
                    parts.length >= 2 &&
                    parts[0] * 60 + parts[1] === selectedMinutes
                );
            });

            if (!slotExists) {
                throw new Error(
                    "Khung giờ vừa chọn không còn khả dụng " +
                    "theo lịch hoạt động. Vui lòng chọn giờ khác."
                );
            }
        }


        // =============================================
        // SCHEDULED - PROVIDER CA NHAN
        // =============================================
        if (normalizedProviderType === "INDIVIDUAL") {
            const result =
                await getIndividualScheduledAvailability({
                    providerId,
                    scheduledTime,
                    durationMinutes: duration,
                });

            if (result?.available !== true) {
                throw new Error(
                    result?.reason ||
                    "Khung giờ đặt lịch không còn khả dụng. " +
                    "Vui lòng chọn thời gian khác."
                );
            }
        }

    };

    // =====================================================
    // TẠO BOOKING
    // =====================================================

    const handleSubmit = async () => {
        if (
            submitting ||
            submittingRef.current
        ) {
            return;
        }

        if (!hasValidBookingData) {
            alert(
                "Thông tin dịch vụ hoặc giá không hợp lệ. " +
                "Vui lòng quay lại chọn gói dịch vụ."
            );
            return;
        }

        if (!hasValidLocation) {
            alert(
                "Chưa có địa chỉ thực hiện hợp lệ. Vui lòng chọn địa chỉ trên bản đồ."
            );
            setLocationModalOpen(true);
            return;
        }

        if (isBookingBlocked) {
            alert(
                `Tài khoản đang bị khóa tạo đơn đến ${reputation?.bookingBlockedUntil
                    ? formatApiDateTime(reputation.bookingBlockedUntil)
                    : "thời điểm được thông báo"
                }`
            );
            return;
        }

        if (payMethod === "CASH" && !isCodAllowed) {
            alert(
                "Điểm uy tín dưới 70. " +
                "Vui lòng chọn thanh toán trước bằng chuyển khoản."
            );
            return;
        }

        if (!hasValidSchedule) {
            alert(scheduleMessage || "Vui lòng chọn thời gian đặt lịch hợp lệ.");
            return;
        }

        if (!hasAcceptedTerms) {
            setTermsModalOpen(true);
            return;
        }

        if (!canSubmit) {
            return;
        }

        submittingRef.current = true;

        try {

            setSubmitting(true);

            if (bookingType === "INSTANT" && isIndividualProvider) {
                const latest = await getInstantAvailability(
                    providerId,
                    Number(durationMinutes)
                );

                if (latest?.available !== true) {
                    setInstantAvailability({
                        ...latest,
                        available: false,
                    });

                    setBookingType("SCHEDULED");

                    alert(
                        latest?.reason ||
                        "Nhà cung cấp hiện đang bận. Vui lòng đặt lịch trước."
                    );

                    return;
                }
            }

            // =====================================================
            // KIỂM TRA LẠI GIỜ HOẠT ĐỘNG PROVIDER TỔ CHỨC
            // =====================================================

            if (bookingType === "INSTANT" && isOrganizationProvider) {
                const latestOpen =
                    await getProviderCurrentOpenStatus(
                        scheduleProviderId
                    );

                const isOpen =
                    latestOpen === true ||
                    latestOpen === "true";

                if (!isOpen) {
                    setOrganizationCurrentOpen(false);
                    setBookingType("SCHEDULED");

                    alert(
                        "Nhà cung cấp hiện đã đóng cửa. " +
                        "Vui lòng chọn Đặt lịch trước."
                    );

                    return;
                }
            }

            const payload = {
                // =================================
                // KHÁCH HÀNG
                // =================================

                customerId: user.authId,
                customerName: name,
                customerPhone: phone,

                // =================================
                // DỊCH VỤ / NHÀ CUNG CẤP
                // =================================

                providerId,
                serviceId,
                packageId,
                serviceCategoryName,

                // =================================
                // THỜI GIAN
                // =================================

                // Giữ nguyên nghiệp vụ hiện tại
                bookingType,
                scheduledTime,

                // =================================
                // ĐỊA CHỈ THỰC HIỆN
                // =================================

                latitude: selectedLocation.latitude,
                longitude: selectedLocation.longitude,

                serviceAddress:
                    selectedLocation.serviceAddress,

                addressNote:
                    selectedLocation.addressNote || "",

                // =================================
                // GHI CHÚ DỊCH VỤ
                // =================================

                note: petNote,

                // =================================
                // GIÁ VÀ KHUYẾN MÃI
                // =================================

                serviceName,
                packageName,
                durationMinutes,

                basePrice: originalPrice,

                hasDiscount,

                discountScope: hasDiscount
                    ? discountScope ?? null
                    : null,

                discountType: hasDiscount
                    ? discountType ?? null
                    : null,

                discountValue: hasDiscount
                    ? parsePrice(discountValue)
                    : 0,

                discountAmount,

                finalPrice: serviceFinal,

                extraFee: 0,

                totalPrice: totalFinal,

                // =================================
                // THANH TOÁN
                // =================================

                paymentMethod: payMethod,

                // =================================
                // XÁC NHẬN ĐIỀU KHOẢN
                // =================================

                termsAccepted: true,
                termsVersion: terms.version,
            };

            // ==========================================
            // KIỂM TRA LẠI KHẢ DỤNG TRƯỚC KHI ĐẶT NGAY
            // CHỈ ÁP DỤNG PROVIDER CÁ NHÂN
            // ==========================================


            // Kiểm tra khả dụng theo nghiệp vụ hiện tại.
            await validateAvailabilityBeforeBooking();

            // =====================================================
            // KIỂM TRA LẠI KHU VỰC NGAY TRƯỚC KHI TẠO ĐƠN
            // =====================================================

            const areaResult = await checkProviderServiceArea({
                providerId: payload.providerId,
                latitude: payload.latitude,
                longitude: payload.longitude,
            });

            if (areaResult?.serviceable !== true) {
                throw new Error(
                    areaResult?.message ||
                    "Nhà cung cấp không hỗ trợ địa điểm đã chọn."
                );
            }

            // Backend vẫn kiểm tra khu vực lần cuối khi POST.
            // Không được bỏ requireServiceable() trong BookingService.
            const result = await createBooking(payload);


            if (!result?.bookingId) {
                throw new Error(
                    "Booking Service chưa trả về mã đơn hợp lệ."
                );
            }

            setBookingResult(result);
            setBookingLiveStatus(String(result.status || "PENDING").toUpperCase());
            setPaymentStatus("UNPAID");
            setPaymentStatusReady(payMethod !== "SEPAY");
            setSubmitted(true);

            // Xóa dữ liệu tạm sau khi tạo đơn thành công
            clearSavedLocation();
            clearSavedTerms();
        } catch (error) {

            console.error(
                "CREATE BOOKING ERROR:",
                error
            );

            const message =
                error?.response?.data?.message ||
                error?.response?.data?.detail ||
                error?.response?.data?.error ||
                error?.message ||
                "Không thể tạo đơn dịch vụ.";

            alert(message);

        } finally {

            submittingRef.current = false;

            setSubmitting(false);
        }
    };

    // =====================================================
    // TRANG KẾT QUẢ ĐẶT DỊCH VỤ
    // =====================================================

    if (submitted) {
        const isSepay = payMethod === "SEPAY";
        const isPaid = isSepay && paymentStatus === "PAID";
        const isExpired = isSepay && paymentStatus === "EXPIRED";
        const isClosed = ["CANCELLED", "REJECTED", "BOOM"].includes(bookingLiveStatus);
        // Nút vẫn xuất hiện khi API trạng thái đang lỗi/tải chậm.
        // PaymentQrModal sẽ kiểm tra Payment thật trước khi cho xem QR.
        const showPayButton = isSepay && !isPaid && !isExpired && !isClosed &&
            ["PENDING", "UNPAID", "PENDING_PAYMENT"].includes(paymentStatus);

        const statusTitle = isPaid
            ? "Thanh toán thành công"
            : isExpired || isClosed
                ? "Đơn đặt đã hết hiệu lực"
                : isSepay
                    ? "Đơn đã được tạo"
                    : "Đặt dịch vụ thành công";

        const summary = [
            ["Khách hàng", name],
            ["Số điện thoại", phone],
            ["Email", email],
            ["Gói dịch vụ", packageName],
            ["Hình thức đặt", bookingType === "SCHEDULED" ? "Đặt lịch trước" : "Đặt ngay"],
            bookingType === "SCHEDULED" ? ["Thời gian thực hiện", `${formatBookingDate(selectedDate)} · ${selectedTime}`] : null,
            ["Địa chỉ thực hiện", selectedLocation?.serviceAddress || ""],
            selectedLocation?.addressNote
                ? ["Hướng dẫn tìm nhà", selectedLocation.addressNote]
                : null,
            petNote ? ["Ghi chú", petNote] : null,
        ].filter(Boolean);

        return (
            <div className="min-h-screen bg-[#F5EFEB] text-[#2F416D]">
                <header className="border-b border-[#CBD9E6] bg-white">
                    <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-4 sm:px-8">
                        <div className="flex items-center gap-3">
                            <span className="text-2xl font-black tracking-wide">Ocean</span>
                            <span className="h-5 w-px bg-[#CBD9E6]" />
                            <span className="text-xs font-semibold text-[#587C8D] sm:text-sm">
                                Kết quả đặt dịch vụ
                            </span>
                        </div>
                        <span className="rounded-full border border-[#CBD9E6] bg-[#F5EFEB] px-3 py-1 text-[11px] font-bold">
                            Đơn #{bookingResult.bookingId}
                        </span>
                    </div>
                </header>

                <main className="mx-auto w-full max-w-[500px] px-3 pb-4 pt-2 sm:px-4 sm:pt-3">
                    <div
                        className="
                            overflow-hidden
                            rounded-[20px]
                            border border-[#DFE7EF]
                            bg-white
                            shadow-[0_8px_30px_rgba(47,65,109,0.07)]
                        "
                    >
                        {/* =========================================
                            KẾT QUẢ ĐẶT DỊCH VỤ
                        ========================================= */}

                        <div className="border-b border-[#EDF1F5] px-4 pb-2 pt-3 text-center sm:px-5">
                            {/* ICON TRẠNG THÁI */}

                            <div
                                className={`
                                    mx-auto
                                    flex h-11 w-11
                                    items-center justify-center
                                    rounded-full border-[1.5px]
                                    ${isPaid
                                        ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                                        : isExpired || isClosed
                                            ? "border-red-200 bg-red-50 text-red-500"
                                            : "border-blue-200 bg-[#EEF5FF] text-[#438DEB]"
                                    }
                                `}
                            >
                                {isPaid ? (
                                    <CheckCircle2 size={29} strokeWidth={1.9} />
                                ) : isExpired || isClosed ? (
                                    <AlertCircle size={29} strokeWidth={1.9} />
                                ) : (
                                    <Clock size={29} strokeWidth={1.9} />
                                )}
                            </div>

                            {/* TIÊU ĐỀ */}

                            <h1 className="mt-2 text-[18px] font-extrabold tracking-tight text-[#2F416D]">
                                {statusTitle}
                            </h1>

                            {/* MÔ TẢ */}

                            <p className="mx-auto mt-1.5 max-w-[490px] text-[11px] leading-[19px] text-[#587C8D] sm:text-[12px]">
                                {isPaid
                                    ? "Ocean đã ghi nhận thanh toán của bạn. Đơn dịch vụ đang chờ nhà cung cấp xác nhận."
                                    : isExpired
                                        ? "Thời hạn thanh toán đã kết thúc. Hệ thống đang xử lý hủy đơn tự động; bạn có thể xem trạng thái mới nhất ở trang chi tiết."
                                        : isClosed
                                            ? "Đơn này không còn khả dụng để thanh toán. Vui lòng xem chi tiết để biết thêm thông tin."
                                            : isSepay
                                                ? "Yêu cầu đặt dịch vụ đã được tạo. Vui lòng thanh toán trong 15 phút kể từ lúc tạo đơn để tránh bị hủy tự động."
                                                : "Yêu cầu của bạn đã được ghi nhận và gửi đến nhà cung cấp. Hãy theo dõi trạng thái xác nhận của đơn."}
                            </p>

                            {isSepay && !paymentStatusReady && (
                                <p className="mt-1.5 text-[10px] text-[#6C8295]">
                                    Đang kiểm tra trạng thái thanh toán…
                                </p>
                            )}
                        </div>

                        {/* =========================================
                            NỘI DUNG KẾT QUẢ
                        ========================================= */}

                        <div className="space-y-2 px-3 py-2.5 sm:px-4">
                            {/* TRẠNG THÁI THANH TOÁN VÀ ĐƠN */}

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                {/* TRẠNG THÁI THANH TOÁN */}

                                <div className="rounded-[11px] border border-[#DFE7EF] bg-[#F8FAFC] px-3 py-1.5">
                                    <p className="text-[10px] font-medium text-[#7890A0]">
                                        Trạng thái thanh toán
                                    </p>

                                    <p
                                        className={`
                                            mt-1 text-[12px] font-extrabold leading-[18px]
                                            ${isPaid
                                                ? "text-emerald-600"
                                                : isExpired
                                                    ? "text-red-600"
                                                    : "text-[#2F416D]"
                                            }
                                        `}
                                    >
                                        {isSepay
                                            ? isPaid
                                                ? "Đã thanh toán"
                                                : isExpired
                                                    ? "Đã hết hạn"
                                                    : paymentStatusReady
                                                        ? "Chờ thanh toán"
                                                        : "Đang kiểm tra…"
                                            : "Thanh toán khi hoàn thành"}
                                    </p>
                                </div>

                                {/* TÌNH TRẠNG ĐƠN */}

                                <div className="rounded-[11px] border border-[#DFE7EF] bg-[#F8FAFC] px-3.5 py-2.5">
                                    <p className="text-[10px] font-medium text-[#7890A0]">
                                        Tình trạng đơn
                                    </p>

                                    <p className="mt-1 text-[12px] font-extrabold leading-[18px] text-[#2F416D]">
                                        {isExpired || isClosed
                                            ? "Kiểm tra chi tiết đơn"
                                            : "Chờ nhà cung cấp xác nhận"}
                                    </p>
                                </div>
                            </div>

                            {/* =========================================
                                THÔNG TIN ĐƠN DỊCH VỤ
                            ========================================= */}

                            <section className="overflow-hidden rounded-[11px] border border-[#DFE7EF]">
                                {/* HEADER */}

                                <div className="flex items-center gap-2 border-b border-[#DFE7EF] bg-[#F8FAFC] px-3.5 py-2.5">
                                    <ReceiptText
                                        size={15}
                                        className="shrink-0 text-[#587C8D]"
                                    />

                                    <h2 className="text-[12px] font-extrabold text-[#2F416D]">
                                        Thông tin đơn dịch vụ
                                    </h2>
                                </div>

                                {/* DANH SÁCH THÔNG TIN */}

                                <div className="px-3 py-2">
                                    <div className="space-y-1.5">
                                        {summary.map(([label, value]) => (
                                            <div
                                                key={label}
                                                className="
                                                    grid grid-cols-1 gap-0.5
                                                    text-[11px] leading-[17px]
                                                    sm:grid-cols-[145px_minmax(0,1fr)]
                                                    sm:items-start sm:gap-3
                                                "
                                            >
                                                <span className="text-[#6B8798]">
                                                    {label}
                                                </span>

                                                <span
                                                    className="
                                                        min-w-0
                                                        break-words
                                                        font-semibold
                                                        text-[#2F416D]
                                                        sm:text-right
                                                    "
                                                >
                                                    {value}
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* TỔNG THANH TOÁN */}

                                    <div className="mt-2 flex items-center justify-between gap-3 border-t border-[#E6EDF3] pt-2">
                                        <span className="text-[11px] font-bold text-[#2F416D]">
                                            Tổng thanh toán
                                        </span>

                                        <strong className="whitespace-nowrap text-[18px] font-black text-[#EB3B48]">
                                            {formatMoney(totalFinal)}
                                        </strong>
                                    </div>
                                </div>
                            </section>

                            {/* =========================================
                                NHẮC NHỞ THANH TOÁN
                            ========================================= */}

                            {showPayButton && (
                                <div className="rounded-[11px] border border-[#F8D8D9] bg-[#FFF8F8] px-3.5 py-2.5">
                                    <p className="text-[11px] font-bold text-[#AE3340]">
                                        Quét mã QR để hoàn tất đơn đặt dịch vụ
                                    </p>
                                </div>
                            )}


                            {/* =========================================
                                NÚT THAO TÁC
                            ========================================= */}

                            <div className="space-y-2">
                                {showPayButton && (
                                    <button
                                        type="button"
                                        onClick={() => setPaymentModalOpen(true)}
                                        className="
                                            flex w-full items-center justify-center gap-2
                                            rounded-[10px] bg-[#F43F4C]
                                            px-4 py-2.5
                                            text-[12px] font-extrabold text-white
                                            transition hover:bg-[#E52F3C]
                                        "
                                    >
                                        <CreditCard size={15} />

                                        Thanh toán ngay

                                        <ArrowRight size={14} />
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() =>
                                        navigate(
                                            `/user/booking-detail/${bookingResult.bookingId}`
                                        )
                                    }
                                    className="
                                        flex w-full items-center justify-center gap-2
                                        rounded-[10px] bg-[#2F416D]
                                        px-4 py-2.5
                                        text-[12px] font-extrabold text-white
                                        transition hover:bg-[#26375D]
                                    "
                                >
                                    Xem chi tiết đơn đặt

                                    <ArrowRight size={14} />
                                </button>
                            </div>
                        </div>
                    </div>
                </main>

                <PaymentQrModal
                    open={paymentModalOpen}
                    bookingId={bookingResult?.bookingId}
                    onClose={() => setPaymentModalOpen(false)}
                    onPaid={async () => {
                        setPaymentStatus("PAID");
                        setPaymentStatusReady(true);
                    }}
                />
            </div>
        );
    }

    // =====================================================
    // GIAO DIỆN ĐẶT DỊCH VỤ - ĐỒNG BỘ BOOKING DETAIL
    // =====================================================
    return (
        <div className="min-h-screen bg-[#F5F8FC] pb-10 text-[#2F416D]">
            <main className="mx-auto max-w-[1300px] px-3 py-3 sm:px-4">
                <div className="mb-3 flex items-center gap-3">
                    <button type="button" onClick={() => navigate(-1)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E0E8F3] bg-white text-[#2F416D] shadow-sm hover:bg-[#EDF3FB]"
                        aria-label="Quay lại">
                        <ArrowLeft size={17} />
                    </button>
                    <div>
                        <h1 className="text-[18px] font-bold tracking-tight text-[#203257]">Đặt dịch vụ</h1>
                    </div>
                </div>

                <div className="grid grid-cols-1 items-start gap-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
                    {/* CỘT TRÁI */}
                    <div className="min-w-0 space-y-1 rounded-[17px] border border-[#DCE5F1] bg-white p-3.5 shadow-[0_4px_18px_rgba(47,65,109,0.045)] sm:p-4">
                        <div className="flex min-w-0 items-center gap-3 border-b border-[#EDF1F6] pb-4">
                            <div className="h-[76px] w-[90px] shrink-0 overflow-hidden rounded-xl bg-[#F1F5F9] sm:h-[86px] sm:w-[110px]">
                                {serviceImage ? <img src={serviceImage} alt={serviceName || "Dịch vụ"} className="h-full w-full object-cover" />
                                    : <div className="flex h-full items-center justify-center text-[#8799AF]"><Store size={23} /></div>}
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="line-clamp-2 text-[13px] font-extrabold leading-5 text-[#203257]">{serviceName || "Dịch vụ"}</p>
                                <p className="mt-1 truncate text-[11px] font-semibold text-[#587C8D]">{providerName || "Nhà cung cấp"}</p>
                                <p className="mt-1 text-[10px] text-[#71829E]">{packageName || "Gói dịch vụ"} · {durationMinutes || "--"} phút</p>
                            </div>
                            <div className="shrink-0 text-right">
                                {hasDiscount && <p className="text-[10px] text-[#97A5B8] line-through">{formatMoney(originalPrice)}</p>}
                                <strong className="text-[14px] font-extrabold text-[#2F416D] sm:text-[16px]">{formatMoney(serviceFinal)}</strong>
                            </div>
                        </div>

                        {/* HÌNH THỨC VÀ LỊCH */}
                        <section>
                            <BookingSectionTitle icon={CalendarDays}>Hình thức đặt dịch vụ</BookingSectionTitle>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {[
                                    {
                                        value: "INSTANT",
                                        title: "Đặt ngay",
                                        desc: "Yêu cầu thực hiện sớm nhất",
                                        icon: Zap,
                                    },
                                    {
                                        value: "SCHEDULED",
                                        title: "Đặt lịch trước",
                                        desc: "Chọn ngày và giờ phù hợp",
                                        icon: CalendarDays,
                                    },
                                ].map(({ value, title, desc, icon: Icon }) => {
                                    // Khóa Đặt ngay theo điều kiện riêng của từng loại Provider.
                                    const disabled =
                                        value === "INSTANT" && isInstantBookingUnavailable;

                                    const selected =
                                        bookingType === value && !disabled;

                                    return (
                                        <button
                                            key={value}
                                            type="button"
                                            disabled={disabled}
                                            onClick={() => {
                                                if (!disabled) {
                                                    setBookingType(value);
                                                }
                                            }}
                                            className={`flex min-h-[63px] items-center gap-2.5 rounded-xl border px-3 text-left transition ${disabled
                                                ? "cursor-not-allowed border-[#DFE7F1] bg-gray-100 opacity-50"
                                                : selected
                                                    ? "border-[#3B82F6] bg-[#F0F6FF] ring-1 ring-[#BFDBFE]"
                                                    : "border-[#DFE7F1] hover:bg-[#F8FAFD]"
                                                }`}
                                        >
                                            <Icon
                                                size={19}
                                                className={
                                                    disabled
                                                        ? "text-gray-400"
                                                        : selected
                                                            ? "text-[#2563EB]"
                                                            : "text-[#71829E]"
                                                }
                                            />

                                            <span className="min-w-0 flex-1">
                                                <span className="block text-[12px] font-bold text-[#203257]">
                                                    {title}
                                                </span>

                                                <span className="mt-0.5 block text-[10px] text-[#71829E]">
                                                    {desc}
                                                </span>
                                            </span>

                                            <span
                                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selected
                                                    ? "border-[#2563EB]"
                                                    : "border-[#CBD5E1]"
                                                    }`}
                                            >
                                                {selected && (
                                                    <span className="h-2 w-2 rounded-full bg-[#2563EB]" />
                                                )}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            {bookingType === "SCHEDULED" && (
                                <div className="mt-3 rounded-xl border border-[#E3EAF4] bg-[#FAFCFF] p-3">
                                    <BookingSectionTitle icon={CalendarDays}>Chọn thời gian thực hiện</BookingSectionTitle>
                                    <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
                                        <div className="rounded-lg border border-[#E1E8F2] bg-white p-2.5">
                                            <div className="mb-2 flex items-center justify-between">
                                                <button type="button" aria-label="Tháng trước"
                                                    disabled={localDateKey(calendarMonth).slice(0, 7) <= todayKey.slice(0, 7)}
                                                    onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1))}
                                                    className="rounded-md p-1 hover:bg-[#EDF3FB] disabled:opacity-25"><ChevronLeft size={16} /></button>
                                                <strong className="text-[11px]">Tháng {calendarMonth.getMonth() + 1}, {calendarMonth.getFullYear()}</strong>
                                                <button type="button" aria-label="Tháng tiếp theo" onClick={() => setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1))}
                                                    className="rounded-md p-1 hover:bg-[#EDF3FB]"><ChevronRight size={16} /></button>
                                            </div>
                                            <div className="grid grid-cols-7 gap-1 text-center">
                                                {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map(day => <span key={day} className="py-1 text-[9px] font-semibold text-[#8696AF]">{day}</span>)}
                                                {calendarDays.map((day, index) => {
                                                    if (!day) return <span key={`blank-${index}`} />;
                                                    const key = localDateKey(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), day));
                                                    const disabled = key < todayKey;
                                                    const selected = selectedDate === key;
                                                    return (
                                                        <button key={key} type="button" disabled={disabled}
                                                            onClick={() => { setSelectedDate(key); setSelectedTime(""); }}
                                                            className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-semibold transition ${selected ? "bg-[#2563EB] text-white shadow-sm" : disabled ? "cursor-not-allowed text-[#CBD5E1]" : "hover:bg-[#EDF3FB]"}`}>
                                                            {day}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                        <div className="rounded-lg border border-[#E1E8F2] bg-white p-2.5">
                                            <h3 className="mb-2 flex items-center gap-1.5 text-[11px] font-bold"><Clock size={14} /> Giờ bắt đầu</h3>
                                            <div className="grid max-h-[220px] grid-cols-3 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-4 md:grid-cols-3">
                                                {BOOKING_TIME_SLOTS.map(time => {
                                                    const slotDate = parseScheduleDateTime(`${selectedDate}T${time}:00`);
                                                    const isPast = !slotDate || slotDate.getTime() <= Date.now();
                                                    const [hour, minute] = time.split(":").map(Number);
                                                    const endsNextDay = hour * 60 + minute + Number(durationMinutes || 0) > 1440;
                                                    const localBlocked = !selectedDate || isPast || endsNextDay ||
                                                        !Number.isFinite(Number(durationMinutes)) || Number(durationMinutes) <= 0;
                                                    const providerMustCheck = normalizedProviderType === "ORGANIZATION";
                                                    const checked = slotCheck.key === slotCheckKey && !slotCheck.loading;
                                                    const availability = checked ? slotCheck.values[time] : undefined;
                                                    const disabled = localBlocked ||
                                                        (providerMustCheck && availability !== "available");
                                                    const reason = localBlocked
                                                        ? "Giờ này đã qua hoặc thời lượng dịch vụ vượt sang ngày hôm sau"
                                                        : providerMustCheck && !checked
                                                            ? "Đang kiểm tra lịch nhà cung cấp"
                                                            : availability === "unavailable"
                                                                ? "Khung giờ không khả dụng theo lịch nhà cung cấp"
                                                                : availability === "error"
                                                                    ? "Không kiểm tra được khung giờ, vui lòng thử lại"
                                                                    : "Có thể chọn giờ này";
                                                    return (
                                                        <button type="button" key={time} disabled={disabled}
                                                            title={reason}
                                                            onClick={() => setSelectedTime(time)}
                                                            className={`rounded-lg border px-1 py-2 text-[10px] font-semibold transition ${!disabled && selectedTime === time
                                                                ? "border-[#2563EB] bg-[#2563EB] text-white"
                                                                : disabled ? "cursor-not-allowed border-[#EDF1F6] bg-[#F8FAFC] text-[#CBD5E1]" : "border-[#DFE7F1] hover:border-[#93C5FD] hover:bg-[#F0F6FF]"}`}>
                                                            {time}
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                            {bookingType === "SCHEDULED" && selectedDate && normalizedProviderType === "ORGANIZATION" &&
                                                slotCheck.key === slotCheckKey && slotCheck.loading && (
                                                    <p className="mt-2 text-[10px] text-[#587C8D]">
                                                        Đang kiểm tra các giờ trống theo lịch nhà cung cấp...
                                                    </p>
                                                )}
                                            {bookingType === "SCHEDULED" && selectedDate && normalizedProviderType === "ORGANIZATION" &&
                                                slotCheck.key === slotCheckKey && !slotCheck.loading &&
                                                Object.values(slotCheck.values).includes("error") && (
                                                    <p className="mt-2 text-[10px] text-amber-700">
                                                        Một số khung giờ chưa kiểm tra được. Vui lòng chọn lại ngày để tải lại lịch.
                                                    </p>
                                                )}
                                        </div>
                                    </div>
                                    {scheduledTime && (
                                        <div className="mt-2 rounded-lg bg-[#EDF5FF] px-3 py-2 text-[11px] font-semibold text-[#203257]">
                                            <CalendarDays
                                                size={13}
                                                className="mr-1 inline text-[#2563EB]"
                                            />
                                            {formatBookingDate(selectedDate)}
                                            {" · "}
                                            {selectedTime}
                                            {" – "}
                                            {addMinutesToTime(selectedTime, durationMinutes)}

                                            <p className="mt-1 text-[10px] font-normal text-[#587C8D]">
                                                Bắt đầu {selectedTime}
                                                {" · "}
                                                Dự kiến kết thúc{" "}
                                                {addMinutesToTime(selectedTime, durationMinutes)}
                                                {" · "}
                                                Thời lượng {durationMinutes} phút
                                            </p>
                                        </div>
                                    )}
                                    {scheduleMessage && <p role="status" className={`mt-2 text-[10px] leading-4 ${scheduleValid ? "text-[#28724B]" : "text-[#BD5A31]"}`}>{scheduleMessage}</p>}
                                </div>
                            )}
                        </section>

                        <section className="border-t border-[#EDF1F6] pt-3">
                            <BookingSectionTitle icon={UserRound}>Thông tin liên hệ</BookingSectionTitle>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                                {[
                                    { label: "Họ và tên", value: name, set: setName, icon: UserRound, required: true },
                                    { label: "Số điện thoại", value: phone, set: setPhone, icon: Phone, required: true },
                                    { label: "Email", value: email, set: setEmail, icon: Mail },
                                ].map(({ label, value, set, icon: Icon, required }) => (
                                    <label key={label} className="block min-w-0 text-[10px] font-medium text-[#647894]">
                                        {label} {required && <span className="text-rose-500">*</span>}
                                        <span className="mt-1 flex items-center gap-2 rounded-lg border border-[#DCE5F1] px-2.5 py-2 focus-within:border-[#3B82F6]">
                                            <Icon size={13} className="shrink-0 text-[#8292AB]" />
                                            <input value={value} onChange={e => set(e.target.value)} type={label === "Email" ? "email" : "text"}
                                                className="w-full min-w-0 bg-transparent text-[11px] font-semibold text-[#203257] outline-none" />
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </section>

                        <section className="border-t border-[#EDF1F6] pt-3">
                            <BookingSectionTitle icon={MapPin}>Địa điểm thực hiện</BookingSectionTitle>
                            <BookingMapPreview
                                key={locationStorageKey || "guest"}
                                location={selectedLocation}
                                disabled={!locationRestored}
                                onSelect={() => setLocationModalOpen(true)}
                                onCurrentLocationResolved={setGpsLocationCandidate}
                            />
                            {!hasValidLocation && <p className="mt-2 text-[10px] text-[#BD5A31]">Nếu không tự xác định được địa chỉ hiện tại, vui lòng chọn địa chỉ trên bản đồ.</p>}
                            {hasValidLocation && selectedLocation.addressNote && <p className="mt-2 text-[10px] text-[#71829E]">Hướng dẫn địa chỉ: {selectedLocation.addressNote}</p>}


                            {/* =====================================================
                                TRẠNG THÁI KIỂM TRA ĐỊA ĐIỂM
                            ===================================================== */}

                            {hasValidLocation &&
                                areaCheck.key === areaCheckKey &&
                                areaCheck.status === "checking" && (
                                    <div
                                        role="status"
                                        className="mt-2 flex items-center gap-2 rounded-lg border border-[#DCE5F1] bg-[#F8FAFD] px-3 py-2 text-[11px] text-[#587C8D]"
                                    >
                                        <MapPin size={14} className="shrink-0" />
                                        Đang kiểm tra địa điểm...
                                    </div>
                                )}

                            {hasValidLocation &&
                                areaCheck.key === areaCheckKey &&
                                areaCheck.status === "allowed" && (
                                    <div
                                        role="status"
                                        className="mt-2 flex items-center gap-2 px-1 text-[11px] text-[#28724B]"
                                    >
                                        <CheckCircle2
                                            size={15}
                                            className="shrink-0"
                                        />
                                        Địa chỉ này thuộc khu vực phục vụ.
                                    </div>
                                )}

                            {hasValidLocation &&
                                areaCheck.key === areaCheckKey &&
                                areaCheck.status === "blocked" && (
                                    <div
                                        role="alert"
                                        className="mt-2 flex items-start gap-2 rounded-lg border border-[#F1C7C7] bg-[#FFF4F4] px-3 py-2.5 text-[11px] leading-5 text-[#B42318]"
                                    >
                                        <AlertCircle
                                            size={15}
                                            className="mt-0.5 shrink-0"
                                        />
                                        <span>
                                            Nhà cung cấp chưa phục vụ tại địa chỉ này.
                                            Vui lòng chọn địa chỉ khác.
                                        </span>
                                    </div>
                                )}

                            {hasValidLocation &&
                                areaCheck.key === areaCheckKey &&
                                areaCheck.status === "error" && (
                                    <div
                                        role="alert"
                                        className="mt-2 flex items-start gap-2 rounded-lg border border-[#EED8B4] bg-[#FFFAF0] px-3 py-2 text-[11px] text-[#9A6700]"
                                    >
                                        <AlertCircle
                                            size={15}
                                            className="shrink-0"
                                        />
                                        Chưa thể kiểm tra địa chỉ này. Vui lòng thử lại.
                                    </div>
                                )}

                            {/* =====================================================
                                DANH SÁCH KHU VỰC PHỤC VỤ
                            ===================================================== */}

                            <ProviderServiceAreas
                                providerId={providerId}
                                isOutsideArea={
                                    hasValidLocation &&
                                    areaCheck.key === areaCheckKey &&
                                    areaCheck.status === "blocked"
                                }
                            />


                        </section>

                        <section>
                            <label className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold text-[#203257]">
                                <PenLine size={15} className="text-[#2F416D]" /> Ghi chú <span className="font-normal text-[#8292AB]">(không bắt buộc)</span>
                            </label>
                            <textarea value={petNote} maxLength={300} rows={2} onChange={e => setPetNote(e.target.value)}
                                placeholder="Ví dụ: lưu ý về thú cưng, cách liên hệ khi đến..."
                                className="w-full resize-none rounded-lg border border-[#DCE5F1] px-3 py-2 text-[11px] leading-5 outline-none focus:border-[#3B82F6]" />
                            <p className="-mt-1 text-right text-[9px] text-[#8B9CB2]">{petNote.length}/300</p>
                        </section>

                        <button type="button" onClick={() => setTermsModalOpen(true)}
                            className="flex w-full items-start gap-2 text-left text-[11px] leading-5 text-[#647894]">
                            <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${agreed ? "border-[#2563EB] bg-[#2563EB] text-white" : "border-[#94A3B8]"}`}>
                                {agreed && <Check size={12} strokeWidth={3} />}
                            </span>
                            <span>Tôi đã đọc và đồng ý với <span className="font-semibold text-[#2563EB] underline">Điều khoản đặt dịch vụ</span> của Ocean.</span>
                        </button>
                    </div>

                    {/* CỘT PHẢI */}
                    <aside className="min-w-0 space-y-1 lg:sticky lg:top-3">
                        <section className="rounded-[17px] border border-[#DCE5F1] bg-white p-3.5 shadow-[0_4px_18px_rgba(47,65,109,0.045)]">
                            <BookingSectionTitle icon={ReceiptText}>Tóm tắt đơn đặt</BookingSectionTitle>
                            <div className="space-y-2.5 border-t border-[#EDF1F6] pt-3 text-[11px]">
                                {[
                                    ["Dịch vụ", serviceName], ["Gói dịch vụ", packageName],
                                    ["Thời lượng", `${durationMinutes || "--"} phút`],
                                    ["Hình thức", bookingType === "SCHEDULED" ? "Đặt lịch trước" : "Đặt ngay"],
                                    ...(bookingType === "SCHEDULED" ? [["Thời gian", scheduledTime ? `${selectedTime} · ${formatBookingDate(selectedDate)}` : "Chưa chọn"]] : []),
                                    ["Địa điểm", selectedLocation?.serviceAddress || "Chưa chọn vị trí"],
                                ].map(([label, value]) => (
                                    <div key={label} className="flex items-start justify-between gap-3 border-b border-[#F0F3F8] pb-2">
                                        <span className="w-[88px] shrink-0 text-[#71829E]">{label}</span>
                                        <span className="min-w-0 break-words text-right font-semibold text-[#203257]">{value || "—"}</span>
                                    </div>
                                ))}
                            </div>

                            {/* ========================================
                                CHI TIẾT THANH TOÁN
                            ======================================== */}

                            <div className="mt-3 border-t border-[#E8EEF6] pt-3">

                                <h3 className="mb-3 text-[12px] font-bold text-[#203257]">
                                    Chi tiết thanh toán
                                </h3>

                                <div className="space-y-2.5">

                                    {/* GIÁ GỐC */}
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-[11px] text-[#71829E]">
                                            Giá gốc
                                        </span>

                                        <span className="text-[11px] font-semibold tabular-nums text-[#203257]">
                                            {formatMoney(originalPrice)}
                                        </span>
                                    </div>

                                    {/* KHUYẾN MÃI */}
                                    <div className="flex items-center justify-between gap-3">
                                        <span className="text-[11px] text-[#71829E]">
                                            Khuyến mãi
                                        </span>

                                        <span
                                            className={`text-[11px] font-semibold tabular-nums ${hasDiscount
                                                ? "text-emerald-600"
                                                : "text-[#8292AB]"
                                                }`}
                                        >
                                            {hasDiscount
                                                ? `-${formatMoney(discountAmount)}`
                                                : formatMoney(0)}
                                        </span>
                                    </div>

                                </div>

                                {/* TỔNG THANH TOÁN */}
                                <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-[#EDF4FF] px-3 py-3">

                                    <span className="text-[11px] font-bold text-[#203257]">
                                        Tổng thanh toán
                                    </span>

                                    <strong className="text-[16px] font-extrabold tabular-nums text-[#2F416D]">
                                        {formatMoney(totalFinal)}
                                    </strong>

                                </div>

                            </div>

                        </section>

                        <section className="rounded-[17px] border border-[#DCE5F1] bg-white p-3.5 shadow-[0_4px_18px_rgba(47,65,109,0.045)]">
                            <BookingSectionTitle icon={CreditCard}>Phương thức thanh toán</BookingSectionTitle>
                            <div className="space-y-2">
                                {PAYMENT_METHODS.map(method => {
                                    const Icon = method.icon;
                                    const disabled = method.id === "CASH" && !isCodAllowed;
                                    const selected = payMethod === method.id && !disabled;
                                    return (
                                        <button key={method.id} type="button" disabled={disabled} onClick={() => setPayMethod(method.id)}
                                            className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-3 text-left transition ${disabled ? "cursor-not-allowed bg-[#F7F8FA] opacity-45" : selected ? "border-[#3B82F6] bg-[#F0F6FF]" : "border-[#DFE7F1] hover:bg-[#F8FAFD]"}`}>
                                            <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${selected ? "border-[#2563EB]" : "border-[#CBD5E1]"}`}>
                                                {selected && <span className="h-2 w-2 rounded-full bg-[#2563EB]" />}
                                            </span>
                                            <Icon size={18} className="shrink-0 text-[#2F416D]" />
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-[11px] font-bold text-[#203257]">{method.label}</span>
                                                <span className="mt-0.5 block text-[10px] leading-4 text-[#71829E]">{method.desc}</span>
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                            {!isCodAllowed && reputation && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-[10px] text-amber-700">Điểm uy tín {reputation.reputationScore ?? "--"}/100. Bạn cần ít nhất 70 điểm để thanh toán tiền mặt.</p>}
                            {bookingError && <p role="alert" className="mt-2 rounded-lg bg-rose-50 p-2 text-[10px] text-rose-600">{bookingError}</p>}
                            {isBookingBlocked && <p role="alert" className="mt-2 rounded-lg bg-rose-50 p-2 text-[10px] text-rose-600">Tài khoản đang bị tạm khóa đặt dịch vụ.</p>}
                            {termsError && <p role="alert" className="mt-2 text-[10px] text-rose-600">{termsError}</p>}
                            {reputationLoading && <p className="mt-2 text-[10px] text-[#71829E]">Đang kiểm tra điểm uy tín...</p>}
                            <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#EFF9F2] px-3 py-2.5 text-[#28724B]">
                                <ShieldCheck size={17} className="shrink-0" />
                                <p className="text-[10px] leading-4">Thông tin của bạn được Ocean bảo vệ.</p>
                            </div>
                            <button type="button" disabled={!canSubmit} onClick={handleSubmit}
                                className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2F416D] px-3 py-3 text-[12px] font-bold text-white transition hover:bg-[#24365C] disabled:cursor-not-allowed disabled:opacity-40">
                                <CheckCircle2 size={17} /> {submitting ? "Đang gửi yêu cầu..." : "Xác nhận đặt dịch vụ"}
                            </button>
                            {!agreed && <p className="mt-2 text-center text-[10px] text-[#8292AB]">Vui lòng đọc và xác nhận điều khoản trước khi đặt.</p>}
                        </section>
                    </aside>
                </div>
            </main>
            <BookingTermsModal
                open={termsModalOpen} terms={terms} loading={termsLoading} error={termsError} accepted={agreed}
                onClose={() => setTermsModalOpen(false)} onAgree={handleAgreeTerms}
            />
            <BookingLocationModal
                open={locationModalOpen} initialLocation={selectedLocation}
                onClose={() => setLocationModalOpen(false)} onConfirm={handleConfirmLocation}
            />
        </div>
    );
}
