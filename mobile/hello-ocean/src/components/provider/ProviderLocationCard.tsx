import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
    Animated,
    Easing,
    Pressable,
    Text,
    View,
} from "react-native";

import MapView, {
    Circle,
    Marker,
} from "react-native-maps";

import {
    LocateFixed,
    MapPin,
    RefreshCw,
} from "lucide-react-native";

import Svg, {
    Defs,
    Line,
    LinearGradient,
    Path,
    Rect,
    Stop,
    Circle as SvgCircle,
} from "react-native-svg";

import {
    getProviderDashboardLocation,
    updateProviderAddressLocation,
} from "../../api/ProviderApi";

// =====================================================
// TYPES
// =====================================================

/**
 * Dữ liệu trả về từ
 * GET /api/providers/profile/{userId}/dashboard-location
 * và PUT /api/providers/profile/{userId}/address/location
 */
export type ProviderDashboardLocation = {
    profileId?: number | null;
    userId?: number | null;
    providerType?: string | null;
    shopName?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    source?: string | null;
    updatedAt?: string | null;
};

type Props = {
    userId: number;

    /**
     * Mỗi lần số này đổi (bấm làm mới ở trang chủ)
     * thẻ sẽ tải lại vị trí.
     */
    reloadKey?: number;
};

const COLORS = {
    primary: "#2F416D",
    secondary: "#587C8D",
    muted: "#8196A0",
    border: "#D9E6F2",
};

// Bán kính vòng tròn quanh vị trí (giống web: 0,5 km).
const RADIUS_METERS = 500;

const getErrorMessage = (
    caught: any,
    fallback: string,
) => {
    const data = caught?.response?.data;

    if (typeof data === "string" && data.trim()) {
        return data;
    }

    return data?.message || fallback;
};

// =====================================================
// COMPONENT
// =====================================================

export default function ProviderLocationCard({
    userId,
    reloadKey = 0,
}: Props) {
    const mapRef = useRef<MapView | null>(null);

    const [location, setLocation] =
        useState<ProviderDashboardLocation | null>(null);

    const [loading, setLoading] =
        useState(true);

    const [updating, setUpdating] =
        useState(false);

    const [error, setError] =
        useState("");

    const isOrganization =
        location?.providerType === "ORGANIZATION";

    // Bán kính vòng radar tính bằng pixel (tự cập nhật theo mức zoom bản đồ).
    const [radiusPx, setRadiusPx] =
        useState(120);

    // Chỉ lấy tọa độ hợp lệ (số thật).
    const coordinate = useMemo(() => {
        const latitude = Number(location?.latitude);
        const longitude = Number(location?.longitude);

        if (
            location?.latitude == null ||
            location?.longitude == null ||
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude)
        ) {
            return null;
        }

        return {
            latitude,
            longitude,
        };
    }, [location]);

    // =================================================
    // LOAD
    // =================================================

    const loadLocation = useCallback(async () => {
        if (!userId) {
            setError("Không tìm thấy tài khoản nhà cung cấp.");
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            setError("");

            const data =
                (await getProviderDashboardLocation(
                    userId,
                )) as ProviderDashboardLocation | null;

            setLocation(data ?? null);
        } catch (caught: any) {
            console.log("LOAD PROVIDER LOCATION ERROR:", caught);

            setError(
                getErrorMessage(caught, "Không thể tải vị trí."),
            );
        } finally {
            setLoading(false);
        }
    }, [userId]);

    useEffect(() => {
        void loadLocation();
    }, [loadLocation, reloadKey]);

    // =================================================
    // ACTIONS
    // =================================================

    const handleRecenter = () => {
        if (!coordinate || !mapRef.current) {
            return;
        }

        mapRef.current.animateToRegion(
            {
                ...coordinate,
                latitudeDelta: 0.012,
                longitudeDelta: 0.012,
            },
            500,
        );
    };

    /**
     * Giống web:
     * - Tổ chức: chép vị trí đăng nhập gần nhất vào địa chỉ cửa hàng.
     * - Cá nhân: chỉ tải lại vị trí đăng nhập gần nhất.
     */
    const handleReloadLocation = async () => {
        if (!userId || updating) {
            return;
        }

        try {
            setUpdating(true);
            setError("");

            if (isOrganization) {
                const data =
                    (await updateProviderAddressLocation(
                        userId,
                    )) as ProviderDashboardLocation | null;

                if (
                    data &&
                    data.latitude != null &&
                    data.longitude != null
                ) {
                    setLocation(data);
                } else {
                    await loadLocation();
                }
            } else {
                await loadLocation();
            }
        } catch (caught: any) {
            console.log("RELOAD PROVIDER LOCATION ERROR:", caught);

            setError(
                getErrorMessage(caught, "Không thể tải lại vị trí."),
            );
        } finally {
            setUpdating(false);
        }
    };

    // =================================================
    // RENDER: ĐANG TẢI
    // =================================================

    if (loading && !location) {
        return (
            <View
                className="items-center justify-center rounded-2xl border border-[#D9E6F2] bg-white"
                style={{ height: 260 }}
            >
                <ActivityIndicator
                    size="small"
                    color={COLORS.primary}
                />

                <Text className="mt-2 text-[12px] font-semibold text-[#2F416D]">
                    Đang tải bản đồ...
                </Text>
            </View>
        );
    }

    // =================================================
    // RENDER: CHƯA CÓ TỌA ĐỘ
    // =================================================

    if (!coordinate) {
        return (
            <View
                className="items-center justify-center rounded-2xl border border-[#D9E6F2] bg-white px-6"
                style={{ height: 260 }}
            >
                <View className="h-14 w-14 items-center justify-center rounded-full bg-[#EDF3FB]">
                    <MapPin
                        size={24}
                        color={COLORS.primary}
                    />
                </View>

                <Text className="mt-3 text-[14px] font-bold text-[#2F416D]">
                    Chưa xác định vị trí
                </Text>

                <Text className="mt-1 text-center text-[12px] leading-5 text-[#587C8D]">
                    {isOrganization
                        ? "Bấm nút dưới đây để lấy vị trí đăng nhập gần nhất làm vị trí cửa hàng."
                        : "Vị trí lấy từ lần đăng nhập gần nhất. Hãy đăng nhập lại và cho phép lấy vị trí."}
                </Text>

                <Pressable
                    onPress={() => void handleReloadLocation()}
                    disabled={updating}
                    className="mt-4 flex-row items-center rounded-full bg-[#2F416D] px-5 py-2.5"
                    style={{ opacity: updating ? 0.6 : 1 }}
                >
                    {updating ? (
                        <ActivityIndicator
                            size="small"
                            color="#FFFFFF"
                        />
                    ) : (
                        <LocateFixed
                            size={16}
                            color="#FFFFFF"
                        />
                    )}

                    <Text className="ml-2 text-[12px] font-bold text-white">
                        {isOrganization
                            ? "Xác định vị trí"
                            : "Tải lại"}
                    </Text>
                </Pressable>

                {!!error && (
                    <Text className="mt-3 text-center text-[11px] font-semibold text-red-600">
                        {error}
                    </Text>
                )}
            </View>
        );
    }

    // =================================================
    // RENDER: BẢN ĐỒ
    // =================================================

    return (
        <View
            className="overflow-hidden rounded-3xl border border-[#C8D9E6] bg-white"
            style={{
                height: 320,
                shadowColor: "#2F416D",
                shadowOpacity: 0.12,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 4 },
                elevation: 3,
            }}
        >
            <MapView
                ref={mapRef}
                style={{ flex: 1 }}
                initialRegion={{
                    ...coordinate,
                    latitudeDelta: 0.012,
                    longitudeDelta: 0.012,
                }}
                // Tránh kéo bản đồ khi đang cuộn trang chủ.
                scrollEnabled={false}
                rotateEnabled={false}
                pitchEnabled={false}
                showsUserLocation={false}
                showsMyLocationButton={false}
                toolbarEnabled={false}
                onRegionChangeComplete={(region) => {
                    const meters = region.latitudeDelta * 111320;
                    if (meters > 0) {
                        setRadiusPx(
                            Math.max(
                                40,
                                Math.min(
                                    150,
                                    (RADIUS_METERS / meters) * 320,
                                ),
                            ),
                        );
                    }
                }}
            >
                <Circle
                    center={coordinate}
                    radius={RADIUS_METERS}
                    strokeColor="rgba(30,64,175,0.9)"
                    fillColor="rgba(59,130,246,0.12)"
                    strokeWidth={2}
                />

                {/* Điểm đánh dấu: chấm xanh navy có viền trắng và vòng tỏa */}
                <Marker
                    coordinate={coordinate}
                    anchor={{ x: 0.5, y: 0.5 }}
                    tracksViewChanges={false}
                    title={location?.shopName || "Nhà cung cấp"}
                    description={
                        isOrganization
                            ? "Vị trí cửa hàng"
                            : "Vị trí đăng nhập gần nhất"
                    }
                >
                    <View
                        style={{
                            width: 44,
                            height: 44,
                            borderRadius: 22,
                            alignItems: "center",
                            justifyContent: "center",
                            backgroundColor: "rgba(37,99,235,0.22)",
                        }}
                    >
                        <View
                            style={{
                                width: 20,
                                height: 20,
                                borderRadius: 10,
                                backgroundColor: "#2563EB",
                                borderWidth: 3,
                                borderColor: "#FFFFFF",
                            }}
                        />
                    </View>
                </Marker>
            </MapView>

            <RadarSweep radius={radiusPx} />

            {/* Lớp phủ tối nhẹ giúp chữ dễ đọc (giống web) */}
            <Svg
                width="100%"
                height={110}
                pointerEvents="none"
                style={{ position: "absolute", top: 0, left: 0, right: 0 }}
            >
                <Defs>
                    <LinearGradient id="locTop" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor="#13234A" stopOpacity="0.65" />
                        <Stop offset="1" stopColor="#13234A" stopOpacity="0" />
                    </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#locTop)" />
            </Svg>

            <Svg
                width="100%"
                height={130}
                pointerEvents="none"
                style={{ position: "absolute", bottom: 0, left: 0, right: 0 }}
            >
                <Defs>
                    <LinearGradient id="locBottom" x1="0" y1="1" x2="0" y2="0">
                        <Stop offset="0" stopColor="#13234A" stopOpacity="0.78" />
                        <Stop offset="1" stopColor="#13234A" stopOpacity="0" />
                    </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#locBottom)" />
            </Svg>

            {/* TIÊU ĐỀ NỔI */}
            <View
                pointerEvents="none"
                className="absolute left-4 right-4 top-4 flex-row items-center justify-between"
            >
                <View className="flex-row items-center">
                    <View
                        className="mr-2 h-4 w-4 items-center justify-center rounded-full"
                        style={{ backgroundColor: "rgba(110,231,183,0.35)" }}
                    >
                        <View className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    </View>

                    <Text className="text-[13px] font-bold text-white">
                        Vị trí nhà cung cấp
                    </Text>
                </View>

                <View
                    className="rounded-full px-3 py-1.5"
                    style={{
                        backgroundColor: "rgba(255,255,255,0.18)",
                        borderWidth: 1,
                        borderColor: "rgba(255,255,255,0.28)",
                    }}
                >
                    <Text className="text-[10px] font-bold text-white">
                        Đang hoạt động
                    </Text>
                </View>
            </View>

            {/* THÔNG TIN + NÚT Ở GÓC DƯỚI */}
            <View
                className="absolute bottom-4 left-4 right-4 flex-row items-end justify-between"
                pointerEvents="box-none"
            >
                <View
                    className="mr-3 flex-1"
                    pointerEvents="none"
                >
                    <Text
                        className="text-[15px] font-bold text-white"
                        numberOfLines={1}
                    >
                        {location?.shopName || "Nhà cung cấp Ocean"}
                    </Text>

                    <View className="mt-1 flex-row items-center">
                        <MapPin
                            size={12}
                            color="rgba(255,255,255,0.8)"
                        />

                        <Text
                            className="ml-1 text-[11px] font-medium"
                            style={{ color: "rgba(255,255,255,0.8)" }}
                            numberOfLines={1}
                        >
                            {isOrganization
                                ? "Vị trí cửa hàng"
                                : "Vị trí đăng nhập gần nhất"}
                        </Text>
                    </View>
                </View>

                <View className="flex-row items-center gap-2">
                    <Pressable
                        onPress={handleRecenter}
                        accessibilityLabel="Định tâm bản đồ"
                        className="h-11 w-11 items-center justify-center rounded-2xl active:opacity-80"
                        style={{
                            backgroundColor: "rgba(255,255,255,0.95)",
                            borderWidth: 1,
                            borderColor: "rgba(255,255,255,0.4)",
                        }}
                    >
                        <LocateFixed
                            size={19}
                            color={COLORS.primary}
                        />
                    </Pressable>

                    <Pressable
                        onPress={() => void handleReloadLocation()}
                        disabled={updating}
                        accessibilityLabel="Tải lại vị trí"
                        className="h-11 w-11 items-center justify-center rounded-2xl active:opacity-80"
                        style={{
                            backgroundColor: "rgba(255,255,255,0.95)",
                            borderWidth: 1,
                            borderColor: "rgba(255,255,255,0.4)",
                            opacity: updating ? 0.6 : 1,
                        }}
                    >
                        {updating ? (
                            <ActivityIndicator
                                size="small"
                                color={COLORS.primary}
                            />
                        ) : (
                            <RefreshCw
                                size={19}
                                color={COLORS.primary}
                            />
                        )}
                    </Pressable>
                </View>
            </View>

            {!!error && (
                <View
                    className="absolute left-4 right-4 rounded-xl px-3 py-2"
                    style={{
                        bottom: 76,
                        backgroundColor: "rgba(239,68,68,0.92)",
                    }}
                >
                    <Text className="text-center text-[11px] font-semibold text-white">
                        {error}
                    </Text>
                </View>
            )}
        </View>
    );
}

// =====================================================
// RADAR QUAY (giống web)
// =====================================================

const polar = (r: number, deg: number) => {
    const rad = (deg * Math.PI) / 180;

    return {
        x: r + r * Math.sin(rad),
        y: r - r * Math.cos(rad),
    };
};

const sector = (r: number, from: number, to: number) => {
    const a = polar(r, from);
    const b = polar(r, to);

    return `M ${r} ${r} L ${a.x} ${a.y} A ${r} ${r} 0 0 1 ${b.x} ${b.y} Z`;
};

// 6 lát mỏng, càng xa đường quét càng nhạt → tạo cảm giác mờ dần.
const SWEEP_SLICES = [0, 1, 2, 3, 4, 5].map((i) => ({
    from: -(i + 1) * 10,
    to: -i * 10,
    opacity: 0.34 - i * 0.055,
}));

function RadarSweep({ radius }: { radius: number }) {
    const spin = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        const loop = Animated.loop(
            Animated.timing(spin, {
                toValue: 1,
                duration: 4000,
                easing: Easing.linear,
                useNativeDriver: true,
            }),
        );

        loop.start();

        return () => loop.stop();
    }, [spin]);

    const rotate = spin.interpolate({
        inputRange: [0, 1],
        outputRange: ["0deg", "360deg"],
    });

    const size = radius * 2;

    return (
        <View
            pointerEvents="none"
            style={{
                position: "absolute",
                left: "50%",
                top: "50%",
                width: size,
                height: size,
                marginLeft: -radius,
                marginTop: -radius,
            }}
        >
            {/* Vòng nhỏ bên trong + đường chữ thập (đứng yên) */}
            <Svg
                width={size}
                height={size}
                style={{ position: "absolute" }}
            >
                <SvgCircle
                    cx={radius}
                    cy={radius}
                    r={radius / 2}
                    stroke="rgba(59,130,246,0.45)"
                    strokeWidth={1.5}
                    fill="none"
                />
                <Line
                    x1={0}
                    y1={radius}
                    x2={size}
                    y2={radius}
                    stroke="rgba(59,130,246,0.25)"
                    strokeWidth={1}
                />
                <Line
                    x1={radius}
                    y1={0}
                    x2={radius}
                    y2={size}
                    stroke="rgba(59,130,246,0.25)"
                    strokeWidth={1}
                />
            </Svg>

            {/* Cánh quạt quét (quay) */}
            <Animated.View
                style={{
                    width: size,
                    height: size,
                    transform: [{ rotate }],
                }}
            >
                <Svg width={size} height={size}>
                    {SWEEP_SLICES.map((s) => (
                        <Path
                            key={s.from}
                            d={sector(radius, s.from, s.to)}
                            fill="#3B82F6"
                            fillOpacity={s.opacity}
                        />
                    ))}
                    <Line
                        x1={radius}
                        y1={radius}
                        x2={radius}
                        y2={0}
                        stroke="#2563EB"
                        strokeWidth={2}
                    />
                </Svg>
            </Animated.View>
        </View>
    );
}
