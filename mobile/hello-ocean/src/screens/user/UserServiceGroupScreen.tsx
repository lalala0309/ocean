import { useFocusEffect } from "@react-navigation/native";
import apiClient, { API_BASE_URL, authHeaders } from "../../api/apiClient";
import { getHomeFavorites, setHomeFavorite, toHomeArray } from "../../api/ServicesHomeApi";
import { Alert } from "react-native";
import { ArrowLeft } from "lucide-react-native";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";
import { getHomeServicePage, type HomeGroup, type HomePage } from "../../api/ServicesHomeApi";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../hooks/useAuth";
import UserLayout from "../../layouts/UserLayout";
import MobileServiceCard from "../../components/user/ServiceCard";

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

function useSource<T>(initial: T, loader: (signal: AbortSignal) => Promise<T>, label: string) {
    const [data, setData] = useState(initial);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const controller = useRef<AbortController | null>(null);
    const retry = useCallback(() => {
        controller.current?.abort();
        const c = new AbortController();
        controller.current = c;
        setLoading(true);
        setError("");
        void loader(c.signal).then(value => {
            if (!c.signal.aborted)
                setData(value);
        }, (cause: any) => {
            if (!c.signal.aborted) {
                console.warn(`[Ocean Services] ${label}`, {
                    code: cause?.code,
                    status: cause?.response?.status,
                    path: cause?.config?.url,
                    message: cause?.message,
                });
                setError("Không thể tải dữ liệu. Vui lòng thử lại.");
            }
        }).finally(() => {
            if (!c.signal.aborted)
                setLoading(false);
        });
    }, [loader, label]);
    useEffect(() => {
        retry();
        return () => controller.current?.abort();
    }, [retry]);
    return {
        data, loading, error, retry
    };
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
    useFocusEffect(useCallback(() => {
        const c = new AbortController();
        const revision = ++favoriteRevision.current;
        void getHomeFavorites(token, c.signal).then(items => {
            if (!c.signal.aborted && revision === favoriteRevision.current && pending.current.size === 0) {
                setFavorites(new Set(items.map(x => positiveId(x?.serviceId ?? x?.id ?? x?.service?.serviceId)).filter((id): id is number => id !== null)));
            }
        }).catch(() => {
            if (!c.signal.aborted)
                console.warn("HOME FAVORITES: Không thể tải yêu thích.");
        });
        return () => c.abort();
    }, [token]));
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
    return { favorites, toggleFavorite };
}



export type ServiceGroup = HomeGroup | "recommended";

const GROUP_TITLES: Record<ServiceGroup, string> = {
    discovery: "Khám phá dịch vụ",
    promotions: "Ưu đãi đang diễn ra",
    recommended: "Có thể bạn sẽ thích",
    popular: "Dịch vụ được đặt nhiều",
};

// Trang danh sách riêng, sử dụng phân trang đã có trong ServicesHomeApi.
export default function UserServiceGroupScreen({ navigation, route }: any) {
    const { accessToken, user } = useAuth();
    const customerId = positiveId(user?.authId ?? user?.id);
    const group = route.params?.group as ServiceGroup;

    if (!accessToken || !Object.prototype.hasOwnProperty.call(GROUP_TITLES, group)) {
        return (
            <UserLayout>
                <View className="flex-1 items-center justify-center gap-3">
                    <Text className="text-[13px] text-slate-500">Không thể mở nhóm dịch vụ.</Text>
                    <Pressable onPress={() => navigation.goBack()}>
                        <Text className="font-semibold text-[#2F416D]">Quay lại</Text>
                    </Pressable>
                </View>
            </UserLayout>
        );
    }

    return (
        <ServiceGroupContent
            key={`${customerId}:${accessToken}:${group}`}
            token={accessToken}
            customerId={customerId}
            group={group}
            navigation={navigation}
        />
    );
}

function ServiceGroupContent({ token, customerId, group, navigation }: {
    token: string;
    customerId: number | null;
    group: ServiceGroup;
    navigation: any;
}) {
    const [cursors, setCursors] = useState<(string | null)[]>([null]);
    const [page, setPage] = useState(0);
    const recommended = group === "recommended";
    const { favorites, toggleFavorite } = useHomeFavoriteState(token);

    // Mỗi trang được tải độc lập, không tải lại các nhóm khác trên trang chủ.
    return (
        <UserLayout backgroundColor="#F8FAFC" keyboardAvoiding={false}>
            <ServiceGroupPage
                key={`${page}:${cursors[page] ?? "first"}`}
                token={token}
                customerId={customerId}
                group={group}
                page={page}
                cursor={cursors[page] ?? null}
                navigation={navigation}
                favorites={favorites}
                toggleFavorite={toggleFavorite}
                onPrevious={() => setPage(old => Math.max(0, old - 1))}
                onNext={(nextCursor: string | null) => {
                    if (!recommended && !nextCursor) return;
                    setCursors(old => [...old.slice(0, page + 1), nextCursor]);
                    setPage(page + 1);
                }}
            />
        </UserLayout>
    );
}

function ServiceGroupPage({ token, customerId, group, page, cursor, navigation, favorites, toggleFavorite, onPrevious, onNext }: {
    token: string;
    customerId: number | null;
    group: ServiceGroup;
    page: number;
    cursor: string | null;
    navigation: any;
    favorites: Set<number>;
    toggleFavorite: (id: number, liked: boolean) => Promise<void>;
    onPrevious: () => void;
    onNext: (cursor: string | null) => void;
}) {
    const source = useSource<HomePage>(
        { content: [], hasNext: false, nextCursor: null },
        useCallback(async signal => {
            if (group === "recommended") {
                if (!customerId) return { content: [], hasNext: false, nextCursor: null };
                const { data } = await apiClient.get(
                    `/api/recommendations/users/${customerId}`,
                    {
                        headers: authHeaders(token),
                        params: { page, size: 20 },
                        signal,
                        timeout: 15000,
                    },
                );
                const content = toHomeArray(data);
                return {
                    content,
                    hasNext: typeof data?.hasNext === "boolean"
                        ? data.hasNext
                        : content.length === 20,
                    nextCursor: null,
                };
            }
            return getHomeServicePage(token, group, cursor, signal);
        }, [token, customerId, group, page, cursor]),
        GROUP_TITLES[group],
    );
    const items = normalizeAll(source.data.content);

    // Xác định tiêu đề gợi ý theo dữ liệu của trang hiện tại, giống Web.
    const isGeneralRecommendation =
        group === "recommended" &&
        items.length > 0 &&
        items.every(item =>
            item.reasonType === "COLD_START" ||
            item.reasonType === "POPULAR_FALLBACK"
        );

    const title = isGeneralRecommendation
        ? "Dịch vụ gợi ý"
        : GROUP_TITLES[group];

    return (
        <>
            <View className="flex-row items-center gap-3 bg-[#2F416D] px-3 py-3">
                <Pressable
                    accessibilityLabel="Quay lại"
                    accessibilityRole="button"
                    onPress={() => navigation.goBack()}
                    className="h-9 w-9 items-center justify-center rounded-lg bg-white/10"
                >
                    <ArrowLeft size={20} color="#FFFFFF" />
                </Pressable>
                <Text numberOfLines={2} className="flex-1 text-[16px] font-bold text-white">
                    {title}
                </Text>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
                {source.loading ? (
                    <View className="items-center gap-2 py-12">
                        <ActivityIndicator color="#587C8D" />
                        <Text className="text-[12px] text-slate-500">Đang tải dịch vụ...</Text>
                    </View>
                ) : source.error ? (
                    <View className="items-center gap-3 px-4 py-12">
                        <Pressable onPress={source.retry} className="rounded-lg border border-[#CBD9E6] bg-white px-4 py-2">
                            <Text className="font-semibold text-[#2F416D]">Tải lại</Text>
                        </Pressable>
                    </View>
                ) : items.length ? (
                    <View className="flex-row flex-wrap justify-between gap-y-2.5 px-2 py-3">
                        {items.map(item => (
                            <View key={item.serviceId} className="w-[48.7%]">
                                <MobileServiceCard
                                    item={item}
                                    fullWidth
                                    managedFavorite
                                    isFavorite={favorites.has(item.serviceId)}
                                    onToggleFavorite={toggleFavorite}
                                    onPress={() => navigation.navigate("UserServiceDetail", { serviceId: item.serviceId })}
                                    onBookNow={() => navigation.navigate("UserServiceDetail", { serviceId: item.serviceId })}
                                    onProviderPress={() => {
                                        const profileId = positiveId(item.provider?.profileId);
                                        if (profileId) navigation.navigate("UserProviderStore", { profileId });
                                    }}
                                />
                            </View>
                        ))}
                    </View>
                ) : (
                    <Text className="px-4 py-12 text-center text-[13px] text-slate-500">Chưa có dịch vụ trong nhóm này.</Text>
                )}
                {!source.loading && (page > 0 || (!source.error && source.data.hasNext)) && (
                    <View className="flex-row items-center justify-center gap-3 px-3 py-3">
                        <Pressable
                            disabled={page === 0}
                            onPress={onPrevious}
                            className={`rounded-lg border border-[#CBD9E6] bg-white px-3 py-2 ${page === 0 ? "opacity-40" : ""}`}
                        >
                            <Text className="text-[12px] font-semibold text-[#2F416D]">Trang trước</Text>
                        </Pressable>
                        <Text className="text-[12px] font-semibold text-[#2F416D]">Trang {page + 1}</Text>
                        <Pressable
                            disabled={!!source.error || !source.data.hasNext}
                            onPress={() => onNext(source.data.nextCursor)}
                            className={`rounded-lg bg-[#2F416D] px-3 py-2 ${source.error || !source.data.hasNext ? "opacity-40" : ""}`}
                        >
                            <Text className="text-[12px] font-semibold text-white">Trang sau</Text>
                        </Pressable>
                    </View>
                )}
            </ScrollView>
        </>
    );
}

