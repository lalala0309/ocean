import {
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
    LayoutChangeEvent,
    Pressable,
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

export type UserRadarMapRef = {
    focusProvider: (
        provider:
            RadarProviderMarker,
    ) => void;

    recenter: () => void;
};

type Props = {
    latitude: number;

    longitude: number;

    radiusKm: number;

    markers?: RadarProviderMarker[];

    selectedProvider?: any;

    onMarkerPress?: (
        provider:
            RadarProviderMarker,
    ) => void;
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

function MobileRadarEffect() {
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
                {/* ================================= */}
                {/* SOFT SWEEP - LAYER 1 */}
                {/* ================================= */}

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

                {/* ================================= */}
                {/* SOFT SWEEP - LAYER 2 */}
                {/* ================================= */}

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

                {/* ================================= */}
                {/* SOFT SWEEP - LAYER 3 */}
                {/* ================================= */}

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

                {/* ================================= */}
                {/* SOFT SWEEP - LAYER 4 */}
                {/* ================================= */}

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

                {/* ================================= */}
                {/* SOFT GLOW AROUND SCAN LINE */}
                {/* ================================= */}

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

                {/* ================================= */}
                {/* SOFT RADAR NEEDLE */}
                {/* ================================= */}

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
            {/* USER POSITION */}
            {/* ================================= */}

            <View
                style={{
                    width:
                        20,

                    height:
                        20,

                    borderRadius:
                        10,

                    backgroundColor:
                        "#2563EB",

                    borderWidth:
                        3,

                    borderColor:
                        "#FFFFFF",

                    elevation:
                        8,

                    shadowColor:
                        "#2563EB",

                    shadowOpacity:
                        0.35,

                    shadowRadius:
                        5,
                }}
            />
        </View>
    );
}

// =====================================================
// PROVIDER MARKER
// =====================================================

function ProviderMarker({
    selected,
}: {
    selected: boolean;
}) {
    return (
        <View className="items-center">
            <View
                className={`items-center justify-center border-2 border-white shadow-lg ${
                    selected
                        ? "h-11 w-11 rounded-2xl bg-[#2F416D]"
                        : "h-9 w-9 rounded-xl bg-[#587C8D]"
                }`}
            >
                <Store
                    size={
                        selected
                            ? 18
                            : 15
                    }
                    color="#FFFFFF"
                    strokeWidth={
                        2
                    }
                />
            </View>

            <View
                className={`-mt-1 h-2 w-2 rotate-45 ${
                    selected
                        ? "bg-[#2F416D]"
                        : "bg-[#587C8D]"
                }`}
            />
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
                radiusKm,
                markers = [],
                selectedProvider,
                onMarkerPress,
            },
            ref,
        ) => {
            const mapRef =
                useRef<MapView>(
                    null,
                );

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
            // RECENTER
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
            // FOCUS PROVIDER
            // ==========================================

            const focusProvider =
                (
                    provider:
                        RadarProviderMarker,
                ) => {
                    mapRef.current?.animateCamera(
                        {
                            center: {
                                latitude:
                                    provider.latitude,

                                longitude:
                                    provider.longitude,
                            },

                            zoom:
                                17,
                        },
                        {
                            duration:
                                450,
                        },
                    );
                };

            // ==========================================
            // REF
            // ==========================================

            useImperativeHandle(
                ref,
                () => ({
                    recenter,

                    focusProvider,
                }),
                [
                    recenter,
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

                recenter();
            }, [
                radiusKm,
                mapReady,
                recenter,
            ]);

            // ==========================================
            // LOCATION CHANGE
            // ==========================================

            useEffect(() => {
                if (
                    !mapReady
                ) {
                    return;
                }

                recenter();
            }, [
                latitude,
                longitude,
                mapReady,
                recenter,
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
                            latitude,
                            longitude,

                            latitudeDelta:
                                delta,

                            longitudeDelta:
                                delta,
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
                                latitude,
                                longitude,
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
                                        onPress={() =>
                                            onMarkerPress?.(
                                                provider,
                                            )
                                        }
                                    >
                                        <ProviderMarker
                                            selected={
                                                selected
                                            }
                                        />
                                    </Marker>
                                );
                            },
                        )}
                    </MapView>

                    {/* ================================= */}
                    {/* RADAR */}
                    {/* ================================= */}

                    <View
                        pointerEvents="none"
                        style={{
                            position:
                                "absolute",

                            left:
                                "50%",

                            top:
                                "50%",

                            width:
                                RADAR_BASE_SIZE,

                            height:
                                RADAR_BASE_SIZE,

                            marginLeft:
                                -RADAR_BASE_SIZE /
                                2,

                            marginTop:
                                -RADAR_BASE_SIZE /
                                2,

                            transform: [
                                {
                                    scale:
                                        radarScale,
                                },
                            ],
                        }}
                    >
                        <MobileRadarEffect />
                    </View>

                    {/* ================================= */}
                    {/* RECENTER */}
                    {/* ================================= */}

                    <Pressable
                        onPress={
                            recenter
                        }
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