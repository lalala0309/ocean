import {
    businessTimestamp,
} from "../../utils/dateTime";

import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Modal, Pressable, Text, View, } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, ChevronDown, ChevronRight } from "lucide-react-native";
import { API_BASE_URL } from "../../api/apiClient";
import { getSimilarServices } from "../../api/RecommendationApi";
import { useAuth } from "../../hooks/useAuth";
import MobileServiceCard from "./ServiceCard";

// Các giới hạn lấy từ SimilarServices.jsx và SimilarServicesPage.jsx bên Web.
const PREVIEW_SIZE = 6;

const PREVIEW_MAX_PAGES = 2;

const FULL_SIZE = 20;

const MAX_CANDIDATES = 200;

const FULL_MAX_PAGES = Math.ceil(MAX_CANDIDATES / FULL_SIZE);

const PRIMARY = "#2F416D";

const MUTED = "#587C8D";

type Props = {
    serviceId?: number;
    serviceName?: string;
    onOpenService?: (serviceId: number) => void;
    onOpenProvider?: (profileId: number) => void;
};

type PageResult = {
    items: any[];
    hasMore: boolean;
};

function validId(value: unknown): boolean {
    return Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

function numberOrNull(value: unknown): number | null {
    if (value == null || value === "" || typeof value === "boolean")
        return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
}

function resolveUrl(value: unknown): string | undefined {
    if (typeof value !== "string" || !value.trim())
        return undefined;
    const path = value.trim();
    if (/^(https?:\/\/|file:)/i.test(path))
        return path;
    return `${API_BASE_URL}/${path.replace(/^\/+/, "")}`;
}

function merge(old: any[], next: any[]): any[] {
    const map = new Map<string, any>();
    for (const item of [...old, ...next]) {
        const key = String(item.serviceId);
        if (!map.has(key))
            map.set(key, item);
    }
    return Array.from(map.values());
}

function mapPage(data: any, sourceId: number, page: number, size: number): PageResult {
    const raw = Array.isArray(data) ? data
        : Array.isArray(data?.content) ? data.content
            : Array.isArray(data?.data) ? data.data
                : null;
    if (!raw)
        throw new Error("Dữ liệu đề xuất không đúng định dạng.");
    const items = merge([], raw.filter((item: any) => validId(item?.serviceId) && Number(item.serviceId) !== sourceId));
    const total = numberOrNull(data?.totalElements);
    const pages = numberOrNull(data?.totalPages);
    let hasMore = raw.length >= size;
    if (!Array.isArray(data)) {
        if (typeof data?.hasNext === "boolean")
            hasMore = data.hasNext;
        else if (typeof data?.last === "boolean")
            hasMore = !data.last;
        else if (pages != null)
            hasMore = page + 1 < pages;
        else if (total != null)
            hasMore = (page + 1) * size < total;
    }
    return {
        items, hasMore: raw.length > 0 && hasMore
    };
}

function mapService(service: any) {
    const original = numberOrNull(service.originalMinPrice);
    const reduced = numberOrNull(service.discountedMinPrice);
    const rawEnd = service.discountEndAt ?? service.discountEndTime ?? service.promotionEndAt;
    const end = rawEnd ? businessTimestamp(rawEnd) : null;
    // lowestPrice là giá Web ưu tiên. Chỉ hiển thị ưu đãi nếu các giá
    // do API cung cấp nhất quán, không tự suy diễn giá của gói khác.
    const lowest = numberOrNull(service.lowestPrice ?? service.minPrice);
    const hasDiscount = service.hasDiscount === true && original != null && reduced != null && original > reduced &&
        (lowest == null || lowest === reduced) && (end == null || !Number.isFinite(end) || end > Date.now());
    const price = lowest ?? (hasDiscount ? reduced : original);
    const formatMoney = (value: number) => `${value.toLocaleString("vi-VN")}đ`;
    const status = service.providerAccountStatus ?? service.providerStatus;
    const open = service.currentOpen ?? service.providerOpen;
    return {
        ...service,
        id: service.serviceId,
        serviceId: service.serviceId,
        title: service.serviceName ?? service.name ?? "Dịch vụ",
        image: resolveUrl(service.imageUrl ?? service.thumbnail ?? service.serviceImage),
        price: price == null ? "Liên hệ" : `Từ ${formatMoney(price)}`,
        basePrice: price,
        oldPrice: hasDiscount && original != null ? formatMoney(original) : null,
        isDiscount: hasDiscount,
        discountType: service.discountType,
        discountValue: service.discountValue,
        discountPercent: service.discountType === "PERCENT" ? service.discountValue : null,
        discountEndAt: rawEnd,
        categoryName: service.adminCategoryName ?? service.categoryName,
        providerStatus: status,
        providerAccountStatus: status,
        isOpen: open,
        provider: {
            profileId: service.providerId,
            name: service.providerName || "Nhà cung cấp",
            avatar: resolveUrl(service.providerAvatarUrl ?? service.providerAvatar),
            status,
            isOpen: open,
            providerType: service.providerType,
        },
        rating: numberOrNull(service.averageRating ?? service.ratingAvg),
        reviewCount: numberOrNull(service.reviewCount ?? service.ratingCount),
        bookingCount: numberOrNull(service.bookingCount),
    };
}

function Message({ text, retry }: {
    text: string;
    retry?: () => void;
}) {
    return (<View className="items-center gap-2 py-5">
        <Text className="text-center text-[12px] text-[#587C8D]">
            {text}
        </Text>
        {!!retry && (<Pressable
            onPress={retry}
            className="rounded-md border border-slate-200 px-3 py-2"
        >
            <Text className="text-[12px] font-medium text-[#2F416D]">Thử lại</Text>
        </Pressable>)}
    </View>);
}

function Card({ service, onOpenService, onOpenProvider }: {
    service: any;
    onOpenService?: (id: number) => void;
    onOpenProvider?: (id: number) => void;
}) {
    const openService = onOpenService ? () => onOpenService(Number(service.serviceId)) : undefined;
    const openProvider = onOpenProvider && validId(service.providerId)
        ? () => onOpenProvider(Number(service.providerId)) : undefined;
    return (<View className="mb-2 w-[48.5%]">
        <MobileServiceCard
            item={mapService(service)}
            fullWidth
            onPress={openService}
            onBookNow={openService}
            onProviderPress={openProvider}
        />
    </View>);
}

// Mỗi dịch vụ và tài khoản có một phiên tải riêng, tránh trộn kết quả cũ.
export default function SimilarServices(props: Props) {
    const { user } = useAuth();
    return <SimilarServicesContent
        key={`${props.serviceId ?? 0}:${user?.authId ?? "guest"}`}
        {...props}
    />;
}

function SimilarServicesContent({ serviceId, serviceName, onOpenService, onOpenProvider }: Props) {
    const { accessToken } = useAuth();
    const [services, setServices] = useState<any[]>([]);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");
    const [moreError, setMoreError] = useState("");
    const [revision, setRevision] = useState(0);
    const [showAll, setShowAll] = useState(false);
    const version = useRef(0);
    const lock = useRef(false);
    const id = Number(serviceId);
    useEffect(() => {
        const generation = ++version.current;
        setServices([]);
        setPage(0);
        setHasMore(false);
        setError("");
        setMoreError("");
        setLoadingMore(false);
        setShowAll(false);
        lock.current = false;
        if (!validId(id)) {
            setLoading(false);
            return;
        }
        setLoading(true);
        lock.current = true;
        void getSimilarServices(id, 0, PREVIEW_SIZE).then(data => {
            if (generation !== version.current)
                return;
            const result = mapPage(data, id, 0, PREVIEW_SIZE);
            setServices(result.items.slice(0, PREVIEW_SIZE));
            setHasMore(result.hasMore);
        }).catch(() => {
            if (generation === version.current)
                setError("Không thể tải dịch vụ đề xuất.");
        }).finally(() => {
            if (generation === version.current) {
                lock.current = false;
                setLoading(false);
            }
        });
        return () => {
            ++version.current;
            lock.current = false;
        };
    }, [id, revision, accessToken]);
    const canLoadMore = hasMore && page + 1 < PREVIEW_MAX_PAGES;
    async function loadMore() {
        if (!validId(id) || !canLoadMore || lock.current || loading)
            return;
        const generation = version.current;
        const target = page + 1;
        lock.current = true;
        setLoadingMore(true);
        setMoreError("");
        try {
            const data = await getSimilarServices(id, target, PREVIEW_SIZE);
            if (generation !== version.current)
                return;
            const result = mapPage(data, id, target, PREVIEW_SIZE);
            setServices(old => merge(old, result.items).slice(0, PREVIEW_SIZE * PREVIEW_MAX_PAGES));
            setPage(target);
            setHasMore(result.hasMore);
        }
        catch {
            if (generation === version.current)
                setMoreError("Không thể tải thêm đề xuất.");
        }
        finally {
            if (generation === version.current) {
                lock.current = false;
                setLoadingMore(false);
            }
        }
    }
    return (<View className="border-b border-[#E6EDF3] bg-white px-3 py-3">
        <View className="mb-2 flex-row items-center gap-2">
            <Text className="flex-1 text-[14px] font-semibold text-[#2F416D]">Có thể bạn sẽ thích</Text>
            {services.length > 0 && (hasMore || services.length >= PREVIEW_SIZE * PREVIEW_MAX_PAGES) && (<Pressable
                onPress={() => setShowAll(true)}
                className="flex-row items-center gap-1 py-1"
            >
                <Text className="text-[12px] text-[#587C8D]">Xem tất cả</Text>
                <ChevronRight
                    size={14}
                    color={MUTED}
                />
            </Pressable>)}
        </View>
        {loading ? <ActivityIndicator
            color={MUTED}
            style={{
            margin: 24
        }}
        />
            : error ? <Message
            text={error}
            retry={() => setRevision(v => v + 1)}
        />
                : services.length === 0 ? <Message text="Chưa có dịch vụ đề xuất."/> : (<View className="mt-2 flex-row flex-wrap justify-between">
            {services.map(service => (<Card
                key={String(service.serviceId)}
                service={service}
                onOpenService={onOpenService}
                onOpenProvider={onOpenProvider}
            />))}
        </View>)}
        {!!moreError && <Message
            text={moreError}
            retry={() => void loadMore()}
        />}
        {canLoadMore && !moreError && (<Pressable
            disabled={loadingMore}
            onPress={() => void loadMore()}
            className="mt-2 h-9 flex-row items-center justify-center gap-1.5 rounded-md border border-[#DCE5F1] bg-white"
        >
            {loadingMore ? <ActivityIndicator
                size="small"
                color={MUTED}
            /> : (<>
                <Text className="text-[12px] text-[#587C8D]">Xem thêm</Text>
                <ChevronDown
                    size={15}
                    color={MUTED}
                />
            </>)}
        </Pressable>)}
        {showAll && (<AllSimilarServices
            serviceId={id}
            serviceName={serviceName}
            onClose={() => setShowAll(false)}
            onOpenService={onOpenService ? nextId => {
            setShowAll(false);
            onOpenService(nextId);
        } : undefined}
            onOpenProvider={onOpenProvider ? nextId => {
            setShowAll(false);
            onOpenProvider(nextId);
        } : undefined}
        />)}
    </View>);
}

function AllSimilarServices({ serviceId, serviceName, onClose, onOpenService, onOpenProvider }: {
    serviceId: number;
    serviceName?: string;
    onClose: () => void;
    onOpenService?: (id: number) => void;
    onOpenProvider?: (id: number) => void;
}) {
    const [page, setPage] = useState(0);
    const [rows, setRows] = useState<any[]>([]);
    const [hasMore, setHasMore] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);
    const list = useRef<FlatList<any>>(null);
    const switching = useRef(false);
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        setRows([]);
        setHasMore(false);
        void getSimilarServices(serviceId, page, FULL_SIZE).then(data => {
            if (!active)
                return;
            const result = mapPage(data, serviceId, page, FULL_SIZE);
            setRows(result.items.slice(0, FULL_SIZE));
            setHasMore(result.hasMore && page + 1 < FULL_MAX_PAGES);
        }).catch(() => {
            if (active)
                setError("Không thể tải danh sách dịch vụ tương tự.");
        }).finally(() => {
            if (active) {
                setLoading(false);
                switching.current = false;
            }
        });
        return () => {
            active = false;
        };
    }, [serviceId, page, retry]);
    function changePage(target: number) {
        if (loading || switching.current || target < 0 || target >= FULL_MAX_PAGES || target === page || (target > page && !hasMore))
            return;
        switching.current = true;
        setLoading(true);
        list.current?.scrollToOffset({
            offset: 0, animated: false
        });
        setPage(target);
    }
    return (<Modal
        visible
        animationType="slide"
        onRequestClose={onClose}
    >
        <SafeAreaView
            edges={["top", "bottom"]}
            className="flex-1 bg-white"
        >
            <View className="h-12 flex-row items-center gap-3 border-b border-slate-200 px-3">
                <Pressable
                    onPress={onClose}
                    hitSlop={10}
                    accessibilityLabel="Quay lại"
                >
                    <ArrowLeft
                        size={21}
                        color={PRIMARY}
                    />
                </Pressable>
                <Text className="flex-1 text-[15px] font-semibold text-[#2F416D]">Dịch vụ tương tự</Text>
            </View>
            <View className="border-b border-slate-200 px-3 py-3">
                {!!serviceName && <Text className="text-[13px] text-[#2F416D]">Khám phá các dịch vụ tương tự với {serviceName}</Text>}
                <View className="mt-1 flex-row items-center justify-between">
                    <Text className="text-[11px] text-slate-500">
                        {loading ? "Đang tải..." : error ? "Không thể tải kết quả" : `Hiển thị ${rows.length} dịch vụ`}
                    </Text>
                    <Text className="text-[11px] text-[#587C8D]">Trang {page + 1}</Text>
                </View>
            </View>
            <FlatList
                ref={list}
                data={loading || error ? [] : rows}
                numColumns={2}
                keyExtractor={item => String(item.serviceId)}
                columnWrapperStyle={{
        justifyContent: "space-between"
    }}
                contentContainerStyle={{
        padding: 12, paddingBottom: 20
    }}
                showsVerticalScrollIndicator={false}
                initialNumToRender={6}
                renderItem={({ item }) => <Card
                    service={item}
                    onOpenService={onOpenService}
                    onOpenProvider={onOpenProvider}
                />}
                ListEmptyComponent={loading ? <ActivityIndicator
                    color={MUTED}
                    style={{
            margin: 24
        }}
                />
            : error ? <Message
                    text={error}
                    retry={() => setRetry(v => v + 1)}
                />
                : <Message text="Chưa có dịch vụ tương tự."/>}
            />
            <View className="flex-row items-center gap-2 border-t border-slate-200 px-3 py-3">
                <Pressable
                    disabled={loading || page === 0}
                    onPress={() => changePage(page - 1)}
                    className="flex-1 items-center rounded-md border border-slate-200 py-2 disabled:opacity-40"
                >
                    <Text className="text-[12px] text-[#587C8D]">Trang trước</Text>
                </Pressable>
                <Text className="text-[11px] text-slate-500">Tối đa 20 / trang</Text>
                <Pressable
                    disabled={loading || !!error || !hasMore}
                    onPress={() => changePage(page + 1)}
                    className="flex-1 items-center rounded-md bg-[#2F416D] py-2 disabled:opacity-40"
                >
                    <Text className="text-[12px] text-white">Trang sau</Text>
                </Pressable>
            </View>
        </SafeAreaView>
    </Modal>);
}
