import React, {
    forwardRef,
    useImperativeHandle,
    useRef,
} from "react";
import { Keyboard, Pressable, Text, View } from "react-native";
import { Navigation } from "lucide-react-native";
import OceanOsmMap, { type OceanOsmMapRef } from "./OceanOsmMap";
import { API_BASE_URL } from "../../../api/apiClient";

export type RadarProviderMarker = {
    id: number | string;
    providerId?: number;
    name?: string;
    shopName?: string;
    avatar?: string | null;
    avatarUrl?: string | null;
    latitude: number;
    longitude: number;
    distanceKm?: number | null;
    routeDistanceKm?: number | null;
    rating?: number;
    [key: string]: any;
};

export type RadarSearchLocation = {
    latitude: number;
    longitude: number;
};

export type UserRadarMapRef = {
    focusProvider: (provider: RadarProviderMarker) => void;
    focusLocation: (location: RadarSearchLocation) => void;
    recenter: () => void;
};

type Props = {
    latitude: number;
    longitude: number;
    searchLocation?: RadarSearchLocation | null;
    selectedLocation?: RadarSearchLocation | null;
    locationSelectionEnabled?: boolean;
    radiusKm: number;
    markers?: RadarProviderMarker[];
    selectedProvider?: any;
    onMarkerPress?: (provider: RadarProviderMarker) => void;
    onLocationPicked?: (location: RadarSearchLocation) => void;
    onRecenterPress?: () => void | Promise<void>;
};

// Dùng ảnh đại diện thật của cửa hàng, hỗ trợ đường dẫn tương đối từ API.
function getProviderAvatarUrl(provider: RadarProviderMarker): string {
    const value = [
        provider.avatarUrl,
        provider.avatar,
        provider.providerAvatarUrl,
        provider.providerAvatar,
        provider.provider?.avatar,
    ].find(item => typeof item === "string" && item.trim());

    if (typeof value !== "string") return "";

    const path = value.trim();
    if (/^https?:\/\//i.test(path)) return path;
    if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith("//")) return "";

    return `${API_BASE_URL.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

function LegendItem({ color, label }: { color: string; label: string }) {
    return (
        <View className="flex-row items-center">
            <View
                style={{
                    width: 7,
                    height: 7,
                    borderRadius: 3.5,
                    backgroundColor: color,
                }}
            />
            <Text className="ml-1 text-[8px] font-medium text-[#64748B]">
                {label}
            </Text>
        </View>
    );
}

const valid = (
    point: RadarSearchLocation | null | undefined,
): point is RadarSearchLocation => {
    return !!point &&
        Number.isFinite(point.latitude) &&
        Number.isFinite(point.longitude) &&
        Math.abs(point.latitude) <= 90 &&
        Math.abs(point.longitude) <= 180;
};

const UserRadarMap = forwardRef<UserRadarMapRef, Props>(
    function UserRadarMap({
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
    }, ref) {
        const map = useRef<OceanOsmMapRef>(null);
        const user = { latitude, longitude };
        const custom = valid(searchLocation);
        const center = custom ? searchLocation : user;
        // Mức zoom dự phòng; OceanOsmMap tự căn theo bán kính thực tế.
        const zoom = Math.max(
            3,
            Math.min(
                17,
                14 - Math.log2(Math.max(radiusKm, 0.1))
            )
        );

        const recenter = () => map.current?.focus(user, zoom);
        useImperativeHandle(ref, () => ({
            recenter,
            focusLocation: point => map.current?.focus(point, zoom),
            focusProvider: provider => map.current?.focus(provider, 17),
        }), [latitude, longitude, zoom]);

        const pins = markers.filter(valid).map(provider => ({
            id: String(provider.providerId ?? provider.id),
            latitude: provider.latitude,
            longitude: provider.longitude,
            avatarUrl: getProviderAvatarUrl(provider),
            name: provider.shopName || provider.name || "Nhà cung cấp",
            open: provider.isOpen === true,
            selected: !!selectedProvider && (
                selectedProvider.providerId != null
                    ? String(selectedProvider.providerId) === String(provider.providerId)
                    : String(selectedProvider.id) === String(provider.id)
            ),
        }));

        return (
            <View
                className="flex-1"
                style={{ zIndex: 0, elevation: 0, overflow: "hidden" }}
            >
                <OceanOsmMap
                    ref={map}
                    center={center}
                    zoom={zoom}
                    radar={center}
                    gps={custom ? user : null}
                    point={selectedLocation}
                    radiusKm={radiusKm}
                    providers={pins}
                    picking={locationSelectionEnabled}
                    attributionPosition="top-right"
                    onPick={point => {
                        Keyboard.dismiss();
                        onLocationPicked?.(point);
                    }}
                    onProviderPress={id => {
                        const provider = markers.find(
                            marker => String(marker.providerId ?? marker.id) === id,
                        );
                        if (provider) onMarkerPress?.(provider);
                    }}
                />

                {/* Chú thích và nút định vị nằm dưới bảng kết quả. */}
                <View
                    pointerEvents="none"
                    className="absolute bottom-24 left-3 rounded-xl border border-[#DCE5EA] bg-white/95 px-2.5 py-2"
                >
                    <View className="flex-row items-center gap-3">
                        <LegendItem color="#22C55E" label="Hoạt động" />
                        <LegendItem color="#94A3B8" label="Đóng cửa" />
                    </View>
                    <View className="mt-1.5 flex-row items-center gap-3">
                        <LegendItem color="#2563EB" label="Vị trí của bạn" />
                        {(custom || !!selectedLocation) && (
                            <LegendItem color="#F97316" label="Vị trí tìm" />
                        )}
                    </View>
                </View>

                <Pressable
                    onPress={() => {
                        if (onRecenterPress) void onRecenterPress();
                        else recenter();
                    }}
                    hitSlop={6}
                    accessibilityLabel="Về vị trí hiện tại"
                    className="absolute bottom-24 right-4 h-10 w-10 items-center justify-center rounded-2xl border border-[#CBD9E6] bg-white active:opacity-70"
                >
                    <Navigation
                        size={18}
                        color="#2F416D"
                        fill="rgba(47,65,109,0.15)"
                    />
                </Pressable>
            </View>
        );
    },
);

export default UserRadarMap;
