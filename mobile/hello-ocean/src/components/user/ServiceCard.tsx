import {
    CalendarCheck,
    Clock3,
    Heart,
    ImageOff,
    MapPin,
    Star,
    Store,
    ChevronRight,
} from "lucide-react-native";
import {
    useEffect,
    useRef,
    useState,
} from "react";
import {
    ActivityIndicator,
    Image,
    Pressable,
    Text,
    View,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import {
    addFavoriteService,
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/FavoriteApi";
import { getProviderServiceAreas } from "../../api/BookingApi";

type Props = {
    item: any;
    onPress?: () => void;
    onBookNow?: () => void;
    onProviderPress?: () => void;
    isFavorite?: boolean;
    onToggleFavorite?: (serviceId: number, liked: boolean) => void | Promise<void>;
    managedFavorite?: boolean;
    fullWidth?: boolean;
    showMapDetails?: boolean;
};
type Area = { provinceName: string; communeName: string };
const cache = new Map<number, { promise: Promise<Area[]>; expiresAt: number }>();
function validNumber(value: unknown): number | null {
    if (value == null || value === "" || typeof value === "boolean") return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
}
function loadAreas(id: number): Promise<Area[]> {
    const cached = cache.get(id);
    if (cached && cached.expiresAt > Date.now()) return cached.promise;
    const promise = getProviderServiceAreas(id).then((data: any[]) => {
        if (!Array.isArray(data)) throw new Error("Dữ liệu khu vực không hợp lệ");
        const unique = new Map<string, Area>();
        for (const area of data) {
            if (area?.isActive !== true || !area.provinceCode || !area.communeCode) continue;
            unique.set(`${area.provinceCode}-${area.communeCode}`, {
                provinceName: area.provinceName || "",
                communeName: area.communeName || "",
            });
        }
        return Array.from(unique.values()).sort((a, b) =>
            a.provinceName.localeCompare(b.provinceName, "vi") || a.communeName.localeCompare(b.communeName, "vi"));
    });
    cache.set(id, { promise, expiresAt: Infinity });
    void promise.then(() => {
        const entry = cache.get(id);
        if (entry?.promise === promise) entry.expiresAt = Date.now() + 60_000;
    }, () => { if (cache.get(id)?.promise === promise) cache.delete(id); });
    return promise;
}
const money = (v: number) => `${v.toLocaleString("vi-VN")}đ`;
const pad = (v: number) => String(v).padStart(2, "0");
function parseEnd(value: unknown) {
    if (!value) return NaN;
    const text = String(value).trim();
    return new Date(/(Z|[+-]\d{2}:\d{2})$/i.test(text) ? text : `${text}+07:00`).getTime();
}

export default function ServiceCard({
    item,
    fullWidth = false,
    showMapDetails = false,
    onPress,
    onBookNow,
    onProviderPress,
    isFavorite,
    onToggleFavorite,
    managedFavorite = false,
}: Props) {
    const navigation = useNavigation<any>();
    const provider = item?.provider ?? {};
    const serviceId = Number(item?.serviceId ?? item?.id);
    const profileId = Number(provider.profileId ?? item?.providerProfileId ?? item?.providerId ?? provider.providerId);
    const validService = Number.isSafeInteger(serviceId) && serviceId > 0;
    const validProvider = Number.isSafeInteger(profileId) && profileId > 0;
    const mock = !!(item?.mock || item?.isMock);
    const name = item?.title || item?.name || item?.serviceName || "Dịch vụ";
    const image = item?.image || item?.imageUrl || "";
    const providerName = provider.name || provider.shopName || item?.providerName || "";
    const avatar = provider.avatar || provider.avatarUrl || item?.providerAvatar || "";
    const suspended = [item?.providerAccountStatus, item?.providerStatus, provider.accountStatus, provider.status].includes("SUSPENDED");
    const open = item?.currentOpen ?? item?.providerCurrentOpen ?? provider.currentOpen ?? item?.isOpen ?? provider.isOpen;
    const unavailable = suspended || open === false;
    const rating = validNumber(item?.rating ?? item?.ratingAvg ?? item?.serviceRatingAvg);
    const reviews = validNumber(item?.reviewCount ?? item?.ratingCount ?? item?.serviceRatingCount);
    const bookings = validNumber(item?.bookingCount ?? item?.booked ?? item?.serviceBookingCount);
    const discount = item?.isDiscount === true;
    const percent = validNumber(item?.discountPercent ?? item?.discountValue);
    const amount = validNumber(item?.discountValue);
    const discountLabel = !discount ? "" : (item?.discountType === "PERCENT" || (!item?.discountType && item?.discountPercent != null)) ? (percent ? `-${percent}%` : "") : (amount ? `-${money(amount)}` : "");
    const end = parseEnd(item?.discountEndAt ?? item?.discountEndTime ?? item?.promotionEndAt);
    const [now, setNow] = useState(Date.now);
    const [imageFailed, setImageFailed] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);
    const [liked, setLiked] = useState(isFavorite ?? false);
    const [busy, setBusy] = useState(false);
    const favoriteRevision = useRef(0);
    const lock = useRef(false);
    const [areaState, setAreaState] = useState<{ id: number; status: "loading" | "ready" | "error"; areas: Area[] }>({ id: profileId, status: "loading", areas: [] });
    useEffect(() => setImageFailed(false), [image]);
    useEffect(() => setAvatarFailed(false), [avatar]);
    useEffect(() => {
        if (!discount || !Number.isFinite(end)) return;
        setNow(Date.now());
        const timer = setInterval(() => setNow(Date.now()), 1000);
        return () => clearInterval(timer);
    }, [discount, end]);

    useEffect(() => {
        if (!validProvider || mock) return;

        let active = true;

        setAreaState({
            id: profileId,
            status: "loading",
            areas: [],
        });

        void loadAreas(profileId).then(
            (areas) => {
                if (active) {
                    setAreaState({
                        id: profileId,
                        status: "ready",
                        areas,
                    });
                }
            },
            () => {
                if (active) {
                    setAreaState({
                        id: profileId,
                        status: "error",
                        areas: [],
                    });
                }
            }
        );

        return () => {
            active = false;
        };
    }, [profileId, validProvider, mock]);

    useEffect(() => {
        const revision = ++favoriteRevision.current;
        setLiked(isFavorite ?? false);
        if (!validService || mock || managedFavorite) return;
        let active = true;
        void getFavoriteServices().then((response: any) => {
            const list = Array.isArray(response) ? response : response?.data ?? response?.content;
            if (active && revision === favoriteRevision.current && Array.isArray(list)) {
                setLiked(list.some((entry: any) => Number(entry?.serviceId ?? entry?.id ?? entry?.service?.serviceId) === serviceId));
            }
        }).catch(error => console.warn("SERVICE CARD FAVORITES:", error));
        return () => { active = false; };
    }, [serviceId, validService, mock, managedFavorite, isFavorite]);
    const toggleFavorite = async () => {
        if (!validService || mock || lock.current || (managedFavorite && !onToggleFavorite)) return;
        lock.current = true;
        ++favoriteRevision.current;
        const previous = liked;
        setLiked(!previous);
        setBusy(true);
        try {
            if (!managedFavorite) {
                if (previous) await removeFavoriteService(serviceId);
                else await addFavoriteService(serviceId);
            }
            if (managedFavorite) await onToggleFavorite?.(serviceId, !previous);
            else {
                try { await onToggleFavorite?.(serviceId, !previous); }
                catch (error) { console.warn("SERVICE CARD FAVORITE CALLBACK:", error); }
            }
        } catch (error) {
            setLiked(previous);
            console.warn("SERVICE CARD FAVORITE:", error);
        } finally {
            lock.current = false;
            setBusy(false);
        }
    };
    const navigate = (screen: string, params: object) => {
        const parent = navigation.getParent();
        if (parent?.getState()?.routeNames?.includes(screen)) parent.navigate(screen, params);
        else navigation.navigate(screen, params);
    };
    const openService = () => {
        if (!validService || mock) return;
        if (onPress) onPress();
        else navigate("UserServiceDetail", { serviceId });
    };
    const openProvider = () => {
        if (!validProvider || mock) return;
        if (onProviderPress) onProviderPress();
        else navigate("UserProviderStore", { profileId });
    };
    const areas = areaState.id === profileId ? areaState.areas : [];
    const first = areas[0];
    const areaText = !validProvider || mock ? "Chưa có khu vực hoạt động" : areaState.id !== profileId || areaState.status === "loading" ? "Đang tải khu vực..." : areaState.status === "error" ? "Không thể tải khu vực" : first ? [first.communeName, first.provinceName].filter(Boolean).join(", ") : "Chưa có khu vực hoạt động";
    const remaining = Math.max(0, Math.ceil((end - now) / 1000) || 0);
    const countdown = [Math.floor(remaining / 86400), Math.floor(remaining % 86400 / 3600), Math.floor(remaining % 3600 / 60), remaining % 60].map(pad).join(":");
    const routeDistance = validNumber(item?.routeDistanceKm);
    const duration = validNumber(item?.durationMinutes);
    const category = item?.categoryName || item?.badge;
    const basePrice = validNumber(item?.basePrice);
    const price = typeof item?.price === "number"
        ? money(item.price)
        : item?.price || (basePrice !== null && basePrice > 0 ? money(basePrice) : "Liên hệ");

    return (
        <Pressable
            onPress={openService}
            disabled={mock || !validService}
            className={`${showMapDetails ? "h-[260px]" : "h-[230px]"} overflow-hidden rounded-xl border border-slate-200 bg-white active:opacity-90 ${fullWidth
                    ? "w-full"
                    : "mr-2.5 w-[168px]"
                }`}
        >
            {/* IMAGE */}
            <View className="relative h-[84px] overflow-hidden bg-slate-100">
                {image && !imageFailed ? (
                    <Image
                        source={{ uri: image }}
                        className="h-full w-full"
                        resizeMode="cover"
                        onError={() => setImageFailed(true)}
                    />
                ) : (
                    <View className="flex-1 items-center justify-center">
                        <ImageOff size={20} color="#94A3B8" />
                        <Text className="mt-1 text-[9px] text-slate-400">Chưa có ảnh</Text>
                    </View>
                )}
                {!!discountLabel && (
                    <View className="absolute right-0 top-0 rounded-bl-lg bg-red-500 px-1.5 py-0.5">
                        <Text className="text-[8px] font-bold text-white">{discountLabel}</Text>
                    </View>
                )}
                {/* COUNTDOWN: nằm trên ảnh, không tăng chiều cao card */}
                {discount && Number.isFinite(end) ? (
                    <View className="absolute bottom-1 left-1 flex-row items-center gap-1 rounded-md bg-[#2F416D]/90 px-1.5 py-0.5">
                        <Clock3 size={8} color="#FFFFFF" />
                        <Text className="text-[8px] font-medium text-white">
                            {remaining ? countdown : "Đã kết thúc"}
                        </Text>
                    </View>
                ) : !!category && (
                    <View className="absolute bottom-1 left-1 max-w-[90%] rounded-md bg-[#2F416D]/90 px-1.5 py-0.5">
                        <Text numberOfLines={1} className="text-[7px] font-medium text-white">{category}</Text>
                    </View>
                )}
                {unavailable && (
                    <View className="absolute inset-0 items-center justify-center bg-black/50">
                        <View className="rounded-md bg-white px-2 py-0.5">
                            <Text className="text-[8px] font-semibold text-red-600">
                                {suspended ? "Tạm ngừng" : "Đã đóng cửa"}
                            </Text>
                        </View>
                    </View>
                )}
            </View>

            <View className="flex-1 px-2 py-1">
                {/* Tên dịch vụ */}
                <Text
                    numberOfLines={2}
                    ellipsizeMode="tail"
                    className="w-full h-[32px] text-[13px] font-semibold leading-[16px] text-[#172033]"
                >
                    {name}
                </Text>

                {/* PROVIDER */}
                {!!providerName && (
                    <Pressable
                        disabled={!validProvider || mock}
                        onPress={event => { event.stopPropagation(); openProvider(); }}
                        className="flex-row items-center"
                    >
                        <View className="h-4 w-4 items-center justify-center overflow-hidden rounded-full bg-slate-100">
                            {avatar && !avatarFailed ? (
                                <Image source={{ uri: avatar }} className="h-full w-full" onError={() => setAvatarFailed(true)} />
                            ) : (
                                <Store size={11} color="#587C8D" />
                            )}
                        </View>
                        <Text
                            numberOfLines={1}
                            ellipsizeMode="tail"
                            className="ml-1.5 flex-1 text-[10px] font-medium text-[#587C8D]"
                        >
                            {providerName}
                        </Text>
                    </Pressable>
                )}

                {/* Đánh giá và lượt đặt */}
                <View className="mt-1 h-[15px] flex-row items-center gap-x-1">
                    <Star
                        size={11}
                        color="#F59E0B"
                        fill="#F59E0B"
                    />

                    <Text className="text-[10px] font-medium text-slate-700">
                        {rating === null ? "—" : rating.toFixed(1)}
                    </Text>

                    {rating !== null && reviews !== null && (
                        <Text className="text-[9px] text-slate-400">
                            ({reviews.toLocaleString("vi-VN")})
                        </Text>
                    )}

                    <Text
                        numberOfLines={1}
                        className="min-w-0 flex-1 text-[10px] text-slate-500"
                    >
                        {bookings === null
                            ? "· — lượt đặt"
                            : `· Đã đặt ${bookings.toLocaleString("vi-VN")}`}
                    </Text>
                </View>

                {/* KHU VỰC HOẠT ĐỘNG */}
                <View className="mt-0.5 h-[12px] flex-row items-center">
                    <MapPin
                        size={9}
                        color="#587C8D"
                    />

                    <Text
                        numberOfLines={1}
                        className="ml-1 flex-1 text-[8px] text-slate-500"
                    >
                        {areaText}
                    </Text>

                    {areas.length > 1 && (
                        <Pressable
                            onPress={(event) => {
                                event.stopPropagation();
                                openService();
                            }}
                            className="ml-1 flex-row items-center"
                        >
                            <Text className="text-[8px] font-semibold text-[#587C8D]">
                                +{areas.length - 1}
                            </Text>

                            <ChevronRight
                                size={9}
                                color="#587C8D"
                            />
                        </Pressable>
                    )}
                </View>

                {/* Khoảng cách đường đi và thời lượng chỉ dành cho bản đồ. */}
                {showMapDetails && (
                    <View className="mt-1 gap-0.5">
                        <Text className="text-[9px] text-[#587C8D]">
                            {routeDistance === null
                                ? "Chưa rõ khoảng cách đường đi"
                                : `${routeDistance.toFixed(2)} km đường đi`}
                        </Text>
                        {duration !== null && duration > 0 && (
                            <Text className="text-[9px] text-slate-500">
                                {duration} phút
                            </Text>
                        )}
                    </View>
                )}

                {/* PRICE AND ACTIONS */}
                <View className="mt-auto pt-0.5">
                    <View className="h-[15px] flex-row items-center gap-x-1">
                        <Text numberOfLines={1} className={`min-w-0 shrink text-[11px] font-bold leading-[14px] ${discount ? "text-red-500" : "text-[#587C8D]"}`}>
                            {price}
                        </Text>
                        {discount && !!item?.oldPrice && (
                            <Text numberOfLines={1} className="min-w-0 shrink text-[8px] text-slate-400 line-through">{item.oldPrice}</Text>
                        )}
                    </View>
                    <View className="mt-0.5 flex-row items-center border-t border-slate-100 pt-0.5">
                        <Pressable
                            disabled={busy || mock || !validService}
                            onPress={event => { event.stopPropagation(); void toggleFavorite(); }}
                            className="mr-1.5 h-7 w-7 items-center justify-center rounded-lg bg-slate-50"
                            accessibilityLabel={liked ? "Bỏ yêu thích" : "Thêm yêu thích"}
                        >
                            {busy ? <ActivityIndicator size="small" /> : (
                                <Heart size={13} color={liked ? "#EF4444" : "#64748B"} fill={liked ? "#EF4444" : "transparent"} />
                            )}
                        </Pressable>
                        <Pressable
                            disabled={unavailable || mock || !validService}
                            onPress={event => { event.stopPropagation(); if (onBookNow) onBookNow(); else openService(); }}
                            className={`h-7 flex-1 flex-row items-center justify-center rounded-lg ${unavailable ? "bg-slate-300" : "bg-[#587C8D]"}`}
                        >
                            <CalendarCheck size={10} color="#FFFFFF" />
                            <Text className="ml-1 text-[10px] font-medium text-white">
                                {suspended ? "Tạm ngừng" : open === false ? "Đã đóng" : "Đặt ngay"}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Pressable>
    );
}
