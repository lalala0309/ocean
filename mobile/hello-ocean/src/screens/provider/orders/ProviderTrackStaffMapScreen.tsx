import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    ArrowLeft,
    Clock3,
    Crosshair,
    MapPin,
    Navigation,
    UserRound,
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
    getRouteFromOSRM,
} from "../../../api/OsrmApi";

import {
    useAuth,
} from "../../../hooks/useAuth";

import ProviderLayout from "../../../layouts/ProviderLayout";

import {
    createMapClient,
} from "../../../websocket/MapTrackingSocket";

import type {
    ProviderStackParamList,
} from "../../../navigation/types";

type Props =
    NativeStackScreenProps<
        ProviderStackParamList,
        "ProviderTrackStaffMap"
    >;

type Position = {
    latitude: number;
    longitude: number;
};

export default function ProviderTrackStaffMapScreen({
    navigation,
    route,
}: Props) {
    const {
        bookingId,
        staffName,
    } = route.params;

    const {
        accessToken,
    } = useAuth();

    const [
        staffPosition,
        setStaffPosition,
    ] = useState<Position | null>(
        null,
    );

    const [
        customerPosition,
        setCustomerPosition,
    ] = useState<Position | null>(
        null,
    );

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState<string | null>(
        null,
    );

    const [
        routePolyline,
        setRoutePolyline,
    ] = useState<
        Position[]
    >([]);

    const [
        routeInfo,
        setRouteInfo,
    ] = useState<{
        distanceKm: string;
        durationMinutes: number;
    } | null>(
        null,
    );

    const mapRef =
        useRef<MapView | null>(
            null,
        );

    const lastRoutePositionRef =
        useRef<Position | null>(
            null,
        );

    const lastRouteUpdateRef =
        useRef(0);

    const routeUpdatingRef =
        useRef(false);

    useEffect(() => {
        let mounted = true;

        const loadTrackingInit =
            async () => {
                try {
                    setLoading(true);
                    setError(null);

                    const data =
                        await getTrackingInit(
                            bookingId,
                        );

                    console.log(
                        "PROVIDER STAFF TRACKING INIT:",
                        data,
                    );

                    if (!mounted) {
                        return;
                    }

                    if (
                        data.customerLatitude !=
                            null &&
                        data.customerLongitude !=
                            null
                    ) {
                        setCustomerPosition({
                            latitude: Number(
                                data.customerLatitude,
                            ),
                            longitude: Number(
                                data.customerLongitude,
                            ),
                        });
                    }

                    const latestLocation: any =
                        data.latestLocation;

                    if (
                        latestLocation &&
                        typeof latestLocation === "object" &&
                        latestLocation.latitude != null &&
                        latestLocation.longitude != null
                    ) {
                        setStaffPosition({
                            latitude: Number(
                                latestLocation.latitude,
                            ),
                            longitude: Number(
                                latestLocation.longitude,
                            ),
                        });
                    }
                } catch (err) {
                    console.error(
                        "PROVIDER STAFF TRACKING INIT ERROR:",
                        err,
                    );

                    if (mounted) {
                        setError(
                            "Không thể tải thông tin theo dõi.",
                        );
                    }
                } finally {
                    if (mounted) {
                        setLoading(false);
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
                "PROVIDER STAFF MAP: Không có accessToken",
            );

            return;
        }

        const client =
            createMapClient(
                accessToken,
            );

        client.onConnect = () => {
            console.log(
                "PROVIDER STAFF MAP CONNECTED ✅",
            );

            client.subscribe(
                `/topic/tracking/${bookingId}`,
                (message) => {
                    if (
                        message.body ===
                        "TRACKING_STOPPED"
                    ) {
                        console.log(
                            "PROVIDER STAFF TRACKING STOPPED",
                        );

                        return;
                    }

                    try {
                        const data =
                            JSON.parse(
                                message.body,
                            );

                        console.log(
                            "PROVIDER STAFF MAP RECEIVED:",
                            data,
                        );

                        if (
                            data?.latitude == null ||
                            data?.longitude == null
                        ) {
                            return;
                        }

                        setStaffPosition({
                            latitude: Number(
                                data.latitude,
                            ),
                            longitude: Number(
                                data.longitude,
                            ),
                        });
                    } catch (err) {
                        console.error(
                            "PROVIDER STAFF MAP PARSE ERROR:",
                            err,
                        );
                    }
                },
            );

            console.log(
                "PROVIDER STAFF MAP SUBSCRIBED:",
                `/topic/tracking/${bookingId}`,
            );
        };

        client.activate();

        return () => {
            console.log(
                "PROVIDER STAFF MAP DISCONNECT",
            );

            void client.deactivate();
        };
    }, [
        accessToken,
        bookingId,
    ]);

    useEffect(() => {
        if (
            !staffPosition ||
            !customerPosition ||
            routeUpdatingRef.current
        ) {
            return;
        }

        const now =
            Date.now();

        const lastPosition =
            lastRoutePositionRef.current;

        const movedMeters =
            lastPosition
                ? calculateDistanceMeters(
                      lastPosition,
                      staffPosition,
                  )
                : Number.POSITIVE_INFINITY;

        const elapsed =
            now -
            lastRouteUpdateRef.current;

        const shouldUpdate =
            !lastPosition ||
            movedMeters >= 20 ||
            elapsed >= 30000;

        if (!shouldUpdate) {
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
                                staffPosition.latitude,

                            fromLongitude:
                                staffPosition.longitude,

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

                    lastRoutePositionRef.current =
                        staffPosition;

                    lastRouteUpdateRef.current =
                        Date.now();
                } catch (err) {
                    console.error(
                        "PROVIDER STAFF ROUTE ERROR:",
                        err,
                    );
                } finally {
                    routeUpdatingRef.current =
                        false;
                }
            };

        void loadRoute();
    }, [
        staffPosition,
        customerPosition,
    ]);

    const fitOverview = () => {
        if (
            !staffPosition ||
            !customerPosition
        ) {
            return;
        }

        mapRef.current?.fitToCoordinates(
            [
                staffPosition,
                customerPosition,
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
        <ProviderLayout>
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
                        Theo dõi nhân viên
                    </Text>

                    <Text className="mt-0.5 text-[19px] font-semibold text-white">
                        {staffName ??
                            "Nhân viên"}
                    </Text>
                </View>

                <View className="rounded-lg bg-white/10 px-3 py-1.5">
                    <Text className="text-[10px] font-bold text-white">
                        #{bookingId}
                    </Text>
                </View>
            </View>

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                showsVerticalScrollIndicator={
                    false
                }
                contentContainerStyle={{
                    paddingHorizontal: 20,
                    paddingTop: 16,
                    paddingBottom: 30,
                }}
            >
                {loading ? (
                    <View className="items-center py-10">
                        <ActivityIndicator
                            size="large"
                            color="#2F416D"
                        />

                        <Text className="mt-3 text-[11px] text-[#475569]">
                            Đang tải vị trí nhân viên...
                        </Text>
                    </View>
                ) : error ? (
                    <View className="rounded-2xl border border-red-100 bg-red-50 p-4">
                        <Text className="text-center text-[12px] font-semibold text-red-500">
                            {error}
                        </Text>
                    </View>
                ) : (
                    <>
                        <View className="rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
                            {/* Thông tin nhân viên đang theo dõi */}
                            <View className="flex-row items-center">
                                <View className="h-10 w-10 items-center justify-center rounded-full bg-blue-50">
                                    <UserRound
                                        size={20}
                                        color="#2563EB"
                                    />
                                </View>

                                <View className="ml-3 flex-1">
                                    <Text className="text-[13px] font-bold text-[#2F416D]">
                                        {staffName ??
                                            "Nhân viên"}
                                    </Text>

                                    <Text className={`mt-1 text-[11px] ${staffPosition ? "text-[#047857]" : "text-[#92400E]"}`}>
                                        {staffPosition
                                            ? "Vị trí đang được cập nhật theo thời gian thực."
                                            : "Đang chờ vị trí từ nhân viên."}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        {/* Thông tin lộ trình dự kiến */}
                        <View className="mt-3 rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
                            <View className="flex-row items-center">
                                <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                    <Navigation
                                        size={18}
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="ml-3 flex-1">
                                    <Text className="text-[13px] font-bold text-[#2F416D]">
                                        Lộ trình hiện tại
                                    </Text>

                                    <Text className="mt-0.5 text-[11px] text-[#475569]">
                                        Từ nhân viên đến khách hàng
                                    </Text>
                                </View>
                            </View>

                            {routeInfo ? (
                                <View className="mt-3 flex-row gap-2">
                                    <View className="flex-1 rounded-xl border border-[#E2EAF3] bg-[#F2F6FA] px-3 py-2.5">
                                        <Text className="text-[10px] font-medium text-[#475569]">
                                            Quãng đường
                                        </Text>

                                        <Text className="mt-1 text-[19px] font-bold text-[#2F416D]">
                                            {
                                                routeInfo.distanceKm
                                            }{" "}
                                            km
                                        </Text>
                                    </View>

                                    <View className="flex-1 rounded-xl border border-[#E2EAF3] bg-[#F2F6FA] px-3 py-2.5">
                                        <View className="flex-row items-center">
                                            <Clock3
                                                size={
                                                    13
                                                }
                                                color="#587C8D"
                                            />

                                            <Text className="ml-1.5 text-[10px] font-medium text-[#475569]">
                                                Thời gian
                                            </Text>
                                        </View>

                                        <Text className="mt-1 text-[19px] font-bold text-[#2F416D]">
                                            {
                                                routeInfo.durationMinutes
                                            }{" "}
                                            phút
                                        </Text>
                                    </View>
                                </View>
                            ) : (
                                <Text className="mt-4 text-center text-[11px] text-[#475569]">
                                    Đang chờ đủ vị trí để tính tuyến đường...
                                </Text>
                            )}
                        </View>

                        {/* Bản đồ và chú thích vị trí */}
                        {staffPosition &&
                            customerPosition && (
                                <View className="mt-3 rounded-2xl border border-[#D9E6F2] bg-white p-3.5">
                                    <View className="flex-row items-center">
                                        <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EEF2F7]">
                                            <MapPin
                                                size={
                                                    18
                                                }
                                                color="#2F416D"
                                            />
                                        </View>

                                        <View className="ml-3 flex-1">
                                            <Text className="text-[13px] font-bold text-[#2F416D]">
                                                Bản đồ trực tiếp
                                            </Text>

                                            <Text className="mt-0.5 text-[11px] text-[#475569]">
                                                Theo dõi vị trí nhân viên realtime
                                            </Text>
                                        </View>
                                    </View>

                                    <View className="mt-3 flex-row items-center">
                                        <View className="mr-4 flex-row items-center">
                                            <View className="h-2.5 w-2.5 rounded-full bg-blue-500" />

                                            <Text className="ml-1.5 text-[10px] font-semibold text-[#475569]">
                                                Nhân viên
                                            </Text>
                                        </View>

                                        <View className="flex-row items-center">
                                            <View className="h-2.5 w-2.5 rounded-full bg-red-500" />

                                            <Text className="ml-1.5 text-[10px] font-semibold text-[#475569]">
                                                Khách hàng
                                            </Text>
                                        </View>
                                    </View>

                                    <View className="relative mt-3 h-[360px] overflow-hidden rounded-xl border border-[#D9E6F2]">
                                        <MapView
                                            ref={
                                                mapRef
                                            }
                                            onMapReady={
                                                fitOverview
                                            }
                                            style={{
                                                flex: 1,
                                            }}
                                            initialRegion={{
                                                latitude:
                                                    staffPosition.latitude,
                                                longitude:
                                                    staffPosition.longitude,
                                                latitudeDelta: 0.01,
                                                longitudeDelta: 0.01,
                                            }}
                                            showsUserLocation={
                                                false
                                            }
                                            showsMyLocationButton={
                                                false
                                            }
                                        >
                                            {routePolyline.length >
                                                0 && (
                                                <Polyline
                                                    coordinates={
                                                        routePolyline
                                                    }
                                                    strokeColor="#2563EB"
                                                    strokeWidth={
                                                        5
                                                    }
                                                />
                                            )}

                                            <Marker
                                                coordinate={
                                                    staffPosition
                                                }
                                                title={
                                                    staffName ??
                                                    "Nhân viên"
                                                }
                                                description="Nhân viên đang di chuyển"
                                                pinColor="blue"
                                            />

                                            <Marker
                                                coordinate={
                                                    customerPosition
                                                }
                                                title="Vị trí khách hàng"
                                                description="Điểm đến"
                                                pinColor="red"
                                            />
                                        </MapView>

                                        <Pressable
                                            onPress={
                                                fitOverview
                                            }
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
                                                size={
                                                    19
                                                }
                                                color="#2F416D"
                                            />
                                        </Pressable>
                                    </View>
                                </View>
                            )}
                    </>
                )}
            </ScrollView>
        </ProviderLayout>
    );
}

function calculateDistanceMeters(
    from: Position,
    to: Position,
) {
    const earthRadiusMeters =
        6371000;

    const toRadians = (
        value: number,
    ) => (value * Math.PI) / 180;

    const latitude1 =
        toRadians(
            from.latitude,
        );

    const latitude2 =
        toRadians(
            to.latitude,
        );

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

    return (
        earthRadiusMeters * c
    );
}