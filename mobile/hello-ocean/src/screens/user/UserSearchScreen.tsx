import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Keyboard, Modal, Pressable, ScrollView, Text, TextInput, View, Image } from "react-native";
import { ArrowLeft, ChevronDown, History, MapPin, Search, ArrowDownUp, SlidersHorizontal, UserRound, X } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { getAllProvinces, getCommunesByProvince } from "../../api/AreaApi";
import { clearSearchHistory, deleteSearchHistory, getAdminCategories, getMySearchHistory, getProvidersByAdminCategory, getServiceSearchSuggestions, searchServicesFull } from "../../api/SearchApi";
import { API_BASE_URL } from "../../api/apiClient";
import { getPublicProviderProfile } from "../../api/ProviderApi";
import ServiceCard from "../../components/user/ServiceCard";
import UserLayout from "../../layouts/UserLayout";
import { useAuth } from "../../hooks/useAuth";
import type { UserStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<UserStackParamList, "UserSearch">;

type Area = {
    code: string | number;
    name: string;
};

type Filters = {
    keyword: string;
    categoryId: number | string | null;
    provinceCode: string;
    communeCode: string;
    minPrice: string;
    maxPrice: string;
    sortBy: string;
    hasDiscount: boolean;
};

type HistoryItem = {
    historyId: number | string;
    keyword?: string;
    adminCategoryId?: number | string | null;
    provinceCode?: string;
    communeCode?: string;
    resultCount?: number;
};

const SIZE = 20;

const HISTORY_SIZE = 10;

const PROVIDER_PREVIEW_SIZE = 3;

const EMPTY: Filters = {
    keyword: "", categoryId: null, provinceCode: "", communeCode: "", minPrice: "", maxPrice: "", sortBy: "POPULAR", hasDiscount: false
};

const SORTS = [
    {
        value: "POPULAR", label: "Phổ biến nhất"
    },
    {
        value: "RELEVANCE", label: "Liên quan nhất"
    },
    {
        value: "PRICE_ASC", label: "Giá thấp đến cao"
    },
    {
        value: "PRICE_DESC", label: "Giá cao đến thấp"
    },
];

const resolveUrl = (value: unknown) => {
    if (typeof value !== "string" || !value.trim())
        return "";
    const url = value.trim();
    if (/^(https?:\/\/|file:)/i.test(url))
        return url;
    return `${API_BASE_URL}/${url.replace(/^\/+/, "")}`;
};

const numberOrNull = (v: unknown) => v == null || v === "" || typeof v === "boolean" || !Number.isFinite(Number(v)) || Number(v) < 0 ? null : Number(v);

const money = (v: unknown) => {
    const n = numberOrNull(v);
    return n == null ? "Liên hệ" : `${n.toLocaleString("vi-VN")}đ`;
};

const validId = (v: unknown) => Number.isSafeInteger(Number(v)) && Number(v) > 0;

const keyOf = (item: any) => String(item.serviceId ?? item.id ?? "");

const merge = <T,>(old: T[], incoming: T[], key: (item: T) => string) => Array.from(new Map([...old, ...incoming].map(item => [key(item), item])).values());

const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/đ/g, "d");

function toCard(s: any) {
    const discounted = s.hasDiscount === true;
    const price = discounted ? s.discountedMinPrice : s.minPrice;
    return {
        id: s.serviceId, serviceId: s.serviceId, title: s.serviceName,
        image: resolveUrl(s.thumbnail ?? s.serviceImage ?? s.imageUrl),
        badge: s.adminCategoryName ?? s.categoryName, categoryName: s.adminCategoryName ?? s.categoryName,
        price: numberOrNull(price) == null ? "Liên hệ" : `Từ ${money(price)}`,
        basePrice: numberOrNull(price), oldPrice: discounted && numberOrNull(s.originalMinPrice) !== null ? money(s.originalMinPrice) : null,
        isDiscount: discounted, discountType: s.discountType, discountValue: s.discountValue,
        discountPercent: s.discountType === "PERCENT" ? s.discountValue : null,
        discountEndAt: s.discountEndAt ?? s.discountEndTime ?? s.promotionEndAt,
        rating: s.ratingAvg ?? s.serviceRatingAvg, reviewCount: s.ratingCount ?? s.serviceRatingCount,
        bookingCount: s.bookingCount ?? s.serviceBookingCount, providerId: s.providerId,
        providerAccountStatus: s.providerAccountStatus, providerStatus: s.providerStatus,
        isOpen: s.currentOpen ?? s.providerOpen,
        provider: {
            profileId: s.providerId, name: s.providerName, avatar: resolveUrl(s.providerAvatar ?? s.providerAvatarUrl), isOpen: s.currentOpen ?? s.providerOpen, verified: s.providerVerified === true
        },
    };
}

export default function UserSearchScreen({ navigation, route }: Props) {
    const { accessToken } = useAuth();
    const initial: Filters = {
        ...EMPTY, keyword: route.params?.keyword ?? "", categoryId: route.params?.categoryId ?? null,
        provinceCode: String(route.params?.provinceCode ?? ""),
        communeCode: route.params?.provinceCode ? String(route.params?.communeCode ?? "") : "",
    };
    const [input, setInput] = useState(initial.keyword);
    const [filters, setFilters] = useState<Filters>(initial);
    const [editing, setEditing] = useState(true);
    const [searched, setSearched] = useState(false);
    const [services, setServices] = useState<any[]>([]);
    const [categoryProviders, setProviders] = useState<any[]>([]);
    const [providerProfiles, setProviderProfiles] = useState<Record<string, any>>({});
    const [providerErrors, setProviderErrors] = useState<string[]>([]);
    const [profileRetry, setProfileRetry] = useState(0);
    const profileCache = useRef<Record<string, any>>({});
    const [categories, setCategories] = useState<any[]>([]);
    const [total, setTotal] = useState(0);
    const [page, setPage] = useState(0);
    const [loading, setLoading] = useState(false);
    const [loadingMore, setLoadingMore] = useState(false);
    const [moreError, setMoreError] = useState("");
    const [hasMore, setHasMore] = useState(false);
    const resultListRef = useRef<FlatList<any>>(null);
    const [error, setError] = useState("");
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [suggestLoading, setSuggestLoading] = useState(false);
    const [suggestError, setSuggestError] = useState(false);
    const [history, setHistory] = useState<HistoryItem[]>([]);
    const [historyPage, setHistoryPage] = useState(0);
    const [historyMore, setHistoryMore] = useState(false);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState("");
    const [historyBusy, setHistoryBusy] = useState(false);
    const [filterError, setFilterError] = useState("");
    const [filterOpen, setFilterOpen] = useState(false);
    const [sortOpen, setSortOpen] = useState(false);
    const [draft, setDraft] = useState<Filters>(initial);
    const [provinces, setProvinces] = useState<Area[]>([]);
    const [communes, setCommunes] = useState<Area[]>([]);
    const [communeNames, setCommuneNames] = useState<Record<string, string>>({});
    const [provinceLoading, setProvinceLoading] = useState(false);
    const [communeLoading, setCommuneLoading] = useState(false);
    const [provinceError, setProvinceError] = useState("");
    const [communeError, setCommuneError] = useState("");
    const [provinceTerm, setProvinceTerm] = useState("");
    const [communeTerm, setCommuneTerm] = useState("");
    const [areaRevision, setAreaRevision] = useState(0);
    const [showProviders, setShowProviders] = useState(false);
    const searchRevision = useRef(0);
    const historyRevision = useRef(0);
    const historyLock = useRef(false);
    const searchLock = useRef(false);
    const loadedPage = useRef(0);
    const tokenRef = useRef(accessToken);
    tokenRef.current = accessToken;
    const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
    const applied = useRef<Filters>(initial);
    const lastSession = useRef(accessToken);
    const mounted = useRef(true);
    const historyMutationLock = useRef(false);
    // API gợi ý giống Topbar Web: 2 ký tự, 300ms, tối đa 8 mục.
    useEffect(() => {
        let active = true;
        const keyword = input.trim();
        setSuggestions([]);
        setSuggestError(false);
        setSuggestLoading(false);
        if (!editing || keyword.length < 2)
            return;
        setSuggestLoading(true);
        const timer = setTimeout(async () => {
            try {
                const data = await getServiceSearchSuggestions(keyword);
                if (active)
                    setSuggestions(data.filter((v: unknown): v is string => typeof v === "string" && !!v.trim()).slice(0, 8));
            }
            catch {
                if (active)
                    setSuggestError(true);
            }
            finally {
                if (active)
                    setSuggestLoading(false);
            }
        }, 300);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [input, editing]);
    useEffect(() => {
        let active = true;
        void getAdminCategories().then(data => {
            if (active)
                setCategories(data);
        }).catch(() => {
        });
        return () => {
            active = false;
        };
    }, []);
    useEffect(() => {
        let active = true;
        setProvinceLoading(true);
        setProvinceError("");
        void getAllProvinces().then(data => {
            if (active)
                setProvinces(Array.isArray(data) ? data : []);
        })
            .catch(() => {
            if (active)
                setProvinceError("Không thể tải tỉnh/thành phố.");
        })
            .finally(() => {
            if (active)
                setProvinceLoading(false);
        });
        return () => {
            active = false;
        };
    }, [areaRevision]);
    useEffect(() => {
        let active = true;
        setCommunes([]);
        setCommuneError("");
        setCommuneLoading(false);
        if (!filterOpen || !draft.provinceCode)
            return;
        setCommuneLoading(true);
        void getCommunesByProvince(draft.provinceCode).then(data => {
            if (active) {
                setCommunes(data);
                setCommuneNames(old => ({
                    ...old, ...Object.fromEntries(data.map((c: Area) => [`${draft.provinceCode}:${c.code}`, c.name]))
                }));
            }
        })
            .catch(() => {
            if (active)
                setCommuneError("Không thể tải xã/phường.");
        })
            .finally(() => {
            if (active)
                setCommuneLoading(false);
        });
        return () => {
            active = false;
        };
    }, [filterOpen, draft.provinceCode, areaRevision]);
    useEffect(() => {
        if (!filters.provinceCode || !filters.communeCode)
            return;
        const key = `${filters.provinceCode}:${filters.communeCode}`;
        if (communeNames[key])
            return;
        let active = true;
        void getCommunesByProvince(filters.provinceCode).then((data: Area[]) => {
            if (active)
                setCommuneNames(old => ({
                    ...old, ...Object.fromEntries(data.map(c => [`${filters.provinceCode}:${c.code}`, c.name]))
                }));
        }).catch(() => {
        });
        return () => {
            active = false;
        };
    }, [filters.provinceCode, filters.communeCode]);
    async function loadHistory(next = 0, reset = true) {
        const token = tokenRef.current;
        if (!token || historyMutationLock.current || (!reset && historyLock.current))
            return;
        const revision = ++historyRevision.current;
        historyLock.current = true;
        setHistoryLoading(true);
        setHistoryError("");
        try {
            const result = await getMySearchHistory({
                page: next, size: HISTORY_SIZE, token
            });
            if (!mounted.current || tokenRef.current !== token || historyRevision.current !== revision)
                return;
            const items: HistoryItem[] = Array.isArray(result?.content)
                ? result.content.filter(
                    (item: HistoryItem) =>
                        item.historyId != null &&
                        !!item.keyword?.trim()
                )
                : [];

            // Loại bỏ các từ khóa tìm kiếm trùng nhau.
            setHistory(old => {
                const combined = [
                    ...(reset ? [] : old),
                    ...items,
                ];

                const unique = new Map<string, HistoryItem>();

                combined.forEach(item => {
                    const keyword = item.keyword?.trim() || "";
                    const key = fold(keyword).replace(/\s+/g, " ");

                    if (key && !unique.has(key)) {
                        unique.set(key, item);
                    }
                });

                return Array.from(unique.values());
            });
            setHistoryPage(next);
            setHistoryMore(result?.last === false);
        }
        catch {
            if (mounted.current && historyRevision.current === revision && tokenRef.current === token)
                setHistoryError("Không tải được lịch sử tìm kiếm.");
        }
        finally {
            if (mounted.current && historyRevision.current === revision) {
                historyLock.current = false;
                setHistoryLoading(false);
            }
        }
    }
    async function changeHistory(id?: number | string) {
        const token = tokenRef.current;
        if (!token || historyMutationLock.current)
            return;
        historyMutationLock.current = true;
        const revision = ++historyRevision.current;
        historyLock.current = false;
        setHistoryLoading(false);
        setHistoryBusy(true);
        setHistoryError("");
        let deleted = false;
        try {
            if (id == null)
                await clearSearchHistory({
                    token
                });
            else
                await deleteSearchHistory(id, {
                    token
                });
            if (!mounted.current || tokenRef.current !== token || revision !== historyRevision.current)
                return;
            deleted = true;
            setHistory(old => id == null ? [] : old.filter(item => String(item.historyId) !== String(id)));
            if (id == null) {
                setHistoryMore(false);
                setHistoryPage(0);
            }
        }
        catch {
            if (mounted.current && tokenRef.current === token && revision === historyRevision.current)
                setHistoryError("Không thể xóa lịch sử. Vui lòng thử lại.");
        }
        finally {
            if (mounted.current && revision === historyRevision.current) {
                historyMutationLock.current = false;
                setHistoryBusy(false);
                // Sau khi xóa từng mục, nạp lại trang đầu để tránh lệch phân trang.
                if (deleted && id != null && tokenRef.current === token)
                    void loadHistory();
            }
        }
    }
    useEffect(() => {
        if (editing && !input.trim() && accessToken)
            void loadHistory();
    }, [editing, input.trim() === "", accessToken]);
    async function runSearch(next: Filters, nextPage = 0) {
        const append = nextPage > 0;
        if (append && (searchLock.current || !hasMore || nextPage !== loadedPage.current + 1))
            return;
        const token = tokenRef.current;
        if (!token) {
            setEditing(false);
            setSearched(true);
            setError("Vui lòng đăng nhập để tìm kiếm.");
            return;
        }
        const revision = append ? searchRevision.current : ++searchRevision.current;
        const current = () => mounted.current && revision === searchRevision.current && tokenRef.current === token;
        searchLock.current = true;
        const query = {
            ...next, keyword: String(next.keyword ?? "").trim(), communeCode: next.provinceCode ? next.communeCode : ""
        };
        if (!append) {
            resultListRef.current?.scrollToOffset({
                offset: 0, animated: false
            });
            applied.current = query;
            setFilters(query);
            setInput(query.keyword);
            setEditing(false);
            setSearched(true);
            Keyboard.dismiss();
            setServices([]);
            setProviders([]);
            setTotal(0);
            setShowProviders(false);
            profileCache.current = {};
            setProviderProfiles({});
            setProviderErrors([]);
            setLoading(true);
            setError("");
            loadedPage.current = 0;
            setPage(0);
            setHasMore(false);
            setMoreError("");
            setLoadingMore(false);
        }
        else {
            setLoadingMore(true);
            setMoreError("");
        }
        try {
            // Danh sách provider chỉ bổ sung metadata, không giới hạn truy vấn dịch vụ.
            if (!append && query.categoryId) {
                void getProvidersByAdminCategory(query.categoryId).then(list => {
                    if (current())
                        setProviders(list);
                }).catch(() => {
                });
            }
            const data = await searchServicesFull({
                keyword: query.keyword, adminCategoryId: query.categoryId,
                providerIds: [],
                provinceCode: query.provinceCode || null, communeCode: query.communeCode || null,
                minPrice: query.minPrice === "" ? null : Number(query.minPrice),
                maxPrice: query.maxPrice === "" ? null : Number(query.maxPrice), hasDiscount: query.hasDiscount,
                sortBy: query.sortBy, page: nextPage, size: SIZE, token,
            });
            if (!current())
                return;
            const content = Array.isArray(data?.content) ? data.content : Array.isArray(data) ? data : [];
            const list = content.filter((s: any) => validId(s.serviceId));
            setServices(old => merge(append ? old : [], list, keyOf));
            const count = data?.totalElements == null ? null : Number(data.totalElements);
            const knownTotal = count !== null && Number.isFinite(count) && count >= 0;
            setTotal(knownTotal ? count! : nextPage * SIZE + content.length);
            setHasMore(content.length > 0 && !Array.isArray(data) && data?.last !== true &&
                (typeof data?.hasNext === "boolean" ? data.hasNext :
                    knownTotal ? (nextPage + 1) * SIZE < count! :
                        data?.last === false || content.length === SIZE));
            loadedPage.current = nextPage;
            setPage(nextPage);
        }
        catch (err: any) {
            if (!current())
                return;
            const message = typeof err?.response?.data?.message === "string" ? err.response.data.message : "Không thể tải kết quả tìm kiếm. Vui lòng thử lại.";
            if (append)
                setMoreError(message);
            else
                setError(message);
        }
        finally {
            if (current()) {
                searchLock.current = false;
                setLoading(false);
                setLoadingMore(false);
            }
        }
    }
    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            searchRevision.current++;
            historyRevision.current++;
            searchLock.current = false;
            historyLock.current = false;
        };
    }, []);
    useEffect(() => {
        if (lastSession.current !== accessToken) {
            lastSession.current = accessToken;
            searchRevision.current++;
            historyRevision.current++;
            searchLock.current = false;
            historyLock.current = false;
            historyMutationLock.current = false;
            profileCache.current = {};
            setProviderProfiles({});
            setProviderErrors([]);
            setServices([]);
            setProviders([]);
            setHistory([]);
            setHistoryMore(false);
            setHistoryBusy(false);
            setHistoryLoading(false);
            setLoading(false);
            setLoadingMore(false);
            setMoreError("");
            setHasMore(false);
            setPage(0);
            setSearched(false);
            setEditing(true);
            setTotal(0);
            setError("");
            setHistoryError("");
            if (accessToken)
                void loadHistory();
        }
    }, [accessToken]);
    useEffect(() => {
        const start = {
            ...EMPTY, keyword: route.params?.keyword ?? "", categoryId: route.params?.categoryId ?? null, provinceCode: String(route.params?.provinceCode ?? ""), communeCode: route.params?.provinceCode ? String(route.params?.communeCode ?? "") : ""
        };
        if (accessToken && (start.keyword.trim() || start.categoryId || start.provinceCode))
            void runSearch(start);
        else if (accessToken) {
            setInput("");
            setFilters(start);
            setEditing(true);
        }
    }, [route.params?.keyword, route.params?.categoryId, route.params?.provinceCode, route.params?.communeCode, accessToken]);
    const submit = (keyword = input) => void runSearch({
        ...filters, keyword
    });
    const selectHistory = (item: HistoryItem) => {
        const keyword = String(item.keyword ?? "").trim();

        if (!keyword) {
            return;
        }

        void runSearch({
            ...EMPTY,
            keyword,
        });
    };
    const openFilters = () => {
        setSortOpen(false);
        Keyboard.dismiss();
        setDraft({
            ...filters, keyword: input
        });
        setFilterError("");
        setProvinceTerm("");
        setCommuneTerm("");
        setFilterOpen(true);
    };
    const applyFilters = () => {
        const minPrice = draft.minPrice.trim();
        const maxPrice = draft.maxPrice.trim();
        if ([minPrice, maxPrice].some(v => v !== "" && (!/^\d+$/.test(v) || !Number.isSafeInteger(Number(v))))) {
            setFilterError("Vui lòng nhập số tiền hợp lệ.");
            return;
        }
        if (minPrice !== "" && maxPrice !== "" && Number(minPrice) > Number(maxPrice)) {
            setFilterError("Giá từ không được lớn hơn giá đến.");
            return;
        }
        const next = {
            ...draft, minPrice, maxPrice, keyword: input, communeCode: draft.provinceCode ? draft.communeCode : ""
        };
        setFilterOpen(false);
        void runSearch(next);
    };
    const provinceLabel = provinces.find(p => String(p.code) === filters.provinceCode)?.name;
    const areaLabel = filters.provinceCode ? `${provinceLabel ?? filters.provinceCode}${filters.communeCode ? ` · ${communeNames[`${filters.provinceCode}:${filters.communeCode}`] ?? filters.communeCode}` : ""}` : "Toàn quốc";
    const openService = (id: unknown) => {
        if (validId(id))
            navigation.navigate("UserServiceDetail", {
                serviceId: Number(id)
            });
    };
    const openProvider = (id: unknown) => {
        if (validId(id))
            navigation.navigate("UserProviderStore", {
                profileId: Number(id)
            });
    };
    const activePrice = [filters.minPrice !== "" ? `Từ ${money(filters.minPrice)}` : "", filters.maxPrice !== "" ? `Đến ${money(filters.maxPrice)}` : ""].filter(Boolean).join(" · ");
    // Hồ sơ thực tế của các nhà cung cấp thuộc kết quả đã tải.
    const providerIdsKey = JSON.stringify(Array.from(new Set(services.filter(s => validId(s.providerId))
        .map(s => String(s.providerId)))).sort());
    useEffect(() => {
        let active = true;
        const revision = searchRevision.current;
        const token = accessToken;
        const ids: string[] = JSON.parse(providerIdsKey);
        const current = () => active && mounted.current &&
            revision === searchRevision.current && tokenRef.current === token;
        const missing = ids.filter(id => !profileCache.current[id]);
        setProviderErrors([]);
        if (!token || missing.length === 0)
            return;
        // Giới hạn số request đồng thời, không thay đổi phân trang dịch vụ.
        void (async () => {
            const failed: string[] = [];
            for (let i = 0; i < missing.length && current(); i += 5) {
                const batch = missing.slice(i, i + 5);
                const results = await Promise.allSettled(batch.map(async (id) => {
                    const profile = await getPublicProviderProfile(Number(id));
                    if (!profile || typeof profile !== "object" ||
                        Array.isArray(profile) ||
                        (profile.profileId != null && String(profile.profileId) !== id)) {
                        throw new Error("Hồ sơ không hợp lệ");
                    }
                    return [id, profile] as const;
                }));
                if (!current())
                    return;
                results.forEach((result, index) => {
                    if (result.status === "fulfilled") {
                        const [id, profile] = result.value;
                        profileCache.current[id] = profile;
                    }
                    else {
                        failed.push(batch[index]);
                    }
                });
                setProviderProfiles({
                    ...profileCache.current
                });
            }
            if (current())
                setProviderErrors(failed);
        })();
        return () => {
            active = false;
        };
    }, [providerIdsKey, accessToken, profileRetry, searched, filters]);
    const providers = Array.from(new Map(services.filter(s => validId(s.providerId)).map(s => {
        const key = String(s.providerId);
        const existing = categoryProviders.find(p => String(p.profileId ?? p.providerId) === key) ?? {};
        const profile = providerProfiles[key] ?? {};
        return [key, {
                ...existing,
                ...profile,
                profileId: s.providerId,
                shopName: profile.shopName || existing.shopName || existing.name || s.providerName,
                avatarUrl: profile.avatarUrl || existing.avatarUrl || existing.avatar || s.providerAvatar || s.providerAvatarUrl,
                ratingAvg: profile.ratingAvg ?? existing.ratingAvg ?? null,
                ratingCount: profile.ratingCount ?? existing.ratingCount ?? null,
                bookingCount: profile.bookingCount ?? existing.bookingCount ?? null,
                currentOpen: profile.isOpen ?? profile.currentOpen ?? existing.currentOpen ?? existing.isOpen ?? s.currentOpen ?? s.providerOpen ?? null,
                providerAccountStatus: profile.status ?? profile.accountStatus ?? existing.providerAccountStatus ?? existing.accountStatus ?? s.providerAccountStatus ?? null,
            }] as const;
    })).values());
    const loadMore = () => {
        if (!editing && searched && !loading && !loadingMore && !error && hasMore && !searchLock.current) {
            void runSearch(applied.current, page + 1);
        }
    };
    return (<UserLayout backgroundColor="#2F416D">
        <View className="flex-1 bg-[#F8FAFC]">
            <View className="bg-[#2F416D] px-3 pb-3 pt-2">
                <View className="flex-row items-center gap-2">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        hitSlop={8}
                        className="h-10 w-10 items-center justify-center rounded-xl bg-white/10"
                    >
                        <ArrowLeft
                            size={20}
                            color="white"
                        />
                    </Pressable>
                    <View className="h-10 flex-1 flex-row items-center rounded-xl bg-white px-2.5">
                        <Search
                            size={16}
                            color="#587C8D"
                        />
                        <TextInput
                            ref={inputRef}
                            value={input}
                            onFocus={() => setEditing(true)}
                            onChangeText={text => {
        setInput(text);
        setEditing(true);
    }}
                            onSubmitEditing={() => submit()}
                            maxLength={100}
                            autoCorrect={false}
                            returnKeyType="search"
                            placeholder="Tìm dịch vụ, nhà cung cấp..."
                            placeholderTextColor="#94A3B8"
                            className="ml-2 flex-1 p-0 text-[12px] text-[#172033]"
                        />
                        {!!input && <Pressable
                            hitSlop={8}
                            onPress={() => {
        setInput("");
        setEditing(true);
        inputRef.current?.focus();
    }}
                        >
                            <X
                                size={15}
                                color="#64748B"
                            />
                        </Pressable>}
                    </View>
                    <Pressable
                        onPress={() => submit()}
                        className="h-10 w-10 items-center justify-center rounded-xl bg-[#CBD9E6]"
                    >
                        <Search
                            size={19}
                            color="#2F416D"
                        />
                    </Pressable>
                    <Pressable
                        onPress={openFilters}
                        accessibilityLabel="Bộ lọc tìm kiếm"
                        className="relative h-10 w-10 items-center justify-center rounded-xl bg-white/10"
                    >
                        <SlidersHorizontal
                            size={19}
                            color="#FFFFFF"
                        />

                        {(!!filters.provinceCode ||
                            !!activePrice ||
                            filters.hasDiscount) && (
                            <View className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#CBD9E6]" />
                        )}
                    </Pressable>
                </View>
            </View>
            {editing ? (input.trim() ? (<ScrollView
                keyboardShouldPersistTaps="handled"
                className="flex-1 bg-white"
                contentContainerStyle={{
            paddingBottom: 24
        }}
            >
                <Text className="border-b border-slate-100 px-4 py-3 text-[12px] font-bold text-[#2F416D]">Gợi ý tìm kiếm</Text>
                {input.trim().length < 2 ? <Message text="Nhập ít nhất 2 ký tự để xem gợi ý."/> : suggestLoading ? <ActivityIndicator
                    color="#587C8D"
                    style={{
                margin: 16
            }}
                /> : suggestError ? <Message text="Không tải được gợi ý. Bạn vẫn có thể nhấn tìm kiếm."/> : suggestions.length === 0 ? <Message text="Không tìm thấy gợi ý phù hợp."/> : suggestions.map((s, i) => (<Pressable
                    key={`${s}-${i}`}
                    onPress={() => {
                        setInput(s);
                        Keyboard.dismiss();
                    }}
                    className="flex-row items-center border-b border-slate-100 px-4 py-3"
                >
                    <Search
                        size={14}
                        color="#587C8D"
                    />
                    <Text
                        numberOfLines={2}
                        className="ml-3 flex-1 text-[12px] text-[#172033]"
                    >
                        {s}
                    </Text>
                </Pressable>))}
                {searched && <Pressable
                    onPress={() => {
            Keyboard.dismiss();
            setInput(applied.current.keyword);
            setEditing(false);
        }}
                    className="px-4 py-3"
                >
                    <Text className="text-[11px] font-semibold text-[#587C8D]">Quay lại kết quả trước</Text>
                </Pressable>}
            </ScrollView>) : (<FlatList
                key="search-history"
                data={history}
                keyExtractor={item => String(item.historyId)}
                keyboardShouldPersistTaps="handled"
                className="flex-1 bg-white"
                contentContainerStyle={{
            paddingBottom: 24
        }}
                ListHeaderComponent={<View className="flex-row items-center border-b border-slate-100 px-4 py-3">
                    <Text className="flex-1 text-[12px] font-bold text-[#2F416D]">Lịch sử tìm kiếm</Text>
                    {history.length > 0 && <Pressable
                        disabled={historyBusy}
                        onPress={() => void changeHistory()}
                    >
                        <Text className="text-[11px] text-red-500">Xóa tất cả</Text>
                    </Pressable>}
                </View>}
                renderItem={({ item }) => <View className="flex-row items-center border-b border-slate-100 px-4 py-2.5">
                    <Pressable
                        onPress={() => selectHistory(item)}
                        className="flex-1 flex-row items-center"
                    >
                        <History
                            size={15}
                            color="#587C8D"
                        />
                        <View className="ml-3 flex-1">
                            <Text
                                numberOfLines={1}
                                ellipsizeMode="tail"
                                className="text-[12px] text-[#172033]"
                            >
                                {item.keyword?.trim()}
                            </Text>
                        </View>
                    </Pressable>
                    <Pressable
                        disabled={historyBusy}
                        hitSlop={8}
                        onPress={() => void changeHistory(item.historyId)}
                    >
                        <X
                            size={15}
                            color="#94A3B8"
                        />
                    </Pressable>
                </View>}
                ListEmptyComponent={!historyLoading && !historyError ? <Message text="Chưa có lịch sử tìm kiếm."/> : null}
                ListFooterComponent={<View>
                    {!!historyError && <Message
                        text={historyError}
                        action="Thử lại"
                        onPress={() => void loadHistory()}
                    />}
                    {historyLoading && <ActivityIndicator
                        color="#587C8D"
                        style={{
            margin: 12
        }}
                    />}
                    {historyMore && !historyLoading && !historyBusy && <Pressable
                        className="items-center py-3"
                        onPress={() => void loadHistory(historyPage + 1, false)}
                    >
                        <Text className="text-[11px] font-semibold text-[#587C8D]">Xem thêm lịch sử</Text>
                    </Pressable>}
                    {searched && <Pressable
                        onPress={() => {
            Keyboard.dismiss();
            setInput(applied.current.keyword);
            setEditing(false);
        }}
                        className="px-4 py-3"
                    >
                        <Text className="text-[11px] font-semibold text-[#587C8D]">Quay lại kết quả trước</Text>
                    </Pressable>}
                </View>}
                onEndReached={() => {
            if (historyMore && !historyLoading && !historyBusy && !historyError)
                void loadHistory(historyPage + 1, false);
        }}
                onEndReachedThreshold={0.2}
            />)) : (<FlatList
                ref={resultListRef}
                key="search-results"
                onEndReached={() => {
            if (!moreError)
                loadMore();
        }}
                onEndReachedThreshold={0.35}
                data={loading || error ? [] : services}
                numColumns={2}
                keyExtractor={keyOf}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                columnWrapperStyle={{
            justifyContent: "space-between"
        }}
                contentContainerStyle={{
            padding: 12, paddingBottom: 32
        }}
                ListHeaderComponent={<View>
                    <View className="mb-3 border-b border-slate-200 pb-2">
                        {/* TIÊU ĐỀ VÀ SẮP XẾP */}
                        <View className="flex-row items-center justify-between gap-2">
                            <Text className="flex-1 text-[15px] font-bold text-[#2F416D]">
                                        Kết quả tìm kiếm
                                    </Text>
                            <Pressable
                                onPress={() => setSortOpen(true)}
                                className="h-8 shrink-0 flex-row items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 active:opacity-70"
                            >
                                <ArrowDownUp
                                    size={13}
                                    color="#587C8D"
                                />
                                <Text className="text-[11px] font-medium text-[#2F416D]">
                                    {SORTS.find(option => option.value === filters.sortBy)?.label ?? "Phổ biến nhất"}
                                </Text>
                                <ChevronDown
                                    size={12}
                                    color="#587C8D"
                                />
                            </Pressable>
                        </View>
                        {/* ĐIỀU KIỆN VÀ SỐ LƯỢNG KẾT QUẢ */}
                        <View className="mt-2 flex-row items-start gap-2">
                            <View className="flex-1 flex-row flex-wrap items-center gap-x-2 gap-y-1">
                                {(!!filters.keyword ||
                    !!filters.provinceCode ||
                    !!filters.categoryId ||
                    !!activePrice ||
                    filters.hasDiscount) && (<Text className="text-[11px] text-slate-400">
                                                Đang tìm:
                                            </Text>)}
                                {!!filters.keyword && (<SearchCondition
                                    label={filters.keyword}
                                    onRemove={() => void runSearch({
                        ...filters,
                        keyword: "",
                    })}
                                />)}
                                {!!filters.provinceCode && (<SearchCondition
                                    label={areaLabel}
                                    onRemove={() => void runSearch({
                        ...filters,
                        provinceCode: "",
                        communeCode: "",
                    })}
                                />)}
                                {!!filters.categoryId && (<SearchCondition
                                    label={String(categories.find(c => String(c.categoryId) ===
                        String(filters.categoryId))?.name ?? filters.categoryId)}
                                    onRemove={() => void runSearch({
                        ...filters,
                        categoryId: null,
                    })}
                                />)}
                                {!!activePrice && (<SearchCondition
                                    label={activePrice}
                                    onRemove={() => void runSearch({
                        ...filters,
                        minPrice: "",
                        maxPrice: "",
                    })}
                                />)}
                                {filters.hasDiscount && (<SearchCondition
                                    label="Có ưu đãi"
                                    onRemove={() => void runSearch({
                        ...filters,
                        hasDiscount: false,
                    })}
                                />)}
                            </View>
                            {!loading && !error && (<Text className="shrink-0 text-[11px] text-slate-500">
                                            {total} dịch vụ
                                        </Text>)}
                        </View>
                    </View>
                    {!loading && !error && providers.length > 0 && <View className="mb-3">
                        <View className="mb-2 flex-row items-center">
                            <Text className="flex-1 text-[12px] font-bold text-[#2F416D]">Nhà cung cấp trong kết quả đã tải ({providers.length})</Text>
                            {providers.length > PROVIDER_PREVIEW_SIZE && <Pressable onPress={() => setShowProviders(v => !v)}>
                                <Text className="text-[10px] text-[#587C8D]">
                                    {showProviders ? "Thu gọn" : "Xem tất cả"}
                                </Text>
                            </Pressable>}
                        </View>
                        {!!providerErrors.length && <Message
                            text="Một số hồ sơ chưa tải được."
                            action="Thử lại"
                            onPress={() => setProfileRetry(v => v + 1)}
                        />}
                        <View className="flex-row flex-wrap justify-start gap-2">
                            {(showProviders ? providers : providers.slice(0, PROVIDER_PREVIEW_SIZE)).map(p => <ProviderMini
                                key={String(p.profileId)}
                                provider={p}
                                onPress={() => openProvider(p.profileId)}
                            />)}
                        </View>
                    </View>}
                    <View className="mb-2 flex-row items-center">
                        <Text className="text-[13px] font-bold text-[#2F416D]">Dịch vụ</Text>
                    </View>
                </View>}
                renderItem={({ item }) => <View className="mb-2.5 w-[48.5%]">
                    <ServiceCard
                        item={toCard(item)}
                        fullWidth
                        onPress={() => openService(item.serviceId)}
                        onBookNow={() => openService(item.serviceId)}
                        onProviderPress={() => openProvider(item.providerId)}
                    />
                </View>}
                ListEmptyComponent={loading ? <ActivityIndicator
                    color="#587C8D"
                    style={{
            margin: 24
        }}
                /> : error ? <Message
                    text={error}
                    action="Thử lại"
                    onPress={() => void runSearch(applied.current)}
                /> : <Message text="Không tìm thấy dịch vụ phù hợp."/>}
                ListFooterComponent={!loading && !error && services.length > 0 ? (<View className="items-center py-4">
                    {loadingMore ? (<View className="flex-row items-center gap-2">
                        <ActivityIndicator
                            size="small"
                            color="#587C8D"
                        />
                        <Text className="text-[11px] text-[#587C8D]">Đang tải thêm dịch vụ...</Text>
                    </View>) : moreError ? (<Message
                        text={moreError}
                        action="Thử tải lại"
                        onPress={loadMore}
                    />) : hasMore ? (<Pressable
                        onPress={loadMore}
                        className="rounded-lg border border-[#CBD9E6] bg-white px-4 py-2"
                    >
                        <Text className="text-[11px] font-semibold text-[#587C8D]">Xem thêm dịch vụ</Text>
                    </Pressable>) : (<Text className="text-[11px] text-slate-400">Bạn đã xem hết dịch vụ phù hợp.</Text>)}
                </View>) : null}
            />)}
            <Modal
                visible={sortOpen}
                transparent
                animationType="fade"
                onRequestClose={() => setSortOpen(false)}
            >
                <View className="flex-1 justify-end bg-black/35">
                    <Pressable
                        className="flex-1"
                        onPress={() => setSortOpen(false)}
                    />
                    <View className="rounded-t-2xl bg-white px-4 pb-8 pt-3">
                        <View className="mb-2 flex-row items-center">
                            <Text className="flex-1 text-[14px] font-bold text-[#2F416D]">Sắp xếp</Text>
                            <Pressable
                                onPress={() => setSortOpen(false)}
                                hitSlop={8}
                            >
                                <X
                                    size={18}
                                    color="#587C8D"
                                />
                            </Pressable>
                        </View>
                        {SORTS.map(option => (<Pressable
                            key={option.value}
                            onPress={() => {
            setSortOpen(false);
            if (filters.sortBy !== option.value)
                void runSearch({
                    ...filters, sortBy: option.value
                });
        }}
                            className={`mb-1 flex-row items-center rounded-lg px-3 py-3 ${filters.sortBy === option.value ? "bg-[#EDF4F8]" : "bg-white"}`}
                        >
                            <Text className="flex-1 text-[12px] text-[#2F416D]">
                                {option.label}
                            </Text>
                            {filters.sortBy === option.value && <Text className="font-bold text-[#587C8D]">✓</Text>}
                        </Pressable>))}
                    </View>
                </View>
            </Modal>
            <Modal
                visible={filterOpen}
                transparent
                animationType="slide"
                onRequestClose={() => setFilterOpen(false)}
            >
                <View className="flex-1 justify-end bg-black/35">
                    <Pressable
                        className="flex-1"
                        onPress={() => setFilterOpen(false)}
                    />
                    <View className="max-h-[85%] rounded-t-2xl bg-white">
                        <View className="flex-row items-center border-b border-slate-100 px-4 py-3">
                            <Text className="flex-1 text-[15px] font-bold text-[#2F416D]">Bộ lọc tìm kiếm</Text>
                            <Pressable onPress={() => setFilterOpen(false)}>
                                <X
                                    size={20}
                                    color="#587C8D"
                                />
                            </Pressable>
                        </View>
                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            contentContainerStyle={{
        padding: 14
    }}
                        >
                            <AreaPicker
                                title="Tỉnh / Thành phố"
                                items={provinces}
                                value={draft.provinceCode}
                                term={provinceTerm}
                                onTerm={setProvinceTerm}
                                all="Toàn quốc"
                                loading={provinceLoading}
                                error={provinceError}
                                onRetry={() => setAreaRevision(v => v + 1)}
                                onSelect={code => {
        setDraft(v => ({
            ...v, provinceCode: code, communeCode: ""
        }));
        setCommuneTerm("");
    }}
                            />
                            <AreaPicker
                                title="Xã / Phường"
                                items={communes}
                                value={draft.communeCode}
                                term={communeTerm}
                                onTerm={setCommuneTerm}
                                all="Tất cả xã/phường"
                                disabled={!draft.provinceCode}
                                loading={communeLoading}
                                error={communeError}
                                onRetry={() => setAreaRevision(v => v + 1)}
                                onSelect={code => setDraft(v => ({
        ...v, communeCode: code
    }))}
                            />
                            <Text className="mb-2 mt-3 text-[12px] font-bold text-[#2F416D]">Khoảng giá (VNĐ)</Text>
                            <View className="flex-row items-center gap-2">
                                <TextInput
                                    keyboardType="number-pad"
                                    placeholder="Giá từ"
                                    value={draft.minPrice}
                                    onChangeText={minPrice => setDraft(v => ({
        ...v, minPrice
    }))}
                                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-[12px]"
                                />
                                <Text>–</Text>
                                <TextInput
                                    keyboardType="number-pad"
                                    placeholder="Giá đến"
                                    value={draft.maxPrice}
                                    onChangeText={maxPrice => setDraft(v => ({
        ...v, maxPrice
    }))}
                                    className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-[12px]"
                                />
                            </View>
                            {!!filterError && <Text className="mt-2 text-[11px] text-red-500">
                                {filterError}
                            </Text>}
                            <Text className="mb-2 mt-3 text-[12px] font-bold text-[#2F416D]">Ưu đãi</Text>
                            <Chip
                                label="Chỉ dịch vụ đang giảm giá"
                                active={draft.hasDiscount}
                                onPress={() => setDraft(v => ({
        ...v, hasDiscount: !v.hasDiscount
    }))}
                            />
                        </ScrollView>
                        <View className="flex-row gap-2 border-t border-slate-100 px-4 pb-6 pt-3">
                            <Pressable
                                onPress={() => {
        setDraft({
            ...EMPTY, keyword: input, categoryId: filters.categoryId, sortBy: filters.sortBy
        });
        setFilterError("");
        setProvinceTerm("");
        setCommuneTerm("");
    }}
                                className="flex-1 items-center rounded-xl border border-slate-200 py-3"
                            >
                                <Text className="text-[12px] text-[#587C8D]">Đặt lại</Text>
                            </Pressable>
                            <Pressable
                                disabled={!!draft.provinceCode && (provinceLoading || communeLoading || !!provinceError || !!communeError || !provinces.some(p => String(p.code) === draft.provinceCode) || (!!draft.communeCode && !communes.some(c => String(c.code) === draft.communeCode)))}
                                onPress={applyFilters}
                                className="flex-[1.5] items-center rounded-xl bg-[#2F416D] py-3 disabled:opacity-50"
                            >
                                <Text className="text-[12px] font-bold text-white">Áp dụng</Text>
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>
        </View>
    </UserLayout>);
}

function SearchCondition({ label, onRemove }: {
    label: string;
    onRemove: () => void;
}) {
    return (<View className="max-w-full flex-row items-center">
        <Text className="shrink text-[11px] font-medium text-[#587C8D]">
            {label}
        </Text>
        <Pressable
            onPress={onRemove}
            accessibilityRole="button"
            accessibilityLabel={`Xóa điều kiện ${label}`}
            hitSlop={6}
            className="ml-1 items-center justify-center active:opacity-60"
        >
            <X
                size={12}
                color="#94A3B8"
            />
        </Pressable>
    </View>);
}

function Chip({ label, active, onPress }: {
    label: string;
    active: boolean;
    onPress: () => void;
}) {
    return <Pressable
        onPress={onPress}
        className={`mb-1.5 mr-1.5 rounded-lg border px-3 py-2 ${active ? "border-[#2F416D] bg-[#2F416D]" : "border-slate-200 bg-white"}`}
    >
        <Text className={`text-[10px] font-medium ${active ? "text-white" : "text-[#587C8D]"}`}>
            {label}
        </Text>
    </Pressable>;
}

function Message({ text, action, onPress }: {
    text: string;
    action?: string;
    onPress?: () => void;
}) {
    return <View className="items-center px-4 py-5">
        <Text className="text-center text-[11px] text-slate-500">
            {text}
        </Text>
        {action && <Pressable
            onPress={onPress}
            className="mt-2 rounded-lg bg-[#587C8D] px-3 py-2"
        >
            <Text className="text-[11px] text-white">
                {action}
            </Text>
        </Pressable>}
    </View>;
}

function AreaPicker({ title, items, value, term, onTerm, all, disabled = false, loading, error, onRetry, onSelect }: {
    title: string;
    items: Area[];
    value: string;
    term: string;
    onTerm: (v: string) => void;
    all: string;
    disabled?: boolean;
    loading: boolean;
    error: string;
    onRetry: () => void;
    onSelect: (v: string) => void;
}) {
    const [expanded, setExpanded] = useState(false);
    const label = items.find(i => String(i.code) === value)?.name ?? (value || all);
    const matches = items.filter(i => fold(i.name ?? "").includes(fold(term.trim())));
    return <View className="mb-3">
        <Text className="mb-1 text-[12px] font-semibold text-[#2F416D]">
            {title}
        </Text>
        <Pressable
            disabled={disabled}
            onPress={() => setExpanded(v => !v)}
            className="flex-row items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 disabled:opacity-50"
        >
            <Text className="flex-1 text-[11px] text-[#172033]">
                {disabled ? "Chọn tỉnh trước" : label}
            </Text>
            <ChevronDown
                size={13}
                color="#587C8D"
            />
        </Pressable>
        {!disabled && !!error && <Message
            text={error}
            action="Thử lại"
            onPress={onRetry}
        />}
        {!disabled && expanded && <View className="mt-1 rounded-lg border border-slate-200 p-2">
            <TextInput
                value={term}
                onChangeText={onTerm}
                placeholder={`Tìm ${title.toLowerCase()}...`}
                className="mb-1 rounded-lg bg-slate-100 px-2 py-2 text-[11px]"
            />
            {loading ? <ActivityIndicator color="#587C8D"/> : <ScrollView
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
                style={{
        maxHeight: 180
    }}
            >
                <Pressable
                    onPress={() => {
        onSelect("");
        setExpanded(false);
    }}
                    className="px-2 py-2"
                >
                    <Text className="text-[11px] text-[#2F416D]">
                        {all}
                    </Text>
                </Pressable>
                {matches.map(i => <Pressable
                    key={String(i.code)}
                    onPress={() => {
        onSelect(String(i.code));
        setExpanded(false);
    }}
                    className="border-t border-slate-100 px-2 py-2"
                >
                    <Text className={`text-[11px] ${String(i.code) === value ? "font-bold text-[#2F416D]" : "text-slate-600"}`}>
                        {i.name}
                    </Text>
                </Pressable>)}
                {!matches.length && <Message text="Không tìm thấy khu vực."/>}
            </ScrollView>}
        </View>}
    </View>;
}

function ProviderMini({ provider, onPress }: {
    provider: any;
    onPress: () => void;
}) {
    const uri = resolveUrl(provider.avatarUrl);
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [uri]);
    const rating = numberOrNull(provider.ratingAvg);
    const count = numberOrNull(provider.ratingCount);
    const bookings = numberOrNull(provider.bookingCount);
    const open = provider.currentOpen ?? provider.isOpen;
    const suspended = [provider.status, provider.accountStatus, provider.providerAccountStatus].includes("SUSPENDED");
    const status = suspended ? "Tạm ngừng" : open === true ? "Đang mở cửa" : open === false ? "Đã đóng cửa" : "Chưa cập nhật";
    const dot = suspended ? "bg-red-500" : open === true ? "bg-green-500" : "bg-slate-400";
    return (<Pressable
        onPress={onPress}
        className="w-[31%] items-center rounded-lg border border-[#CBD9E6] bg-white p-2"
    >
        <View className="h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-slate-200">
            {uri && !failed ? (<Image
                source={{
            uri
        }}
                onError={() => setFailed(true)}
                className="h-full w-full"
            />) : (<UserRound
                size={18}
                color="#587C8D"
            />)}
        </View>
        <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            className="mt-2 w-full text-center text-[12px] font-semibold leading-[14px] text-[#2F416D]"
        >
            {provider.shopName || "Nhà cung cấp"}
        </Text>
        <View className="mt-1 w-full flex-row items-center justify-center gap-1">
            <Text
                numberOfLines={1}
                className="text-[9px] font-medium text-[#DCA037]"
            >
                {rating !== null && rating <= 5
                    ? `★ ${rating.toFixed(1)}`
                    : "★ —"}
            </Text>

            <Text className="text-[9px] text-slate-300">
                ·
            </Text>

            <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                className="shrink text-[9px] text-[#64748B]"
            >
                {bookings !== null
                    ? `${bookings.toLocaleString("vi-VN")} lượt đặt`
                    : "— lượt đặt"}
            </Text>
        </View>
        <View className="mt-1 flex-row items-center">
            <View className={`mr-1 h-[6px] w-[6px] rounded-full ${dot}`}/>
            <Text className={`flex-shrink text-center text-[9px] ${suspended ? "text-red-600" : "text-slate-500"}`}>
                {status}
            </Text>
        </View>
    </Pressable>);
}
