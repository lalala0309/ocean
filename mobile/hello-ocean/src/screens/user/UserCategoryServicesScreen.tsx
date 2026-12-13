import { useFocusEffect } from "@react-navigation/native";
import { API_BASE_URL } from "../../api/apiClient";
import { getHomeFavorites, setHomeFavorite } from "../../api/ServicesHomeApi";
import { Alert } from "react-native";
import { ArrowLeft, ChevronDown, ChevronRight, Check } from "lucide-react-native";
import { ActivityIndicator, FlatList, Modal, Pressable, Text, View } from "react-native";
import { getAdminCategories, searchServicesFull } from "../../api/SearchApi";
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



// Danh sách dịch vụ theo danh mục, đồng bộ CategoryPage của Web.
const CATEGORY_PAGE_SIZE = 20;
const CATEGORY_SORT_OPTIONS = [
    { value: "POPULAR", label: "Phổ biến nhất" },
    { value: "RELEVANCE", label: "Liên quan nhất" },
    { value: "PRICE_ASC", label: "Giá thấp đến cao" },
    { value: "PRICE_DESC", label: "Giá cao đến thấp" },
] as const;
type CategorySort = typeof CATEGORY_SORT_OPTIONS[number]["value"];

export default function UserCategoryServicesScreen({ navigation, route }: any) {
    const { accessToken, user } = useAuth();
    const categoryId = positiveId(route.params?.categoryId);
    const customerId = positiveId(user?.authId ?? user?.id);

    if (!categoryId || !accessToken) {
        return (
            <UserLayout backgroundColor="#F8FAFC">
                <View className="flex-1 items-center justify-center gap-3 px-4">
                    <Text className="text-[13px] text-slate-500">
                        {!accessToken ? "Vui lòng đăng nhập" : "Danh mục không hợp lệ"}
                    </Text>
                    <Pressable onPress={() => navigation.goBack()}>
                        <Text className="font-semibold text-[#2F416D]">Quay lại</Text>
                    </Pressable>
                </View>
            </UserLayout>
        );
    }

    return (
        <CategoryServicesContent
            key={`${customerId}:${accessToken}:${categoryId}`}
            token={accessToken}
            categoryId={categoryId}
            initialName={route.params?.categoryName}
            navigation={navigation}
        />
    );
}

function CategoryServicesContent({ token, categoryId, initialName, navigation }: {
    token: string;
    categoryId: number;
    initialName?: string;
    navigation: any;
}) {
    const [sort, setSort] = useState<CategorySort>("POPULAR");
    const [sortOpen, setSortOpen] = useState(false);
    const { favorites, toggleFavorite } = useHomeFavoriteState(token);
    const categories = useSource<any[]>([], useCallback(async () => {
        const result = await getAdminCategories();
        if (!Array.isArray(result)) throw new Error("Dữ liệu danh mục không hợp lệ");
        return result;
    }, []), "Danh mục dịch vụ");
    const category = categories.data.find(item =>
        positiveId(item?.categoryId ?? item?.adminCategoryId ?? item?.id) === categoryId
    );
    const title = category?.name ?? category?.categoryName ?? initialName ?? "Danh mục dịch vụ";

    return (
        <UserLayout backgroundColor="#F8FAFC" keyboardAvoiding={false}>
            <View className="flex-row items-center gap-3 bg-[#2F416D] px-3 py-3">
                <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Quay lại"
                    onPress={() => navigation.goBack()}
                    className="h-9 w-9 items-center justify-center rounded-lg bg-white/10"
                >
                    <ArrowLeft size={20} color="#FFFFFF" />
                </Pressable>
                <Text numberOfLines={2} className="flex-1 text-[16px] font-bold text-white">
                    {title}
                </Text>
            </View>
            {categories.loading ? (
                <View className="items-center py-12">
                    <ActivityIndicator color="#587C8D" />
                </View>
            ) : categories.error ? (
                <View className="items-center gap-3 py-12">
                    <Text className="text-[12px] text-slate-500">Không thể tải danh mục.</Text>
                    <Pressable onPress={categories.retry}>
                        <Text className="text-[13px] font-semibold text-[#2F416D]">Thử lại</Text>
                    </Pressable>
                </View>
            ) : !category ? (
                <Text className="px-4 py-12 text-center text-[13px] text-slate-500">
                    Không tìm thấy danh mục này.
                </Text>
            ) : (
                <>
                    <View className="flex-row items-center justify-between gap-2 border-b border-[#DDE5EC] bg-white px-3 py-2.5">
                        <Text className="flex-1 text-[13px] font-semibold text-[#2F416D]">Danh sách dịch vụ</Text>
                        <Pressable
                            onPress={() => setSortOpen(true)}
                            accessibilityRole="button"
                            accessibilityLabel="Sắp xếp dịch vụ"
                            className="flex-row items-center gap-2 rounded-lg border border-[#CBD9E6] px-3 py-2"
                        >
                            <Text className="text-[12px] font-medium text-[#2F416D]">
                                {CATEGORY_SORT_OPTIONS.find(item => item.value === sort)?.label}
                            </Text>
                            <ChevronDown size={15} color="#587C8D" />
                        </Pressable>
                    </View>
                    <CategoryServiceList
                        key={sort}
                        token={token}
                        categoryId={categoryId}
                        sort={sort}
                        navigation={navigation}
                        favorites={favorites}
                        toggleFavorite={toggleFavorite}
                    />
                </>
            )}
            <Modal visible={sortOpen} transparent animationType="fade" onRequestClose={() => setSortOpen(false)}>
                <View className="flex-1 justify-center px-8">
                    <Pressable className="absolute inset-0 bg-black/40" onPress={() => setSortOpen(false)} />
                    <View className="overflow-hidden rounded-xl bg-white p-3">
                        <Text className="px-2 pb-3 pt-1 text-[15px] font-bold text-[#2F416D]">Sắp xếp dịch vụ</Text>
                        {CATEGORY_SORT_OPTIONS.map(option => (
                            <Pressable
                                key={option.value}
                                accessibilityRole="radio"
                                accessibilityState={{ checked: option.value === sort }}
                                onPress={() => {
                                    setSort(option.value);
                                    setSortOpen(false);
                                }}
                                className={`flex-row items-center justify-between rounded-lg px-3 py-3 ${sort === option.value ? "bg-[#E8F0F5]" : ""}`}
                            >
                                <Text className="text-[13px] text-[#2F416D]">{option.label}</Text>
                                {sort === option.value && <Check size={16} color="#587C8D" />}
                            </Pressable>
                        ))}
                    </View>
                </View>
            </Modal>
        </UserLayout>
    );
}

// Tải thêm theo metadata phân trang thật, không suy đoán khi API không có metadata.
function CategoryServiceList({ token, categoryId, sort, navigation, favorites, toggleFavorite }: {
    token: string;
    categoryId: number;
    sort: CategorySort;
    navigation: any;
    favorites: Set<number>;
    toggleFavorite: (id: number, liked: boolean) => Promise<void>;
}) {
    const [items, setItems] = useState<any[]>([]);
    const [page, setPage] = useState(-1);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const versionRef = useRef(0);
    const pendingRef = useRef(false);
    const itemsRef = useRef<any[]>([]);

    const load = useCallback(async (nextPage: number) => {
        if (pendingRef.current) return;
        pendingRef.current = true;
        const version = ++versionRef.current;
        setLoading(true);
        setError("");
        try {
            const response = await searchServicesFull({
                keyword: "",
                adminCategoryId: categoryId,
                providerIds: [],
                provinceCode: null,
                communeCode: null,
                minPrice: null,
                maxPrice: null,
                hasDiscount: false,
                sortBy: sort,
                page: nextPage,
                size: CATEGORY_PAGE_SIZE,
                token,
            });
            if (version !== versionRef.current) return;
            const result = Array.isArray(response) || Array.isArray(response?.content)
                ? response
                : Array.isArray(response?.data)
                    ? { ...response, content: response.data }
                    : response?.data ?? response;
            const raw = Array.isArray(result) ? result : result?.content;
            if (!Array.isArray(raw)) throw new Error("Dữ liệu dịch vụ không hợp lệ");
            const merged = unique([
                ...(nextPage === 0 ? [] : itemsRef.current),
                ...normalizeAll(raw),
            ]);
            itemsRef.current = merged;
            setItems(merged);
            setPage(nextPage);
            const more = typeof result?.last === "boolean"
                ? !result.last
                : result?.totalPages != null
                    ? nextPage + 1 < Number(result.totalPages)
                    : result?.totalElements != null
                        ? merged.length < Number(result.totalElements)
                        : false;
            setHasMore(raw.length > 0 && more);
        } catch (cause) {
            if (version !== versionRef.current) return;
            console.warn("[Ocean Category]", cause);
            setError("Không thể tải dịch vụ. Vui lòng thử lại.");
        } finally {
            if (version === versionRef.current) {
                pendingRef.current = false;
                setLoading(false);
            }
        }
    }, [token, categoryId, sort]);

    useEffect(() => {
        void load(0);
        return () => {
            ++versionRef.current;
            pendingRef.current = false;
        };
    }, [load]);

    return (
        <FlatList
            key="category-services"
            data={items}
            numColumns={2}
            keyExtractor={item => String(item.serviceId)}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 8, paddingTop: 10, paddingBottom: 24 }}
            columnWrapperStyle={{ justifyContent: "space-between" }}
            ListHeaderComponent={items.length > 0 ? (
                <Text className="mb-2 px-1 text-[11px] text-slate-500">Hiển thị {items.length} dịch vụ</Text>
            ) : null}
            renderItem={({ item }) => (
                <View className="mb-2.5 w-[48.7%]">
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
            )}
            ListEmptyComponent={!loading && !error ? (
                <Text className="py-12 text-center text-[13px] text-slate-500">Chưa có dịch vụ trong danh mục này.</Text>
            ) : null}
            ListFooterComponent={loading ? (
                <View className="items-center py-5"><ActivityIndicator color="#587C8D" /></View>
            ) : error || hasMore ? (
                <View className="items-center gap-2 py-4">
                    {!!error && <Text className="text-center text-[12px] text-slate-500">{error}</Text>}
                    <Pressable
                        onPress={() => void load(page + 1)}
                        className="flex-row items-center gap-2 rounded-lg border border-[#CBD9E6] bg-white px-5 py-2.5"
                    >
                        <Text className="text-[12px] font-semibold text-[#2F416D]">{error ? "Thử lại" : "Xem thêm dịch vụ"}</Text>
                        <ChevronRight size={15} color="#587C8D" />
                    </Pressable>
                </View>
            ) : null}
        />
    );
}
