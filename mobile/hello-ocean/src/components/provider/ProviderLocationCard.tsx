import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    ActivityIndicator,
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
        <View className="overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">
            <View style={{ height: 260 }}>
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
                >
                    <Circle
                        center={coordinate}
                        radius={RADIUS_METERS}
                        strokeColor="rgba(47,65,109,0.45)"
                        fillColor="rgba(47,65,109,0.10)"
                        strokeWidth={1}
                    />

                    <Marker
                        coordinate={coordinate}
                        title={location?.shopName || "Nhà cung cấp"}
                        description={
                            isOrganization
                                ? "Vị trí cửa hàng"
                                : "Vị trí đăng nhập gần nhất"
                        }
                        pinColor={COLORS.primary}
                    />
                </MapView>

                {/* NÚT ĐỊNH TÂM + TẢI LẠI */}
                <View
                    className="absolute right-3 top-3 gap-2"
                    pointerEvents="box-none"
                >
                    <Pressable
                        onPress={handleRecenter}
                        accessibilityLabel="Định tâm bản đồ"
                        className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                    >
                        <LocateFixed
                            size={18}
                            color={COLORS.primary}
                        />
                    </Pressable>

                    <Pressable
                        onPress={() => void handleReloadLocation()}
                        disabled={updating}
                        accessibilityLabel="Tải lại vị trí"
                        className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                        style={{ opacity: updating ? 0.6 : 1 }}
                    >
                        {updating ? (
                            <ActivityIndicator
                                size="small"
                                color={COLORS.primary}
                            />
                        ) : (
                            <RefreshCw
                                size={18}
                                color={COLORS.primary}
                            />
                        )}
                    </Pressable>
                </View>
            </View>

            {/* THÔNG TIN DƯỚI BẢN ĐỒ */}
            <View className="flex-row items-center px-4 py-3">
                <View className="mr-2 h-2.5 w-2.5 rounded-full bg-emerald-500" />

                <View className="flex-1">
                    <Text
                        className="text-[13px] font-bold text-[#2F416D]"
                        numberOfLines={1}
                    >
                        {location?.shopName || "Nhà cung cấp Ocean"}
                    </Text>

                    <Text className="mt-0.5 text-[11px] text-[#587C8D]">
                        {isOrganization
                            ? "Vị trí cửa hàng"
                            : "Vị trí đăng nhập gần nhất"}
                        {" · "}
                        {coordinate.latitude.toFixed(5)},{" "}
                        {coordinate.longitude.toFixed(5)}
                    </Text>
                </View>
            </View>

            {!!error && (
                <Text className="px-4 pb-3 text-[11px] font-semibold text-red-600">
                    {error}
                </Text>
            )}
        </View>
    );
}
