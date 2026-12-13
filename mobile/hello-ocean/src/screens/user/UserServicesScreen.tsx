import {
    parseApiTimestamp,
} from "../../utils/dateTime";

import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { API_BASE_URL } from "../../api/apiClient";
import { getHomeFavorites, setHomeFavorite } from "../../api/ServicesHomeApi";
import { Alert } from "react-native";
import {
    Award,
    Handshake,
    ShieldCheck,
    CalendarCheck,
    ChevronRight,
    Heart,
    MapPin,
    Search,
    Store,
} from "lucide-react-native";
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";
import {
    AppState,
    Image,
    ImageBackground,
    RefreshControl,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";
import { getCustomerBookings } from "../../api/BookingApi";
import {
    getHomeCategories,
    getHomeDiscovery,
    getHomePromotions,
    getHomeRecommendations,
} from "../../api/ServicesHomeApi";
import MobileServiceCard from "../../components/user/ServiceCard";
import NotificationBellButton from "../../components/user/header/NotificationBellButton";
import { useUserNotificationContext } from "../../contexts/UserNotificationContext";
import { useAuth } from "../../hooks/useAuth";
import UserLayout from "../../layouts/UserLayout";

// Các hàm xử lý dữ liệu và yêu thích của màn hình.
const API_URL = API_BASE_URL.trim().replace(/\/+$/, "");

const asset = (url: unknown): string => {
    if (typeof url !== "string" || !url.trim())
        return "";
    const value = url.trim();
    return /^(https?:\/\/|file:|content:|data:)/i.test(value) ? value : `${API_URL}/${value.replace(/^\/+/, "")}`;
};

const positiveId = (value: unknown) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
};

const money = (value: unknown) => value == null || value === "" ? "Liên hệ" : Number.isFinite(Number(value)) ? `${Number(value).toLocaleString("vi-VN")}đ` : String(value);

const metric = (value: unknown) => value == null || value === "" || !Number.isFinite(Number(value)) ? null : Number(value);

function normalize(s: any) {
    const serviceId = positiveId(s?.serviceId ?? s?.id);
    const discount = s?.hasDiscount === true || s?.isDiscount === true;
    const original = s?.originalMinPrice ?? s?.minPrice;
    const price = discount ? s?.discountedMinPrice ?? s?.lowestPrice ?? s?.minPrice ?? s?.price : s?.lowestPrice ?? s?.minPrice ?? s?.price;
    return {
        ...s, id: serviceId, serviceId,
        title: s?.serviceName ?? s?.name ?? s?.title ?? "Dịch vụ",
        image: asset(s?.thumbnail ?? s?.imageUrl ?? s?.serviceImage ?? s?.image),
        price: price == null ? "Liên hệ" : Number.isFinite(Number(price)) ? `Từ ${money(price)}` : String(price),
        isDiscount: discount, hasDiscount: discount,
        oldPrice: discount && original != null ? money(original) : null,
        discountPercent: s?.discountType === "PERCENT" ? metric(s?.discountValue) : null,
        discountEndAt: s?.discountEndAt ?? null,
        rating: metric(s?.averageRating ?? s?.ratingAvg ?? s?.serviceRatingAvg ?? s?.rating),
        reviewCount: metric(s?.reviewCount ?? s?.ratingCount ?? s?.serviceRatingCount),
        bookingCount: metric(s?.bookingCount ?? s?.serviceBookingCount),
        providerAccountStatus: s?.providerAccountStatus ?? s?.providerStatus,
        currentOpen: s?.currentOpen ?? s?.providerCurrentOpen ?? s?.providerOpen,
        provider: {
            ...s?.provider, profileId: s?.providerId ?? s?.provider?.profileId,
            name: s?.providerName ?? s?.provider?.name ?? "",
            avatar: asset(s?.providerAvatar ?? s?.providerAvatarUrl ?? s?.provider?.avatar)
        },
    };
}

function unique(items: any[]) {
    const map = new Map<number, any>();
    for (const item of items) {
        const id = positiveId(item?.serviceId);
        if (id && !map.has(id))
            map.set(id, item);
    }
    return [...map.values()];
}

const normalizeAll = (items: any[]) => unique(items.filter(Boolean).map(normalize));

// Thời gian dữ liệu được xem là còn mới khi quay lại màn hình.
const HOME_STALE_MS = 30_000;

// Chu kỳ cập nhật ngầm dữ liệu khám phá và ưu đãi.
const HOME_REFRESH_INTERVAL_MS = 60_000;

// Tải độc lập từng nguồn, giữ dữ liệu cũ khi làm mới hoặc gặp lỗi.
function useSource<T>(
    initial: T,
    loader: (signal: AbortSignal) => Promise<T>,
    label: string,
    active: boolean,
    refreshInterval = 0,
) {
    const [data, setData] = useState(initial);
    const lastSuccess = useRef(0);
    const controller = useRef<AbortController | null>(null);
    const pending = useRef<Promise<void> | null>(null);

    // Dùng lại request đang chạy để tránh gọi trùng API.
    const refresh = useCallback((): Promise<void> => {
        if (!active || AppState.currentState !== "active") {
            return Promise.resolve();
        }

        if (pending.current) {
            return pending.current;
        }

        const c = new AbortController();
        controller.current = c;

        const task = Promise.resolve()
            .then(() => {
                if (!c.signal.aborted) {
                    return loader(c.signal);
                }
                return undefined;
            })
            .then(value => {
                if (!c.signal.aborted && value !== undefined) {
                    setData(value);
                    lastSuccess.current = Date.now();
                }
            })
            .catch((cause: any) => {
                if (!c.signal.aborted) {
                    console.warn(`[Ocean Services] ${label}`, {
                        code: cause?.code,
                        status: cause?.response?.status,
                        path: cause?.config?.url,
                        message: cause?.message,
                    });
                }
            })
            .finally(() => {
                if (controller.current === c) {
                    controller.current = null;
                    pending.current = null;
                }
            });

        pending.current = task;
        return task;
    }, [active, loader, label]);

    // Làm mới khi màn hình hoạt động và dữ liệu đã cũ.
    useEffect(() => {
        if (!active) return;

        if (Date.now() - lastSuccess.current >= HOME_STALE_MS) {
            void refresh();
        }

        const timer = refreshInterval > 0
            ? setInterval(() => {
                void refresh();
            }, refreshInterval)
            : null;

        return () => {
            if (timer !== null) {
                clearInterval(timer);
            }
            controller.current?.abort();
            controller.current = null;
            pending.current = null;
        };
    }, [active, refresh, refreshInterval]);

    return { data, refresh };
}

// Dùng chung trạng thái yêu thích, tránh gọi API riêng cho mỗi card.
function useHomeFavoriteState(token: string) {
    const [favorites, setFavorites] = useState<Set<number>>(new Set());
    const favoriteRevision = useRef(0);
    const pending = useRef(new Set<number>());
    const alive = useRef(true);
    useEffect(() => {
        alive.current = true;
        return () => {
            alive.current = false;
        };
    }, []);
    const favoriteController = useRef<AbortController | null>(null);

    // Đồng bộ yêu thích, không ghi đè thao tác đang thực hiện.
    const refreshFavorites = useCallback(async () => {
        if (pending.current.size > 0) return;

        favoriteController.current?.abort();
        const c = new AbortController();
        favoriteController.current = c;
        const revision = ++favoriteRevision.current;

        try {
            const items = await getHomeFavorites(token, c.signal);
            if (
                !c.signal.aborted &&
                revision === favoriteRevision.current &&
                pending.current.size === 0
            ) {
                setFavorites(new Set(
                    items.map(x => positiveId(
                        x?.serviceId ?? x?.id ?? x?.service?.serviceId
                    )).filter((id): id is number => id !== null)
                ));
            }
        } catch {
            if (!c.signal.aborted) {
                console.warn("HOME FAVORITES: Không thể tải yêu thích.");
            }
        } finally {
            if (favoriteController.current === c) {
                favoriteController.current = null;
            }
        }
    }, [token]);

    useFocusEffect(useCallback(() => {
        void refreshFavorites();
        return () => favoriteController.current?.abort();
    }, [refreshFavorites]));

    const toggleFavorite = async (id: number, liked: boolean) => {
        if (pending.current.has(id))
            throw new Error("Đang cập nhật yêu thích.");
        pending.current.add(id);
        ++favoriteRevision.current;
        try {
            await setHomeFavorite(token, id, liked);
            if (alive.current)
                setFavorites(old => {
                    const next = new Set(old);
                    if (liked)
                        next.add(id);
                    else
                        next.delete(id);
                    return next;
                });
        }
        catch (e) {
            if (alive.current)
                Alert.alert("Thông báo", "Không thể cập nhật yêu thích.");
            throw e;
        }
        finally {
            pending.current.delete(id);
        }
    };
    return { favorites, toggleFavorite, refreshFavorites };
}



type ServiceGroup = "discovery" | "promotions" | "recommended" | "popular";

const OCEAN_BANNER = require("../../assets/images/ocean-service-banner.png");
const OCEAN_MAP_BANNER = require("../../assets/images/ocean-map-banner.png");

// Số card xem trước trên trang dịch vụ, không thay đổi kích thước card.
const HOME_PREVIEW_LIMITS = {
    discovery: 6,
    promotions: 6,
    recommended: 6,
    popular: 4,
} as const;

function diversify(items: any[], size: number) {
    const seen = new Set<string>();
    const first: any[] = [];
    for (const item of items) {
        const id = String(item.provider.profileId ?? item.serviceId);
        if (!seen.has(id)) {
            seen.add(id);
            first.push(item);
        }
    }
    return unique([...first, ...items]).slice(0, size);
}

function completedBookings(items: any[]) {
    const time = (b: any) => parseApiTimestamp(b.completedAt ?? b.updatedAt ?? b.createdAt ?? "") || 0;
    const seen = new Set<number>();
    return items.filter(b => String(b?.status).toUpperCase() === "COMPLETED" && positiveId(b?.serviceId ?? b?.service?.serviceId))
        .sort((a, b) => time(b) - time(a) || Number(b.bookingId) - Number(a.bookingId))
        .filter(b => {
            const id = Number(b.serviceId ?? b.service?.serviceId);
            if (seen.has(id))
                return false;
            seen.add(id);
            return true;
        }).slice(0, 8);
}

export default function UserServicesScreen({ navigation }: any) {
    const { accessToken, user } = useAuth();
    const id = positiveId(user?.authId ?? user?.id);
    if (!accessToken)
        return <UserLayout>
            <View className="flex-1 items-center justify-center">
                <Text>Vui lòng đăng nhập để xem dịch vụ.</Text>
            </View>
        </UserLayout>;
    // Remount khi đổi phiên: không giữ dữ liệu yêu thích/gợi ý của tài khoản trước.
    return <ServicesContent
        key={`${id ?? "unknown"}:${accessToken}`}
        token={accessToken}
        customerId={id}
        navigation={navigation}
    />;
}

function ServicesContent({ token, customerId, navigation }: {
    token: string;
    customerId: number | null;
    navigation: any;
}) {
    const isFocused = useIsFocused();
    const [appState, setAppState] = useState(AppState.currentState);
    const active = isFocused && appState === "active";
    const [refreshing, setRefreshing] = useState(false);
    const manualRefresh = useRef(0);
    const refreshingRef = useRef(false);

    // Dừng cập nhật định kỳ khi ứng dụng chuyển xuống nền.
    useEffect(() => {
        const subscription = AppState.addEventListener("change", setAppState);
        return () => subscription.remove();
    }, []);

    useEffect(() => {
        if (!active) {
            setRefreshing(false);
        }
        return () => {
            manualRefresh.current += 1;
            refreshingRef.current = false;
        };
    }, [active]);

    const { open: openNotifications } = useUserNotificationContext();
    const parent = navigation.getParent() ?? navigation;
    const openService = (item: any) => {
        const serviceId = positiveId(item?.serviceId);
        if (serviceId)
            parent.navigate("UserServiceDetail", {
                serviceId
            });
    };
    const categories = useSource<any[]>([], useCallback(signal => getHomeCategories(token, signal), [token]), "Danh mục dịch vụ", active);
    const discovery = useSource({
        services: [] as any[], providers: [] as any[]
    }, useCallback(signal => getHomeDiscovery(token, signal), [token]), "Khám phá dịch vụ", active, HOME_REFRESH_INTERVAL_MS);
    const promotions = useSource({
        services: [] as any[], providers: [] as any[]
    }, useCallback(signal => getHomePromotions(token, signal), [token]), "Ưu đãi", active, HOME_REFRESH_INTERVAL_MS);
    const bookings = useSource<any[]>([], useCallback(async signal => customerId ? completedBookings(await getCustomerBookings(customerId, signal)) : [], [customerId]), "Dịch vụ đã sử dụng", active);
    const rec = useSource({
        content: [] as any[], hasNext: false
    }, useCallback(signal => customerId ? getHomeRecommendations(token, customerId, 0, signal) : Promise.resolve({
        content: [], hasNext: false
    }), [token, customerId]), "Gợi ý dịch vụ", active);
    // Chuẩn bị dữ liệu xem trước và xác định nhóm còn dịch vụ để xem thêm.
    const discoveryItems = normalizeAll(discovery.data.services);
    const promotionServices = normalizeAll(promotions.data.services)
        .filter(item => item.hasDiscount);
    const popularServices = discoveryItems
        .filter(item => Number(item.bookingCount) > 0)
        .sort((a, b) => b.bookingCount - a.bookingCount);
    const recommendationServices = normalizeAll(rec.data.content);

    const mainItems = diversify(discoveryItems, HOME_PREVIEW_LIMITS.discovery);
    const promotionItems = diversify(promotionServices, HOME_PREVIEW_LIMITS.promotions);
    const popularItems = popularServices.slice(0, HOME_PREVIEW_LIMITS.popular);
    const recommended = recommendationServices.slice(0, HOME_PREVIEW_LIMITS.recommended);

    const openGroup = (group: ServiceGroup) => parent.navigate("UserServiceGroup", { group });
    const general = recommended.length > 0 && recommended.every(x => ["COLD_START", "POPULAR_FALLBACK"].includes(x.reasonType));
    const { favorites, toggleFavorite, refreshFavorites } = useHomeFavoriteState(token);

    // Kéo xuống để làm mới tất cả nguồn, không xóa danh sách đang hiển thị.
    const handleRefresh = async () => {
        if (!active || refreshingRef.current) return;

        refreshingRef.current = true;
        const revision = ++manualRefresh.current;
        setRefreshing(true);

        try {
            await Promise.all([
                categories.refresh(),
                discovery.refresh(),
                promotions.refresh(),
                bookings.refresh(),
                rec.refresh(),
                refreshFavorites(),
            ]);
        } finally {
            if (manualRefresh.current === revision) {
                refreshingRef.current = false;
                setRefreshing(false);
            }
        }
    };

    const card = (item: any, fullWidth = false) => <MobileServiceCard
        key={item.serviceId}
        item={item}
        fullWidth={fullWidth}
        managedFavorite
        isFavorite={favorites.has(item.serviceId)}
        onToggleFavorite={toggleFavorite}
        onPress={() => openService(item)}
        onBookNow={() => openService(item)}
        onProviderPress={() => {
            const profileId = positiveId(item.provider?.profileId);
            if (profileId)
                parent.navigate("UserProviderStore", {
                    profileId
                });
        }}
    />;
    return <UserLayout
        backgroundColor="#FAF7F5"
        keyboardAvoiding={false}
    >
        <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                    tintColor="#587C8D"
                    colors={["#2F416D"]}
                />
            }
            contentContainerStyle={{
                paddingBottom: 30
            }}
        >
            <View className="bg-[#2F416D] px-4 pb-3 pt-3 flex-row items-center">
                <Pressable
                    onPress={() => parent.navigate("UserSearch", {
                        keyword: ""
                    })}
                    accessibilityRole="button"
                    accessibilityLabel="Tìm kiếm dịch vụ"
                    className="h-10 flex-1 flex-row items-center rounded-xl bg-white px-3"
                >
                    <Search
                        size={16}
                        color="#64748B"
                    />
                    <Text className="ml-2 flex-1 text-[12px] text-[#94A3B8]">Tìm dịch vụ, nhà cung cấp...</Text>
                </Pressable>
                <Pressable
                    onPress={() => parent.navigate("UserFavorites")}
                    hitSlop={10}
                    className="ml-4"
                >
                    <Heart
                        size={24}
                        color="#FFFFFF"
                    />
                </Pressable>
                <View className="ml-1">
                    <NotificationBellButton
                        color="#FFFFFF"
                        onPress={() => openNotifications(parent)}
                    />
                </View>
            </View>
            {/* Banner gọn, không tăng chiều cao theo chiều rộng màn hình. */}
            <View className="h-[132px] w-full overflow-hidden bg-[#CBD9E6]">
                <Image
                    source={OCEAN_BANNER}
                    className="h-full w-full"
                    resizeMode="cover"
                    accessibilityLabel="Ocean - Dịch vụ tại nhà"
                />
            </View>

            <View className="w-full pt-3">
                <CategorySection
                    items={categories.data}
                    onSelect={(categoryId, categoryName) => parent.navigate("UserCategoryServices", { categoryId, categoryName })}
                />
                <Section
                    title="Khám phá dịch vụ"
                    subtitle="Tìm dịch vụ phù hợp với nhu cầu của bạn"
                    items={mainItems}
                    onMore={() => openGroup("discovery")}
                    renderItem={(item: any) => card(item)}
                />
                <Section
                    title="Ưu đãi đang diễn ra"
                    subtitle="Trải nghiệm nhiều hơn, tiết kiệm hơn"
                    tone="promotion"
                    items={promotionItems}
                    onMore={() => openGroup("promotions")}
                    renderItem={(item: any) => card(item)}
                />
                {customerId !== null && <Section
                    title={general ? "Dịch vụ gợi ý" : "Có thể bạn sẽ thích"}
                    subtitle={general ? "Khám phá những dịch vụ nổi bật trên Ocean" : "Khám phá dịch vụ phù hợp với sở thích của bạn"}
                    items={recommended}
                    onMore={() => openGroup("recommended")}
                    renderItem={(item: any) => card(item)}
                />}
                {(bookings.data.length > 0) && <Section
                    title="Dịch vụ đã sử dụng"
                    subtitle="Dễ dàng đặt lại những dịch vụ quen thuộc"
                    tone="blue"
                    items={bookings.data}
                    renderItem={(booking: any) => (
                        <BookedServiceCard
                            key={String(booking.bookingId)}
                            booking={booking}
                            onPress={() => openService({
                                serviceId: booking.serviceId ?? booking.service?.serviceId,
                            })}
                        />
                    )}
                />}
                <MapDiscoveryBanner onOpenMap={() => navigation.navigate("UserHome")} />
                <Section
                    title="Dịch vụ được đặt nhiều"
                    subtitle="Những dịch vụ được khách hàng lựa chọn"
                    tone="blue"
                    items={popularItems}
                    onMore={() => openGroup("popular")}
                    renderItem={(item: any) => card(item)}
                />
                {discovery.data.providers.length > 0 && <Section
                    title="Khám phá nhà cung cấp"
                    subtitle="Kết nối với những nhà cung cấp dịch vụ trên Ocean"
                    items={discovery.data.providers.filter(p => positiveId(p?.profileId)).slice(0, 8)}
                    renderItem={(provider: any) => (
                        <FeaturedProviderCard
                            key={String(provider.profileId)}
                            provider={provider}
                            onPress={() => parent.navigate("UserProviderStore", {
                                profileId: Number(provider.profileId),
                            })}
                        />
                    )}
                />}
                <View className="px-3">
                    <OceanCommitments />
                </View>
            </View>
        </ScrollView>
    </UserLayout>;
}

// Thanh danh mục đồng bộ màu sắc với Web.
function CategorySection({
    items,
    onSelect,
}: {
    items: any[];
    onSelect: (
        categoryId: number,
        categoryName: string
    ) => void;
}) {
    const categories = items.filter(item =>
        positiveId(
            item?.categoryId ??
            item?.adminCategoryId ??
            item?.id
        )
    );

    if (!categories.length) return null;

    return (
        <View className="mb-4 border-b border-[#CBD9E6] bg-[#F5EFEB]/50">
            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: 8,
                }}
            >
                {categories.map(item => {
                    const id = Number(
                        item.categoryId ??
                        item.adminCategoryId ??
                        item.id
                    );

                    const name =
                        item.name ??
                        item.categoryName ??
                        "Danh mục dịch vụ";

                    return (
                        <Pressable
                            key={id}
                            onPress={() => onSelect(id, name)}
                            accessibilityRole="button"
                            accessibilityLabel={name}
                            className="h-[48px] shrink-0 items-center justify-center px-4 active:bg-[#CBD9E6]/40"
                        >
                            <Text
                                numberOfLines={1}
                                className="text-[13px] font-bold text-[#2F416D]"
                            >
                                {name}
                            </Text>

                            <View className="mt-1.5 h-[2px] w-6 rounded-full bg-[#587C8D]" />
                        </Pressable>
                    );
                })}
            </ScrollView>
        </View>
    );
}

// Nhóm dịch vụ chỉ xuất hiện khi có dữ liệu, cuộn ngang sát mép màn hình.
function Section({
    title,
    subtitle,
    tone = "plain",
    items = [],
    onMore,
    renderItem,
}: any) {
    if (!items.length) return null;

    const dark = tone === "promotion";
    const background = dark
        ? "bg-[#2F416D] py-4"
        : tone === "blue"
            ? "bg-[#E8F0F5] py-4"
            : "py-1";
    const heading = dark ? "text-white" : "text-[#2F416D]";
    const subtitleColor = dark ? "text-[#DDE8F1]" : "text-[#587C8D]";

    return (
        <View className={`mb-4 ${background}`}>
            <View className="mb-3 items-center px-3">
                <View className="w-full flex-row items-center justify-center gap-2">
                    <View className={`h-px flex-1 max-w-[26px] ${dark ? "bg-white/40" : "bg-[#AFC4D2]"}`} />
                    <Text className={`shrink text-center text-[16px] font-bold ${heading}`}>
                        {title}
                    </Text>
                    <View className={`h-px flex-1 max-w-[26px] ${dark ? "bg-white/40" : "bg-[#AFC4D2]"}`} />
                </View>
                {!!subtitle && (
                    <Text className={`mt-1 text-center text-[11px] leading-4 ${subtitleColor}`}>
                        {subtitle}
                    </Text>
                )}
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{
                    flexGrow: 1,
                    justifyContent: "center",
                    paddingLeft: 0,
                    paddingRight: 0,
                }}
            >
                {items.map((item: any) => renderItem(item))}
            </ScrollView>

            {onMore && (
                <Pressable
                    onPress={onMore}
                    accessibilityRole="button"
                    accessibilityLabel={`Xem thêm ${title.toLowerCase()}`}
                    className={`mt-3 min-h-[34px] flex-row items-center justify-center gap-1.5 self-center rounded-full border px-4 ${dark ? "border-white/50" : "border-[#AFC4D2] bg-white"}`}
                >
                    <Text className={`text-[12px] font-semibold ${heading}`}>
                        Xem thêm
                    </Text>
                    <ChevronRight size={15} color={dark ? "#FFFFFF" : "#587C8D"} />
                </Pressable>
            )}
        </View>
    );
}

// Banner khám phá quanh bạn sử dụng đúng ảnh nền của Web.
function MapDiscoveryBanner({ onOpenMap }: { onOpenMap: () => void }) {
    return (
        <Pressable
            onPress={onOpenMap}
            accessibilityRole="button"
            accessibilityLabel="Khám phá dịch vụ quanh bạn - Xem bản đồ"
            className="mb-4 overflow-hidden bg-[#2F416D]"
        >
            <ImageBackground
                source={OCEAN_MAP_BANNER}
                resizeMode="cover"
                style={{ width: "100%", minHeight: 132 }}
            >
                <View className="absolute inset-0 bg-[#172B45]/40" />
                <View className="min-h-[132px] flex-row items-center gap-3 px-4 py-4">
                    <View className="min-w-0 flex-1">
                        <Text className="text-[19px] font-bold leading-[24px] text-white">
                            Khám phá dịch vụ{"\n"}quanh bạn
                        </Text>
                        <View className="mt-2 h-[3px] w-12 rounded-full bg-[#FF9379]" />
                    </View>
                    <View className="shrink-0 flex-row items-center gap-1.5 rounded-full bg-white px-3 py-2.5">
                        <MapPin size={16} color="#587C8D" />
                        <Text className="text-[12px] font-semibold text-[#2F416D]">
                            Xem bản đồ
                        </Text>
                        <ChevronRight size={14} color="#2F416D" />
                    </View>
                </View>
            </ImageBackground>
        </Pressable>
    );
}


// =====================================================
// CARD DỊCH VỤ ĐÃ SỬ DỤNG
// =====================================================

function BookedServiceCard({ booking, onPress }: {
    booking: any;
    onPress: () => void;
}) {
    const serviceImage = asset(
        booking.serviceImage ?? booking.serviceImageUrl ??
        booking.imageUrl ?? booking.service?.imageUrl,
    );
    const providerAvatar = asset(
        booking.providerAvatarUrl ?? booking.providerAvatar ??
        booking.provider?.avatarUrl ?? booking.provider?.avatar,
    );
    const providerName = booking.providerName ?? booking.provider?.shopName ??
        booking.provider?.name ?? "Nhà cung cấp";
    const packageName = booking.packageName ?? booking.servicePackageName ??
        booking.package?.name ?? booking.servicePackage?.name ?? "";

    return (
        <View className="mr-2.5 w-[168px] overflow-hidden rounded-xl border border-slate-200 bg-white">
            <Pressable onPress={onPress}>
                {serviceImage ? (
                    <Image
                        source={{ uri: serviceImage }}
                        className="h-[84px] w-full"
                        resizeMode="cover"
                    />
                ) : (
                    <View className="h-[84px] items-center justify-center bg-slate-100">
                        <CalendarCheck size={22} color="#587C8D" />
                    </View>
                )}
            </Pressable>

            <View className="gap-1.5 p-2">
                <Text numberOfLines={2} ellipsizeMode="tail" className="text-[13px] font-semibold leading-4 text-[#172033]">
                    {booking.serviceName ?? booking.service?.name ?? "Dịch vụ"}
                </Text>
                {!!packageName && (
                    <Text numberOfLines={2} className="text-[10px] text-slate-500">
                        {packageName}
                    </Text>
                )}
                <View className="flex-row items-center gap-1.5">
                    <View className="h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-slate-100">
                        {providerAvatar ? (
                            <Image source={{ uri: providerAvatar }} className="h-full w-full" />
                        ) : (
                            <Store size={13} color="#587C8D" />
                        )}
                    </View>
                    <Text numberOfLines={2} className="flex-1 text-[10px] text-[#587C8D]">
                        {providerName}
                    </Text>
                </View>
                <Pressable
                    onPress={onPress}
                    accessibilityRole="button"
                    className="mt-1 items-center rounded-lg bg-[#2F416D] py-2"
                >
                    <Text className="text-[11px] font-semibold text-white">Đặt lại</Text>
                </Pressable>
            </View>
        </View>
    );
}

// =====================================================
// CARD KHÁM PHÁ NHÀ CUNG CẤP
// =====================================================

function FeaturedProviderCard({ provider, onPress }: {
    provider: any;
    onPress: () => void;
}) {
    const avatar = asset(provider.avatarUrl);
    const rating = metric(provider.ratingAvg);
    const ratingCount = metric(provider.ratingCount);
    const bookingCount = metric(provider.bookingCount);
    const providerType = provider.providerType === "ORGANIZATION"
        ? "Nhà cung cấp tổ chức"
        : provider.providerType === "INDIVIDUAL"
            ? "Nhà cung cấp cá nhân"
            : "Nhà cung cấp dịch vụ";

    return (
        <View className="mr-2.5 w-[168px] items-center rounded-xl border border-[#CBD9E6] bg-white p-2.5">
            <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-slate-100">
                {avatar ? (
                    <Image source={{ uri: avatar }} className="h-full w-full" />
                ) : (
                    <Store size={22} color="#587C8D" />
                )}
            </View>
            <Text numberOfLines={1} ellipsizeMode="tail" className="mt-2 w-full text-center text-[13px] font-semibold leading-4 text-[#2F416D]">
                {provider.shopName ?? "Nhà cung cấp"}
            </Text>
            <Text numberOfLines={1} className="mt-1 w-full text-center text-[10px] text-slate-500">{providerType}</Text>
            <View className="mt-1 w-full flex-row items-center justify-center gap-1">
                <Text numberOfLines={1} className="text-[10px] font-medium text-[#D97706]">
                    {rating === null ? "★ —" : `★ ${rating.toFixed(1)}`}
                    {ratingCount !== null ? ` (${ratingCount.toLocaleString("vi-VN")})` : ""}
                </Text>
                <Text className="text-[10px] text-slate-300">·</Text>
                <Text numberOfLines={1} adjustsFontSizeToFit className="shrink text-[10px] text-slate-500">
                    {bookingCount === null ? "— lượt đặt" : `${bookingCount.toLocaleString("vi-VN")} lượt đặt`}
                </Text>
            </View>
            <Pressable
                onPress={onPress}
                accessibilityRole="button"
                className="mt-2 w-full items-center rounded-lg bg-[#2F416D] py-2"
            >
                <Text className="text-[11px] font-semibold text-white">Xem cửa hàng</Text>
            </Pressable>
        </View>
    );
}

// =====================================================
// CAM KẾT OCEAN - NỘI DUNG TƯƠNG ỨNG WEB
// =====================================================

function OceanCommitments() {
    const commitments = [
        {
            icon: ShieldCheck,
            title: "DỊCH VỤ UY TÍN",
            description: "Kết nối với các nhà cung cấp dịch vụ đáng tin cậy.",
        },
        {
            icon: Award,
            title: "CHẤT LƯỢNG TỐT",
            description: "Đánh giá dựa trên trải nghiệm thực tế của khách hàng.",
        },
        {
            icon: Handshake,
            title: "TIỆN LỢI, LINH HOẠT",
            description: "Đặt dịch vụ nhanh chóng, phù hợp nhu cầu của bạn.",
        },
    ];

    return (
        <View className="overflow-hidden rounded-xl border border-[#DDE5EC] bg-[#E8F0F5] px-2 py-4">
            <Text className="text-center text-[14px] font-bold text-[#2F416D]">
                Cam kết của Ocean
            </Text>
            <View className="mx-auto mt-2 h-[2px] w-9 rounded-full bg-[#91A7BC]" />
            <View className="mt-3 flex-row items-stretch">
                {commitments.map(({ icon: Icon, title, description }, index) => (
                    <View
                        key={title}
                        className={`min-w-0 flex-1 items-center px-1.5 ${index > 0 ? "border-l border-[#CBD9E6]" : ""}`}
                    >
                        <View className="mb-2 h-9 w-9 items-center justify-center rounded-full bg-white">
                            <Icon size={21} color="#2F416D" strokeWidth={1.7} />
                        </View>
                        <Text className="min-h-[30px] text-center text-[10px] font-bold leading-[14px] text-[#2F416D]">
                            {title}
                        </Text>
                        <Text className="mt-1 text-center text-[10px] leading-[14px] text-[#587C8D]">
                            {description}
                        </Text>
                    </View>
                ))}
            </View>
        </View>
    );
}


