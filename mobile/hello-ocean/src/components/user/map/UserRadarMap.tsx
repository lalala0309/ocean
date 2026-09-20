import {
    MapPin,
    Navigation,
    Store,
} from "lucide-react-native";

import {
    forwardRef,
    useCallback,
    useEffect,
    useImperativeHandle,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    Animated,
    Easing,
    Keyboard,
    LayoutChangeEvent,
    Pressable,
    Text,
    View,
} from "react-native";

import MapView, {
    Circle,
    Marker,
} from "react-native-maps";

// =====================================================
// TYPES
// =====================================================

export type RadarProviderMarker = {
    id:
        | number
        | string;

    providerId?: number;

    name?: string;

    shopName?: string;

    latitude: number;

    longitude: number;

    distanceKm?: number;

    rating?: number;

    [key: string]: any;
};

export type RadarSearchLocation = {
    latitude: number;
    longitude: number;
};

export type UserRadarMapRef = {
    focusProvider: (
        provider:
            RadarProviderMarker,
    ) => void;

    focusLocation: (
        location:
            RadarSearchLocation,
    ) => void;

    recenter: () => void;
};

type Props = {
    latitude: number;

    longitude: number;

    searchLocation?:
        RadarSearchLocation |
        null;

    selectedLocation?:
        RadarSearchLocation |
        null;

    locationSelectionEnabled?: boolean;

    radiusKm: number;

    markers?: RadarProviderMarker[];

    selectedProvider?: any;

    onMarkerPress?: (
        provider:
            RadarProviderMarker,
    ) => void;

    onLocationPicked?: (
        location:
            RadarSearchLocation,
    ) => void;

    onRecenterPress?: () =>
        void | Promise<void>;
};

// =====================================================
// CONSTANTS
// =====================================================

const RADAR_BASE_SIZE =
    200;

const RADAR_RADIUS =
    92;

const RADAR_ROTATION_DURATION =
    13000;

const RADAR_WAVE_DURATION =
    4200;

// =====================================================
// RADAR EFFECT
// =====================================================

function MobileRadarEffect({
    centerColor = "#2563EB",
    showCenterDot = true,
}: {
    centerColor?: string;
    showCenterDot?: boolean;
}) {
    const rotation =
        useRef(
            new Animated.Value(
                0,
            ),
        ).current;

    const wave =
        useRef(
            new Animated.Value(
                0,
            ),
        ).current;

    useEffect(() => {
        rotation.setValue(
            0,
        );

        wave.setValue(
            0,
        );

        const rotateLoop =
            Animated.loop(
                Animated.timing(
                    rotation,
                    {
                        toValue:
                            1,

                        duration:
                            RADAR_ROTATION_DURATION,

                        easing:
                            Easing.linear,

                        useNativeDriver:
                            true,
                    },
                ),
            );

        const waveLoop =
            Animated.loop(
                Animated.timing(
                    wave,
                    {
                        toValue:
                            1,

                        duration:
                            RADAR_WAVE_DURATION,

                        easing:
                            Easing.linear,

                        useNativeDriver:
                            true,
                    },
                ),
            );

        rotateLoop.start();
        waveLoop.start();

        return () => {
            rotateLoop.stop();
            waveLoop.stop();
        };
    }, [
        rotation,
        wave,
    ]);

    const rotate =
        rotation.interpolate(
            {
                inputRange: [
                    0,
                    1,
                ],

                outputRange: [
                    "0deg",
                    "360deg",
                ],
            },
        );

    const waveScale =
        wave.interpolate(
            {
                inputRange: [
                    0,
                    1,
                ],

                outputRange: [
                    0.03,
                    1,
                ],
            },
        );

    const waveOpacity =
        wave.interpolate(
            {
                inputRange: [
                    0,
                    1,
                ],

                outputRange: [
                    0.42,
                    0,
                ],
            },
        );

    const ticks =
        useMemo(
            () =>
                Array.from(
                    {
                        length:
                            60,
                    },
                    (
                        _,
                        index,
                    ) => {
                        const major =
                            index %
                                5 ===
                            0;

                        return {
                            index,

                            major,

                            rotate:
                                `${index * 6}deg`,
                        };
                    },
                ),
            [],
        );

    return (
        <View
            pointerEvents="none"
            style={{
                width:
                    RADAR_BASE_SIZE,

                height:
                    RADAR_BASE_SIZE,

                alignItems:
                    "center",

                justifyContent:
                    "center",
            }}
        >
            {/* ================================= */}
            {/* RADAR BACKGROUND */}
            {/* ================================= */}

            <View
                style={{
                    position:
                        "absolute",

                    width:
                        RADAR_RADIUS *
                        2,

                    height:
                        RADAR_RADIUS *
                        2,

                    borderRadius:
                        RADAR_RADIUS,

                    backgroundColor:
                        "rgba(37,99,235,0.085)",

                    borderWidth:
                        1.5,

                    borderColor:
                        "rgba(30,64,175,0.78)",
                }}
            />

            {/* ================================= */}
            {/* INNER RINGS */}
            {/* ================================= */}

            <View
                style={{
                    position:
                        "absolute",

                    width:
                        RADAR_RADIUS *
                        1.34,

                    height:
                        RADAR_RADIUS *
                        1.34,

                    borderRadius:
                        RADAR_RADIUS,

                    borderWidth:
                        0.8,

                    borderColor:
                        "rgba(37,99,235,0.12)",
                }}
            />

            <View
                style={{
                    position:
                        "absolute",

                    width:
                        RADAR_RADIUS *
                        0.68,

                    height:
                        RADAR_RADIUS *
                        0.68,

                    borderRadius:
                        RADAR_RADIUS,

                    borderWidth:
                        0.8,

                    borderColor:
                        "rgba(37,99,235,0.12)",
                }}
            />

            {/* ================================= */}
            {/* AXIS */}
            {/* ================================= */}

            <View
                style={{
                    position:
                        "absolute",

                    width:
                        RADAR_RADIUS *
                        2,

                    height:
                        1,

                    backgroundColor:
                        "rgba(37,99,235,0.12)",
                }}
            />

            <View
                style={{
                    position:
                        "absolute",

                    width:
                        1,

                    height:
                        RADAR_RADIUS *
                        2,

                    backgroundColor:
                        "rgba(37,99,235,0.12)",
                }}
            />

            {/* ================================= */}
            {/* TICKS */}
            {/* ================================= */}

            {ticks.map(
                (
                    tick,
                ) => (
                    <View
                        key={
                            tick.index
                        }
                        style={{
                            position:
                                "absolute",

                            width:
                                RADAR_BASE_SIZE,

                            height:
                                RADAR_BASE_SIZE,

                            alignItems:
                                "center",

                            transform: [
                                {
                                    rotate:
                                        tick.rotate,
                                },
                            ],
                        }}
                    >
                        <View
                            style={{
                                marginTop:
                                    8,

                                width:
                                    tick.major
                                        ? 1.3
                                        : 0.7,

                                height:
                                    tick.major
                                        ? 8
                                        : 4,

                                backgroundColor:
                                    tick.major
                                        ? "rgba(37,99,235,0.45)"
                                        : "rgba(96,165,250,0.17)",
                            }}
                        />
                    </View>
                ),
            )}

            {/* ================================= */}
            {/* WAVE */}
            {/* ================================= */}

            <Animated.View
                style={{
                    position:
                        "absolute",

                    width:
                        RADAR_RADIUS *
                        2,

                    height:
                        RADAR_RADIUS *
                        2,

                    borderRadius:
                        RADAR_RADIUS,

                    borderWidth:
                        1.5,

                    borderColor:
                        "rgba(59,130,246,0.72)",

                    opacity:
                        waveOpacity,

                    transform: [
                        {
                            scale:
                                waveScale,
                        },
                    ],
                }}
            />

            {/* ================================= */}
            {/* ROTATING RADAR */}
            {/* ================================= */}

            <Animated.View
                pointerEvents="none"
                style={{
                    position:
                        "absolute",

                    width:
                        RADAR_RADIUS *
                        2,

                    height:
                        RADAR_RADIUS *
                        2,

                    borderRadius:
                        RADAR_RADIUS,

                    overflow:
                        "hidden",

                    transform: [
                        {
                            rotate,
                        },
                    ],
                }}
            >
                {/* SOFT SWEEP 1 */}

                <View
                    style={{
                        position:
                            "absolute",

                        left:
                            RADAR_RADIUS,

                        top:
                            0,

                        width:
                            RADAR_RADIUS,

                        height:
                            RADAR_RADIUS,

                        backgroundColor:
                            "rgba(59,130,246,0.035)",

                        borderTopRightRadius:
                            RADAR_RADIUS,
                    }}
                />

                {/* SOFT SWEEP 2 */}

                <View
                    style={{
                        position:
                            "absolute",

                        left:
                            RADAR_RADIUS,

                        top:
                            RADAR_RADIUS *
                            0.12,

                        width:
                            RADAR_RADIUS,

                        height:
                            RADAR_RADIUS *
                            0.88,

                        backgroundColor:
                            "rgba(59,130,246,0.055)",

                        borderTopRightRadius:
                            RADAR_RADIUS,

                        borderBottomLeftRadius:
                            RADAR_RADIUS *
                            0.35,
                    }}
                />

                {/* SOFT SWEEP 3 */}

                <View
                    style={{
                        position:
                            "absolute",

                        left:
                            RADAR_RADIUS,

                        top:
                            RADAR_RADIUS *
                            0.28,

                        width:
                            RADAR_RADIUS,

                        height:
                            RADAR_RADIUS *
                            0.72,

                        backgroundColor:
                            "rgba(59,130,246,0.075)",

                        borderTopRightRadius:
                            RADAR_RADIUS,

                        borderBottomLeftRadius:
                            RADAR_RADIUS *
                            0.42,
                    }}
                />

                {/* SOFT SWEEP 4 */}

                <View
                    style={{
                        position:
                            "absolute",

                        left:
                            RADAR_RADIUS,

                        top:
                            RADAR_RADIUS *
                            0.43,

                        width:
                            RADAR_RADIUS -
                            2,

                        height:
                            RADAR_RADIUS *
                            0.57,

                        backgroundColor:
                            "rgba(37,99,235,0.095)",

                        borderTopRightRadius:
                            RADAR_RADIUS,

                        borderBottomLeftRadius:
                            RADAR_RADIUS *
                            0.5,
                    }}
                />

                {/* GLOW */}

                <View
                    style={{
                        position:
                            "absolute",

                        left:
                            RADAR_RADIUS -
                            2,

                        top:
                            RADAR_RADIUS -
                            7,

                        width:
                            RADAR_RADIUS,

                        height:
                            14,

                        borderRadius:
                            10,

                        backgroundColor:
                            "rgba(59,130,246,0.045)",
                    }}
                />

                {/* RADAR NEEDLE */}

                <View
                    style={{
                        position:
                            "absolute",

                        left:
                            RADAR_RADIUS,

                        top:
                            RADAR_RADIUS -
                            0.5,

                        width:
                            RADAR_RADIUS -
                            5,

                        height:
                            1,

                        borderRadius:
                            1,

                        backgroundColor:
                            "rgba(37,99,235,0.25)",

                        shadowColor:
                            "#3B82F6",

                        shadowOpacity:
                            0.16,

                        shadowRadius:
                            8,

                        elevation:
                            1,
                    }}
                />
            </Animated.View>

            {/* ================================= */}
            {/* RADAR CENTER */}
            {/* Khi đang có marker kéo/chọn vị trí, ẩn chấm tâm */}
            {/* để không bị chồng 2 marker tại cùng tọa độ. */}
            {/* ================================= */}

            {showCenterDot && (
                <View
                    style={{
                        width:
                            16,

                        height:
                            16,

                        borderRadius:
                            8,

                        backgroundColor:
                            centerColor,

                        borderWidth:
                            2.5,

                        borderColor:
                            "#FFFFFF",

                        elevation:
                            5,

                        shadowColor:
                            centerColor,

                        shadowOpacity:
                            0.25,

                        shadowRadius:
                            4,
                    }}
                />
            )}
        </View>
    );
}

// =====================================================
// MAP MARKERS + COMPACT LEGEND
// Đồng bộ màu với bản web:
// - Provider mở cửa: xanh lá
// - Provider đóng cửa: xám
// - GPS khách: xanh dương
// - Vị trí tìm kiếm: cam
// =====================================================

function ProviderMarker({
    selected,
    isOpen,
}: {
    selected: boolean;
    isOpen: boolean;
}) {
    const markerColor =
        isOpen
            ? "#22C55E"
            : "#94A3B8";

    // Marker dạng giọt nước giống web, nhưng thu gọn cho mobile.
    // Chỉ dùng 1 hình pin + 1 phần lõi, không ghép thêm đuôi riêng.
    const markerSize =
        selected
            ? 36
            : 32;

    const innerSize =
        selected
            ? 17
            : 15;

    return (
        <View
            pointerEvents="none"
            style={{
                width:
                    markerSize,

                height:
                    markerSize + 3,

                alignItems:
                    "center",

                justifyContent:
                    "flex-start",
            }}
        >
            <MapPin
                size={
                    markerSize
                }
                color="#FFFFFF"
                fill={
                    markerColor
                }
                strokeWidth={
                    selected
                        ? 1.9
                        : 1.7
                }
            />

            <View
                style={{
                    position:
                        "absolute",

                    top:
                        selected
                            ? 7.5
                            : 6.7,

                    width:
                        innerSize,

                    height:
                        innerSize,

                    borderRadius:
                        innerSize / 2,

                    backgroundColor:
                        "#FFFFFF",

                    alignItems:
                        "center",

                    justifyContent:
                        "center",
                }}
            >
                <Store
                    size={
                        selected
                            ? 10.5
                            : 9.5
                    }
                    color={
                        markerColor
                    }
                    strokeWidth={
                        2.15
                    }
                />
            </View>
        </View>
    );
}

function SearchLocationMarker() {
    const markerSize = 32;
    const innerSize = 14;

    return (
        <View
            pointerEvents="none"
            style={{
                width:
                    markerSize,

                height:
                    markerSize + 3,

                alignItems:
                    "center",

                justifyContent:
                    "flex-start",
            }}
        >
            <MapPin
                size={
                    markerSize
                }
                color="#FFFFFF"
                fill="#F97316"
                strokeWidth={1.7}
            />

            <View
                style={{
                    position:
                        "absolute",

                    top: 6.7,

                    width:
                        innerSize,

                    height:
                        innerSize,

                    borderRadius:
                        innerSize / 2,

                    backgroundColor:
                        "#FFFFFF",

                    alignItems:
                        "center",

                    justifyContent:
                        "center",
                }}
            >
                <View
                    style={{
                        width: 4.5,
                        height: 4.5,
                        borderRadius: 2.25,
                        backgroundColor:
                            "#F97316",
                    }}
                />
            </View>
        </View>
    );
}

function LegendItem({
    color,
    label,
}: {
    color: string;
    label: string;
}) {
    return (
        <View className="flex-row items-center">
            <View
                style={{
                    width: 7,
                    height: 7,
                    borderRadius:
                        3.5,
                    backgroundColor:
                        color,
                }}
            />

            <Text
                numberOfLines={1}
                className="ml-1 text-[8px] font-medium text-[#64748B]"
            >
                {label}
            </Text>
        </View>
    );
}

function CompactMapLegend({
    showSearchLocation,
}: {
    showSearchLocation: boolean;
}) {
    return (
        <View
            pointerEvents="none"
            className="absolute bottom-24 left-3 z-20 rounded-xl border border-[#DCE5EA] bg-white/95 px-2.5 py-2 shadow-sm"
        >
            <View className="flex-row items-center">
                <LegendItem
                    color="#22C55E"
                    label="Hoạt động"
                />

                <View className="w-3" />

                <LegendItem
                    color="#94A3B8"
                    label="Đóng cửa"
                />
            </View>

            <View className="mt-1.5 flex-row items-center">
                <LegendItem
                    color="#2563EB"
                    label="Vị trí của bạn"
                />

                {showSearchLocation && (
                    <>
                        <View className="w-3" />

                        <LegendItem
                            color="#F97316"
                            label="Vị trí tìm"
                        />
                    </>
                )}
            </View>
        </View>
    );
}

// =====================================================
// RADAR MAP
// =====================================================

const UserRadarMap =
    forwardRef<
        UserRadarMapRef,
        Props
    >(
        (
            {
                latitude,
                longitude,
                searchLocation = null,
                selectedLocation = null,
                locationSelectionEnabled = false,
                radiusKm,
                markers = [],
                selectedProvider,
                onMarkerPress,
                onLocationPicked,
                onRecenterPress,
            },
            ref,
        ) => {
            const mapRef =
                useRef<MapView>(
                    null,
                );

            const draggingSelectedMarkerRef =
                useRef(false);

            const [
                mapReady,
                setMapReady,
            ] =
                useState(false);

            const [
                mapSize,
                setMapSize,
            ] =
                useState({
                    width:
                        0,

                    height:
                        0,
                });

            const hasCustomSearchLocation =
                Number.isFinite(
                    Number(
                        searchLocation?.latitude,
                    ),
                ) &&
                Number.isFinite(
                    Number(
                        searchLocation?.longitude,
                    ),
                );

            const searchLatitude =
                hasCustomSearchLocation
                    ? Number(
                        searchLocation?.latitude,
                    )
                    : latitude;

            const searchLongitude =
                hasCustomSearchLocation
                    ? Number(
                        searchLocation?.longitude,
                    )
                    : longitude;

            // ==========================================
            // MAP ZOOM
            // ==========================================

            const getLatitudeDelta =
                useCallback(
                    () => {
                        if (
                            radiusKm <=
                            0.5
                        ) {
                            return 0.0045;
                        }

                        if (
                            radiusKm <=
                            1
                        ) {
                            return 0.007;
                        }

                        if (
                            radiusKm <=
                            2
                        ) {
                            return 0.012;
                        }

                        if (
                            radiusKm <=
                            3
                        ) {
                            return 0.018;
                        }

                        if (
                            radiusKm <=
                            5
                        ) {
                            return 0.028;
                        }

                        return 0.05;
                    },
                    [
                        radiusKm,
                    ],
                );

            // ==========================================
            // RECENTER USER LOCATION
            // ==========================================

            const recenter =
                useCallback(
                    () => {
                        const delta =
                            getLatitudeDelta();

                        mapRef.current?.animateToRegion(
                            {
                                latitude,
                                longitude,

                                latitudeDelta:
                                    delta,

                                longitudeDelta:
                                    delta,
                            },
                            500,
                        );
                    },
                    [
                        getLatitudeDelta,
                        latitude,
                        longitude,
                    ],
                );

            // ==========================================
            // FOCUS SEARCH LOCATION
            // ==========================================

            const focusLocation =
                useCallback(
                    (
                        location:
                            RadarSearchLocation,
                    ) => {
                        const delta =
                            getLatitudeDelta();

                        mapRef.current?.animateToRegion(
                            {
                                latitude:
                                    Number(
                                        location.latitude,
                                    ),

                                longitude:
                                    Number(
                                        location.longitude,
                                    ),

                                latitudeDelta:
                                    delta,

                                longitudeDelta:
                                    delta,
                            },
                            450,
                        );
                    },
                    [
                        getLatitudeDelta,
                    ],
                );

            // ==========================================
            // FOCUS PROVIDER
            // ==========================================

            const focusProvider =
                useCallback(
                    (
                        provider:
                            RadarProviderMarker,
                    ) => {
                        mapRef.current?.animateCamera(
                            {
                                center: {
                                    latitude:
                                        Number(
                                            provider.latitude,
                                        ),

                                    longitude:
                                        Number(
                                            provider.longitude,
                                        ),
                                },

                                zoom:
                                    17,
                            },
                            {
                                duration:
                                    450,
                            },
                        );
                    },
                    [],
                );

            // ==========================================
            // REF
            // ==========================================

            useImperativeHandle(
                ref,
                () => ({
                    recenter,

                    focusLocation,

                    focusProvider,
                }),
                [
                    recenter,
                    focusLocation,
                    focusProvider,
                ],
            );

            // ==========================================
            // RADIUS CHANGE
            // ==========================================

            useEffect(() => {
                if (
                    !mapReady
                ) {
                    return;
                }

                focusLocation({
                    latitude:
                        searchLatitude,

                    longitude:
                        searchLongitude,
                });
            }, [
                radiusKm,
                mapReady,
                searchLatitude,
                searchLongitude,
                focusLocation,
            ]);

            // ==========================================
            // REAL USER LOCATION CHANGE
            // ==========================================

            useEffect(() => {
                if (
                    !mapReady
                ) {
                    return;
                }

                if (
                    !hasCustomSearchLocation
                ) {
                    recenter();
                }
            }, [
                latitude,
                longitude,
                mapReady,
                hasCustomSearchLocation,
                recenter,
            ]);

            // ==========================================
            // SEARCH LOCATION CHANGE
            // ==========================================

            useEffect(() => {
                if (
                    !mapReady
                ) {
                    return;
                }

                focusLocation({
                    latitude:
                        searchLatitude,

                    longitude:
                        searchLongitude,
                });
            }, [
                mapReady,
                searchLatitude,
                searchLongitude,
                focusLocation,
            ]);

            // ==========================================
            // MAP SIZE
            // ==========================================

            const handleLayout =
                (
                    event:
                        LayoutChangeEvent,
                ) => {
                    const {
                        width,
                        height,
                    } =
                        event.nativeEvent.layout;

                    setMapSize({
                        width,
                        height,
                    });
                };

            const delta =
                getLatitudeDelta();

            // ==========================================
            // RADAR SIZE
            // ==========================================

            const radarSize =
                Math.min(
                    Math.max(
                        mapSize.width *
                            0.48,
                        165,
                    ),
                    195,
                );

            const radarScale =
                radarSize /
                RADAR_BASE_SIZE;

            const handleMapPress =
                useCallback(
                    (event: any) => {
                        if (
                            draggingSelectedMarkerRef.current ||
                            !locationSelectionEnabled ||
                            !onLocationPicked
                        ) {
                            return;
                        }

                        const coordinate =
                            event.nativeEvent.coordinate;

                        if (
                            !coordinate ||
                            !Number.isFinite(
                                Number(
                                    coordinate.latitude,
                                ),
                            ) ||
                            !Number.isFinite(
                                Number(
                                    coordinate.longitude,
                                ),
                            )
                        ) {
                            return;
                        }

                        onLocationPicked({
                            latitude:
                                Number(
                                    coordinate.latitude,
                                ),

                            longitude:
                                Number(
                                    coordinate.longitude,
                                ),
                        });
                    },
                    [
                        locationSelectionEnabled,
                        onLocationPicked,
                    ],
                );

            return (
                <View
                    className="flex-1"
                    onLayout={
                        handleLayout
                    }
                >
                    {/* ================================= */}
                    {/* MAP */}
                    {/* ================================= */}

                    <MapView
                        ref={
                            mapRef
                        }
                        style={{
                            flex:
                                1,
                        }}
                        initialRegion={{
                            latitude:
                                searchLatitude,

                            longitude:
                                searchLongitude,

                            latitudeDelta:
                                delta,

                            longitudeDelta:
                                delta,
                        }}
                        onPress={(event) => {
                            Keyboard.dismiss();
                            handleMapPress(event);
                        }}
                        mapType="standard"
                        showsCompass={
                            false
                        }
                        showsUserLocation={
                            false
                        }
                        showsMyLocationButton={
                            false
                        }
                        toolbarEnabled={
                            false
                        }
                        zoomEnabled={
                            true
                        }
                        scrollEnabled={
                            true
                        }
                        rotateEnabled={
                            false
                        }
                        pitchEnabled={
                            false
                        }
                        onMapReady={() =>
                            setMapReady(
                                true,
                            )
                        }
                    >
                        {/* ================================= */}
                        {/* TRUE SEARCH RADIUS */}
                        {/* ================================= */}

                        <Circle
                            center={{
                                latitude:
                                    searchLatitude,

                                longitude:
                                    searchLongitude,
                            }}
                            radius={
                                radiusKm *
                                1000
                            }
                            strokeWidth={
                                1
                            }
                            strokeColor="rgba(37,99,235,0.10)"
                            fillColor="rgba(37,99,235,0.015)"
                        />

                        {/* ================================= */}
                        {/* SEARCH RADAR CENTER */}
                        {/* ================================= */}

                        <Marker
                            coordinate={{
                                latitude:
                                    searchLatitude,

                                longitude:
                                    searchLongitude,
                            }}
                            anchor={{
                                x:
                                    0.5,

                                y:
                                    0.5,
                            }}
                            draggable={
                                false
                            }
                            tracksViewChanges={
                                true
                            }
                            zIndex={
                                900
                            }
                        >
                            <View
                                pointerEvents="none"
                                style={{
                                    width:
                                        RADAR_BASE_SIZE,

                                    height:
                                        RADAR_BASE_SIZE,

                                    alignItems:
                                        "center",

                                    justifyContent:
                                        "center",

                                    transform: [
                                        {
                                            scale:
                                                radarScale,
                                        },
                                    ],
                                }}
                            >
                                <MobileRadarEffect
                                    centerColor={
                                        hasCustomSearchLocation
                                            ? "#F97316"
                                            : "#2563EB"
                                    }
                                    showCenterDot={
                                        !selectedLocation
                                    }
                                />
                            </View>
                        </Marker>

                        {/* ================================= */}
                        {/* TRUE USER GPS */}
                        {/* ================================= */}

                        {hasCustomSearchLocation && (
                            <Marker
                                coordinate={{
                                    latitude:
                                        Number(
                                            latitude,
                                        ),

                                    longitude:
                                        Number(
                                            longitude,
                                        ),
                                }}
                                anchor={{
                                    x: 0.5,
                                    y: 0.5,
                                }}
                                tracksViewChanges
                                zIndex={1000}
                            >
                                <View className="h-5 w-5 items-center justify-center rounded-full border-[3px] border-white bg-[#2563EB] shadow-lg">
                                    <View className="h-1.5 w-1.5 rounded-full bg-white/90" />
                                </View>
                            </Marker>
                        )}

                        {/* ================================= */}
                        {/* DRAFT SEARCH LOCATION */}
                        {/* ================================= */}

                        {selectedLocation && (
                            <Marker
                                coordinate={{
                                    latitude:
                                        Number(
                                            selectedLocation.latitude,
                                        ),

                                    longitude:
                                        Number(
                                            selectedLocation.longitude,
                                        ),
                                }}
                                anchor={{
                                    x: 0.5,
                                    y: 1,
                                }}
                                draggable={
                                    locationSelectionEnabled
                                }
                                tracksViewChanges
                                onDragStart={() => {
                                    draggingSelectedMarkerRef.current =
                                        true;
                                }}
                                onDragEnd={(event) => {
                                    const coordinate =
                                        event.nativeEvent.coordinate;

                                    if (
                                        onLocationPicked &&
                                        coordinate
                                    ) {
                                        onLocationPicked({
                                            latitude:
                                                Number(
                                                    coordinate.latitude,
                                                ),

                                            longitude:
                                                Number(
                                                    coordinate.longitude,
                                                ),
                                        });
                                    }

                                    // iOS đôi khi phát thêm onPress ngay sau drag end.
                                    setTimeout(
                                        () => {
                                            draggingSelectedMarkerRef.current =
                                                false;
                                        },
                                        120,
                                    );
                                }}
                                zIndex={1100}
                            >
                                <SearchLocationMarker />
                            </Marker>
                        )}

                        {/* ================================= */}
                        {/* PROVIDERS */}
                        {/* ================================= */}

                        {markers.map(
                            (
                                provider,
                            ) => {
                                const selected =
                                    selectedProvider?.providerId ===
                                        provider.providerId ||
                                    selectedProvider?.id ===
                                        provider.id;

                                return (
                                    <Marker
                                        key={
                                            provider.providerId ??
                                            provider.id
                                        }
                                        coordinate={{
                                            latitude:
                                                Number(
                                                    provider.latitude,
                                                ),

                                            longitude:
                                                Number(
                                                    provider.longitude,
                                                ),
                                        }}
                                        anchor={{
                                            x:
                                                0.5,

                                            y:
                                                1,
                                        }}
                                        draggable={
                                            false
                                        }
                                        onPress={(event) => {
                                            event.stopPropagation?.();

                                            onMarkerPress?.(
                                                provider,
                                            );
                                        }}
                                    >
                                        <ProviderMarker
                                            selected={
                                                selected
                                            }
                                            isOpen={
                                                provider.isOpen ===
                                                true
                                            }
                                        />
                                    </Marker>
                                );
                            },
                        )}
                    </MapView>

                    {/* ================================= */}
                    {/* COMPACT MAP LEGEND */}
                    {/* ================================= */}

                    <CompactMapLegend
                        showSearchLocation={
                            hasCustomSearchLocation ||
                            Boolean(
                                selectedLocation,
                            )
                        }
                    />

                    {/* ================================= */}
                    {/* RECENTER USER LOCATION */}
                    {/* ================================= */}

                    <Pressable
                        onPress={() => {
                            if (
                                onRecenterPress
                            ) {
                                void onRecenterPress();
                                return;
                            }

                            recenter();
                        }}
                        hitSlop={
                            6
                        }
                        className="absolute bottom-24 right-4 h-10 w-10 items-center justify-center rounded-2xl border border-[#CBD9E6] bg-white shadow-lg active:opacity-70"
                    >
                        <Navigation
                            size={
                                18
                            }
                            color="#2F416D"
                            fill="rgba(47,65,109,0.15)"
                        />
                    </Pressable>
                </View>
            );
        },
    );

UserRadarMap.displayName =
    "UserRadarMap";

export default UserRadarMap;