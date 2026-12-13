import {
    AlertCircle,
    Check,
    CheckCircle2,
    ChevronDown,
    ChevronRight,
    ChevronUp,
    Clock3,
    Heart,
    Layers,
    ListFilter,
    MapPin,
    Search,
    SlidersHorizontal,
    Star,
    Store,
    Tag,
    X,
} from "lucide-react-native";
import {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import {
    ActivityIndicator,
    Alert,
    AppState,
    Image,
    Modal,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    TextInput,
    View,
    useWindowDimensions,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";

import { getFavoriteServices, removeFavoriteService } from "../../api/FavoriteApi";
import { getProviderServiceAreas } from "../../api/BookingApi";
import { API_BASE_URL } from "../../api/apiClient";
import UserScreenHeader from "../../components/user/header/UserScreenHeader";
import { useAuth } from "../../hooks/useAuth";
import UserLayout from "../../layouts/UserLayout";
import type { UserStackParamList } from "../../navigation/types";

// =====================================================
// CONFIGURATION AND TYPES
// =====================================================

const NAVY = "#2F416D";
const TEAL = "#587C8D";
const BACKGROUND = "#F1F4F7";
const SERVICE_IMAGE_SIZE = 86;
const PROVIDER_AVATAR_SIZE = 36;
const DROPDOWN_WIDTH = 245;
const AREA_CACHE_MS = 60_000;
const AREA_BATCH_SIZE = 5;

const SORT_OPTIONS = [
    { value: "DEFAULT", label: "Mặc định" },
    { value: "POPULAR", label: "Phổ biến" },
    { value: "RATING", label: "Đánh giá cao" },
    { value: "PRICE_ASC", label: "Giá thấp đến cao" },
    { value: "PRICE_DESC", label: "Giá cao đến thấp" },
] as const;

type Sort = typeof SORT_OPTIONS[number]["value"];
type Props = NativeStackScreenProps<UserStackParamList, "UserFavorites">;
type MenuType = "provider" | "sort";
type Anchor = { x: number; y: number; width: number; height: number };
type ToastState = { message: string; type: "success" | "error" };

type FavoriteService = {
    id: number;
    title: string;
    image: string;
    minPrice: number | null;
    packageCount: number | null;
    rating: number | null;
    reviewCount: number | null;
    bookingCount: number | null;
    currentOpen: boolean | null;
    providerStatus: string;
    isDiscount: boolean;
    discountType: string;
    discountPercent: number | null;
    discountValue: number | null;
    oldPrice: string;
    discountEnd: number | null;
};

type FavoriteProvider = {
    providerId: string;
    profileId: number | null;
    providerName: string;
    avatar: string;
    services: FavoriteService[];
};

type FavoriteEntry = {
    provider: FavoriteProvider;
    service: FavoriteService;
};

type ServiceArea = {
    provinceName: string;
    communeName: string;
};

type AreaState = {
    status: "loading" | "ready" | "error";
    areas: ServiceArea[];
};

// =====================================================
// DATA NORMALIZATION — SAME FIELDS AS WEB FAVORITES
// =====================================================

function validId(value: unknown): number | null {
    if (value == null || typeof value === "boolean" || (typeof value === "string" && !value.trim())) return null;
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function toNumber(value: unknown): number | null {
    if (value == null || typeof value === "boolean" || (typeof value === "string" && !value.trim())) {
        return null;
    }
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 ? n : null;
}

function text(value: unknown): string {
    return typeof value === "string" ? value.trim() : "";
}

function buildImageUrl(value: unknown): string {
    const path = text(value);
    if (!path) return "";

    // Chỉ đổi host loopback của ảnh upload, không đổi URL ảnh bên ngoài.
    const localUpload = path.match(
        /^https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(?::\d+)?(\/uploads\/.*)$/i,
    );
    if (localUpload) {
        return `${API_BASE_URL}${localUpload[1]}`;
    }
    if (/^(https?:|file:|data:|content:)/i.test(path)) return path;
    if (path.startsWith("//")) {
        return `${API_BASE_URL.startsWith("https:") ? "https:" : "http:"}${path}`;
    }
    return `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;
}

function money(value: number): string {
    return `${value.toLocaleString("vi-VN")}đ`;
}

function formatPrice(value: number | null, packageCount: number | null): string {
    if (value === null) return "Liên hệ";
    return `${(packageCount ?? 0) > 1 ? "Từ " : ""}${money(value)}`;
}

function formatOldPrice(value: unknown): string {
    const number = toNumber(value);
    if (number !== null) return money(number);
    return text(value);
}

function parseDiscountEnd(value: unknown): number | null {
    const raw = text(value);
    if (!raw) return null;
    // LocalDateTime của Ocean được diễn giải theo giờ Việt Nam như Web.
    const timestamp = new Date(
        /(Z|[+-]\d{2}:\d{2})$/i.test(raw) ? raw : `${raw}+07:00`,
    ).getTime();
    return Number.isFinite(timestamp) ? timestamp : null;
}

function getRows(response: any): any[] {
    if (Array.isArray(response)) return response;
    if (Array.isArray(response?.data)) return response.data;
    if (Array.isArray(response?.content)) return response.content;
    if (Array.isArray(response?.data?.content)) return response.data.content;
    throw new Error("Dữ liệu danh sách yêu thích không hợp lệ.");
}

function groupFavorites(response: unknown): FavoriteProvider[] {
    const groups = new Map<string, FavoriteProvider>();
    const seen = new Set<number>();

    for (const item of getRows(response)) {
        if (!item || typeof item !== "object") continue;
        const serviceId = validId(
            item.serviceId ?? item.service?.serviceId ?? item.id,
        );
        if (serviceId === null || seen.has(serviceId)) continue;
        seen.add(serviceId);

        const providerId = String(
            item.providerId ?? item.providerProfileId ?? item.provider?.profileId ?? "unknown",
        );
        const profileId = validId(
            item.providerProfileId ?? item.provider?.profileId ?? item.providerId,
        );
        let provider = groups.get(providerId);
        if (!provider) {
            provider = {
                providerId,
                profileId,
                providerName: text(item.providerName ?? item.provider?.shopName ?? item.provider?.name)
                    || "Nhà cung cấp",
                avatar: buildImageUrl(
                    item.providerAvatar ?? item.providerAvatarUrl ?? item.provider?.avatar ?? item.provider?.avatarUrl,
                ),
                services: [],
            };
            groups.set(providerId, provider);
        }

        const currentOpen = item.currentOpen ?? item.providerCurrentOpen ?? item.provider?.currentOpen;
        provider.services.push({
            id: serviceId,
            title: text(item.serviceName ?? item.service?.serviceName ?? item.title) || "Dịch vụ",
            image: buildImageUrl(
                item.serviceImageUrl ?? item.serviceImage ?? item.imageUrl ?? item.image,
            ),
            minPrice: toNumber(item.minPrice),
            packageCount: toNumber(item.packageCount),
            rating: toNumber(item.ratingAvg),
            reviewCount: toNumber(item.ratingCount),
            bookingCount: toNumber(item.bookingCount),
            currentOpen: typeof currentOpen === "boolean" ? currentOpen : null,
            providerStatus: [item.providerAccountStatus, item.providerStatus].some(
                status => text(status).toUpperCase() === "SUSPENDED",
            ) ? "SUSPENDED" : text(item.providerAccountStatus ?? item.providerStatus).toUpperCase(),
            isDiscount: item.isDiscount === true,
            discountType: text(item.discountType).toUpperCase(),
            discountPercent: toNumber(item.discountPercent),
            discountValue: toNumber(item.discountValue),
            oldPrice: formatOldPrice(item.oldPrice),
            discountEnd: parseDiscountEnd(
                item.discountEndAt ?? item.discountEndTime ?? item.promotionEndAt,
            ),
        });
    }
    return Array.from(groups.values());
}

function filterAndSort(
    providers: FavoriteProvider[],
    providerId: string,
    query: string,
    sort: Sort,
): FavoriteEntry[] {
    const keyword = query.trim().toLocaleLowerCase("vi-VN");
    const entries = providers
        .filter(provider => providerId === "all" || provider.providerId === providerId)
        .flatMap(provider => provider.services.map(service => ({ provider, service })))
        .filter(({ provider, service }) => !keyword || [service.title, provider.providerName]
            .some(value => value.toLocaleLowerCase("vi-VN").includes(keyword)));

    return entries.sort((a, b) => {
        const x = a.service;
        const y = b.service;
        switch (sort) {
            case "POPULAR":
                return (y.bookingCount ?? 0) - (x.bookingCount ?? 0);
            case "RATING":
                return (y.rating ?? 0) - (x.rating ?? 0)
                    || (y.reviewCount ?? 0) - (x.reviewCount ?? 0);
            case "PRICE_ASC":
            case "PRICE_DESC":
                // Giá chưa có luôn ở cuối danh sách, giống Web.
                if (x.minPrice === null) return y.minPrice === null ? 0 : 1;
                if (y.minPrice === null) return -1;
                return sort === "PRICE_ASC"
                    ? x.minPrice - y.minPrice
                    : y.minPrice - x.minPrice;
            default:
                return 0;
        }
    });
}

function groupEntries(entries: FavoriteEntry[]): FavoriteProvider[] {
    const groups = new Map<string, FavoriteProvider>();
    for (const { provider, service } of entries) {
        if (!groups.has(provider.providerId)) {
            groups.set(provider.providerId, { ...provider, services: [] });
        }
        groups.get(provider.providerId)!.services.push(service);
    }
    return Array.from(groups.values());
}

function normalizeAreas(rows: any[]): ServiceArea[] {
    const unique = new Map<string, ServiceArea>();
    for (const area of rows) {
        if (area?.isActive !== true || !area.provinceCode || !area.communeCode) continue;
        const key = `${area.provinceCode}-${area.communeCode}`;
        if (!unique.has(key)) {
            unique.set(key, {
                provinceName: text(area.provinceName) || String(area.provinceCode),
                communeName: text(area.communeName) || String(area.communeCode),
            });
        }
    }
    return Array.from(unique.values()).sort((a, b) =>
        a.provinceName.localeCompare(b.provinceName, "vi")
        || a.communeName.localeCompare(b.communeName, "vi"),
    );
}

function discountLabel(service: FavoriteService): string {
    if (!service.isDiscount) return "";
    if (service.discountType === "PERCENT") {
        const percent = service.discountPercent ?? service.discountValue;
        return percent !== null && percent > 0 ? `-${percent}%` : "";
    }
    const value = service.discountValue;
    return value !== null && value > 0 ? `-${money(value)}` : "";
}

function countdown(end: number, now: number): string {
    const remaining = Math.max(0, Math.ceil((end - now) / 1000));
    if (!remaining) return "Đã kết thúc";
    return [
        Math.floor(remaining / 86400),
        Math.floor(remaining % 86400 / 3600),
        Math.floor(remaining % 3600 / 60),
        remaining % 60,
    ].map(value => String(value).padStart(2, "0")).join(":");
}

// =====================================================
// SHARED UI — KEEP MOBILE HORIZONTAL LIST
// =====================================================

function Skeleton({ width = "100%", height = 10, radius = 4 }: {
    width?: number | `${number}%`;
    height?: number;
    radius?: number;
}) {
    return (
        <View style={{ width, height, borderRadius: radius, backgroundColor: "#E2E8F0" }} />
    );
}

function FavoritesSkeleton() {
    return (
        <View className="flex-1 bg-white">
            <View className="gap-2 border-b border-slate-200 bg-[#F8FAFC] px-3 py-3">
                <Skeleton width="55%" height={13} />
                <Skeleton height={34} radius={6} />
            </View>
            {[0, 1].map(group => (
                <View key={group} className="border-b-[6px] border-[#F1F4F7] px-3 py-3">
                    <View className="mb-3 flex-row items-center gap-3">
                        <Skeleton width={36} height={36} radius={18} />
                        <View className="flex-1 gap-2">
                            <Skeleton width="54%" height={14} />
                            <Skeleton width="38%" />
                        </View>
                    </View>
                    {[0, 1].map(row => (
                        <View key={row} className="flex-row items-center gap-3 border-t border-slate-100 py-3">
                            <Skeleton width={86} height={86} radius={8} />
                            <View className="flex-1 gap-3">
                                <Skeleton width="90%" height={14} />
                                <Skeleton width="65%" />
                                <Skeleton width="80%" />
                                <Skeleton width="55%" height={13} />
                            </View>
                        </View>
                    ))}
                </View>
            ))}
        </View>
    );
}

function ProviderAvatar({ name, uri, size = PROVIDER_AVATAR_SIZE }: {
    name: string;
    uri: string;
    size?: number;
}) {
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [uri]);
    const initials = name.split(" ").filter(Boolean).map(part => part[0])
        .join("").slice(0, 2).toUpperCase();

    return (
        <View
            style={{ width: size, height: size, borderRadius: size / 2 }}
            className="shrink-0 items-center justify-center overflow-hidden border border-[#E5EAF0] bg-[#F3F6F9]"
        >
            {uri && !failed ? (
                <Image
                    source={{ uri }}
                    resizeMode="cover"
                    style={{ width: size, height: size }}
                    onError={() => setFailed(true)}
                />
            ) : (
                <Text className="text-[11px] font-bold text-[#587C8D]">
                    {initials || "?"}
                </Text>
            )}
        </View>
    );
}

function ProviderHeader({ provider, onOpen }: {
    provider: FavoriteProvider;
    onOpen: () => void;
}) {
    return (
        <Pressable
            disabled={provider.profileId === null}
            accessibilityRole="button"
            accessibilityLabel={`Xem cửa hàng ${provider.providerName}`}
            onPress={onOpen}
            className="flex-row items-center gap-2.5 bg-white px-3 pb-2 pt-3"
        >
            <ProviderAvatar name={provider.providerName} uri={provider.avatar} />
            <View className="min-w-0 flex-1">
                <Text numberOfLines={2} className="text-[14px] font-semibold text-[#2F416D]">
                    {provider.providerName}
                </Text>
                <Text className="mt-0.5 text-[11px] text-[#7890A3]">
                    {provider.services.length} dịch vụ yêu thích
                </Text>
            </View>
            {provider.profileId !== null && <ChevronRight size={17} color={TEAL} />}
        </Pressable>
    );
}

function ServiceImage({ service }: { service: FavoriteService }) {
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [service.image]);
    const label = discountLabel(service);
    const unavailable = service.providerStatus === "SUSPENDED"
        ? "Tạm ngừng"
        : service.currentOpen === false ? "Đã đóng cửa" : "";

    return (
        <View
            style={{ width: SERVICE_IMAGE_SIZE, height: SERVICE_IMAGE_SIZE }}
            className="relative shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E5EAF0] bg-[#F1F5F9]"
        >
            {service.image && !failed ? (
                <Image
                    source={{ uri: service.image }}
                    resizeMode="cover"
                    style={{ width: SERVICE_IMAGE_SIZE, height: SERVICE_IMAGE_SIZE }}
                    onError={() => setFailed(true)}
                />
            ) : <Tag size={25} color="#94A3B8" strokeWidth={1.5} />}
            {!!label && (
                <View className="absolute right-0 top-0 rounded-bl-md bg-red-500 px-1.5 py-0.5">
                    <Text className="text-[9px] font-bold text-white">{label}</Text>
                </View>
            )}
            {!!unavailable && (
                <View className="absolute inset-x-0 bottom-0 bg-[#2F416D]/90 px-1 py-1">
                    <Text className="text-center text-[9px] font-medium text-white">
                        {unavailable}
                    </Text>
                </View>
            )}
        </View>
    );
}

function FavoriteServiceRow({
    service,
    provider,
    area,
    showProvider,
    removing,
    disabled,
    showDivider,
    now,
    onRemove,
    onOpen,
    onProvider,
}: {
    service: FavoriteService;
    provider: FavoriteProvider;
    area?: AreaState;
    showProvider: boolean;
    removing: boolean;
    disabled: boolean;
    showDivider: boolean;
    now: number;
    onRemove: () => void;
    onOpen: () => void;
    onProvider: () => void;
}) {
    const firstArea = area?.areas[0];
    const areaText = provider.profileId === null
        ? "Chưa có khu vực hoạt động"
        : !area || area.status === "loading"
            ? "Đang tải khu vực..."
            : area.status === "error"
                ? "Không thể tải khu vực"
                : firstArea
                    ? `${firstArea.communeName}, ${firstArea.provinceName}`
                    : "Chưa có khu vực hoạt động";
    const remainingAreas = Math.max(0, (area?.areas.length ?? 0) - 1);

    return (
        <View className={`bg-white px-3 py-2.5 ${showDivider ? "border-t border-[#E5EAF0]" : ""}`}>
            <View className="flex-row items-start gap-2.5">
                <Pressable onPress={onOpen} accessibilityLabel={`Xem dịch vụ ${service.title}`}>
                    <ServiceImage service={service} />
                </Pressable>
                <View className="min-w-0 flex-1 gap-1">
                    <Pressable onPress={onOpen} accessibilityRole="button">
                        <Text numberOfLines={2} className="text-[14px] font-semibold leading-5 text-[#2F416D]">
                            {service.title}
                        </Text>
                    </Pressable>

                    {showProvider && (
                        <Pressable
                            disabled={provider.profileId === null}
                            onPress={onProvider}
                            className="flex-row items-center gap-1.5"
                        >
                            <ProviderAvatar name={provider.providerName} uri={provider.avatar} size={18} />
                            <Text numberOfLines={1} className="flex-1 text-[11px] text-[#587C8D]">
                                {provider.providerName}
                            </Text>
                            {provider.profileId !== null && <ChevronRight size={12} color={TEAL} />}
                        </Pressable>
                    )}

                    <View className="flex-row flex-wrap items-center gap-1">
                        <Star size={12} color="#F59E0B" fill="#F59E0B" />
                        <Text className="text-[11px] text-[#587C8D]">
                            {service.rating === null ? "Chưa có đánh giá" : service.rating.toFixed(1)}
                            {service.rating !== null && service.reviewCount !== null
                                ? ` (${service.reviewCount.toLocaleString("vi-VN")})` : ""}
                        </Text>
                        <Text className="text-[11px] text-[#7890A3]">·</Text>
                        <Text className="text-[11px] text-[#587C8D]">
                            {service.bookingCount === null
                                ? "Chưa rõ lượt đặt"
                                : `Đã đặt ${service.bookingCount.toLocaleString("vi-VN")}`}
                        </Text>
                    </View>

                    <Pressable onPress={onOpen} className="flex-row items-center gap-1">
                        <MapPin size={12} color={TEAL} />
                        <Text numberOfLines={1} className="min-w-0 flex-1 text-[11px] text-[#7890A3]">
                            {areaText}
                        </Text>
                        {remainingAreas > 0 && (
                            <Text className="text-[11px] font-semibold text-[#587C8D]">
                                +{remainingAreas}
                            </Text>
                        )}
                    </Pressable>

                    <Text className="text-[11px] text-[#7890A3]">
                        {service.packageCount === null
                            ? "Chưa rõ số gói dịch vụ"
                            : `${service.packageCount} gói dịch vụ`}
                    </Text>

                    <View className="flex-row flex-wrap items-baseline gap-1.5">
                        <Text className="text-[14px] font-bold text-[#EF4444]">
                            {formatPrice(service.minPrice, service.packageCount)}
                        </Text>
                        {service.isDiscount && !!service.oldPrice && (
                            <Text className="text-[11px] text-slate-400 line-through">
                                {service.oldPrice}
                            </Text>
                        )}
                    </View>
                    {service.isDiscount && service.discountEnd !== null && (
                        <View className="flex-row items-center gap-1">
                            <Clock3 size={12} color="#DC2626" />
                            <Text className="text-[11px] text-red-600">
                                {service.discountEnd > now ? "Còn lại: " : ""}
                                {countdown(service.discountEnd, now)}
                            </Text>
                        </View>
                    )}
                    <Pressable
                        accessibilityLabel={`Xem chi tiết và đặt ${service.title}`}
                        onPress={onOpen}
                        className="mt-1 self-start rounded-md bg-[#2F416D] px-3 py-1.5"
                    >
                        <Text className="text-[11px] font-medium text-white">Đặt ngay</Text>
                    </Pressable>
                </View>

                <View className="shrink-0 items-center justify-between" style={{ minHeight: SERVICE_IMAGE_SIZE }}>
                    <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Bỏ yêu thích ${service.title}`}
                        disabled={disabled || removing}
                        onPress={onRemove}
                        hitSlop={5}
                        className={`h-9 w-8 items-center justify-center ${disabled && !removing ? "opacity-40" : ""}`}
                    >
                        {removing ? <ActivityIndicator size="small" color="#EF4444" /> : (
                            <Heart size={21} color="#EF4444" fill="#EF4444" strokeWidth={1.6} />
                        )}
                    </Pressable>
                    <Pressable
                        accessibilityLabel="Xem chi tiết dịch vụ"
                        onPress={onOpen}
                        hitSlop={6}
                        className="h-8 w-8 items-center justify-center"
                    >
                        <ChevronRight size={17} color="#A8B8C9" strokeWidth={1.6} />
                    </Pressable>
                </View>
            </View>
        </View>
    );
}

// =====================================================
// FLOATING FILTER / SORT MENU
// =====================================================

function MenuOption({ label, count, selected, icon: Icon, onPress }: {
    label: string;
    count?: number;
    selected: boolean;
    icon?: typeof Store;
    onPress: () => void;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={onPress}
            className={`min-h-[40px] flex-row items-center gap-2.5 rounded-md px-2.5 py-2 ${selected ? "bg-[#E5F0FF]" : "bg-white"}`}
        >
            {Icon && <Icon size={15} color={selected ? NAVY : TEAL} />}
            <Text numberOfLines={1} className={`min-w-0 flex-1 text-[12px] text-[#2F416D] ${selected ? "font-semibold" : ""}`}>
                {label}
            </Text>
            {count !== undefined && <Text className="text-[11px] text-[#7890A3]">{count}</Text>}
            <View className="w-4 items-center">
                {selected && <Check size={15} color={NAVY} />}
            </View>
        </Pressable>
    );
}

function FloatingMenu({ anchor, count, onClose, children }: {
    anchor: Anchor | null;
    count: number;
    onClose: () => void;
    children: ReactNode;
}) {
    const { width, height } = useWindowDimensions();
    if (!anchor) return null;
    const menuWidth = Math.min(DROPDOWN_WIDTH, width - 24);
    const below = height - anchor.y - anchor.height - 16;
    const above = anchor.y - 16;
    const up = below < Math.min(280, count * 40 + 10) && above > below;
    return (
        <Modal visible transparent animationType="none" onRequestClose={onClose} presentationStyle="overFullScreen">
            <View className="flex-1">
                <Pressable
                    accessibilityLabel="Đóng bộ lọc"
                    onPress={onClose}
                    className="absolute inset-0"
                />
                <View
                    style={{
                        position: "absolute",
                        left: Math.max(12, Math.min(anchor.x + anchor.width - menuWidth, width - menuWidth - 12)),
                        width: menuWidth,
                        maxHeight: Math.min(280, Math.max(40, up ? above : below)),
                        ...(up ? { bottom: height - anchor.y + 5 } : { top: anchor.y + anchor.height + 5 }),
                        backgroundColor: "white",
                        borderRadius: 8,
                        borderWidth: 1,
                        borderColor: "#CBD9E6",
                        padding: 4,
                        elevation: 7,
                        shadowColor: NAVY,
                        shadowOffset: { width: 0, height: 3 },
                        shadowOpacity: 0.13,
                        shadowRadius: 8,
                    }}
                >
                    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
                        {children}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

function EmptyFavorites({ hasSearch, onClear, signedIn }: {
    hasSearch: boolean;
    onClear: () => void;
    signedIn: boolean;
}) {
    return (
        <View className="flex-1 items-center justify-center bg-white px-6 py-16">
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-[#F3F6F9]">
                {hasSearch ? <Search size={28} color="#8AA0B1" /> : <Heart size={28} color="#8AA0B1" />}
            </View>
            <Text className="text-center text-[14px] font-semibold text-[#2F416D]">
                {!signedIn ? "Vui lòng đăng nhập" : hasSearch ? "Không tìm thấy dịch vụ phù hợp" : "Chưa có dịch vụ yêu thích"}
            </Text>
            <Text className="mt-2 max-w-[280px] text-center text-[12px] leading-5 text-[#7890A3]">
                {!signedIn
                    ? "Đăng nhập để xem danh sách dịch vụ đã lưu."
                    : hasSearch
                        ? "Hãy thử tìm bằng tên dịch vụ hoặc nhà cung cấp khác."
                        : "Các dịch vụ bạn đã lưu sẽ xuất hiện tại đây."}
            </Text>
            {signedIn && hasSearch && (
                <Pressable onPress={onClear} className="mt-4 rounded-md border border-[#CBD9E6] px-4 py-2">
                    <Text className="text-[12px] text-[#2F416D]">Xóa tìm kiếm</Text>
                </Pressable>
            )}
        </View>
    );
}

// =====================================================
// USER FAVORITES SCREEN
// =====================================================

export default function UserFavoritesScreen({ navigation }: Props) {
    const { accessToken } = useAuth();
    const focused = useIsFocused();

    const [favorites, setFavorites] = useState<FavoriteProvider[]>([]);
    const [selectedProviderId, setSelectedProviderId] = useState("all");
    const [query, setQuery] = useState("");
    const [sort, setSort] = useState<Sort>("DEFAULT");
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [removingIds, setRemovingIds] = useState<number[]>([]);
    const [toast, setToast] = useState<ToastState | null>(null);
    const [menu, setMenu] = useState<MenuType | null>(null);
    const [anchor, setAnchor] = useState<Anchor | null>(null);
    const [areaStates, setAreaStates] = useState<Record<number, AreaState>>({});
    const [areaRevision, setAreaRevision] = useState(0);
    const [now, setNow] = useState(Date.now);

    const tokenRef = useRef(accessToken);
    tokenRef.current = accessToken;
    const mountedRef = useRef(false);
    const sessionVersion = useRef(0);
    const requestVersion = useRef(0);
    const requestBusy = useRef(false);
    const loadedRef = useRef(false);
    const removingRef = useRef(new Set<number>());
    const reloadAfterMutation = useRef(false);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const providerButton = useRef<View>(null);
    const sortButton = useRef<View>(null);
    const areaCache = useRef(new Map<number, { areas: ServiceArea[]; expiresAt: number }>());

    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            sessionVersion.current += 1;
            requestVersion.current += 1;
            requestBusy.current = false;
            if (toastTimer.current) clearTimeout(toastTimer.current);
        };
    }, []);

    const showToast = useCallback((message: string, type: ToastState["type"] = "success") => {
        if (!mountedRef.current) return;
        if (toastTimer.current) clearTimeout(toastTimer.current);
        setToast({ message, type });
        toastTimer.current = setTimeout(() => {
            if (mountedRef.current) setToast(null);
        }, 4000);
    }, []);

    // -------------------------------------------------
    // Load all favorites. No server pagination.
    // -------------------------------------------------

    const loadFavorites = useCallback(async (isRefresh = false) => {
        const token = accessToken;
        if (!token || tokenRef.current !== token || !mountedRef.current) return;
        if (removingRef.current.size > 0) {
            reloadAfterMutation.current = true;
            return;
        }
        if (requestBusy.current) return;

        requestBusy.current = true;
        const session = sessionVersion.current;
        const version = ++requestVersion.current;
        const active = () => mountedRef.current && tokenRef.current === token
            && sessionVersion.current === session && requestVersion.current === version;

        setError("");
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        try {
            const response = await getFavoriteServices();
            const groups = groupFavorites(response);
            if (!active()) return;
            setFavorites(groups);
            loadedRef.current = true;
            setAreaRevision(value => value + 1);
        } catch (err: any) {
            if (!active()) return;
            const status = err?.response?.status;
            const message = status === 401
                ? "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại."
                : status === 403
                    ? "Bạn không có quyền tải danh sách yêu thích."
                    : "Không thể tải danh sách yêu thích. Vui lòng thử lại.";
            setError(message);
            showToast(message, "error");
        } finally {
            if (active()) {
                requestBusy.current = false;
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [accessToken, showToast]);

    // Reset only when the authenticated session changes.
    useEffect(() => {
        sessionVersion.current += 1;
        requestVersion.current += 1;
        requestBusy.current = false;
        loadedRef.current = false;
        removingRef.current.clear();
        reloadAfterMutation.current = false;
        areaCache.current.clear();
        if (toastTimer.current) clearTimeout(toastTimer.current);
        setFavorites([]);
        setSelectedProviderId("all");
        setQuery("");
        setSort("DEFAULT");
        setRemovingIds([]);
        setMenu(null);
        setAnchor(null);
        setRefreshing(false);
        setError("");
        setToast(null);
        setAreaStates({});
        setLoading(Boolean(accessToken));
    }, [accessToken]);

    // Refresh after returning from service detail / store.
    useEffect(() => {
        if (focused && accessToken) {
            void loadFavorites(loadedRef.current);
        } else {
            setMenu(null);
        }
    }, [focused, accessToken, loadFavorites]);

    // -------------------------------------------------
    // Provider service areas, one request per provider.
    // -------------------------------------------------

    const areaIdsKey = useMemo(() => Array.from(new Set(
        favorites.map(provider => provider.profileId).filter((id): id is number => id !== null),
    )).sort((a, b) => a - b).join(","), [favorites]);

    useEffect(() => {
        if (!accessToken || !focused || !areaIdsKey) return;
        const ids = areaIdsKey.split(",").map(Number);
        const controller = new AbortController();
        const session = sessionVersion.current;
        const active = () => !controller.signal.aborted && mountedRef.current
            && sessionVersion.current === session && tokenRef.current === accessToken;
        const states: Record<number, AreaState> = {};
        const missing: number[] = [];

        for (const id of ids) {
            const cached = areaCache.current.get(id);
            if (cached && cached.expiresAt > Date.now()) {
                states[id] = { status: "ready", areas: cached.areas };
            } else {
                states[id] = { status: "loading", areas: [] };
                missing.push(id);
            }
        }
        setAreaStates(states);

        void (async () => {
            for (let offset = 0; offset < missing.length && active(); offset += AREA_BATCH_SIZE) {
                const batch = missing.slice(offset, offset + AREA_BATCH_SIZE);
                await Promise.all(batch.map(async id => {
                    try {
                        const rows = await getProviderServiceAreas(id, controller.signal);
                        if (!active()) return;
                        const areas = normalizeAreas(rows);
                        areaCache.current.set(id, { areas, expiresAt: Date.now() + AREA_CACHE_MS });
                        setAreaStates(previous => ({ ...previous, [id]: { status: "ready", areas } }));
                    } catch {
                        if (active()) {
                            setAreaStates(previous => ({ ...previous, [id]: { status: "error", areas: [] } }));
                        }
                    }
                }));
            }
        })();
        return () => controller.abort();
    }, [accessToken, focused, areaIdsKey, areaRevision]);

    // A single timer for discount deadlines explicitly returned by the API.
    const hasCountdown = favorites.some(provider => provider.services.some(
        service => service.isDiscount && service.discountEnd !== null,
    ));
    useEffect(() => {
        if (!focused || !hasCountdown) return;
        setNow(Date.now());
        const timer = setInterval(() => {
            if (AppState.currentState === "active") setNow(Date.now());
        }, 1000);
        return () => clearInterval(timer);
    }, [focused, hasCountdown]);

    // -------------------------------------------------
    // Provider filter, keyword and global sorting.
    // -------------------------------------------------

    const totalServices = useMemo(() => favorites.reduce(
        (sum, provider) => sum + provider.services.length, 0,
    ), [favorites]);
    const selectedProvider = favorites.find(provider => provider.providerId === selectedProviderId);

    useEffect(() => {
        if (!loading && selectedProviderId !== "all" && !selectedProvider) {
            setSelectedProviderId("all");
        }
    }, [loading, selectedProviderId, selectedProvider]);

    const entries = useMemo(() => filterAndSort(
        favorites, selectedProviderId, query, sort,
    ), [favorites, selectedProviderId, query, sort]);
    const groupedEntries = useMemo(() => groupEntries(entries), [entries]);
    const hasSearch = query.trim().length > 0;
    const groupedLayout = sort === "DEFAULT" || selectedProviderId !== "all";
    const sortLabel = SORT_OPTIONS.find(option => option.value === sort)?.label ?? "Mặc định";
    const mutationDisabled = loading || refreshing || requestBusy.current;

    function openMenu(type: MenuType) {
        if (loading || !favorites.length) return;
        if (menu === type) {
            setMenu(null);
            return;
        }
        const ref = type === "provider" ? providerButton : sortButton;
        ref.current?.measureInWindow((x, y, width, height) => {
            if (!mountedRef.current || width <= 0 || height <= 0) return;
            setAnchor({ x, y, width, height });
            setMenu(type);
        });
    }

    function openProvider(provider: FavoriteProvider) {
        if (provider.profileId === null) return;
        setMenu(null);
        navigation.navigate("UserProviderStore", { profileId: provider.profileId });
    }

    function openService(service: FavoriteService) {
        setMenu(null);
        navigation.navigate("UserServiceDetail", { serviceId: service.id });
    }

    function handleBack() {
        setMenu(null);
        if (navigation.canGoBack()) navigation.goBack();
        else navigation.navigate("UserTabs");
    }

    function handleRefresh() {
        setMenu(null);
        // Force a fresh area read on explicit refresh.
        areaCache.current.clear();
        void loadFavorites(loadedRef.current);
    }

    // -------------------------------------------------
    // Remove favorite: confirm, DELETE, update local list.
    // -------------------------------------------------

    function handleRemoveService(service: FavoriteService) {
        const token = accessToken;
        const session = sessionVersion.current;
        if (!token || requestBusy.current || removingRef.current.has(service.id)) return;
        const active = () => mountedRef.current && tokenRef.current === token
            && sessionVersion.current === session;

        Alert.alert(
            "Bỏ yêu thích",
            `Bạn có muốn xóa "${service.title}" khỏi danh sách yêu thích?`,
            [
                { text: "Hủy", style: "cancel" },
                {
                    text: "Xóa",
                    style: "destructive",
                    onPress: async () => {
                        if (!active() || requestBusy.current || removingRef.current.has(service.id)) return;
                        removingRef.current.add(service.id);
                        setRemovingIds(Array.from(removingRef.current));
                        try {
                            await removeFavoriteService(service.id);
                            if (!active()) return;
                            setFavorites(previous => previous
                                .map(provider => ({
                                    ...provider,
                                    services: provider.services.filter(item => item.id !== service.id),
                                }))
                                .filter(provider => provider.services.length > 0),
                            );
                            showToast("Đã xóa dịch vụ khỏi danh sách yêu thích.");
                        } catch {
                            if (active()) showToast("Không thể xóa dịch vụ. Vui lòng thử lại.", "error");
                        } finally {
                            if (active()) {
                                removingRef.current.delete(service.id);
                                setRemovingIds(Array.from(removingRef.current));
                                if (!removingRef.current.size && reloadAfterMutation.current) {
                                    reloadAfterMutation.current = false;
                                    void loadFavorites(true);
                                }
                            }
                        }
                    },
                },
            ],
        );
    }

    function renderRow(provider: FavoriteProvider, service: FavoriteService, index: number, showProvider = false) {
        return (
            <FavoriteServiceRow
                key={service.id}
                provider={provider}
                service={service}
                area={provider.profileId !== null ? areaStates[provider.profileId] : undefined}
                showProvider={showProvider}
                removing={removingIds.includes(service.id)}
                disabled={mutationDisabled}
                showDivider={index > 0}
                now={now}
                onOpen={() => openService(service)}
                onProvider={() => openProvider(provider)}
                onRemove={() => handleRemoveService(service)}
            />
        );
    }

    // =====================================================
    // MAIN UI
    // =====================================================

    return (
        <UserLayout backgroundColor={BACKGROUND} keyboardAvoiding={false}>
            <View className="flex-1 bg-[#F1F4F7]">
                <UserScreenHeader
                    title="Dịch vụ yêu thích"
                    onBack={handleBack}
                    favoriteActive
                    onFavoritePress={() => {}}
                />

                {loading ? <FavoritesSkeleton /> : (
                    <>
                        {/* Count and provider filter */}
                        <View className="gap-2 border-b border-[#E5EAF0] bg-[#F8FAFC] px-3 py-2.5">
                            <View className="flex-row items-center justify-between gap-2">
                                <View className="min-w-0 flex-1">
                                    <Text className="text-[13px] font-semibold text-[#2F416D]">
                                        {entries.length} dịch vụ
                                        {entries.length !== totalServices ? ` / ${totalServices}` : ""}
                                    </Text>
                                    <Text className="mt-0.5 text-[11px] text-[#7890A3]">
                                        {favorites.length} nhà cung cấp
                                    </Text>
                                </View>
                                <View ref={providerButton} collapsable={false} style={{ maxWidth: "60%" }}>
                                    <Pressable
                                        disabled={!favorites.length}
                                        accessibilityLabel="Lọc theo nhà cung cấp"
                                        accessibilityState={{ expanded: menu === "provider", disabled: !favorites.length }}
                                        onPress={() => openMenu("provider")}
                                        className="min-h-[33px] flex-row items-center gap-2 rounded-md border border-[#CBD9E6] bg-white px-2.5 py-1.5"
                                    >
                                        <ListFilter size={15} color={TEAL} />
                                        <Text numberOfLines={1} className="shrink text-[12px] font-medium text-[#2F416D]">
                                            {selectedProvider?.providerName || "Tất cả"}
                                        </Text>
                                        {menu === "provider" ? <ChevronUp size={13} color={TEAL} /> : <ChevronDown size={13} color={TEAL} />}
                                    </Pressable>
                                </View>
                            </View>

                            {/* Search and sort — same options as Web */}
                            <View className="flex-row items-center gap-2">
                                <View className="min-h-[36px] min-w-0 flex-1 flex-row items-center gap-2 rounded-md border border-[#DCE5F1] bg-white px-2">
                                    <Search size={15} color={TEAL} />
                                    <TextInput
                                        value={query}
                                        onChangeText={setQuery}
                                        placeholder="Tìm dịch vụ, nhà cung cấp..."
                                        placeholderTextColor="#94A3B8"
                                        accessibilityLabel="Tìm kiếm dịch vụ yêu thích"
                                        autoCorrect={false}
                                        returnKeyType="search"
                                        className="min-h-[36px] min-w-0 flex-1 py-1 text-[12px] text-[#2F416D]"
                                    />
                                    {!!query && (
                                        <Pressable onPress={() => setQuery("")} hitSlop={6} accessibilityLabel="Xóa tìm kiếm">
                                            <X size={15} color={TEAL} />
                                        </Pressable>
                                    )}
                                </View>
                                <View ref={sortButton} collapsable={false} style={{ maxWidth: "43%" }}>
                                    <Pressable
                                        disabled={!favorites.length}
                                        onPress={() => openMenu("sort")}
                                        accessibilityLabel={`Sắp xếp: ${sortLabel}`}
                                        accessibilityState={{ expanded: menu === "sort", disabled: !favorites.length }}
                                        className="min-h-[36px] flex-row items-center gap-1.5 rounded-md bg-[#2F416D] px-2.5 py-2"
                                    >
                                        <SlidersHorizontal size={14} color="white" />
                                        <Text numberOfLines={1} className="shrink text-[11px] font-medium text-white">
                                            {sortLabel}
                                        </Text>
                                        <ChevronDown size={13} color="white" />
                                    </Pressable>
                                </View>
                            </View>
                            {selectedProvider && (
                                <Pressable onPress={() => setSelectedProviderId("all")} className="self-end py-0.5">
                                    <Text className="text-[11px] font-medium text-[#587C8D]">Xem tất cả</Text>
                                </Pressable>
                            )}
                        </View>

                        <ScrollView
                            className="flex-1"
                            showsVerticalScrollIndicator={false}
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={{ flexGrow: 1, paddingBottom: 24 }}
                            refreshControl={(
                                <RefreshControl
                                    refreshing={refreshing}
                                    onRefresh={handleRefresh}
                                    tintColor={NAVY}
                                    colors={[NAVY]}
                                />
                            )}
                        >
                            {!!error && (
                                <View className="mx-3 my-3 rounded-lg border border-red-100 bg-red-50 p-3">
                                    <View className="flex-row items-center gap-2">
                                        <AlertCircle size={17} color="#EF4444" />
                                        <Text className="flex-1 text-[12px] text-red-600">{error}</Text>
                                    </View>
                                    <Pressable onPress={handleRefresh} className="mt-2 self-start py-1">
                                        <Text className="text-[12px] font-medium text-red-600 underline">Thử lại</Text>
                                    </Pressable>
                                </View>
                            )}

                            {entries.length > 0 ? groupedLayout ? (
                                // Default: keep the existing Mobile grouping.
                                groupedEntries.map((provider, index) => (
                                    <View key={provider.providerId} className="bg-white" style={{ marginBottom: index < groupedEntries.length - 1 ? 6 : 0 }}>
                                        <ProviderHeader provider={provider} onOpen={() => openProvider(provider)} />
                                        {provider.services.map((service, serviceIndex) => renderRow(provider, service, serviceIndex))}
                                    </View>
                                ))
                            ) : (
                                // Non-default sort: preserve Web's global ordering.
                                <View className="bg-white">
                                    {entries.map(({ provider, service }, index) => renderRow(provider, service, index, true))}
                                </View>
                            ) : !error && (
                                <EmptyFavorites hasSearch={hasSearch} onClear={() => setQuery("")} signedIn={Boolean(accessToken)} />
                            )}
                        </ScrollView>
                    </>
                )}

                {menu && (
                    <FloatingMenu
                        anchor={anchor}
                        count={menu === "provider" ? favorites.length + 1 : SORT_OPTIONS.length}
                        onClose={() => setMenu(null)}
                    >
                        {menu === "provider" ? (
                            <>
                                <MenuOption
                                    label="Tất cả"
                                    count={totalServices}
                                    selected={selectedProviderId === "all"}
                                    icon={Layers}
                                    onPress={() => { setSelectedProviderId("all"); setMenu(null); }}
                                />
                                {favorites.map(provider => (
                                    <MenuOption
                                        key={provider.providerId}
                                        label={provider.providerName}
                                        count={provider.services.length}
                                        selected={selectedProviderId === provider.providerId}
                                        icon={Store}
                                        onPress={() => { setSelectedProviderId(provider.providerId); setMenu(null); }}
                                    />
                                ))}
                            </>
                        ) : SORT_OPTIONS.map(option => (
                            <MenuOption
                                key={option.value}
                                label={option.label}
                                selected={sort === option.value}
                                onPress={() => { setSort(option.value); setMenu(null); }}
                            />
                        ))}
                    </FloatingMenu>
                )}

                {!!toast && (
                    <View className="absolute left-3 right-3 top-16 z-50 flex-row items-center gap-2 rounded-lg bg-[#2F416D] px-3 py-3" style={{ elevation: 8 }}>
                        {toast.type === "success" ? <CheckCircle2 size={18} color="#34D399" /> : <AlertCircle size={18} color="#FCA5A5" />}
                        <Text className="flex-1 text-[12px] font-medium leading-[17px] text-white">
                            {toast.message}
                        </Text>
                        <Pressable accessibilityLabel="Đóng thông báo" onPress={() => setToast(null)} hitSlop={8}>
                            <X size={16} color="#CBD9E6" />
                        </Pressable>
                    </View>
                )}
            </View>
        </UserLayout>
    );
}
