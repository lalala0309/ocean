import * as Location from "expo-location";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    ArrowLeft,
    CheckCircle2,
    Clock3,
    Crosshair,
    MapPin,
    Navigation,
} from "lucide-react-native";

import MapView, {
    Marker,
    Polyline,
} from "react-native-maps";

import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";

import {
    getTrackingInit,
} from "../../../api/MapApi";

import {
    confirmArrival,
} from "../../../api/BookingApi";

import {
    getRouteFromOSRM,
} from "../../../api/OsrmApi";

import {
    useAuth,
} from "../../../hooks/useAuth";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import {
    createMapClient,
    sendMapGpsLocation,
} from "../../../websocket/MapTrackingSocket";

import type {
    StaffStackParamList,
} from "../../../navigation/types";

type Props =
    NativeStackScreenProps<
        StaffStackParamList,
        "StaffRouteMap"
    >;

type CurrentPosition = {
    latitude: number;
    longitude: number;
    accuracy: number | null;
};

type CustomerPosition = {
    latitude: number;
    longitude: number;
};

function calculateDistanceMeters(
    from: {
        latitude: number;
        longitude: number;
    },
    to: {
        latitude: number;
        longitude: number;
    },
): number {
    const earthRadiusMeters = 6371000;

    const toRadians = (
        value: number,
    ) => (value * Math.PI) / 180;

    const latitude1 =
        toRadians(from.latitude);

    const latitude2 =
        toRadians(to.latitude);

    const deltaLatitude =
        toRadians(
            to.latitude -
                from.latitude,
        );

    const deltaLongitude =
        toRadians(
            to.longitude -
                from.longitude,
        );

    const a =
        Math.sin(
            deltaLatitude / 2,
        ) ** 2 +
        Math.cos(latitude1) *
            Math.cos(latitude2) *
            Math.sin(
                deltaLongitude / 2,
            ) ** 2;

    const c =
        2 *
        Math.atan2(
            Math.sqrt(a),
            Math.sqrt(1 - a),
        );

    return earthRadiusMeters * c;
}

const GPS_SEND_INTERVAL_MS = 1000;
const MIN_DISTANCE_TO_SEND_METERS = 3;
const GPS_FORCE_SEND_INTERVAL_MS = 5000;

const INITIAL_GPS_MAX_ACCURACY_METERS = 50;
const GPS_MAX_ACCURACY_METERS = 100;

export default function StaffRouteMapScreen({
    navigation,
    route,
}: Props) {
    const {
        bookingId,
    } = route.params;

    const {
        accessToken,
    } = useAuth();

    const [
        currentPosition,
        setCurrentPosition,
    ] = useState<CurrentPosition | null>(
        null,
    );

    // VỊ TRÍ ĐIỂM ĐẾN CỦA KHÁCH
    const [
        customerPosition,
        setCustomerPosition,
    ] = useState<CustomerPosition | null>(
        null,
    );

    const [
        customerError,
        setCustomerError,
    ] = useState<string | null>(
        null,
    );

    // TUYẾN ĐƯỜNG OSRM
    const [
        routePolyline,
        setRoutePolyline,
    ] = useState<
        {
            latitude: number;
            longitude: number;
        }[]
    >([]);

    // THÔNG TIN QUÃNG ĐƯỜNG
    const [
        routeInfo,
        setRouteInfo,
    ] = useState<{
        distanceKm: string;
        durationMinutes: number;
    } | null>(null);

    const [
        arrivalEligibility,
        setArrivalEligibility,
    ] = useState<{
        allowed: boolean;
        reason: string;
        distanceMeters: number | null;
        accuracy: number | null;
        updatedAt: string | null;
    }>({
        allowed: false,
        reason: "Đang chờ GPS thật từ hệ thống",
        distanceMeters: null,
        accuracy: null,
        updatedAt: null,
    });

    const mapRef =
        useRef<MapView | null>(
            null,
        );

    const mapClientRef =
        useRef<
            ReturnType<
                typeof createMapClient
            > | null
        >(null);

    const lastGpsSendTimeRef =
        useRef(0);

    const lastGpsSentPositionRef =
        useRef<{
            latitude: number;
            longitude: number;
        } | null>(null);
    
    const hasAcceptedGpsRef =
        useRef(false);

    const initialRouteLoadedRef =
        useRef(false);

    const lastRoutePositionRef =
        useRef<{
            latitude: number;
            longitude: number;
        } | null>(null);

    const lastRouteUpdateRef =
        useRef<number>(0);

    const routeUpdatingRef =
        useRef(false);

    const [
        loadingGps,
        setLoadingGps,
    ] = useState(true);

    const [
        gpsError,
        setGpsError,
    ] = useState<string | null>(
        null,
    );

    const [
        confirmingArrival,
        setConfirmingArrival,
    ] = useState(false);

    useEffect(() => {
        let mounted = true;

        let locationSubscription:
            Location.LocationSubscription | null =
            null;

        const updateCurrentPosition = (
            location: Location.LocationObject,
            source: "INITIAL" | "WATCH",
        ) => {
            if (!mounted) {
                return;
            }

            const accuracy =
                location.coords.accuracy == null
                    ? null
                    : Number(
                        location.coords.accuracy,
                    );

            const acceptedAccuracyLimit =
                hasAcceptedGpsRef.current
                    ? GPS_MAX_ACCURACY_METERS
                    : INITIAL_GPS_MAX_ACCURACY_METERS;

            const accuracyAccepted =
                accuracy != null &&
                Number.isFinite(accuracy) &&
                accuracy >= 0 &&
                accuracy <=
                    acceptedAccuracyLimit;

            if (
                accuracyAccepted &&
                !hasAcceptedGpsRef.current
            ) {
                hasAcceptedGpsRef.current =
                    true;

                console.log(
                    "PROVIDER GPS STABLE ✅",
                    {
                        accuracy,
                    },
                );
            }

            const newPosition = {
                latitude:
                    location.coords.latitude,

                longitude:
                    location.coords.longitude,

                accuracy:
                    location.coords.accuracy ??
                    null,
            };

            setCurrentPosition(
                newPosition,
            );

            console.log(
                `PROVIDER ROUTE GPS ${source}:`,
                {
                    bookingId,

                    latitude:
                        location.coords.latitude,

                    longitude:
                        location.coords.longitude,

                    accuracy:
                        location.coords.accuracy,

                    speed:
                        location.coords.speed,

                    heading:
                        location.coords.heading,
                },
            );

            const now = Date.now();

            const currentGpsPosition = {
                latitude:
                    location.coords.latitude,
                longitude:
                    location.coords.longitude,
            };

            const elapsedSinceLastSend =
                now -
                lastGpsSendTimeRef.current;

            const lastGpsSentPosition =
                lastGpsSentPositionRef.current;

            const neverSentBefore =
                lastGpsSentPosition === null;

            const distanceFromLastSent =
                lastGpsSentPosition === null
                    ? Infinity
                    : calculateDistanceMeters(
                        lastGpsSentPosition,
                        currentGpsPosition,
                    );

            const movedEnough =
                distanceFromLastSent >=
                MIN_DISTANCE_TO_SEND_METERS;

            const forceSend =
                elapsedSinceLastSend >=
                GPS_FORCE_SEND_INTERVAL_MS;

            if (
                neverSentBefore ||
                (
                    elapsedSinceLastSend >=
                        GPS_SEND_INTERVAL_MS &&
                    (
                        movedEnough ||
                        forceSend
                    )
                )
            ) {
                const sent =
                    sendMapGpsLocation(
                        mapClientRef.current,
                        {
                            bookingId,

                            latitude:
                                location.coords.latitude,

                            longitude:
                                location.coords.longitude,

                            accuracy:
                                location.coords.accuracy ??
                                null,

                            speed:
                                location.coords.speed !=
                                    null &&
                                location.coords.speed >= 0
                                    ? location.coords.speed
                                    : null,

                            heading:
                                location.coords.heading !=
                                    null &&
                                location.coords.heading >= 0
                                    ? location.coords.heading
                                    : null,

                            source: "REAL",
                        },
                    );

                if (sent) {
                    lastGpsSendTimeRef.current =
                        now;

                    lastGpsSentPositionRef.current =
                        currentGpsPosition;
                }
            }
        };

        const startLocationTracking =
            async () => {
                try {
                    setLoadingGps(true);
                    setGpsError(null);

                    // 1. Kiểm tra GPS của điện thoại
                    const servicesEnabled =
                        await Location.hasServicesEnabledAsync();

                    if (!servicesEnabled) {
                        if (mounted) {
                            setGpsError(
                                "GPS trên điện thoại đang tắt.",
                            );
                        }

                        return;
                    }

                    // 2. Kiểm tra quyền truy cập vị trí
                    let permission =
                        await Location.getForegroundPermissionsAsync();

                    if (
                        permission.status !==
                        Location.PermissionStatus.GRANTED
                    ) {
                        permission =
                            await Location.requestForegroundPermissionsAsync();
                    }

                    if (
                        permission.status !==
                        Location.PermissionStatus.GRANTED
                    ) {
                        if (mounted) {
                            setGpsError(
                                "Bạn chưa cấp quyền truy cập vị trí.",
                            );
                        }

                        return;
                    }

                    // 3. Lấy vị trí thật ngay khi mở màn hình
                    const initialLocation =
                        await Location.getCurrentPositionAsync(
                            {
                                accuracy:
                                    Location.Accuracy.Highest,
                            },
                        );

                    updateCurrentPosition(
                        initialLocation,
                        "INITIAL",
                    );

                    // 4. Theo dõi GPS thật liên tục
                    locationSubscription =
                        await Location.watchPositionAsync(
                            {
                                accuracy:
                                    Location.Accuracy.Highest,

                                timeInterval: 1000,

                                distanceInterval: 1,
                            },
                            (location) => {
                                updateCurrentPosition(
                                    location,
                                    "WATCH",
                                );
                            },
                        );

                    // Nếu màn hình đã đóng trong lúc
                    // watchPositionAsync đang khởi tạo
                    if (!mounted) {
                        locationSubscription.remove();
                        locationSubscription =
                            null;
                    }
                } catch (error) {
                    console.error(
                        "PROVIDER ROUTE GPS ERROR:",
                        error,
                    );

                    if (mounted) {
                        setGpsError(
                            "Không thể xác định vị trí hiện tại.",
                        );
                    }
                } finally {
                    if (mounted) {
                        setLoadingGps(false);
                    }
                }
            };

        void startLocationTracking();

        return () => {
            mounted = false;

            if (locationSubscription) {
                locationSubscription.remove();
                locationSubscription =
                    null;

                console.log(
                    "Đã dừng Provider GPS tracking",
                );
            }
        };
    }, [bookingId]);

    useEffect(() => {
        let mounted = true;

        const loadTrackingInit =
            async () => {
                try {
                    setCustomerError(null);

                    const data =
                        await getTrackingInit(
                            bookingId,
                        );

                    console.log(
                        "PROVIDER ROUTE TRACKING INIT:",
                        data,
                    );

                    if (!mounted) {
                        return;
                    }

                    if (
                        data.customerLatitude ==
                            null ||
                        data.customerLongitude ==
                            null
                    ) {
                        setCustomerError(
                            "Booking chưa có vị trí khách hàng.",
                        );

                        return;
                    }

                    const destination = {
                        latitude: Number(
                            data.customerLatitude,
                        ),
                        longitude: Number(
                            data.customerLongitude,
                        ),
                    };

                    setCustomerPosition(
                        destination,
                    );

                    console.log(
                        "CUSTOMER DESTINATION:",
                        {
                            bookingId,
                            ...destination,
                        },
                    );
                } catch (error) {
                    console.error(
                        "GET TRACKING INIT ERROR:",
                        error,
                    );

                    if (mounted) {
                        setCustomerError(
                            "Không thể lấy vị trí khách hàng.",
                        );
                    }
                }
            };

        void loadTrackingInit();

        return () => {
            mounted = false;
        };
    }, [bookingId]);

    useEffect(() => {
        if (!accessToken) {
            console.warn(
                "MAP SOCKET: Không có accessToken",
            );

            return;
        }

        const client =
            createMapClient(
                accessToken,
            );

        mapClientRef.current =
            client;

        client.onConnect = () => {
            console.log(
                "MAP WEBSOCKET CONNECTED ✅",
            );

            client.subscribe(
                `/topic/tracking/${bookingId}`,
                (message) => {
                    if (
                        message.body ===
                        "TRACKING_STOPPED"
                    ) {
                        console.log(
                            "MAP TRACKING STOPPED",
                        );

                        setArrivalEligibility({
                            allowed: false,
                            reason: "Tracking đã kết thúc",
                            distanceMeters: null,
                            accuracy: null,
                            updatedAt: null,
                        });

                        return;
                    }

                    try {
                        const data =
                            JSON.parse(
                                message.body,
                            );

                        console.log(
                            "MAP TRACKING RECEIVED:",
                            data,
                        );

                        const responseGpsSource =
                            String(
                                data?.source ?? "",
                            )
                                .trim()
                                .toUpperCase();

                        if (responseGpsSource === "REAL") {
                            setArrivalEligibility({
                                allowed:
                                    data?.arrivalAllowed === true,

                                reason:
                                    data?.arrivalReason ??
                                    "Chưa đủ điều kiện báo đã đến",

                                distanceMeters:
                                    data?.distanceToCustomerMeters !=
                                    null
                                        ? Number(
                                            data.distanceToCustomerMeters,
                                        )
                                        : null,

                                accuracy:
                                    data?.accuracy != null
                                        ? Number(data.accuracy)
                                        : null,

                                updatedAt:
                                    data?.updatedAt ?? null,
                            });
                        }
                    } catch (error) {
                        console.error(
                            "MAP TRACKING PARSE ERROR:",
                            error,
                        );
                    }
                },
            );

            console.log(
                "MAP SUBSCRIBED:",
                `/topic/tracking/${bookingId}`,
            );
        };

        client.activate();

        return () => {
            console.log(
                "MAP WEBSOCKET DISCONNECT",
            );

            mapClientRef.current =
                null;

            void client.deactivate();
        };
    }, [
        accessToken,
        bookingId,
    ]);

    useEffect(() => {
        if (
            !currentPosition ||
            !customerPosition ||
            routeUpdatingRef.current
        ) {
            return;
        }

        const now = Date.now();

        const lastRoutePosition =
            lastRoutePositionRef.current;

        const movedMeters =
            lastRoutePosition
                ? calculateDistanceMeters(
                    lastRoutePosition,
                    currentPosition,
                )
                : Number.POSITIVE_INFINITY;

        const elapsedMs =
            now -
            lastRouteUpdateRef.current;

        const shouldUpdateRoute =
            !initialRouteLoadedRef.current ||
            movedMeters >= 20 ||
            elapsedMs >= 30_000;

        if (!shouldUpdateRoute) {
            return;
        }

        const loadRoute =
            async () => {
                routeUpdatingRef.current =
                    true;

                try {
                    const result =
                        await getRouteFromOSRM({
                            fromLatitude:
                                currentPosition.latitude,

                            fromLongitude:
                                currentPosition.longitude,

                            toLatitude:
                                customerPosition.latitude,

                            toLongitude:
                                customerPosition.longitude,
                        });

                    setRoutePolyline(
                        result.polyline.map(
                            ([
                                latitude,
                                longitude,
                            ]) => ({
                                latitude,
                                longitude,
                            }),
                        ),
                    );

                    setRouteInfo({
                        distanceKm: (
                            result.distanceMeters /
                            1000
                        ).toFixed(2),

                        durationMinutes:
                            Math.ceil(
                                result.durationSeconds /
                                    60,
                            ),
                    });

                    // GHI NHỚ LẦN TÍNH ROUTE NÀY
                    initialRouteLoadedRef.current =
                        true;

                    lastRoutePositionRef.current =
                        {
                            latitude:
                                currentPosition.latitude,

                            longitude:
                                currentPosition.longitude,
                        };

                    lastRouteUpdateRef.current =
                        Date.now();

                    console.log(
                        "PROVIDER ROUTE OSRM UPDATED:",
                        {
                            movedMeters:
                                Number.isFinite(
                                    movedMeters,
                                )
                                    ? Math.round(
                                        movedMeters,
                                    )
                                    : "INITIAL",

                            distanceMeters:
                                result.distanceMeters,

                            durationSeconds:
                                result.durationSeconds,

                            polylinePoints:
                                result.polyline.length,
                        },
                    );
                } catch (error) {
                    console.error(
                        "PROVIDER ROUTE OSRM ERROR:",
                        error,
                    );
                } finally {
                    routeUpdatingRef.current =
                        false;
                }
            };

        void loadRoute();
    }, [
        currentPosition,
        customerPosition,
    ]);

    const handleConfirmArrival = async () => {
        if (!arrivalEligibility.allowed) {
            Alert.alert(
                "Chưa thể báo đã đến",
                arrivalEligibility.reason ||
                    "Bạn chưa đủ điều kiện báo đã đến.",
            );

            return;
        }

        try {
            setConfirmingArrival(true);

            await confirmArrival(
                bookingId,
            );

            setArrivalEligibility({
                allowed: false,
                reason: "Đã gửi xác nhận đến nơi",
                distanceMeters:
                    arrivalEligibility.distanceMeters,
                accuracy:
                    arrivalEligibility.accuracy,
                updatedAt:
                    arrivalEligibility.updatedAt,
            });

            Alert.alert(
                "Đã báo đến nơi",
                "Đang chờ khách hàng xác nhận đã gặp.",
                [
                    {
                        text: "OK",
                        onPress: () =>
                            navigation.goBack(),
                    },
                ],
            );
        } catch (error: any) {
            console.error(
                "CONFIRM ARRIVAL ERROR:",
                error,
            );

            Alert.alert(
                "Không thể xác nhận đã đến",
                error?.response?.data?.message ??
                    error?.message ??
                    "Có lỗi xảy ra khi xác nhận đến nơi.",
            );
        } finally {
            setConfirmingArrival(false);
        }
    };

    const fitOverview = () => {
        if (
            !currentPosition ||
            !customerPosition
        ) {
            return;
        }

        mapRef.current?.fitToCoordinates(
            [
                {
                    latitude:
                        currentPosition.latitude,
                    longitude:
                        currentPosition.longitude,
                },
                {
                    latitude:
                        customerPosition.latitude,
                    longitude:
                        customerPosition.longitude,
                },
            ],
            {
                edgePadding: {
                    top: 80,
                    right: 60,
                    bottom: 80,
                    left: 60,
                },
                animated: true,
            },
        );
    };

    return (
        <SafeAreaView
            edges={["top"]}
            className="flex-1 bg-[#F5EFEB]"
            style={{ backgroundColor: "#F5EFEB" }}
        >
            {/* HEADER */}
            <View className="flex-row items-center bg-[#2F416D] px-5 py-3">
                <Pressable
                    onPress={() =>
                        navigation.goBack()
                    }
                    className="
                        h-10
                        w-10
                        items-center
                        justify-center
                        rounded-xl
                        bg-white/10
                        active:bg-white/20
                    "
                >
                    <ArrowLeft
                        size={21}
                        color="#FFFFFF"
                    />
                </Pressable>

                <View className="ml-3 flex-1">
                    <Text className="text-[11px] font-semibold text-[#CBD9E6]">
                        Theo dõi vị trí
                    </Text>

                    <Text className="mt-0.5 text-[19px] font-semibold text-white">
                        Bản đồ chỉ đường
                    </Text>
                </View>

                <View className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5">
                    <Text className="text-[10px] font-bold text-white">
                        #{bookingId}
                    </Text>
                </View>
            </View>

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                style={{ backgroundColor: "#F5EFEB" }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: 20,
                    paddingTop: 14,
                    paddingBottom: 30,
                }}
            >
                <View className="rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
                    {loadingGps ? (
                        <View className="items-center py-4">
                            <ActivityIndicator
                                size="small"
                                color="#2F416D"
                            />

                            <Text className="mt-2 text-[11px] text-[#64748B]">
                                Đang xác định vị trí của bạn...
                            </Text>
                        </View>
                    ) : gpsError ? (
                        <View className="flex-row items-center">
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-red-50">
                                <Crosshair
                                    size={20}
                                    color="#EF4444"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[12px] font-bold text-red-500">
                                    Không thể lấy vị trí
                                </Text>

                                <Text className="mt-1 text-[11px] leading-4 text-[#64748B]">
                                    {gpsError}
                                </Text>
                            </View>
                        </View>
                    ) : currentPosition ? (
                        <View className="flex-row items-center">
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-emerald-50">
                                <Crosshair
                                    size={20}
                                    color="#059669"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <View className="flex-row items-center">
                                    <Text className="text-[13px] font-bold text-[#2F416D]">
                                        GPS đang hoạt động
                                    </Text>

                                    <CheckCircle2
                                        size={15}
                                        color="#059669"
                                        style={{
                                            marginLeft: 5,
                                        }}
                                    />
                                </View>

                                <Text className="mt-1 text-[11px] leading-4 text-[#64748B]">
                                    Vị trí thật đang được cập nhật liên tục.
                                </Text>
                            </View>

                            <View className="ml-2 rounded-lg bg-emerald-50 px-2.5 py-1.5">
                                <Text className="text-[10px] font-bold text-emerald-700">
                                    ±
                                    {currentPosition.accuracy !== null
                                        ? Math.round(
                                            currentPosition.accuracy,
                                        )
                                        : "--"}{" "}
                                    m
                                </Text>
                            </View>
                        </View>
                    ) : null}
                </View>

                {/* VỊ TRÍ KHÁCH HÀNG */}
                <View className="mt-3 rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
                    {customerError ? (
                        <View className="flex-row items-center">
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-red-50">
                                <MapPin
                                    size={20}
                                    color="#EF4444"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[12px] font-bold text-red-500">
                                    Không thể lấy điểm đến
                                </Text>

                                <Text className="mt-1 text-[11px] leading-4 text-[#64748B]">
                                    {customerError}
                                </Text>
                            </View>
                        </View>
                    ) : customerPosition ? (
                        <View className="flex-row items-center">
                            <View className="h-10 w-10 items-center justify-center rounded-xl bg-rose-50">
                                <MapPin
                                    size={20}
                                    color="#E11D48"
                                />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text className="text-[13px] font-bold text-[#2F416D]">
                                    Điểm đến khách hàng
                                </Text>

                                <Text className="mt-1 text-[11px] leading-4 text-[#64748B]">
                                    Vị trí khách đã chọn cho đơn hàng.
                                </Text>
                            </View>

                            <View className="ml-2 rounded-lg bg-rose-50 px-2.5 py-1.5">
                                <Text className="text-[9px] font-bold text-rose-700">
                                    Đã xác định
                                </Text>
                            </View>
                        </View>
                    ) : (
                        <View className="flex-row items-center">
                            <ActivityIndicator
                                size="small"
                                color="#2F416D"
                            />

                            <Text className="ml-3 text-[11px] text-[#64748B]">
                                Đang lấy điểm đến khách hàng...
                            </Text>
                        </View>
                    )}
                </View>

                {/* THÔNG TIN LỘ TRÌNH */}
                <View className="mt-3 rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
                    <View className="flex-row items-center">
                        <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
                            <Navigation
                                size={18}
                                color="#2F416D"
                            />
                        </View>

                        <View className="ml-3 flex-1">
                            <Text className="text-[13px] font-bold text-[#2F416D]">
                                Lộ trình di chuyển
                            </Text>

                            <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                Khoảng cách và thời gian dự kiến
                            </Text>
                        </View>
                    </View>

                    {routeInfo ? (
                        <View className="mt-3 flex-row gap-2">
                            <View className="flex-1 rounded-xl border border-[#E3EBF3] bg-[#F1F5F9] px-3 py-3">
                                <Text className="text-[10px] font-medium text-[#64748B]">
                                    Quãng đường
                                </Text>

                                <Text className="mt-1 text-[19px] font-bold text-[#2F416D]">
                                    {routeInfo.distanceKm} km
                                </Text>
                            </View>

                            <View className="flex-1 rounded-xl border border-[#E3EBF3] bg-[#F1F5F9] px-3 py-3">
                                <View className="flex-row items-center">
                                    <Clock3
                                        size={13}
                                        color="#587C8D"
                                    />

                                    <Text className="ml-1.5 text-[10px] font-medium text-[#64748B]">
                                        Thời gian
                                    </Text>
                                </View>

                                <Text className="mt-1 text-[19px] font-bold text-[#2F416D]">
                                    {routeInfo.durationMinutes} phút
                                </Text>
                            </View>
                        </View>
                    ) : (
                        <View className="mt-4 flex-row items-center justify-center py-2">
                            <ActivityIndicator
                                size="small"
                                color="#2F416D"
                            />

                            <Text className="ml-2 text-[10px] text-[#64748B]">
                                Đang tính tuyến đường...
                            </Text>
                        </View>
                    )}
                </View>

                {/* BẢN ĐỒ */}
                {currentPosition &&
                    customerPosition && (
                        <View className="mt-3 rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
                            {/* HEADER BẢN ĐỒ */}
                            <View className="flex-row items-center">
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                    <MapPin
                                        size={18}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="ml-3 flex-1">
                                    <Text className="text-[13px] font-bold text-[#2F416D]">
                                        Bản đồ trực tiếp
                                    </Text>

                                    <Text className="mt-0.5 text-[10px] text-[#64748B]">
                                        Theo dõi vị trí và tuyến đường hiện tại
                                    </Text>
                                </View>
                            </View>

                            {/* CHÚ THÍCH */}
                            <View className="mt-3 flex-row items-center">
                                <View className="mr-4 flex-row items-center">
                                    <View className="h-2.5 w-2.5 rounded-full bg-blue-500" />

                                    <Text className="ml-1.5 text-[10px] font-semibold text-[#64748B]">
                                        Vị trí của bạn
                                    </Text>
                                </View>

                                <View className="flex-row items-center">
                                    <View className="h-2.5 w-2.5 rounded-full bg-red-500" />

                                    <Text className="ml-1.5 text-[10px] font-semibold text-[#64748B]">
                                        Khách hàng
                                    </Text>
                                </View>
                            </View>

                            {/* MAP */}
                            <View className="relative mt-3 h-[360px] overflow-hidden rounded-xl border border-[#D9E6F2]">
                                <MapView
                                    ref={mapRef}
                                    onMapReady={fitOverview}
                                    style={{
                                        flex: 1,
                                    }}
                                    initialRegion={{
                                        latitude:
                                            currentPosition.latitude,
                                        longitude:
                                            currentPosition.longitude,
                                        latitudeDelta: 0.01,
                                        longitudeDelta: 0.01,
                                    }}
                                    showsUserLocation={false}
                                    showsMyLocationButton={false}
                                >
                                    {/* TUYẾN ĐƯỜNG */}
                                    {routePolyline.length > 0 && (
                                        <Polyline
                                            coordinates={
                                                routePolyline
                                            }
                                            strokeColor="#2563EB"
                                            strokeWidth={5}
                                        />
                                    )}

                                    {/* Vị trí nhân viên */}
                                    <Marker
                                        coordinate={{
                                            latitude:
                                                currentPosition.latitude,
                                            longitude:
                                                currentPosition.longitude,
                                        }}
                                        title="Vị trí của bạn"
                                        description="Nhân viên"
                                        pinColor="blue"
                                    />

                                    {/* CUSTOMER */}
                                    <Marker
                                        coordinate={{
                                            latitude:
                                                customerPosition.latitude,
                                            longitude:
                                                customerPosition.longitude,
                                        }}
                                        title="Vị trí khách hàng"
                                        description="Điểm đến"
                                        pinColor="red"
                                    />
                                </MapView>

                                {/* NÚT CĂN LẠI BẢN ĐỒ */}
                                <Pressable
                                    onPress={fitOverview}
                                    className="
                                        absolute
                                        right-3
                                        top-3
                                        h-10
                                        w-10
                                        items-center
                                        justify-center
                                        rounded-xl
                                        border
                                        border-[#D9E6F2]
                                        bg-white
                                        shadow-sm
                                        active:opacity-80
                                    "
                                >
                                    <Crosshair
                                        size={19}
                                        color="#2F416D"
                                    />
                                </Pressable>
                            </View>
                        </View>
                    )}

                {/* TRẠNG THÁI BÁO ĐÃ ĐẾN */}
                <View
                    className={`mt-3 rounded-2xl border p-4 ${
                        arrivalEligibility.allowed
                            ? "border-emerald-200 bg-white"
                            : "border-amber-200 bg-white"
                    }`}
                >
                    {/* HEADER TRẠNG THÁI */}
                    <View className="flex-row items-center">
                        <View
                            className={`h-10 w-10 items-center justify-center rounded-xl ${
                                arrivalEligibility.allowed
                                    ? "bg-emerald-50"
                                    : "bg-amber-50"
                            }`}
                        >
                            {arrivalEligibility.allowed ? (
                                <CheckCircle2
                                    size={21}
                                    color="#059669"
                                />
                            ) : (
                                <Crosshair
                                    size={21}
                                    color="#D97706"
                                />
                            )}
                        </View>

                        <View className="ml-3 flex-1">
                            <Text
                                className={`text-[12px] font-bold ${
                                    arrivalEligibility.allowed
                                        ? "text-emerald-700"
                                        : "text-amber-700"
                                }`}
                            >
                                {arrivalEligibility.allowed
                                    ? "Đủ điều kiện báo đã đến"
                                    : "Chưa thể báo đã đến"}
                            </Text>

                            <Text className="mt-1 text-[11px] leading-4 text-[#64748B]">
                                {arrivalEligibility.allowed
                                    ? "Bạn đang ở trong phạm vi cho phép để báo đã đến."
                                    : arrivalEligibility.reason}
                            </Text>
                        </View>
                    </View>

                    {/* THÔNG TIN GPS */}
                    {(arrivalEligibility.distanceMeters !== null ||
                        arrivalEligibility.accuracy !== null) && (
                        <View className="mt-3 flex-row gap-2">
                            <View className="flex-1 rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                                <Text className="text-[10px] font-medium text-[#64748B]">
                                    Cách khách hàng
                                </Text>

                                <Text className="mt-1 text-[16px] font-bold text-[#2F416D]">
                                    {arrivalEligibility.distanceMeters !== null
                                        ? `${Math.round(
                                            arrivalEligibility.distanceMeters,
                                        )} m`
                                        : "--"}
                                </Text>
                            </View>

                            <View className="flex-1 rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                                <Text className="text-[10px] font-medium text-[#64748B]">
                                    Sai số GPS
                                </Text>

                                <Text className="mt-1 text-[16px] font-bold text-[#2F416D]">
                                    {arrivalEligibility.accuracy !== null
                                        ? `±${Math.round(
                                            arrivalEligibility.accuracy,
                                        )} m`
                                        : "--"}
                                </Text>
                            </View>
                        </View>
                    )}

                    {/* NÚT XÁC NHẬN */}
                    <Pressable
                        disabled={
                            !arrivalEligibility.allowed ||
                            confirmingArrival
                        }
                        onPress={() =>
                            void handleConfirmArrival()
                        }
                        className={`mt-4 flex-row items-center justify-center rounded-xl py-3.5 ${
                            arrivalEligibility.allowed &&
                            !confirmingArrival
                                ? "bg-[#2F416D] active:opacity-80"
                                : "bg-slate-400"
                        }`}
                    >
                        {confirmingArrival ? (
                            <ActivityIndicator
                                size="small"
                                color="#FFFFFF"
                            />
                        ) : (
                            <>
                                <CheckCircle2
                                    size={16}
                                    color="#FFFFFF"
                                />

                                <Text className="ml-2 text-[12px] font-bold text-white">
                                    Xác nhận đã đến
                                </Text>
                            </>
                        )}
                    </Pressable>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}
