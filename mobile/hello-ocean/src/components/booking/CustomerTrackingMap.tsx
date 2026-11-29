import React, {
    useEffect,
    useState,
    useRef,
} from 'react';

import {
    View,
    Text,
    Pressable,
    AppState,
} from 'react-native';

import {
    ScanSearch,
    Navigation,
    MapPin,
    RefreshCw,
    Clock,
    Route,
    UserRound,
    MapPinned,
} from 'lucide-react-native';

import type { Client } from '@stomp/stompjs';

import {
    createBookingTrackingSocket,
} from '../../socket/BookingTrackingSocket';

import {
    requireAuthToken,
} from '../../api/apiClient';

import {
    getTrackingInit,
} from '../../api/MapTrackingApi';

import {
    getRouteFromOSRM,
} from '../../api/OsrmApi';

import OceanOsmMap, {
    type MapPoint,
    type OceanOsmMapRef,
} from '../user/map/OceanOsmMap';

import type {
    BookingDetail,
} from '../../api/BookingApi';

import {
    point,
    upper,
    stamp,
    date,
} from '../../utils/bookingDetailUtils';


// ============================================================
// TYPES
// ============================================================

type Props = {
    booking: BookingDetail;
    focused: boolean;
    preview?: boolean;
    onOpen?: () => void;
};

type ViewMode =
    | 'overview'
    | 'provider'
    | 'customer';

type RouteData = {
    polyline: [number, number][];
    distanceMeters: number;
    durationSeconds: number;
};

type MapControlProps = {
    icon: React.ReactNode;
    label: string;
    active?: boolean;
    disabled?: boolean;
    last?: boolean;
    onPress: () => void;
};

type TrackingInfoProps = {
    icon: React.ReactNode;
    label: string;
    value: string;
};
// ============================================================
// CONSTANTS
// ============================================================

const COLORS = {
    navy: '#2F416D',
    teal: '#587C8D',
    sky: '#CBD9E6',
    text: '#334155',
    muted: '#64748B',
    red: '#E11D48',
    blue: '#2563EB',
    green: '#059669',
    amber: '#D97706',
    border: '#E2E8F0',
    white: '#FFFFFF',
};

const STATUS_LABELS: Record<string, string> = {
    PENDING: 'Chờ xác nhận',
    CONFIRMED: 'Đã xác nhận',
    ASSIGNED: 'Đã phân công',
    ON_THE_WAY: 'Đang di chuyển',
    ARRIVAL_CONFIRMING: 'Chờ xác nhận đã đến',
    ARRIVED: 'Đã đến nơi',
    IN_PROGRESS: 'Đang thực hiện',
    COMPLETION_CONFIRMING: 'Chờ nghiệm thu',
    COMPLETED: 'Đã hoàn thành',
    CANCELLED: 'Đã hủy',
    REJECTED: 'Đã từ chối',
    BOOM: 'Không tiếp nhận dịch vụ',
};


// ============================================================
// COMPONENT: TRACKING INFORMATION
// ============================================================

function TrackingInfo({
    icon,
    label,
    value,
}: TrackingInfoProps) {
    return (
        <View className="min-w-0 flex-1 flex-row items-center gap-1.5">

            <View className="h-5 w-5 items-center justify-center">
                {icon}
            </View>

            <View className="min-w-0 flex-1">
                <Text className="text-[10px] leading-[13px] text-[#64748B]">
                    {label}
                </Text>

                <Text className="mt-0.5 text-[12px] font-medium leading-[15px] text-[#2F416D]">
                    {value}
                </Text>
            </View>

        </View>
    );
}
// ============================================================
// COMPONENT: MAP CONTROL BUTTON
// ============================================================

function MapControl({
    icon,
    label,
    active = false,
    disabled = false,
    last = false,
    onPress,
}: MapControlProps) {
    return (
        <Pressable
            disabled={disabled}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={label}
            accessibilityState={{
                disabled,
                selected: active && !disabled,
            }}
            className={`h-9 w-9 items-center justify-center ${
                active && !disabled
                    ? 'bg-[#2F416D]'
                    : 'bg-white'
            } ${
                !last
                    ? 'border-b border-slate-200'
                    : ''
            }`}
        >
            <View
                style={{
                    opacity: disabled ? 0.3 : 1,
                }}
            >
                {icon}
            </View>
        </Pressable>
    );
}


// ============================================================
// CUSTOMER TRACKING MAP
// ============================================================

export default function CustomerTrackingMap({
    booking,
    focused,
    preview = false,
    onOpen,
}: Props) {
    const id = booking.bookingId;

    const bookingStatus =
        upper(booking.status);

    const isLiveTracking =
        bookingStatus === 'ON_THE_WAY';

    const enabled =
        focused && isLiveTracking;


    // ========================================================
    // MAP REFERENCE
    // ========================================================

    const mapRef =
        useRef<OceanOsmMapRef>(null);

    const [mapReady, setMapReady] =
        useState(false);

    const autoFocusDoneRef =
        useRef(false);

    const autoFocusTimerRef =
        useRef<ReturnType<typeof setTimeout> | null>(null);

    const cameraTransitionUntilRef =
        useRef(0);
    // ========================================================
    // STATES
    // ========================================================

    const [target, setTarget] =
        useState<MapPoint | null>(null);

    const [mover, setMover] =
        useState<MapPoint | null>(null);

    const [route, setRoute] =
        useState<RouteData | null>(null);

    const [state, setState] =
        useState('');

    const [attempt, setAttempt] =
        useState(0);

    const [foreground, setForeground] =
        useState(
            AppState.currentState === 'active',
        );

    const [last, setLast] =
        useState(0);

    const [gpsSource, setGpsSource] =
        useState('');

    const [speed, setSpeed] =
        useState<number | null>(null);

    const [viewMode, setViewMode] =
        useState<ViewMode>(
            isLiveTracking
                ? 'overview'
                : 'customer',
        );


    // ========================================================
    // APP STATE
    // ========================================================

    useEffect(() => {
        const subscription =
            AppState.addEventListener(
                'change',
                (value) => {
                    setForeground(
                        value === 'active',
                    );
                },
            );

        return () => {
            subscription.remove();
        };
    }, []);


    // ========================================================
    // RESET WHEN BOOKING CHANGES
    // ========================================================

    useEffect(() => {
        setTarget(null);

        setMover(null);

        setRoute(null);

        setLast(0);

        setGpsSource('');

        setSpeed(null);

        setState('');
    }, [id]);


    // ========================================================
    // RESET CAMERA MODE
    // ========================================================

    useEffect(() => {
        setViewMode(
            isLiveTracking
                ? 'overview'
                : 'customer',
        );
    }, [id, isLiveTracking]);


    // ========================================================
    // WEBSOCKET TRACKING
    // ========================================================

    useEffect(() => {
        if (!enabled || !foreground) {
            setMover(null);

            setRoute(null);

            setLast(0);

            setSpeed(null);

            setGpsSource('');

            setState('');

            return;
        }

        let active = true;

        let client: Client | null = null;

        let liveReceived = false;

        let stopped = false;

        let lastAccepted = 0;

        let previousSource = '';

        setState('Đang kết nối');


        // ====================================================
        // PARSE LOCATION
        // ====================================================

        const parse = (raw: any) => {
            try {
                return typeof raw === 'string'
                    ? JSON.parse(raw)
                    : raw;

            } catch {
                return null;
            }
        };


        // ====================================================
        // STOP TRACKING
        // ====================================================

        const stopTracking = () => {
            stopped = true;

            liveReceived = true;

            setMover(null);

            setRoute(null);

            setSpeed(null);

            setGpsSource('');

            setLast(0);

            setState('Đã dừng theo dõi');
        };


        // ====================================================
        // ACCEPT LOCATION
        // ====================================================

        const accept = (raw: any) => {
            const x = parse(raw);

            if (!x || stopped) {
                return false;
            }

            if (
                x.bookingId != null &&
                Number(x.bookingId) !== Number(id)
            ) {
                return false;
            }

            const p = point(
                x.latitude,
                x.longitude,
            );

            if (!p) {
                return false;
            }


            // Thời gian GPS

            const rawTime =
                x.timestamp ??
                x.sentAt;

            const parsed =
                stamp(x.updatedAt);

            const n =
                rawTime == null
                    ? NaN
                    : Number(rawTime);

            const when =
                Number.isFinite(parsed)
                    ? parsed
                    : Number.isFinite(n)
                        ? n < 100000000000
                            ? n * 1000
                            : n
                        : 0;

            const source =
                upper(x.source);


            // Bỏ qua GPS cũ hoặc trùng

            if (
                when > 0 &&
                when <= lastAccepted
            ) {
                return false;
            }


            // Không nhận DEMO không có timestamp
            // sau khi đã nhận GPS thật

            if (
                !when &&
                source === 'DEMO' &&
                previousSource === 'REAL'
            ) {
                return false;
            }

            if (when > 0) {
                lastAccepted = when;
            }

            previousSource = source;


            // Cập nhật tọa độ

            setMover(p);

            setLast(when);

            setGpsSource(source);


            // Vận tốc dùng cho popup marker

            setSpeed(
                x.speed != null &&
                Number.isFinite(Number(x.speed)) &&
                Number(x.speed) >= 0
                    ? Number(x.speed)
                    : null,
            );

            return true;
        };


        // ====================================================
        // CONNECT WEBSOCKET
        // ====================================================

        void (async () => {
            try {
                const token =
                    await requireAuthToken();

                if (!active) {
                    return;
                }

                client =
                    createBookingTrackingSocket(
                        token,
                        {
                            onConnect: () => {
                                if (!active || !client) {
                                    return;
                                }

                                stopped = false;

                                liveReceived = false;

                                setState('Đã kết nối');


                                // ============================
                                // SUBSCRIBE GPS
                                // ============================

                                client.subscribe(
                                    `/topic/tracking/${id}`,
                                    (message) => {
                                        if (!active) {
                                            return;
                                        }

                                        if (
                                            message.body ===
                                            'TRACKING_STOPPED'
                                        ) {
                                            stopTracking();

                                            return;
                                        }

                                        const data =
                                            parse(message.body);

                                        if (
                                            data?.stopped === true ||
                                            data === 'TRACKING_STOPPED'
                                        ) {
                                            stopTracking();

                                            return;
                                        }

                                        if (accept(data)) {
                                            setState(
                                                'Đang cập nhật vị trí',
                                            );

                                            liveReceived = true;
                                        }
                                    },
                                );


                                // ============================
                                // INITIAL LOCATION
                                // ============================

                                void getTrackingInit(id)
                                    .then((data) => {
                                        if (!active) {
                                            return;
                                        }

                                        setTarget(
                                            point(
                                                data.customerLatitude,
                                                data.customerLongitude,
                                            ),
                                        );

                                        if (
                                            !liveReceived &&
                                            !stopped &&
                                            accept(
                                                data.latestLocation,
                                            )
                                        ) {
                                            setState(
                                                'Vị trí gần nhất',
                                            );
                                        }
                                    })
                                    .catch(() => {
                                        if (
                                            active &&
                                            !liveReceived
                                        ) {
                                            setState(
                                                'Không tải được vị trí ban đầu',
                                            );
                                        }
                                    });
                            },

                            onWebSocketClose: () => {
                                if (active) {
                                    setState(
                                        'Mất kết nối, đang thử lại',
                                    );
                                }
                            },

                            onStompError: () => {
                                if (active) {
                                    setState(
                                        'Không thể theo dõi vị trí',
                                    );
                                }
                            },
                        },
                    );

                client.activate();

            } catch (error: any) {
                if (active) {
                    setState(
                        error.message ||
                        'Không thể theo dõi vị trí',
                    );
                }
            }
        })();


        // ====================================================
        // CLEANUP
        // ====================================================

        return () => {
            active = false;

            void client?.deactivate();
        };

    }, [
        id,
        enabled,
        foreground,
        attempt,
    ]);


    // ========================================================
    // LOCATION DATA
    // ========================================================

    const dest =
        target ??
        point(
            booking.customerLatitude,
            booking.customerLongitude,
        );

    const moverRef =
        useRef(mover);

    moverRef.current = mover;

    const destLat =
        dest?.latitude;

    const destLng =
        dest?.longitude;

    const hasMover =
        !!mover;


    // ========================================================
    // OSRM ROUTE
    // ========================================================

    useEffect(() => {
        if (
            !enabled ||
            !foreground ||
            !hasMover ||
            destLat == null ||
            destLng == null
        ) {
            setRoute(null);

            return;
        }

        let active = true;

        let busy = false;

        let lastRequestAt = 0;

        let lastPoint: MapPoint | null =
            null;

        setRoute(null);


        // ====================================================
        // LOAD ROUTE
        // ====================================================

        const load = async () => {
            const p =
                moverRef.current;

            if (!active || busy || !p) {
                return;
            }

            const now =
                Date.now();

            const rad =
                Math.PI / 180;


            // Tính khoảng cách di chuyển

            const a = lastPoint
                ? Math.sin(
                    (
                        p.latitude -
                        lastPoint.latitude
                    ) * rad / 2,
                ) ** 2 +
                Math.cos(p.latitude * rad) *
                Math.cos(lastPoint.latitude * rad) *
                Math.sin(
                    (
                        p.longitude -
                        lastPoint.longitude
                    ) * rad / 2,
                ) ** 2
                : 1;

            const moved =
                6371000 *
                2 *
                Math.asin(
                    Math.sqrt(
                        Math.min(1, a),
                    ),
                );


            // Giới hạn số lần gọi OSRM

            if (
                lastPoint &&
                (
                    now - lastRequestAt < 3000 ||
                    (
                        now - lastRequestAt < 30000 &&
                        moved < 20
                    )
                )
            ) {
                return;
            }

            lastRequestAt = now;

            lastPoint = p;

            busy = true;

            try {
                const result =
                    await getRouteFromOSRM({
                        fromLatitude:
                            p.latitude,

                        fromLongitude:
                            p.longitude,

                        toLatitude:
                            destLat,

                        toLongitude:
                            destLng,
                    });

                if (
                    active &&
                    moverRef.current &&
                    Number.isFinite(
                        result.distanceMeters,
                    ) &&
                    Number.isFinite(
                        result.durationSeconds,
                    )
                ) {
                    setRoute(result);
                }

            } catch {
                if (active) {
                    setRoute(null);
                }

            } finally {
                busy = false;
            }
        };

        void load();

        const timer =
            setInterval(load, 1000);

        return () => {
            active = false;

            clearInterval(timer);
        };

    }, [
        id,
        enabled,
        foreground,
        hasMover,
        destLat,
        destLng,
    ]);


    // ========================================================
    // MAP DATA
    // ========================================================

    const start =
        enabled && foreground
            ? mover
            : null;

    const center =
        dest ?? start;

    const path =
        enabled &&
        start &&
        route
            ? route.polyline
                .map((p) =>
                    point(p[0], p[1]),
                )
                .filter(
                    (p): p is MapPoint =>
                        !!p,
                )
            : [];

    // ========================================================
    // AUTO FOCUS - ĐỒNG BỘ VỚI WEB
    // ========================================================

    const cameraDataRef = useRef({
        start,
        dest,
    });

    cameraDataRef.current = {
        start,
        dest,
    };

    const hasStartPosition = !!start;
    const hasDestination = !!dest;


    // Reset khi mở lại bản đồ hoặc chuyển đơn

    useEffect(() => {
        autoFocusDoneRef.current = false;

        cameraTransitionUntilRef.current = 0;

        return () => {
            if (autoFocusTimerRef.current) {
                clearTimeout(autoFocusTimerRef.current);

                autoFocusTimerRef.current = null;
            }
        };
    }, [
        id,
        enabled,
        preview,
        foreground,
    ]);


    // Tự động hiển thị tổng quan rồi zoom vào nhân viên

    useEffect(() => {
        if (
            preview ||
            !enabled ||
            !foreground ||
            !mapReady ||
            !hasStartPosition ||
            !hasDestination ||
            autoFocusDoneRef.current
        ) {
            return;
        }

        const {
            start: initialStart,
            dest: initialDest,
        } = cameraDataRef.current;

        if (!initialStart || !initialDest) {
            return;
        }

        // Bước 1: Hiển thị cả hai vị trí

        setViewMode('overview');

        mapRef.current?.fit([
            initialStart,
            initialDest,
        ]);

        // Bước 2: Sau 1,8 giây zoom vào nhân viên

        autoFocusTimerRef.current = setTimeout(() => {
            autoFocusTimerRef.current = null;

            const latestStart =
                cameraDataRef.current.start;

            if (!latestStart) {
                return;
            }

            autoFocusDoneRef.current = true;

            cameraTransitionUntilRef.current =
                Date.now() + 900;

            setViewMode('provider');

            mapRef.current?.focus(
                latestStart,
                13,
            );

        }, 1800);

        return () => {
            if (autoFocusTimerRef.current) {
                clearTimeout(autoFocusTimerRef.current);

                autoFocusTimerRef.current = null;
            }
        };

    }, [
        id,
        preview,
        enabled,
        foreground,
        mapReady,
        hasStartPosition,
        hasDestination,
    ]);


    // Hủy tự động zoom khi người dùng chọn camera thủ công

    const cancelAutoFocus = () => {
        autoFocusDoneRef.current = true;

        if (autoFocusTimerRef.current) {
            clearTimeout(autoFocusTimerRef.current);

            autoFocusTimerRef.current = null;
        }
    };

    // ========================================================
    // FOCUS OVERVIEW
    // ========================================================

    const focusOverview = () => {
        if (!start || !dest) {
            return;
        }

        cancelAutoFocus();

        setViewMode('overview');

        mapRef.current?.fit([
            start,
            dest,
            ...path,
        ]);
    };


    // ========================================================
    // FOCUS PROVIDER
    // ========================================================

    const focusProvider = () => {
        if (!start) {
            return;
        }

        cancelAutoFocus();

        cameraTransitionUntilRef.current =
            Date.now() + 900;

        setViewMode('provider');

        mapRef.current?.focus(
            start,
            16,
        );
    };


    // ========================================================
    // FOCUS CUSTOMER
    // ========================================================

    const focusCustomer = () => {
        if (!dest) {
            return;
        }

        cancelAutoFocus();

        setViewMode('customer');

        mapRef.current?.focus(
            dest,
            16,
        );
    };

    // ========================================================
    // FOLLOW PROVIDER
    // ========================================================

    useEffect(() => {
        if (
            preview ||
            !enabled ||
            !mapReady ||
            viewMode !== 'provider' ||
            !start
        ) {
            return;
        }

        // Không ngắt hiệu ứng zoom đang diễn ra

        if (
            Date.now() <
            cameraTransitionUntilRef.current
        ) {
            return;
        }

        // Tiếp tục theo dõi GPS, giữ nguyên mức zoom

        mapRef.current?.focus(start);

    }, [
        preview,
        enabled,
        mapReady,
        viewMode,
        start?.latitude,
        start?.longitude,
    ]);
    // ========================================================
    // CONNECTION STATUS
    // ========================================================

    const connected =
        state === 'Đã kết nối' ||
        state === 'Đang cập nhật vị trí' ||
        state === 'Vị trí gần nhất';

    const connectionError =
        state.includes('Mất kết nối') ||
        state.includes('Không thể') ||
        state.includes('Không tải được');

    const connectionColor =
        connected
            ? COLORS.green
            : connectionError
                ? COLORS.red
                : state === 'Đã dừng theo dõi'
                    ? COLORS.muted
                    : COLORS.amber;

    const connectionBackground =
        connected
            ? '#ECFDF5'
            : connectionError
                ? '#FFF1F2'
                : state === 'Đã dừng theo dõi'
                    ? '#F1F5F9'
                    : '#FFFBEB';


    // ========================================================
    // CONNECTION LABEL
    // ========================================================

    const connectionLabel =
        connected
            ? start
                ? 'Đã kết nối realtime'
                : 'Đã kết nối, chờ vị trí'
            : state || 'Đang chờ vị trí';
    // ========================================================
    // ROUTE INFORMATION
    // ========================================================

    const distanceText =
        route && start
            ? `${(
                route.distanceMeters / 1000
            ).toFixed(2)} km`
            : null;

    const durationText =
        route && start
            ? `${Math.ceil(
                route.durationSeconds / 60,
            )} phút`
            : null;

    const routeText =
        distanceText && durationText
            ? `${distanceText} · ${durationText}`
            : state === 'Đã dừng theo dõi'
                ? 'Đã dừng theo dõi'
                : start && dest
                    ? 'Đang tính lộ trình...'
                    : 'Chờ vị trí';


    // ========================================================
    // TRACKING HEADER
    // ========================================================

    const renderTrackingHeader = () => {
        if (preview) {
            return null;
        }

        if (!isLiveTracking) {
            return (
                <View className="flex-row items-center gap-2 rounded-md border border-slate-100 bg-slate-50 px-2.5 py-2">

                    <View className="h-8 w-8 items-center justify-center rounded-md bg-rose-50">
                        <MapPin
                            size={16}
                            color={COLORS.red}
                        />
                    </View>

                    <View className="min-w-0 flex-1 gap-0.5">
                        <Text className="text-[10px] text-[#64748B]">
                            Điểm đến
                        </Text>

                        <Text className="text-[12px] font-medium text-[#334155]">
                            {dest
                                ? 'Vị trí khách đã đặt'
                                : 'Chưa có tọa độ'}
                        </Text>
                    </View>

                    <View
                        className="rounded-full px-2 py-1"
                        style={{
                            backgroundColor:
                                bookingStatus === 'COMPLETED'
                                    ? '#ECFDF5'
                                    : '#EDF3F8',
                        }}
                    >
                        <Text
                            className="text-[10px] font-medium"
                            style={{
                                color:
                                    bookingStatus === 'COMPLETED'
                                        ? COLORS.green
                                        : COLORS.navy,
                            }}
                        >
                            {STATUS_LABELS[bookingStatus] ||
                                bookingStatus ||
                                'Đang xử lý'}
                        </Text>
                    </View>

                </View>
            );
        }

        return (
            <View className="gap-2 rounded-md border border-slate-200 bg-slate-50 p-2">

                {/* Trạng thái kết nối */}
                <View className="flex-row items-center gap-1.5">

                    <View
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                            backgroundColor: connectionColor,
                        }}
                    />

                    <Text
                        className="flex-1 text-[11px] font-medium leading-4"
                        style={{
                            color: connectionColor,
                        }}
                    >
                        {connectionLabel}
                    </Text>

                    {enabled && (
                        <Pressable
                            onPress={() => setAttempt(value => value + 1)}
                            accessibilityLabel="Kết nối lại bản đồ"
                            hitSlop={8}
                            className="h-6 w-6 items-center justify-center"
                        >
                            <RefreshCw
                                size={14}
                                color={COLORS.teal}
                            />
                        </Pressable>
                    )}

                </View>

                {/* Đường phân cách */}
                <View className="h-px bg-slate-200" />

                {/* Hàng thông tin thứ nhất */}
                <View className="flex-row items-start gap-2">

                    <TrackingInfo
                        icon={
                            <MapPin
                                size={14}
                                color={COLORS.red}
                            />
                        }
                        label="Điểm đến"
                        value={
                            dest
                                ? 'Vị trí đã đặt'
                                : 'Chưa có tọa độ'
                        }
                    />

                    <TrackingInfo
                        icon={
                            <View className="h-3.5 w-3.5 items-center justify-center rounded-full bg-blue-100">
                                <View className="h-2 w-2 rounded-full bg-blue-600" />
                            </View>
                        }
                        label="Đối tượng"
                        value="Người thực hiện"
                    />

                </View>

                {/* Hàng thông tin thứ hai */}
                <View className="flex-row items-start gap-2">

                    <TrackingInfo
                        icon={
                            <Route
                                size={14}
                                color={COLORS.teal}
                            />
                        }
                        label="Lộ trình dự kiến"
                        value={routeText}
                    />

                    <TrackingInfo
                        icon={
                            <Clock
                                size={14}
                                color={COLORS.teal}
                            />
                        }
                        label="Cập nhật cuối"
                        value={
                            last && start
                                ? date(last)
                                : 'Chờ vị trí...'
                        }
                    />

                </View>

            </View>
        );
    };


    // ========================================================
    // MAP CONTROL ICON COLORS
    // ========================================================

    const overviewActive =
        viewMode === 'overview' &&
        !!start &&
        !!dest;

    const providerActive =
        viewMode === 'provider' &&
        !!start;

    const customerActive =
        viewMode === 'customer' &&
        !!dest;


    // ========================================================
    // MAP FOCUS CONTROLS
    //
    // Luôn hiển thị đủ ba nút.
    // Không có tọa độ thì vô hiệu hóa.
    // ========================================================

    const renderControls = () => {
        if (preview) {
            return null;
        }

        return (
            <View
                className="absolute right-2 top-2 overflow-hidden rounded-md border border-slate-300 bg-white"
                style={{
                    zIndex: 20,
                    elevation: 4,
                    shadowColor: '#000000',
                    shadowOpacity: 0.14,
                    shadowRadius: 3,
                    shadowOffset: {
                        width: 0,
                        height: 1,
                    },
                }}
            >

                {/* Xem cả hai vị trí */}

                <MapControl
                    label="Xem tổng quan"
                    active={overviewActive}
                    disabled={!start || !dest}
                    onPress={focusOverview}
                    icon={
                        <ScanSearch
                            size={17}
                            color={
                                overviewActive
                                    ? COLORS.white
                                    : COLORS.navy
                            }
                        />
                    }
                />


                {/* Theo dõi người thực hiện */}

                <MapControl
                    label="Theo dõi người thực hiện"
                    active={providerActive}
                    disabled={!start}
                    onPress={focusProvider}
                    icon={
                        <Navigation
                            size={16}
                            color={
                                providerActive
                                    ? COLORS.white
                                    : COLORS.navy
                            }
                        />
                    }
                />


                {/* Địa điểm thực hiện */}

                <MapControl
                    label="Về địa điểm thực hiện"
                    active={customerActive}
                    disabled={!dest}
                    onPress={focusCustomer}
                    last
                    icon={
                        <MapPin
                            size={16}
                            color={
                                customerActive
                                    ? COLORS.white
                                    : COLORS.red
                            }
                        />
                    }
                />

            </View>
        );
    };


    // ========================================================
    // MAP CONTENT
    // ========================================================

    const renderMap = () => (
        <View
            className="relative overflow-hidden rounded-md border border-slate-200 bg-slate-50"
            style={{
                height: preview
                    ? 110
                    : 450,
            }}
        >
            {center ? (
                <View
                    style={{
                        flex: 1,
                    }}
                    pointerEvents={
                        preview
                            ? 'none'
                            : 'auto'
                    }
                >
                    <OceanOsmMap
                        ref={mapRef}
                        onReadyChange={setMapReady}
                        center={center}
                        point={dest}
                        gps={start}
                        route={path}
                        zoom={
                            start
                                ? 13
                                : 16
                        }
                        fitMarkers={
                            !!start &&
                            !!dest
                        }
                        interactive={!preview}
                        gpsPopup={
                            start
                                ? {
                                    title: 'Người thực hiện đang di chuyển',
                                    description:
                                        speed != null
                                            ? `Vận tốc: ${(speed * 3.6).toFixed(1)} km/h`
                                            : 'Chưa có dữ liệu vận tốc',
                                }
                                : null
                        }
                    />
                </View>

            ) : (
                <View className="flex-1 items-center justify-center gap-2 px-5">

                    <MapPinned
                        size={30}
                        color={COLORS.sky}
                    />

                    <Text className="text-[13px] font-medium text-[#2F416D]">
                        Chưa có tọa độ địa điểm
                    </Text>

                    <Text className="text-center text-[11px] leading-4 text-[#64748B]">
                        Chưa có dữ liệu vị trí hợp lệ
                        để hiển thị trên bản đồ.
                    </Text>

                </View>
            )}

            {/* Các nút điều hướng camera */}

            {renderControls()}

        </View>
    );


    // ========================================================
    // PREVIEW CAPTION
    // ========================================================

    const renderPreviewCaption = () => (
        <View className="gap-1 pt-1.5">

            <Text className="text-[11px] text-[#64748B]">
                {isLiveTracking
                    ? connectionLabel
                    : 'Địa điểm thực hiện dịch vụ'}
            </Text>

            {isLiveTracking && (
                <Text className="text-[11px] font-medium text-[#2F416D]">
                    {routeText}
                </Text>
            )}

            <Text className="text-right text-[11px] font-medium text-[#587C8D]">
                Xem chi tiết ›
            </Text>

        </View>
    );


    // ========================================================
    // PREVIEW MODE
    // ========================================================

    if (preview) {
        return (
            <Pressable
                onPress={onOpen}
                accessibilityRole="button"
                accessibilityLabel="Mở bản đồ và lịch sử hoạt động"
            >
                {renderMap()}

                {renderPreviewCaption()}
            </Pressable>
        );
    }


    // ========================================================
    // MAIN RENDER
    // ========================================================

    return (
        <View className="gap-2">

            {/* Thông tin theo dõi */}

            {renderTrackingHeader()}


            {/* Bản đồ */}

            {renderMap()}

        </View>
    );
}