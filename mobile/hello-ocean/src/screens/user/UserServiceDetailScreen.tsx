import React, { useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Animated,
    AppState,
    FlatList,
    Image,
    Modal,
    Pressable,
    ScrollView,
    Text,
    View,
    useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import {
    ArrowLeft,
    Check,
    ChevronDown,
    ChevronRight,
    Clock,
    Heart,
    ImageOff,
    MapPin,
    MessageCircle,
    Star,
    Store,
    ThumbsUp,
    User,
    X,
    CalendarCheck,
    Layers,
} from "lucide-react-native";

import apiClient from "../../api/apiClient";
import { getPackagesByService, getServiceById } from "../../api/ServiceApi";
import { getPublicProviderProfile } from "../../api/ProviderApi";
import { getInstantAvailability, getProviderServiceAreas } from "../../api/BookingApi";
import {
    addFavoriteService,
    getFavoriteServices,
    removeFavoriteService,
} from "../../api/FavoriteApi";
import { recordServiceView } from "../../api/RecommendationApi";
import {
    getReviewsByServiceId,
    markReviewHelpful,
    unmarkReviewHelpful,
} from "../../api/ReviewApi";
import { createStoreCustomerRoom } from "../../api/ChatApi";
import { useAuth } from "../../hooks/useAuth";
import SimilarServices from "../../components/user/SimilarServices";
import UserLayout from "../../layouts/UserLayout";
import type { UserStackParamList } from "../../navigation/types";

type Props = NativeStackScreenProps<UserStackParamList, "UserServiceDetail">;
type ReviewFilter = "all" | "5star" | "4star" | "3star" | "2star" | "1star" | "hasImage" | "hasContent";
type Availability = { key: string; available: boolean; reason?: string };

const PRIMARY = "#2F416D";
const MUTED = "#587C8D";
const AREA_LIMIT = 6;

// =====================================================
// HELPERS
// =====================================================

function resolveUrl(path?: string | null): string | undefined {
    if (!path) return undefined;
    if (/^(https?:\/\/|file:)/i.test(path)) return path;

    const base = apiClient.defaults.baseURL?.replace(/\/+$/, "");
    return base ? `${base}/${path.replace(/^\/+/, "")}` : undefined;
}

function numeric(value: unknown): number {
    const n = Number(value ?? 0);
    return Number.isFinite(n) ? n : 0;
}

function validId(value: unknown): boolean {
    return Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

function money(value: unknown): string {
    return `${numeric(value).toLocaleString("vi-VN")}đ`;
}

function formatDate(value?: string): string {
    if (!value) return "";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("vi-VN");
}

function timestamp(value?: string): number {
    const date = value ? new Date(value).getTime() : 0;
    return Number.isFinite(date) ? date : 0;
}

function getPrice(pkg: any, now: number) {
    const original = numeric(pkg?.originalPrice ?? pkg?.basePrice);
    const base = numeric(pkg?.basePrice ?? original);
    const discounted = numeric(pkg?.discountedPrice ?? base);
    const raw = pkg?.discountEndAt ?? pkg?.discountEndsAt ?? pkg?.discountEndDate ??
        pkg?.discountEndTime ?? pkg?.promotionEndAt ?? pkg?.endAt;
    const end = timestamp(raw);
    const hasDiscount = Boolean(pkg?.hasDiscount) && original > discounted &&
        discounted >= 0 && (!end || end > now);

    return { original, final: hasDiscount ? discounted : base, hasDiscount, end };
}

function countdown(end: number, now: number): string {
    const seconds = Math.max(0, Math.floor((end - now) / 1000));
    const days = Math.floor(seconds / 86400);
    const clock = [Math.floor(seconds % 86400 / 3600), Math.floor(seconds % 3600 / 60), seconds % 60]
        .map(n => String(n).padStart(2, "0"))
        .join(":");
    return days ? `${days} ngày ${clock}` : clock;
}

function reviewImages(review: any): string[] {
    const raw = Array.isArray(review.imageUrls) && review.imageUrls.length
        ? review.imageUrls : review.images;
    return Array.isArray(raw)
        ? raw.map((item: any) => resolveUrl(typeof item === "string" ? item : item?.imageUrl))
            .filter((url): url is string => Boolean(url))
        : [];
}

function errorText(error: any, fallback: string): string {
    return String(error?.response?.data?.message || error?.message || fallback);
}

// =====================================================
// SHARED UI
// =====================================================

function Skeleton({ rows = 3 }: { rows?: number }) {
    const opacity = useRef(new Animated.Value(0.45)).current;
    useEffect(() => {
        const animation = Animated.loop(Animated.sequence([
            Animated.timing(opacity, { toValue: 1, duration: 700, useNativeDriver: true, isInteraction: false }),
            Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true, isInteraction: false }),
        ]));
        animation.start();
        return () => animation.stop();
    }, [opacity]);

    return (
        <Animated.View style={{ opacity }} className="gap-3 py-3">
            {Array.from({ length: rows }, (_, index) => (
                <View key={index} className={`h-3 rounded bg-slate-200 ${index % 2 ? "w-[65%]" : "w-full"}`} />
            ))}
        </Animated.View>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <View className="border-b border-[#E6EDF3] bg-white px-3 py-3">
            <Text className="mb-3 text-[14px] font-semibold text-[#2F416D]">{title}</Text>
            {children}
        </View>
    );
}

// =====================================================
// COLLAPSIBLE SECTION
// =====================================================

function CollapsibleSection({
    title,
    children,
}: {
    title: string;
    children: React.ReactNode;
}) {
    const [expanded, setExpanded] = useState(false);

    return (
        <View className="border-b border-[#E6EDF3] bg-white">

            {/* Tiêu đề */}

            <Pressable
                onPress={() => setExpanded(value => !value)}
                accessibilityRole="button"
                accessibilityState={{ expanded }}
                className="min-h-[42px] flex-row items-center justify-between px-3 py-2.5"
            >
                <Text className="flex-1 pr-2 text-[13px] font-semibold text-[#2F416D]">
                    {title}
                </Text>

                <View
                    style={{
                        transform: [
                            {
                                rotate: expanded
                                    ? "180deg"
                                    : "0deg",
                            },
                        ],
                    }}
                >
                    <ChevronDown
                        size={16}
                        color={MUTED}
                    />
                </View>
            </Pressable>

            {/* Nội dung xổ xuống */}

            {expanded && (
                <View className="px-3 pb-3">
                    {children}
                </View>
            )}
        </View>
    );
}

function Stars({ rating, size = 12 }: { rating: number; size?: number }) {
    return (
        <View className="flex-row items-center gap-0.5">
            {[1, 2, 3, 4, 5].map(star => (
                <Star key={star} size={size} color={rating >= star ? "#F59E0B" : "#CBD5E1"}
                    fill={rating >= star ? "#F59E0B" : "transparent"} />
            ))}
        </View>
    );
}

function Photo({ uri, avatar = false }: { uri?: string; avatar?: boolean }) {
    const [failed, setFailed] = useState(false);
    useEffect(() => setFailed(false), [uri]);
    return uri && !failed ? (
        <Image source={{ uri }} onError={() => setFailed(true)} resizeMode="cover" className="h-full w-full" />
    ) : (
        <View className="flex-1 items-center justify-center bg-slate-100">
            {avatar ? <Store size={24} color={MUTED} /> : <ImageOff size={25} color="#94A3B8" />}
        </View>
    );
}

function ReviewCard({ review, userId, busy, onHelpful, onImage }: {
    review: any;
    userId?: number | string | null;
    busy: boolean;
    onHelpful: () => void;
    onImage: (uri: string) => void;
}) {
    const images = reviewImages(review);
    const own = userId != null && Number(review.userId) === Number(userId);
    const reply = typeof review.reply === "string" ? review.reply : review.reply?.content ?? review.reply?.comment;

    return (
        <View className="border-b border-[#EDF1F5] py-3">
            <View className="flex-row items-start gap-2.5">
                <View className="h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#EDF3F8]">
                    {review.avatarUrl ? <Photo uri={resolveUrl(review.avatarUrl)} /> : <User size={16} color={MUTED} />}
                </View>
                <View className="flex-1">
                    <View className="flex-row items-center justify-between gap-2">
                        <Text numberOfLines={1} className="flex-1 text-[13px] text-[#2F416D]">
                            {review.displayName || "Khách hàng ẩn danh"}
                        </Text>
                        <Text className="text-[10px] text-slate-400">{formatDate(review.createdAt)}</Text>
                    </View>
                    <View className="mt-1 flex-row items-center gap-2">
                        <Stars rating={numeric(review.rating)} />
                        <Text className="text-[11px] text-[#64748B]">{numeric(review.rating).toFixed(1)}</Text>
                    </View>
                    {!!(review.variant || review.packageName) && (
                        <Text className="mt-1 text-[11px] text-slate-500">Phân loại: {review.variant || review.packageName}</Text>
                    )}
                    {!!review.comment && <Text className="mt-2 text-[12px] leading-5 text-[#42526C]">{review.comment}</Text>}
                    {!!images.length && (
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-2">
                            {images.map((uri, index) => (
                                <Pressable key={`${uri}-${index}`} onPress={() => onImage(uri)}
                                    className="mr-2 h-14 w-14 overflow-hidden rounded-md bg-slate-100">
                                    <Photo uri={uri} />
                                </Pressable>
                            ))}
                        </ScrollView>
                    )}
                    <Pressable disabled={own || busy} onPress={onHelpful} accessibilityRole="button"
                        accessibilityState={{ disabled: own || busy }} className={`mt-2 flex-row items-center gap-1 ${own || busy ? "opacity-40" : ""}`}>
                        <ThumbsUp size={13} color={review.helpfulByCurrentUser ? "#2563EB" : MUTED} />
                        <Text className={`text-[11px] ${review.helpfulByCurrentUser ? "text-blue-600" : "text-[#587C8D]"}`}>
                            Hữu ích ({review.helpfulCount ?? 0})
                        </Text>
                    </Pressable>
                    {!!reply && (
                        <View className="mt-2 rounded-r-md border-l-2 border-[#587C8D] bg-[#F5F8FC] px-3 py-2">

                            <View className="flex-row items-center gap-1.5">
                                <Store
                                    size={12}
                                    color={MUTED}
                                />

                                <Text className="text-[11px] font-medium text-[#2F416D]">
                                    Phản hồi của nhà cung cấp
                                </Text>
                            </View>

                            <Text className="mt-1 text-[12px] leading-5 text-[#64748B]">
                                {reply}
                            </Text>
                        </View>
                    )}
                </View>
            </View>
        </View>
    );
}

// =====================================================
// ALL REVIEWS - FULL SCREEN MODAL, VIRTUALIZED LIST
// =====================================================

function AllReviews({ visible, reviews, rating, count, userId, busyIds, onClose, onHelpful }: {
    visible: boolean;
    reviews: any[];
    rating: number;
    count: number;
    userId?: number | string | null;
    busyIds: string[];
    onClose: () => void;
    onHelpful: (review: any) => void;
}) {
    const [filter, setFilter] = useState<ReviewFilter>("all");
    const [starOpen, setStarOpen] = useState(false);
    const [image, setImage] = useState<string | null>(null);
    const list = useRef<FlatList<any>>(null);

    useEffect(() => {
        if (visible) {
            setFilter("all");
            setStarOpen(false);
            setImage(null);
        }
    }, [visible]);

    const filtered = useMemo(() => reviews.filter(review => {
        if (filter.endsWith("star")) return numeric(review.rating) === Number(filter[0]);
        if (filter === "hasImage") return reviewImages(review).length > 0;
        if (filter === "hasContent") return Boolean(review.comment?.trim());
        return true;
    }), [reviews, filter]);

    function choose(value: ReviewFilter) {
        setFilter(value);
        setStarOpen(false);
        list.current?.scrollToOffset({ offset: 0, animated: false });
    }

    const options = [
        { key: "all", label: "Tất cả" },
        { key: "star", label: filter.endsWith("star") ? `${filter[0]} sao` : "Số sao" },
        { key: "hasImage", label: "Có ảnh" },
        { key: "hasContent", label: "Có bình luận" },
    ] as const;

    return (
        <Modal visible={visible} animationType="slide" onRequestClose={() => image ? setImage(null) : onClose()}>
            <SafeAreaView edges={["top", "bottom"]} className="flex-1 bg-white">
                <View className="h-12 flex-row items-center gap-3 border-b border-slate-200 px-3">
                    <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Quay lại"><ArrowLeft size={21} color={PRIMARY} /></Pressable>
                    <Text className="flex-1 text-[15px] font-semibold text-[#2F416D]">Đánh giá khách hàng</Text>
                    <Text className="text-[12px] text-slate-500">{count} đánh giá</Text>
                </View>
                <View className="border-b border-[#E6EDF3] px-3 py-3">
                    <View className="mb-3 flex-row items-center gap-2">
                        <Text className="text-[18px] text-[#2F416D]">{rating.toFixed(1)}/5</Text>
                        <Stars rating={rating} size={15} />
                    </View>
                    <View className="flex-row gap-1">
                        {options.map(option => {
                            const active = option.key === "star" ? filter.endsWith("star") || starOpen : filter === option.key;
                            return (
                                <Pressable key={option.key} onPress={() => option.key === "star" ? setStarOpen(v => !v) : choose(option.key)}
                                    className={`min-h-[38px] flex-1 flex-row items-center justify-center gap-1 rounded-md px-1 ${active ? "bg-[#2F416D]" : "bg-[#F1F5F9]"}`}>
                                    <Text className={`text-[11px] ${active ? "text-white" : "text-[#587C8D]"}`}>{option.label}</Text>
                                    {option.key === "star" && <ChevronDown size={13} color={active ? "white" : MUTED} />}
                                </Pressable>
                            );
                        })}
                    </View>
                    {starOpen && (
                        <View className="mt-2 rounded-md border border-slate-200 bg-white">
                            {[5, 4, 3, 2, 1].map(star => (
                                <Pressable key={star} onPress={() => choose(`${star}star` as ReviewFilter)}
                                    className="flex-row items-center gap-3 border-b border-slate-100 px-3 py-2.5">
                                    <Text className="w-10 text-[12px] text-[#2F416D]">{star} sao</Text>
                                    <Stars rating={star} />
                                    <Text className="flex-1 text-[11px] text-slate-400">
                                        ({reviews.filter(r => numeric(r.rating) === star).length})
                                    </Text>
                                    {filter === `${star}star` && <Check size={15} color={PRIMARY} />}
                                </Pressable>
                            ))}
                        </View>
                    )}
                </View>
                <FlatList ref={list} data={filtered} keyExtractor={(item, index) => String(item.reviewId ?? index)}
                    initialNumToRender={5} maxToRenderPerBatch={5} windowSize={5}
                    contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 20 }}
                    ListEmptyComponent={<Text className="py-10 text-center text-[12px] text-slate-500">Không có đánh giá phù hợp.</Text>}
                    renderItem={({ item }) => (
                        <ReviewCard review={item} userId={userId} busy={busyIds.includes(String(item.reviewId))}
                            onHelpful={() => onHelpful(item)} onImage={setImage} />
                    )} />
                {image && <ImageOverlay uri={image} onClose={() => setImage(null)} />}
            </SafeAreaView>
        </Modal>
    );
}

function ImageOverlay({ uri, onClose }: { uri: string; onClose: () => void }) {
    return (
        <View className="absolute inset-0 z-50 items-center justify-center bg-black/95 p-3">
            <Image source={{ uri }} resizeMode="contain" style={{ width: "100%", height: "82%" }} />
            <Pressable onPress={onClose} accessibilityLabel="Đóng ảnh" className="absolute right-4 top-4 h-10 w-10 items-center justify-center rounded-full bg-white/20">
                <X size={22} color="white" />
            </Pressable>
        </View>
    );
}

// =====================================================
// SERVICE DETAIL SCREEN
// =====================================================

export default function UserServiceDetailScreen({ navigation, route }: Props) {
    const { serviceId } = route.params;
    const { user } = useAuth();
    const focused = useIsFocused();
    const { width } = useWindowDimensions();
    const [service, setService] = useState<any>(null);
    const [provider, setProvider] = useState<any>(null);
    const [packages, setPackages] = useState<any[]>([]);
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [retry, setRetry] = useState(0);
    const [providerError, setProviderError] = useState("");
    const [packageError, setPackageError] = useState("");
    const [areas, setAreas] = useState<any[]>([]);
    const [areaLoading, setAreaLoading] = useState(false);
    const [areaError, setAreaError] = useState("");
    const [areaRetry, setAreaRetry] = useState(0);
    const [allAreas, setAllAreas] = useState(false);
    const [liked, setLiked] = useState(false);
    const [favoriteBusy, setFavoriteBusy] = useState(false);
    const [chatBusy, setChatBusy] = useState(false);
    const [bookingBusy, setBookingBusy] = useState(false);
    const [availability, setAvailability] = useState<Availability | null>(null);
    const [reviews, setReviews] = useState<any[]>([]);
    const [reviewLoading, setReviewLoading] = useState(true);
    const [reviewError, setReviewError] = useState("");
    const [reviewRetry, setReviewRetry] = useState(0);
    const [reviewOpen, setReviewOpen] = useState(false);
    const [helpfulBusy, setHelpfulBusy] = useState<string[]>([]);
    const helpfulLocks = useRef(new Set<string>());
    const [preview, setPreview] = useState<string | null>(null);
    const [imageIndex, setImageIndex] = useState(0);
    const [now, setNow] = useState(Date.now());
    const bookingLock = useRef(false);
    const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

    // Load service and packages concurrently; provider failure is isolated.
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError("");
        setService(null);
        setProvider(null);
        setPackages([]);
        setSelectedId(null);
        setProviderError("");
        setPackageError("");
        setImageIndex(0);
        setReviewOpen(false);
        setPreview(null);
        scroll.current?.scrollTo({ y: 0, animated: false });

        const load = async () => {
            try {
                const [detail, packageResult] = await Promise.all([
                    getServiceById(serviceId),
                    getPackagesByService(serviceId).then(data => ({ data, error: "" })).catch(() => ({ data: [], error: "Không tải được gói dịch vụ." })),
                ]);
                if (!active) return;
                if (!detail) throw new Error("Không tìm thấy dịch vụ.");
                setService(detail);
                const list = Array.isArray(packageResult.data) ? packageResult.data : [];
                setPackages(list);
                setPackageError(packageResult.error);
                setSelectedId(list.length ? Number(list[0].packageId) : null);
                if (detail.providerId) {
                    try {
                        const profile = await getPublicProviderProfile(detail.providerId);
                        if (active) setProvider(profile);
                    } catch {
                        if (active) setProviderError("Không tải được thông tin nhà cung cấp.");
                    }
                }
            } catch (e) {
                if (active) setError(errorText(e, "Không thể tải thông tin dịch vụ."));
            } finally {
                if (active) setLoading(false);
            }
        };
        void load();
        return () => { active = false; };
    }, [serviceId, retry]);

    useEffect(() => {
        if (user?.authId) {
            void recordServiceView(user.authId, serviceId).catch(e => console.log("VIEW ERROR:", e));
        }
    }, [serviceId, user?.authId]);

    useEffect(() => {
        if (!focused) return;
        setNow(Date.now());
        const timer = setInterval(() => {
            if (AppState.currentState === "active") setNow(Date.now());
        }, 1000);
        return () => clearInterval(timer);
    }, [focused]);

    const providerId = Number(service?.providerId);
    const providerType = String(provider?.providerType || "").toUpperCase();
    const individual = providerType === "INDIVIDUAL";
    const organization = providerType === "ORGANIZATION";
    const providerUserId = Number(provider?.userId);
    const suspended = String(provider?.status || "").toUpperCase() === "SUSPENDED";
    const selected = packages.find(pkg => Number(pkg.packageId) === selectedId);
    const duration = Number(selected?.durationMinutes);
    const price = getPrice(selected, now);
    const availabilityKey = `${providerId}|${duration}`;

    // Real service areas, not the provider's registered address.
    useEffect(() => {
        setAreas([]);
        setAreaError("");
        setAllAreas(false);
        if (!validId(providerId)) return;
        const controller = new AbortController();
        setAreaLoading(true);
        getProviderServiceAreas(providerId, controller.signal)
            .then(data => {
                if (controller.signal.aborted) return;
                const unique = new Map<string, any>();
                for (const area of data) {
                    if (area?.isActive !== true || !area.provinceCode || !area.communeCode) continue;
                    unique.set(`${area.provinceCode}-${area.communeCode}`, area);
                }
                setAreas(Array.from(unique.values()).sort((a, b) =>
                    String(a.provinceName || "").localeCompare(String(b.provinceName || ""), "vi") ||
                    String(a.communeName || "").localeCompare(String(b.communeName || ""), "vi")));
            })
            .catch(() => { if (!controller.signal.aborted) setAreaError("Không tải được khu vực phục vụ."); })
            .finally(() => { if (!controller.signal.aborted) setAreaLoading(false); });
        return () => controller.abort();
    }, [providerId, areaRetry]);

    // Individual provider availability, refreshed while the screen is active.
    useEffect(() => {
        setAvailability(null);
        if (!focused || !individual || !validId(providerId) || !Number.isInteger(duration) || duration <= 0) return;
        let active = true;
        let busy = false;
        const refresh = async () => {
            if (!active || busy || AppState.currentState !== "active") return;
            busy = true;
            try {
                const result = await getInstantAvailability(providerId, duration);
                if (active) setAvailability({ key: availabilityKey, available: result?.available === true, reason: result?.reason });
            } catch {
                if (active) setAvailability({ key: availabilityKey, available: false, reason: "Không thể kiểm tra khả dụng." });
            } finally {
                busy = false;
            }
        };
        void refresh();
        const timer = setInterval(refresh, 15000);
        const subscription = AppState.addEventListener("change", state => { if (state === "active") void refresh(); });
        return () => { active = false; clearInterval(timer); subscription.remove(); };
    }, [focused, individual, availabilityKey]);

    useEffect(() => {
        let active = true;
        setLiked(false);
        if (user?.authId) {
            getFavoriteServices().then(data => {
                if (active) setLiked(Array.isArray(data) && data.some(item => Number(item.serviceId) === Number(serviceId)));
            }).catch(e => console.log("FAVORITE ERROR:", e));
        }
        return () => { active = false; };
    }, [serviceId, user?.authId]);

    // Reviews are shared between preview and full list.
    useEffect(() => {
        let active = true;
        setReviewLoading(true);
        setReviews([]);
        setReviewError("");
        getReviewsByServiceId(serviceId, user?.authId)
            .then(data => { if (active) setReviews(Array.isArray(data) ? data : []); })
            .catch(() => { if (active) setReviewError("Không tải được đánh giá."); })
            .finally(() => { if (active) setReviewLoading(false); });
        return () => { active = false; };
    }, [serviceId, user?.authId, reviewRetry]);

    const sortedReviews = useMemo(() => [...reviews].sort((a, b) =>
        timestamp(b.createdAt) - timestamp(a.createdAt) || numeric(b.reviewId) - numeric(a.reviewId)), [reviews]);
    const latestReviews = sortedReviews.slice(0, 2);
    const rating = numeric(service?.ratingAvg);
    const reviewCount = numeric(service?.ratingCount ?? reviews.length);
    const images = useMemo(() => {
        const raw = [service?.imageUrl, ...(Array.isArray(service?.images) ? service.images.map((item: any) => item.imageUrl) : [])];
        return Array.from(new Set<string>(raw.map(resolveUrl).filter((url): url is string => Boolean(url))));
    }, [service]);

    // =====================================================
    // ACTIONS
    // =====================================================

    async function toggleFavorite() {
        if (favoriteBusy) return;
        if (!user?.authId) { Alert.alert("Thông báo", "Bạn cần đăng nhập để yêu thích dịch vụ."); return; }
        setFavoriteBusy(true);
        try {
            if (liked) await removeFavoriteService(serviceId);
            else await addFavoriteService(serviceId);
            setLiked(!liked);
        } catch (e) {
            Alert.alert("Thông báo", errorText(e, "Không thể cập nhật yêu thích."));
        } finally { setFavoriteBusy(false); }
    }

    async function toggleHelpful(review: any) {
        if (!user?.authId) { Alert.alert("Thông báo", "Bạn cần đăng nhập để đánh dấu hữu ích."); return; }
        if (Number(review.userId) === Number(user.authId)) return;
        const id = String(review.reviewId);
        if (helpfulLocks.current.has(id)) return;
        helpfulLocks.current.add(id);
        setHelpfulBusy(Array.from(helpfulLocks.current));
        try {
            const updated = review.helpfulByCurrentUser
                ? await unmarkReviewHelpful(review.reviewId, user.authId)
                : await markReviewHelpful(review.reviewId, user.authId);
            setReviews(current => current.map(item => String(item.reviewId) === id ? { ...item, ...updated } : item));
        } catch (e) {
            Alert.alert("Thông báo", errorText(e, "Không thể cập nhật đánh giá."));
        } finally {
            helpfulLocks.current.delete(id);
            setHelpfulBusy(Array.from(helpfulLocks.current));
        }
    }

    async function openChat() {
        if (chatBusy || !validId(providerId)) return;
        if (!user?.authId) { Alert.alert("Thông báo", "Bạn cần đăng nhập để nhắn tin."); return; }
        setChatBusy(true);
        try {
            const response = await createStoreCustomerRoom({ providerId, customerId: Number(user.authId) });
            const roomId = Number(response.data?.roomId ?? response.data?.id);
            if (!validId(roomId)) throw new Error("Backend không trả về roomId.");
            navigation.navigate("UserTabs", { screen: "UserMessages", params: { openedRoomId: roomId } });
        } catch (e) {
            Alert.alert("Không thể mở chat", errorText(e, "Vui lòng thử lại."));
        } finally { setChatBusy(false); }
    }

    const canBook = !!provider && !suspended && (individual || organization) &&
        (!organization || validId(providerUserId)) && validId(selected?.packageId) &&
        validId(providerId) && Number.isInteger(duration) && duration > 0 && price.final > 0 && !bookingBusy;
    const instantAvailable = availability?.key === availabilityKey && availability.available;

    async function book() {
        if (!canBook || bookingLock.current || !selected) return;
        bookingLock.current = true;
        setBookingBusy(true);
        try {
            let initialBookingType: "INSTANT" | "SCHEDULED" = provider?.isOpen === false ? "SCHEDULED" : "INSTANT";
            if (individual) {
                try {
                    const latest = await getInstantAvailability(providerId, duration);
                    setAvailability({ key: availabilityKey, available: latest?.available === true, reason: latest?.reason });
                    if (latest?.available !== true) initialBookingType = "SCHEDULED";
                } catch {
                    initialBookingType = "SCHEDULED";
                }
            }
            const freshPrice = getPrice(selected, Date.now());
            if (freshPrice.final <= 0) throw new Error("Giá gói dịch vụ không hợp lệ.");
            navigation.navigate("UserBookingCreate", {
                serviceId: Number(service.serviceId ?? serviceId),
                serviceName: String(service.name || "Dịch vụ"),
                serviceImage: images[imageIndex] || images[0],
                providerId,
                providerName: provider.shopName,
                providerType,
                providerUserId: validId(providerUserId) ? providerUserId : null,
                packageId: Number(selected.packageId),
                packageName: String(selected.name || "Gói dịch vụ"),
                packageDescription: selected.description,
                packagePrice: freshPrice.original,
                finalPrice: freshPrice.final,
                hasDiscount: freshPrice.hasDiscount,
                discountScope: freshPrice.hasDiscount ? selected.discountScope ?? null : null,
                discountType: freshPrice.hasDiscount ? selected.discountType ?? null : null,
                discountValue: freshPrice.hasDiscount ? numeric(selected.discountValue) : 0,
                discountAmount: freshPrice.hasDiscount ? freshPrice.original - freshPrice.final : 0,
                serviceCategoryName: service.categoryName ?? service.name ?? "Dịch vụ",
                durationMinutes: duration,
                initialBookingType,
            });
        } catch (e) {
            Alert.alert("Không thể đặt dịch vụ", errorText(e, "Vui lòng thử lại."));
        } finally {
            bookingLock.current = false;
            setBookingBusy(false);
        }
    }

    function openReviews() {
        if (!reviewLoading && !reviewError) setReviewOpen(true);
    }

    // =====================================================
    // LOADING AND ERROR
    // =====================================================

    if (loading || error || !service) {
        return (
            <UserLayout backgroundColor="#FFFFFF" keyboardAvoiding={false}>
                <View className="h-12 flex-row items-center gap-3 border-b border-slate-200 px-3">
                    <Pressable onPress={() => navigation.goBack()} hitSlop={10}><ArrowLeft size={21} color={PRIMARY} /></Pressable>
                    <Text className="flex-1 text-[18px] font-semibold text-[#2F416D]">
                        Chi tiết dịch vụ
                    </Text>
                </View>
                {loading ? (
                    <View className="flex-1 p-3">
                        <View className="h-56 rounded-md bg-slate-100" />
                        <Skeleton rows={5} />
                        <View className="h-20 rounded-md bg-slate-100" />
                        <Skeleton rows={5} />
                    </View>
                ) : (
                    <View className="flex-1 items-center justify-center px-6">
                        <Text className="text-center text-[13px] text-[#64748B]">{error || "Không tìm thấy dịch vụ."}</Text>
                        <Pressable onPress={() => setRetry(v => v + 1)} className="mt-3 rounded-md bg-[#2F416D] px-5 py-3">
                            <Text className="text-[13px] text-white">Thử lại</Text>
                        </Pressable>
                    </View>
                )}
            </UserLayout>
        );
    }

    // =====================================================
    // MAIN UI
    // =====================================================

    return (
        <UserLayout backgroundColor="#FFFFFF" keyboardAvoiding={false}>
            <View className="flex-1 bg-white">
                <View className="h-12 flex-row items-center gap-3 border-b border-slate-200 px-3">
                    <Pressable onPress={() => navigation.goBack()} hitSlop={10}><ArrowLeft size={21} color={PRIMARY} /></Pressable>
                    <Text className="flex-1 text-[18px] font-semibold text-[#2F416D]">
                        Chi tiết dịch vụ
                    </Text>
                    <Pressable onPress={() => void toggleFavorite()} disabled={favoriteBusy} accessibilityLabel="Yêu thích" hitSlop={10}>
                        <Heart size={22} color={liked ? "#EF4444" : MUTED} fill={liked ? "#EF4444" : "transparent"} />
                    </Pressable>
                </View>
                <ScrollView ref={scroll} className="flex-1" showsVerticalScrollIndicator={false}>
                    {/* SERVICE GALLERY */}
                    <View className="bg-slate-100">
                        {images.length ? (
                            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false}
                                onMomentumScrollEnd={event => setImageIndex(Math.max(0, Math.min(images.length - 1, Math.round(event.nativeEvent.contentOffset.x / width))))}>
                                {images.map(uri => (
                                    <Pressable key={uri} onPress={() => setPreview(uri)} style={{ width, height: Math.min(width * 0.72, 320) }}>
                                        <Photo uri={uri} />
                                    </Pressable>
                                ))}
                            </ScrollView>
                        ) : <View className="h-56"><Photo /></View>}
                        {images.length > 1 && (
                            <View className="absolute bottom-3 right-3 rounded-full bg-black/50 px-2 py-1">
                                <Text className="text-[11px] text-white">{imageIndex + 1}/{images.length}</Text>
                            </View>
                        )}
                    </View>
                    <View className="border-b border-[#E6EDF3] px-3 py-3">
                        <Text className="text-[17px] font-semibold leading-6 text-[#2F416D]">{service.name}</Text>
                        <Pressable
                            onPress={openReviews}
                            className="mt-2 flex-row flex-wrap items-center gap-2"
                        >
                            {/* Điểm đánh giá */}

                            <View className="flex-row items-center gap-1 rounded-md bg-amber-50 px-2 py-1">
                                <Star
                                    size={14}
                                    color="#F59E0B"
                                    fill="#F59E0B"
                                />

                                <Text className="text-[12px] font-semibold text-amber-700">
                                    {rating.toFixed(1)}
                                </Text>
                            </View>

                            {/* Số lượng đánh giá */}

                            <Text className="text-[12px] text-[#587C8D]">
                                {reviewCount.toLocaleString("vi-VN")} đánh giá
                            </Text>

                            <View className="h-3.5 w-px bg-[#CBD9E6]" />

                            {/* Lượt đặt */}

                            <View className="flex-row items-center gap-1">
                                <CalendarCheck
                                    size={14}
                                    color={MUTED}
                                />

                                <Text className="text-[12px] text-[#587C8D]">
                                    {numeric(service.bookingCount).toLocaleString("vi-VN")} lượt đặt
                                </Text>
                            </View>

                            <ChevronRight
                                size={13}
                                color={MUTED}
                            />
                        </Pressable>
                        {selected && (
                            <View className="mt-2 flex-row flex-wrap items-center gap-2">
                                <Text className="text-[22px] text-red-500">{money(price.final)}</Text>
                                {price.hasDiscount && <Text className="text-[12px] text-slate-400 line-through">{money(price.original)}</Text>}
                                {price.hasDiscount && <Text className="rounded bg-red-50 px-2 py-1 text-[11px] text-red-500">-{money(price.original - price.final)}</Text>}
                            </View>
                        )}
                        {price.hasDiscount && price.end > now && (
                            <View className="mt-2 flex-row items-center gap-1.5">
                                <Clock size={14} color="#DC2626" />
                                <Text className="text-[12px] text-red-600">Ưu đãi còn: {countdown(price.end, now)}</Text>
                            </View>
                        )}
                    </View>

                    <Section title="Khu vực phục vụ">
                        {areaLoading ? <Skeleton /> : areaError ? (
                            <Pressable onPress={() => setAreaRetry(v => v + 1)}><Text className="text-[12px] text-red-600">{areaError} Thử lại</Text></Pressable>
                        ) : areas.length ? (
                            <View className="flex-row flex-wrap gap-1.5">
                                {(allAreas ? areas : areas.slice(0, AREA_LIMIT)).map(area => (
                                    <Text key={`${area.provinceCode}-${area.communeCode}`} className="rounded-md bg-[#F1F5F9] px-2 py-1.5 text-[11px] text-[#587C8D]">
                                        {area.communeName || area.communeCode}, {area.provinceName || area.provinceCode}
                                    </Text>
                                ))}
                            </View>
                        ) : <Text className="text-[12px] text-slate-500">Chưa có khu vực phục vụ.</Text>}
                        {areas.length > AREA_LIMIT && (
                            <Pressable onPress={() => setAllAreas(v => !v)} className="mt-2 flex-row items-center gap-1">
                                <Text className="text-[12px] text-[#587C8D]">{allAreas ? "Thu gọn" : `Xem thêm ${areas.length - AREA_LIMIT} khu vực`}</Text>
                                <ChevronDown size={14} color={MUTED} />
                            </Pressable>
                        )}
                    </Section>

                    <Section title="Chọn gói dịch vụ">
                        {!!packageError && (
                            <Text className="text-[12px] text-red-600">
                                {packageError}
                            </Text>
                        )}

                        {!packages.length && !packageError && (
                            <Text className="text-[12px] text-slate-500">
                                Dịch vụ chưa có gói khả dụng.
                            </Text>
                        )}

                        {packages.map(pkg => {
                            const active = Number(pkg.packageId) === selectedId;
                            const info = getPrice(pkg, now);

                            return (
                                <Pressable
                                    key={pkg.packageId}
                                    disabled={bookingBusy}
                                    onPress={() =>
                                        setSelectedId(Number(pkg.packageId))
                                    }
                                    accessibilityRole="radio"
                                    accessibilityState={{
                                        checked: active,
                                        disabled: bookingBusy,
                                    }}
                                    className={`mb-1.5 rounded-md border px-2.5 py-2 ${
                                        active
                                            ? "border-[#587C8D] bg-[#F1F6FA]"
                                            : "border-[#DCE5F1] bg-white"
                                    }`}
                                >
                                    {/* Tên gói và giá tiền */}

                                    <View className="flex-row flex-wrap items-center gap-1.5">
                                        <View
                                            className={`h-4 w-4 items-center justify-center rounded-full border ${
                                                active
                                                    ? "border-[#587C8D] bg-[#587C8D]"
                                                    : "border-slate-300 bg-white"
                                            }`}
                                        >
                                            {active && (
                                                <Check size={10} color="white" />
                                            )}
                                        </View>

                                        <Text className="min-w-0 flex-1 text-[13px] font-medium leading-5 text-[#2F416D]">
                                            {pkg.name}
                                        </Text>

                                        <View className="flex-row items-center gap-1.5">
                                            {info.hasDiscount && (
                                                <Text className="text-[10px] text-slate-400 line-through">
                                                    {money(info.original)}
                                                </Text>
                                            )}

                                            <Text className="text-[13px] font-medium text-red-500">
                                                {money(info.final)}
                                            </Text>
                                        </View>
                                    </View>

                                    {/* Mô tả */}

                                    {!!pkg.description && (
                                        <Text className="mt-1 text-[11px] leading-4 text-slate-500">
                                            {pkg.description}
                                        </Text>
                                    )}

                                    {/* Thông số gói */}

                                    <View className="mt-1.5 flex-row flex-wrap items-center gap-2">
                                        <View className="flex-row items-center gap-1">
                                            <Clock size={12} color={MUTED} />

                                            <Text className="text-[11px] text-[#587C8D]">
                                                {pkg.durationMinutes ?? "—"} phút
                                            </Text>
                                        </View>

                                        <View className="h-3 w-px bg-[#CBD9E6]" />

                                        <View className="flex-row items-center gap-1">
                                            <Star
                                                size={11}
                                                color="#F59E0B"
                                                fill="#F59E0B"
                                            />

                                            <Text className="text-[11px] text-[#587C8D]">
                                                {numeric(pkg.ratingAvg).toFixed(1)}
                                                {" "}
                                                ({numeric(pkg.ratingCount)})
                                            </Text>
                                        </View>

                                        <View className="h-3 w-px bg-[#CBD9E6]" />

                                        <Text className="text-[11px] text-[#587C8D]">
                                            {numeric(pkg.bookingCount)} lượt đặt
                                        </Text>
                                    </View>
                                </Pressable>
                            );
                        })}

                        {individual &&
                            availability?.key === availabilityKey &&
                            !availability.available && (
                                <Text className="mt-1 text-[11px] leading-4 text-amber-700">
                                    {availability.reason || "Nhà cung cấp đang bận."}
                                    {" "}Bạn có thể đặt lịch trước.
                                </Text>
                            )}
                    </Section>

                    {/* ===================================================== */}
                    {/* PROVIDER INFORMATION */}
                    {/* ===================================================== */}

                    <View className="border-b border-[#E6EDF3] bg-white px-3 py-2.5">
                        {providerError ? (
                            <Text className="text-[12px] text-red-600">
                                {providerError}
                            </Text>
                        ) : (
                            <>
                                {/* Thông tin nhận diện nhà cung cấp */}

                                <Pressable
                                    disabled={!validId(providerId)}
                                    onPress={() =>
                                        navigation.navigate("UserProviderStore", {
                                            profileId: providerId,
                                        })
                                    }
                                    className="flex-row items-center gap-3"
                                >
                                    {/* Avatar */}

                                    <View className="h-14 w-14 overflow-hidden rounded-full border border-[#DCE5F1] bg-slate-100">
                                        <Photo
                                            uri={resolveUrl(provider?.avatarUrl)}
                                            avatar
                                        />
                                    </View>

                                    {/* Tên và mô tả */}

                                    <View className="min-w-0 flex-1">
                                        <Text
                                            numberOfLines={1}
                                            className="text-[14px] font-semibold text-[#2F416D]"
                                        >
                                            {provider?.shopName || "Nhà cung cấp"}
                                        </Text>

                                        {!!provider?.description && (
                                            <Text
                                                numberOfLines={2}
                                                className="mt-0.5 text-[11px] leading-4 text-slate-500"
                                            >
                                                {provider.description}
                                            </Text>
                                        )}
                                    </View>

                                    <ChevronRight
                                        size={16}
                                        color={MUTED}
                                    />
                                </Pressable>

                                {/* Thống kê nhà cung cấp */}

                                <View className="mt-2.5 flex-row items-center rounded-md bg-[#F5F8FC] py-2">

                                    {/* Điểm đánh giá */}

                                    <View className="flex-1 items-center justify-center">
                                        <Text className="text-[14px] font-semibold text-[#2F416D]">
                                            {provider?.ratingAvg != null
                                                ? `${numeric(provider.ratingAvg).toFixed(1)}/5`
                                                : "—"}
                                        </Text>

                                        <Text className="mt-0.5 text-[11px] text-slate-500">
                                            Đánh giá
                                        </Text>
                                    </View>

                                    <View className="h-6 w-px bg-[#DCE5F1]" />

                                    {/* Tổng lượt đặt */}

                                    <View className="flex-1 items-center justify-center">
                                        <Text className="text-[14px] font-semibold text-[#2F416D]">
                                            {provider?.bookingCount != null
                                                ? numeric(
                                                    provider.bookingCount
                                                ).toLocaleString("vi-VN")
                                                : "—"}
                                        </Text>

                                        <Text className="mt-0.5 text-[11px] text-slate-500">
                                            Lượt đặt
                                        </Text>
                                    </View>

                                    <View className="h-6 w-px bg-[#DCE5F1]" />

                                    {/* Trạng thái hoạt động */}

                                    <View className="flex-1 items-center justify-center">
                                        <Text
                                            className={`text-[12px] font-semibold ${
                                                suspended
                                                    ? "text-red-500"
                                                    : provider?.isOpen === true
                                                        ? "text-emerald-600"
                                                        : "text-slate-500"
                                            }`}
                                        >
                                            {suspended
                                                ? "Tạm ngừng"
                                                : provider?.isOpen === true
                                                    ? "Đang mở"
                                                    : provider?.isOpen === false
                                                        ? "Đã đóng"
                                                        : "Chưa rõ"}
                                        </Text>

                                        <Text className="mt-0.5 text-[11px] text-slate-500">
                                            Trạng thái
                                        </Text>
                                    </View>
                                </View>
                            </>
                        )}
                    </View>

                    {/* ===================================================== */}
                    {/* SERVICE INFORMATION */}
                    {/* ===================================================== */}

                    {[
                        {
                            title: "Mô tả chi tiết dịch vụ",
                            content: service.description,
                        },
                        {
                            title: "Quy trình thực hiện",
                            content: service.steps,
                        },
                        {
                            title: "Chính sách bảo hành",
                            content: service.policy,
                        },
                        {
                            title: "Điều kiện áp dụng",
                            content: service.condition,
                        },
                        {
                            title: "Lưu ý sử dụng dịch vụ",
                            content: service.notes,
                        },
                    ].map(({ title, content }) =>
                        content ? (
                            <CollapsibleSection
                                key={`${serviceId}-${title}`}
                                title={title}
                            >
                                <Text className="text-[12px] leading-5 text-[#42526C]">
                                    {String(content)}
                                </Text>
                            </CollapsibleSection>
                        ) : null
                    )}

                    {/* ONLY TWO MOST RECENT REVIEWS */}

                    <View className="border-b border-[#E6EDF3] bg-white px-3 py-3">

                        {/* Tiêu đề và điểm đánh giá */}

                        <Pressable
                            onPress={openReviews}
                            className="flex-row items-center gap-2 pb-3"
                        >
                            <Text className="flex-1 text-[14px] font-semibold text-[#2F416D]">
                                Đánh giá khách hàng ({reviewCount})
                            </Text>

                            <Star
                                size={15}
                                color="#F59E0B"
                                fill="#F59E0B"
                            />

                            <Text className="text-[14px] font-semibold text-[#2F416D]">
                                {rating.toFixed(1)}/5
                            </Text>

                            <ChevronRight
                                size={16}
                                color={MUTED}
                            />
                        </Pressable>

                        <View className="h-px bg-[#E6EDF3]" />

                        {/* Danh sách đánh giá */}

                        {reviewLoading ? (
                            <Skeleton rows={5} />
                        ) : reviewError ? (
                            <Pressable
                                onPress={() => setReviewRetry(v => v + 1)}
                                className="py-3"
                            >
                                <Text className="text-[12px] text-red-600">
                                    {reviewError} Thử lại
                                </Text>
                            </Pressable>
                        ) : latestReviews.length ? (
                            latestReviews.map(review => (
                                <ReviewCard
                                    key={review.reviewId}
                                    review={review}
                                    userId={user?.authId}
                                    busy={helpfulBusy.includes(
                                        String(review.reviewId)
                                    )}
                                    onHelpful={() => void toggleHelpful(review)}
                                    onImage={setPreview}
                                />
                            ))
                        ) : (
                            <View className="items-center py-5">
                                <MessageCircle
                                    size={25}
                                    color="#94A3B8"
                                />

                                <Text className="mt-2 text-[12px] text-slate-500">
                                    Chưa có đánh giá.
                                </Text>
                            </View>
                        )}

                        {/* Xem toàn bộ đánh giá */}

                        {!reviewLoading && !reviewError && latestReviews.length > 0 && (
                            <Pressable
                                onPress={openReviews}
                                className="mt-3 min-h-[38px] flex-row items-center justify-center gap-1.5 rounded-md bg-[#F5F8FC]"
                            >
                                <Text className="text-[12px] font-medium text-[#2F416D]">
                                    Xem tất cả đánh giá ({reviewCount})
                                </Text>

                                <ChevronRight
                                    size={15}
                                    color={MUTED}
                                />
                            </Pressable>
                        )}
                    </View>
                    <SimilarServices
                        serviceId={serviceId}
                        onOpenService={nextId =>
                            navigation.push("UserServiceDetail", {
                                serviceId: Number(nextId),
                            })
                        }
                    />
                </ScrollView>

                {/* FIXED BOOKING FOOTER */}
                <View className="min-h-[76px] flex-row items-center gap-3 border-t border-slate-200 bg-white px-4 pt-3 pb-5">
                    <Pressable disabled={chatBusy || !validId(providerId)} onPress={() => void openChat()} className="min-w-[40px] items-center gap-1">
                        {chatBusy ? <ActivityIndicator size="small" color={MUTED} /> : <MessageCircle size={21} color={MUTED} />}
                        <Text className="text-[10px] text-[#587C8D]">Chat</Text>
                    </Pressable>
                    <View className="flex-1">
                        <Text className="text-[11px] text-slate-500">Tổng thanh toán</Text>
                        <Text className="text-[17px] text-red-500">{selected ? money(price.final) : "—"}</Text>
                    </View>
                    <Pressable disabled={!canBook} onPress={() => void book()} className={`min-h-[46px] flex-[1.2] items-center justify-center rounded-lg px-2 ${canBook ? "bg-[#2F416D]" : "bg-slate-200"}`}>
                        <Text className={`text-center text-[13px] ${canBook ? "text-white" : "text-slate-500"}`}>
                            {bookingBusy ? "Đang kiểm tra..." : suspended ? "Tạm ngừng" : provider?.isOpen === false || (individual && !instantAvailable) ? "Đặt lịch" : "Đặt dịch vụ"}
                        </Text>
                    </Pressable>
                </View>
                <AllReviews visible={reviewOpen} reviews={sortedReviews} rating={rating} count={reviewCount}
                    userId={user?.authId} busyIds={helpfulBusy} onClose={() => setReviewOpen(false)} onHelpful={review => void toggleHelpful(review)} />
                <Modal visible={!!preview} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
                    <SafeAreaView className="flex-1 bg-black"><ImageOverlay uri={preview || ""} onClose={() => setPreview(null)} /></SafeAreaView>
                </Modal>
            </View>
        </UserLayout>
    );
}
