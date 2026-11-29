import { useIsFocused } from "@react-navigation/native";
import { AlertCircle, CalendarDays, Check, CheckCircle2, ChevronDown, ChevronRight, Clock3, CreditCard, FileText, Images, Layers3, MessageSquare, RefreshCw, Search, SlidersHorizontal, Star, X, Zap, } from "lucide-react-native";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Animated, FlatList, Image, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, Text, TextInput, View, } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import apiClient, { getAuthHeaders } from "../../api/apiClient";
import { getCustomerBookings, getInstantAvailability, loadBookingDetail } from "../../api/BookingApi";
import { getServiceById, getPackagesByService } from "../../api/ServiceApi";
import { getPublicProviderProfile } from "../../api/ProviderApi";
import { createReview, getMyReviewByBookingId, getReviewEligibility } from "../../api/ReviewApi";
import type { ReviewEligibility, ReviewResponse } from "../../api/ReviewApi";
import { resolveComplaintAssetUrl } from "../../api/ComplaintApi";
import { useAuth } from "../../hooks/useAuth";
import ComplaintModal from "../../components/complaint/ComplaintModal";
import PaymentQrModal from "../../components/payment/PaymentQrModal";
import UserNotificationModal from "../../components/notification/UserNotificationModal";
import UserScreenHeader from "../../components/user/header/UserScreenHeader";
import UserLayout from "../../layouts/UserLayout";
const C = {
    navy: "#2F416D",
    teal: "#587C8D",
    muted: "#64748B",
    border: "#DCE5F1",
    green: "#059669",
    blue: "#2563EB",
    amber: "#D97706",
    red: "#DC2626",
    white: "#FFFFFF",
};
const upper = (v: unknown) => String(v ?? "").toUpperCase();
const validId = (v: unknown) => Number.isSafeInteger(Number(v)) && Number(v) > 0;
const resolveImageUrl = (path?: string | null) => resolveComplaintAssetUrl(path) || null;
const timestamp = (v: unknown) => v == null || v === "" ? NaN : new Date(String(v).replace(" ", "T")).getTime();
const formatDate = (v: unknown) => {
    const t = timestamp(v);
    return Number.isFinite(t) ? new Date(t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";
};
const formatTime = (v: unknown) => {
    const t = timestamp(v);
    return Number.isFinite(t) ? new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit", hour12: false }) : "—";
};
const formatVND = (v: unknown) => v != null && Number.isFinite(Number(v)) ? `${Number(v).toLocaleString("vi-VN")}đ` : "—";
const errorMessage = (e: any, fallback: string) => e?.response?.data?.message || e?.message || fallback;
const bookingUpdatedTime = (b: any) => {
    for (const v of [b.updatedAt, b.completedAt, b.createdAt]) {
        const t = timestamp(v);
        if (Number.isFinite(t))
            return t;
    }
    return 0;
};
const sortLatest = (a: any, b: any) => bookingUpdatedTime(b) - bookingUpdatedTime(a) || Number(b.bookingId) - Number(a.bookingId);
const normalizeStatus = (raw: unknown) => {
    switch (upper(raw)) {
        case "PENDING_PAYMENT":
            return "pending_payment";
        case "PENDING":
            return "pending";
        case "CONFIRMED":
        case "ASSIGNED":
        case "ON_THE_WAY":
        case "ARRIVAL_CONFIRMING":
        case "ARRIVED":
            return "arriving";
        case "START_WORK_CONFIRMING":
        case "IN_PROGRESS":
            return "inprogress";
        case "COMPLETION_CONFIRMING":
            return "waiting_confirmation";
        case "COMPLETED":
            return "completed";
        case "REJECTED":
        case "CANCELLED":
            return "cancelled";
        case "BOOM":
            return "boom";
        default:
            return "unknown";
    }
};
const TABS = [
    { id: "all", label: "Tất cả" }, { id: "pending_payment", label: "Chờ thanh toán" },
    { id: "pending", label: "Chờ xác nhận" }, { id: "arriving", label: "Đang đến" },
    { id: "inprogress", label: "Đang thực hiện" }, { id: "completed", label: "Hoàn thành" },
    { id: "cancelled", label: "Đã hủy" }, { id: "boom", label: "Khách không tiếp nhận" },
    { id: "reviews", label: "Đánh giá" },
];
const TYPE_OPTIONS = [
    { id: "ALL", label: "Tất cả", Icon: Layers3 },
    { id: "INSTANT", label: "Đặt ngay", Icon: Zap },
    { id: "SCHEDULED", label: "Đặt lịch hẹn", Icon: CalendarDays },
] as const;
type BookingType = typeof TYPE_OPTIONS[number]["id"];
type ReviewTab = "unrated" | "rated";
const getStatusConfig = (status: string) => {
    switch (status) {
        case "pending_payment":
            return { label: "Chờ thanh toán", color: C.amber };
        case "pending":
            return { label: "Chờ xác nhận", color: C.amber };
        case "arriving":
            return { label: "Đang đến", color: C.blue };
        case "waiting_confirmation":
        case "inprogress":
            return { label: "Đang thực hiện", color: C.blue };
        case "completed":
            return { label: "Hoàn thành", color: C.green };
        case "cancelled":
            return { label: "Đã hủy", color: C.red };
        case "boom":
            return { label: "Khách không tiếp nhận", color: C.red };
        default:
            return { label: "Không xác định", color: C.muted };
    }
};
const getBookingTotal = (b: any) => b.totalPrice ?? (Number(b.finalPrice ?? Math.max(0, Number(b.basePrice ?? 0) - Number(b.discountAmount ?? 0))) + Number(b.extraFee ?? 0));
const canCancel = (b: any) => ["PENDING", "CONFIRMED", "ON_THE_WAY"].includes(upper(b.status));
const canPay = (b: any) => upper(b.paymentMethod) === "SEPAY" && upper(b.status) === "PENDING_PAYMENT" && ["UNPAID", "PENDING", "PENDING_PAYMENT"].includes(upper(b.paymentStatus));
const canComplain = (b: any, now: number) => {
    const completed = timestamp(b.completedAt);
    return upper(b.status) === "COMPLETED" && !b.hasComplaint && b.complaintId == null && Number.isFinite(completed) && now < completed + 48 * 60 * 60 * 1000;
};
const matchesType = (b: any, type: BookingType) => type === "ALL" || upper(b.bookingType || "INSTANT") === type;
const matchesStatus = (b: any, tab: string) => {
    const status = normalizeStatus(b.status);
    return tab === "all" || status === tab || (tab === "inprogress" && status === "waiting_confirmation");
};
// Review eligibility uses server time + elapsed time on the device, as on Web.
type TimedEligibility = ReviewEligibility & {
    receivedAt: number;
};
type ReviewResult = {
    state: "loading" | "rated" | "unrated" | "expired" | "unavailable" | "conflict" | "error";
    data?: ReviewResponse;
    eligibility?: TimedEligibility;
    justSubmitted?: boolean;
};
const getReviewRemainingMs = (e?: TimedEligibility, now = Date.now()): number | null => {
    if (!e?.reviewDeadline || !e.checkedAt || !Number.isFinite(e.receivedAt))
        return null;
    const deadline = timestamp(e.reviewDeadline), checkedAt = timestamp(e.checkedAt);
    if (!Number.isFinite(deadline) || !Number.isFinite(checkedAt))
        return null;
    return Math.max(0, deadline - checkedAt - Math.max(0, now - e.receivedAt));
};
const formatReviewRemaining = (remaining: number | null) => {
    if (remaining === null)
        return "Chưa xác định thời hạn";
    if (remaining <= 0)
        return "Đã hết thời hạn đánh giá";
    const mins = Math.ceil(remaining / 60000), days = Math.floor(mins / 1440), hours = Math.floor((mins % 1440) / 60);
    return days ? `Còn ${days} ngày ${hours} giờ để đánh giá` : hours ? `Còn ${hours} giờ ${mins % 60} phút để đánh giá` : `Còn ${mins} phút để đánh giá`;
};
const reviewState = (r?: ReviewResult, now = Date.now()): ReviewResult["state"] => {
    const remaining = getReviewRemainingMs(r?.eligibility, now);
    return r?.state === "unrated" && remaining !== null && remaining <= 0 ? "expired" : r?.state ?? "loading";
};
// Refund endpoint and fallback status match the current Web BookingHistory.
type RefundResult = {
    state: "success" | "empty" | "error";
    data?: any;
};
const REFUND_STATUS: Record<string, {
    label: string;
    color: string;
}> = {
    PENDING: { label: "Chờ hoàn tiền", color: C.amber },
    PROCESSING: { label: "Đang hoàn tiền", color: C.amber },
    COMPLETED: { label: "Đã hoàn tiền", color: C.green },
    WAITING_BANK_INFO: { label: "Chờ thông tin nhận tiền", color: C.amber },
    REVIEW_REQUIRED: { label: "Cần kiểm tra hoàn tiền", color: C.red },
    FAILED: { label: "Hoàn tiền chưa thành công", color: C.red },
};
const shouldCheckRefund = (b: any) => upper(b.paymentMethod) === "SEPAY" && (["REFUND_PENDING", "REFUNDED"].includes(upper(b.paymentStatus)) || (normalizeStatus(b.status) === "cancelled" && ["PAID", "SUCCESS"].includes(upper(b.paymentStatus))));
const refundDisplay = (b: any, result?: RefundResult) => {
    const status = upper(result?.data?.status);
    if (status)
        return REFUND_STATUS[status] ?? { label: "Chưa xác định hoàn tiền", color: C.muted };
    if (upper(b.paymentStatus) === "REFUNDED")
        return REFUND_STATUS.COMPLETED;
    if (upper(b.paymentStatus) === "REFUND_PENDING")
        return REFUND_STATUS.PROCESSING;
    if (shouldCheckRefund(b) && result?.state === "error")
        return { label: "Chưa tải được hoàn tiền", color: C.amber };
    return null;
};
async function getRefund(bookingId: number, signal: AbortSignal): Promise<any | null> {
    try {
        const response = await apiClient.get(`/api/payment-refunds/booking/${bookingId}`, { headers: await getAuthHeaders(), signal });
        return response.status === 204 || response.data === "" ? null : response.data?.data ?? response.data ?? null;
    }
    catch (error: any) {
        if ([404, 204].includes(error?.response?.status))
            return null;
        throw error;
    }
}
// Screen: keep the current native header/navigation, no Web split-detail panel.
export default function BookingHistoryScreen({ navigation }: any) {
    const { user } = useAuth();
    const customerId = Number(user?.authId);
    const focused = useIsFocused();
    const [activeTab, setActiveTab] = useState("all");
    const [activeType, setActiveType] = useState<BookingType>("ALL");
    const [reviewTab, setReviewTab] = useState<ReviewTab>("unrated");
    const [typeMenuOpen, setTypeMenuOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const requestRef = useRef<AbortController | null>(null);
    const loadedOwnerRef = useRef<number | null>(null);

    useEffect(() => {
        const timer = setTimeout(() => setDebouncedSearch(search), 250);
        return () => clearTimeout(timer);
    }, [search]);
    const [bookings, setBookings] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [reviewResults, setReviewResults] = useState<Record<string, ReviewResult>>({});
    const [refundResults, setRefundResults] = useState<Record<string, RefundResult>>({});
    const [reviewVersion, setReviewVersion] = useState(0);
    const [refundVersion, setRefundVersion] = useState(0);
    const [now, setNow] = useState(Date.now());
    const [reviewBooking, setReviewBooking] = useState<any>(null);
    const [complaintBooking, setComplaintBooking] = useState<any>(null);
    const [paymentBookingId, setPaymentBookingId] = useState<number | null>(null);
    const [notificationVisible, setNotificationVisible] = useState(false);
    const [rebookingId, setRebookingId] = useState<number | null>(null);
    const rebookLock = useRef(false);
    const loadVersion = useRef(0);
    const identity = useRef(customerId);
    identity.current = customerId;
    const focusedRef = useRef(focused);
    focusedRef.current = focused;
    const listRef = useRef<FlatList<any>>(null);
    // Invalidate pending requests on account changes / navigation away.
    useEffect(() => {
        ++loadVersion.current;
        requestRef.current?.abort();
        loadedOwnerRef.current = null;
        setLoading(true);
        setRefreshing(false);
        setBookings([]);
        setReviewResults({});
        setRefundResults({});
        setReviewBooking(null);
        setComplaintBooking(null);
        setPaymentBookingId(null);
        setError("");
    }, [customerId]);
    const loadBookings = async (silent = false) => {
        if (!validId(customerId)) {
            setLoading(false);
            setRefreshing(false);
            return;
        }
        if (identity.current !== customerId || !focusedRef.current) return;
        requestRef.current?.abort();
        const controller = new AbortController();
        requestRef.current = controller;
        const version = ++loadVersion.current;
        const isActive = () =>
            !controller.signal.aborted &&
            version === loadVersion.current &&
            identity.current === customerId;
        const hasData = loadedOwnerRef.current === customerId;
        setLoading(!hasData);
        setRefreshing(silent && hasData);
        setError("");
        try {
            const data = await getCustomerBookings(customerId, controller.signal);
            if (!isActive())
                return;
            if (!Array.isArray(data))
                throw new Error("Dữ liệu danh sách đơn không hợp lệ.");
            // Refresh verified review/refund results after a successful reload.
            loadedOwnerRef.current = customerId;
            setReviewResults({});
            setRefundResults({});
            setBookings(data);
            setNow(Date.now());
        }
        catch (e: any) {
            if (isActive())
                setError(errorMessage(e, "Không thể tải dữ liệu. Vui lòng thử lại."));
        }
        finally {
            if (isActive()) {
                setLoading(false);
                setRefreshing(false);
            }
        }
    };
    useEffect(() => {
        if (!focused)
            return;
        void loadBookings();
        return () => {
            ++loadVersion.current;
            requestRef.current?.abort();
        };
    }, [focused, customerId]);
    useEffect(() => {
        if (!focused)
            return;
        setNow(Date.now());
        const timer = setInterval(() => setNow(Date.now()), 10000);
        return () => clearInterval(timer);
    }, [focused]);
    useEffect(() => {
        listRef.current?.scrollToOffset({ offset: 0, animated: false });
    }, [activeTab, activeType, reviewTab, debouncedSearch]);
    // All completed orders are verified for accurate tab counts, in batches of three.
    // FlatList still virtualizes native cards; there is no fake server pagination.
    useEffect(() => {
        if (!focused || loading || refreshing || error || !validId(customerId))
            return;
        let active = true;
        const controller = new AbortController();
        const version = loadVersion.current;
        const completed = bookings
            .filter(b => upper(b.status) === "COMPLETED")
            .sort(sortLatest);
        const run = async () => {
            for (let i = 0; i < completed.length && active; i += 3) {
                const entries = await Promise.all(completed.slice(i, i + 3).map(async (b) => {
                    const id = Number(b.bookingId);
                    let result: ReviewResult;
                    try {
                        const eligibility = { ...await getReviewEligibility(id, controller.signal), receivedAt: Date.now() };
                        if (eligibility.reviewed) {
                            const data = await getMyReviewByBookingId(id, controller.signal);
                            result = data && Number(data.userId) === customerId && Number(data.bookingId) === id
                                ? { state: "rated", data, eligibility } : { state: "conflict", eligibility };
                        }
                        else if (eligibility.reviewExpired)
                            result = { state: "expired", eligibility };
                        else if (eligibility.canReview)
                            result = { state: "unrated", eligibility };
                        else
                            result = { state: "unavailable", eligibility };
                    }
                    catch (e: any) {
                        result = { state: e?.response?.status === 409 ? "conflict" : "error" };
                    }
                    return [String(id), result] as const;
                }));
                if (!active || version !== loadVersion.current || identity.current !== customerId)
                    return;
                setReviewResults(previous => {
                    const next = { ...previous };
                    for (const [id, result] of entries) {
                        // Never overwrite a review just submitted successfully with an older lookup.
                        if (!previous[id]?.justSubmitted)
                            next[id] = result;
                    }
                    return next;
                });
            }
        };
        void run();
        return () => {
            active = false;
            controller.abort();
        };
    }, [bookings, focused, customerId, loading, refreshing, error, reviewVersion]);
    useEffect(() => {
        if (!focused || loading || refreshing || error || !validId(customerId))
            return;
        let active = true;
        const controller = new AbortController();
        const version = loadVersion.current;
        const eligible = bookings.filter(shouldCheckRefund).sort(sortLatest);
        const run = async () => {
            for (let i = 0; i < eligible.length && active; i += 3) {
                const entries = await Promise.all(eligible.slice(i, i + 3).map(async (b) => {
                    let result: RefundResult;
                    try {
                        const data = await getRefund(Number(b.bookingId), controller.signal);
                        result = { state: data ? "success" : "empty", data };
                    }
                    catch {
                        result = { state: "error" };
                    }
                    return [String(b.bookingId), result] as const;
                }));
                if (!active || version !== loadVersion.current || identity.current !== customerId)
                    return;
                setRefundResults(prev => ({ ...prev, ...Object.fromEntries(entries) }));
            }
        };
        void run();
        return () => {
            active = false;
            controller.abort();
        };
    }, [bookings, focused, customerId, loading, refreshing, error, refundVersion]);
    const typed = useMemo(() =>
        loadedOwnerRef.current === customerId
            ? bookings.filter(b => matchesType(b, activeType))
            : [],
        [bookings, activeType, customerId]);
    const reviewCounts = useMemo(() => {
        const counts = { rated: 0, unrated: 0, loading: 0, error: 0, conflict: 0 };
        for (const b of typed) {
            if (upper(b.status) !== "COMPLETED")
                continue;
            const s = reviewState(reviewResults[String(b.bookingId)], now);
            if (s === "rated" || s === "unrated" || s === "loading" || s === "error" || s === "conflict")
                counts[s]++;
        }
        return counts;
    }, [typed, reviewResults, now]);
    const statusCounts = useMemo(() => {
        const counts: Record<string, number> = { all: typed.length };
        for (const booking of typed) {
            const status = normalizeStatus(booking.status);
            const key = status === "waiting_confirmation" ? "inprogress" : status;
            counts[key] = (counts[key] ?? 0) + 1;
        }
        return counts;
    }, [typed]);
    const count = (tab: string) => tab === "reviews"
        ? reviewCounts.rated + reviewCounts.unrated
        : statusCounts[tab] ?? 0;
    const filtered = useMemo(() => {
        const q = debouncedSearch.trim().toLowerCase();
        return typed.filter(b => {
            const match = activeTab === "reviews" ? upper(b.status) === "COMPLETED" && reviewState(reviewResults[String(b.bookingId)], now) === reviewTab : matchesStatus(b, activeTab);
            return match && (!q || [b.bookingId, b.serviceName, b.packageName, b.providerName].some(v => String(v ?? "").toLowerCase().includes(q)));
        }).sort(sortLatest);
    }, [typed, activeTab, reviewTab, reviewResults, now, debouncedSearch]);
    const retryReviews = () => {
        setReviewResults(prev => Object.fromEntries(Object.entries(prev).filter(([, r]) => r.state !== "error" && r.state !== "conflict" && r.state !== "unrated")));
        setReviewVersion(v => v + 1);
    };
    const openDetail = (b: any) => navigation.navigate("UserBookingDetail", { bookingId: Number(b.bookingId) });
    const openProvider = (b: any) => {
        if (validId(b.providerId))
            navigation.navigate("UserProviderStore", { profileId: Number(b.providerId) });
    };
    const openReview = (b: any) => {
        if (reviewState(reviewResults[String(b.bookingId)]) !== "unrated")
            return;
        setReviewBooking(b);
    };
    const openComplaint = (b: any) => {
        if (canComplain(b, Date.now()))
            setComplaintBooking(b);
    };
    // Rebook from fresh service, exact original package and current provider data.
    const handleRebook = async (b: any) => {
        if (rebookLock.current)
            return;
        if (![b.serviceId, b.providerId, b.packageId].every(validId)) {
            Alert.alert("Thông báo", "Không tìm thấy thông tin dịch vụ cần đặt lại.");
            return;
        }
        rebookLock.current = true;
        setRebookingId(Number(b.bookingId));
        const owner = customerId;
        try {
            const [service, packages, providerRaw] = await Promise.all([
                getServiceById(Number(b.serviceId)), getPackagesByService(Number(b.serviceId)), getPublicProviderProfile(Number(b.providerId)),
            ]);
            const provider = providerRaw as any;
            const pkg = Array.isArray(packages) ? packages.find(p => Number(p.packageId) === Number(b.packageId)) as any : null;
            if (!validId(service?.serviceId) || Number(service.providerId) !== Number(b.providerId) || service.isActive === false)
                throw new Error("Dịch vụ này không còn khả dụng.");
            if (!provider || upper(provider.status) === "SUSPENDED")
                throw new Error("Nhà cung cấp không còn khả dụng.");
            if (!pkg || pkg.isActive === false || (pkg.serviceId != null && Number(pkg.serviceId) !== Number(service.serviceId)))
                throw new Error("Gói dịch vụ này không còn khả dụng.");
            const original = Number(pkg.originalPrice ?? pkg.basePrice ?? 0), base = Number(pkg.basePrice ?? original), discounted = Number(pkg.discountedPrice ?? base);
            const endRaw = pkg.discountEndAt ?? pkg.discountEndsAt ?? pkg.discountEndDate ?? pkg.discountEndTime ?? pkg.promotionEndAt ?? pkg.endAt;
            const end = timestamp(endRaw);
            const expired = endRaw != null && (!Number.isFinite(end) || end <= Date.now());
            const hasDiscount = Boolean(pkg.hasDiscount) && original > discounted && discounted >= 0 && !expired;
            const finalPrice = hasDiscount ? discounted : base;
            if (!Number.isFinite(original) || original <= 0 || !Number.isFinite(finalPrice) || finalPrice <= 0)
                throw new Error("Giá gói dịch vụ không hợp lệ.");
            const durationMinutes = Number(pkg.durationMinutes), providerType = upper(provider.providerType);
            if (!Number.isInteger(durationMinutes) || durationMinutes <= 0)
                throw new Error("Thời lượng gói dịch vụ không hợp lệ.");
            if (!["INDIVIDUAL", "ORGANIZATION"].includes(providerType))
                throw new Error("Không xác định được loại nhà cung cấp.");
            if (providerType === "ORGANIZATION" && !validId(provider.userId))
                throw new Error("Không xác định được tài khoản nhà cung cấp.");
            let initialBookingType: "INSTANT" | "SCHEDULED" = upper(b.bookingType) === "SCHEDULED" ? "SCHEDULED" : "INSTANT";
            if (initialBookingType === "INSTANT") {
                if (providerType === "INDIVIDUAL") {
                    try {
                        const availability = await getInstantAvailability(Number(service.providerId), durationMinutes);
                        if (availability?.available !== true)
                            initialBookingType = "SCHEDULED";
                    }
                    catch {
                        initialBookingType = "SCHEDULED";
                    }
                }
                else if (provider.isOpen !== true && provider.isOpen !== "true")
                    initialBookingType = "SCHEDULED";
            }
            if (identity.current !== owner || !focusedRef.current)
                return;
            navigation.navigate("UserBookingCreate", {
                serviceId: Number(service.serviceId),
                serviceName: service.name || "Dịch vụ",
                serviceImage: resolveImageUrl(service.imageUrl) ?? undefined,
                serviceCategoryName: service.categoryName ?? service.name ?? "Dịch vụ",
                providerId: Number(service.providerId),
                providerName: provider.shopName,
                providerType,
                providerUserId: validId(provider.userId) ? Number(provider.userId) : null,
                packageId: Number(pkg.packageId),
                packageName: pkg.name || "Gói dịch vụ",
                packageDescription: pkg.description ?? undefined,
                durationMinutes,
                packagePrice: hasDiscount ? original : base,
                finalPrice,
                hasDiscount,
                discountScope: hasDiscount ? pkg.discountScope ?? null : null,
                discountType: hasDiscount ? pkg.discountType ?? null : null,
                discountValue: hasDiscount ? Number(pkg.discountValue ?? 0) : 0,
                discountAmount: hasDiscount ? original - finalPrice : 0,
                initialBookingType,
            });
        }
        catch (e: any) {
            if (identity.current === owner)
                Alert.alert("Không thể đặt lại", errorMessage(e, "Vui lòng thử lại."));
        }
        finally {
            rebookLock.current = false;
            setRebookingId(null);
        }
    };
    const reviewMode = activeTab === "reviews";
    const selectedType = TYPE_OPTIONS.find(t => t.id === activeType)!;
    const currentReview = reviewBooking ? reviewResults[String(reviewBooking.bookingId)] : undefined;
    return (<UserLayout
        backgroundColor="#F4F7FA"
        keyboardAvoiding={false}
    >
        <View className="flex-1 bg-[#F4F7FA]">
            <UserScreenHeader
                title="Lịch sử đặt dịch vụ"
                showBack={false}
                onFavoritePress={() => navigation.getParent()?.navigate("UserFavorites")}
                onNotificationPress={() => setNotificationVisible(true)}
            />
            {/* Search and booking-type filter */}
            <View className="border-b border-[#DCE5F1] bg-white px-3 pt-2">
                <View className="flex-row items-center gap-2">
                    <View
                        className="h-10 min-w-0 flex-1 flex-row items-center gap-2 rounded-lg border border-[#DCE5F1] bg-[#F8FAFC] px-2.5"
                    >
                        <Search
                            size={15}
                            color={C.teal}
                        />
                        <TextInput
                            value={search}
                            onChangeText={setSearch}
                            placeholder="Tìm mã đơn, dịch vụ..."
                            placeholderTextColor="#94A3B8"
                            className="min-w-0 flex-1 p-0 text-[12px] text-[#334155]"
                        />
                        {!!search && <Pressable
                            onPress={() => setSearch("")}
                            hitSlop={6}
                            accessibilityLabel="Xóa tìm kiếm"
                        >
                            <X
                                size={14}
                                color={C.muted}
                            />
                        </Pressable>}
                    </View>
                    <Pressable
                        onPress={() => setTypeMenuOpen(true)}
                        accessibilityLabel="Lọc loại đặt dịch vụ"
                        accessibilityRole="button"
                        className="h-10 flex-row items-center gap-1.5 rounded-lg bg-[#2F416D] px-2.5"
                    >
                        <SlidersHorizontal
                            size={14}
                            color="white"
                        />
                        <Text className="text-[11px] font-medium text-white">{selectedType.label}</Text>
                        <ChevronDown
                            size={13}
                            color="white"
                        />
                    </Pressable>
                </View>
                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    keyboardShouldPersistTaps="handled"
                    className="mt-1"
                >
                    {TABS.map(tab => {
                        const active = activeTab === tab.id;
                        return <Pressable
                            key={tab.id}
                            onPress={() => setActiveTab(tab.id)}
                            accessibilityRole="tab"
                            accessibilityState={{ selected: active }}
                            className={`mr-3 border-b-2 px-1 py-3 ${active ? "border-[#2F416D]" : "border-transparent"}`}
                        >
                            <Text className={`text-[12px] ${active ? "font-semibold text-[#2F416D]" : "text-[#64748B]"}`}>{tab.label} ({count(tab.id)})</Text>
                        </Pressable>;
                    })}
                </ScrollView>
            </View>
            {/* Review subtabs */}
            {reviewMode && <View className="gap-1.5 px-2.5 pt-2">
                <View className="flex-row gap-1 rounded-lg border border-[#DCE5F1] bg-white p-1">
                    {([{ id: "unrated", label: "Chưa đánh giá" }, { id: "rated", label: "Đã đánh giá" }] as const).map(t => <Pressable
                        key={t.id}
                        onPress={() => setReviewTab(t.id)}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: reviewTab === t.id }}
                        className={`min-h-[34px] flex-1 items-center justify-center rounded-md ${reviewTab === t.id ? "bg-[#2F416D]" : "bg-white"}`}
                    >
                        <Text className={`text-[12px] font-medium ${reviewTab === t.id ? "text-white" : "text-[#64748B]"}`}>{t.label} ({reviewCounts[t.id]})</Text>
                    </Pressable>)}
                </View>
                {reviewCounts.loading > 0 && !loading && <View className="flex-row items-center gap-2 rounded-md bg-white px-2.5 py-2">
                    <ActivityIndicator
                        size="small"
                        color={C.teal}
                    />
                    <Text className="flex-1 text-[11px] text-[#64748B]">Đang xác minh {reviewCounts.loading} đơn dịch vụ...</Text>
                </View>}
                {reviewCounts.error + reviewCounts.conflict > 0 && <View
                    className="flex-row items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-2"
                >
                    <AlertCircle
                        size={15}
                        color={C.amber}
                    />
                    <Text className="flex-1 text-[11px] text-amber-700">{reviewCounts.error + reviewCounts.conflict} đơn chưa xác minh được đánh giá.</Text>
                    <Pressable onPress={retryReviews}>
                        <Text className="text-[11px] font-semibold text-[#2F416D]">Tải lại</Text>
                    </Pressable>
                </View>}
            </View>}
            {loading ? <BookingSkeleton count={4} /> : error ? (<View className="flex-1 items-center justify-center px-6">
                <AlertCircle
                    size={28}
                    color={C.red}
                />
                <Text className="mt-2 text-center text-[12px] text-[#64748B]">{error}</Text>
                <Pressable
                    onPress={() => void loadBookings()}
                    className="mt-3 rounded-md bg-[#2F416D] px-4 py-2.5"
                >
                    <Text className="text-[12px] text-white">Thử lại</Text>
                </Pressable>
            </View>) : <FlatList
                ref={listRef}
                data={filtered}
                keyExtractor={b => String(b.bookingId)}
                initialNumToRender={6}
                maxToRenderPerBatch={6}
                windowSize={5}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ padding: 8, paddingBottom: 24, flexGrow: 1 }}
                refreshControl={<RefreshControl
                    refreshing={refreshing}
                    onRefresh={() => void loadBookings(true)}
                    tintColor={C.navy}
                />}
                ListEmptyComponent={reviewMode && reviewCounts.loading > 0 ? <BookingSkeleton count={2} /> : <View className="items-center rounded-lg border border-[#DCE5F1] bg-white px-4 py-10">
                    <FileText
                        size={28}
                        color="#94A3B8"
                    />
                    <Text className="mt-2 text-[13px] font-medium text-[#2F416D]">Không có đơn dịch vụ phù hợp</Text>
                    <Text className="mt-1 text-center text-[11px] text-[#64748B]">
                        {reviewMode && reviewCounts.error + reviewCounts.conflict > 0 ? "Vui lòng tải lại để xác minh các đơn còn lại." : "Bạn có thể thay đổi bộ lọc hoặc từ khóa tìm kiếm."}
                    </Text>
                </View>}
                renderItem={({ item: b }) => <BookingCard
                    booking={b}
                    review={reviewResults[String(b.bookingId)]}
                    refund={refundResults[String(b.bookingId)]}
                    now={now}
                    reviewMode={reviewMode}
                    showStatus={activeTab === "all"}
                    rebookingId={rebookingId}
                    onOpen={() => openDetail(b)}
                    onOpenProvider={() => openProvider(b)}
                    onCancel={() => openDetail(b)}
                    onConfirm={() => openDetail(b)}
                    onPayment={() => {
                        if (canPay(b))
                            setPaymentBookingId(Number(b.bookingId));
                    }}
                    onComplaint={() => openComplaint(b)}
                    onReview={() => openReview(b)}
                    onRebook={() => void handleRebook(b)}
                    onRetryReview={retryReviews}
                    onRetryRefund={() => setRefundVersion(v => v + 1)}
                />}
            />}
            <Modal
                visible={typeMenuOpen}
                transparent
                animationType="fade"
                onRequestClose={() => setTypeMenuOpen(false)}
            >
                <View className="flex-1 justify-center bg-black/30 px-6">
                    <Pressable
                        className="absolute inset-0"
                        onPress={() => setTypeMenuOpen(false)}
                        accessibilityLabel="Đóng bộ lọc"
                    />
                    <View className="rounded-xl border border-[#DCE5F1] bg-white p-2">
                        <View className="flex-row items-center justify-between border-b border-slate-100 px-2 py-2">
                            <Text className="text-[14px] font-semibold text-[#2F416D]">Loại đặt dịch vụ</Text>
                            <Pressable
                                onPress={() => setTypeMenuOpen(false)}
                                hitSlop={8}
                            >
                                <X
                                    size={18}
                                    color={C.muted}
                                />
                            </Pressable>
                        </View>
                        {TYPE_OPTIONS.map(({ id, label, Icon }) => <Pressable
                            key={id}
                            onPress={() => {
                                setActiveType(id);
                                setTypeMenuOpen(false);
                            }}
                            className={`mt-1 min-h-[43px] flex-row items-center gap-2.5 rounded-md px-3 ${activeType === id ? "bg-[#EDF3FB]" : "bg-white"}`}
                        >
                            <Icon
                                size={17}
                                color={C.navy}
                            />
                            <Text className="flex-1 text-[13px] text-[#2F416D]">{label}</Text>
                            {activeType === id && <Check
                                size={16}
                                color={C.navy}
                            />}
                        </Pressable>)}
                    </View>
                </View>
            </Modal>
            <ComplaintModal
                booking={complaintBooking}
                onSuccess={() => {
                    setComplaintBooking(null);
                    void loadBookings(true);
                }}
                onClose={() => setComplaintBooking(null)}
            />
            <PaymentQrModal
                open={paymentBookingId !== null}
                bookingId={paymentBookingId}
                onPaid={() => {
                    setPaymentBookingId(null);
                    void loadBookings(true);
                }}
                onClose={() => setPaymentBookingId(null)}
            />
            {reviewBooking && <ReviewModal
                key={reviewBooking.bookingId}
                booking={reviewBooking}
                eligible={reviewState(currentReview, now) === "unrated"}
                remainingLabel={formatReviewRemaining(getReviewRemainingMs(currentReview?.eligibility, now))}
                onClose={() => setReviewBooking(null)}
                onConflict={retryReviews}
                onSuccess={(data: ReviewResponse) => {
                    if (identity.current !== customerId)
                        return;
                    const id = String(reviewBooking.bookingId);
                    setReviewResults(prev => ({ ...prev, [id]: { state: "rated", data, justSubmitted: true } }));
                    setReviewBooking(null);
                    setActiveTab("reviews");
                    setReviewTab("rated");
                }}
            />}
            <UserNotificationModal
                visible={notificationVisible}
                onClose={() => setNotificationVisible(false)}
                sections={[]}
            />
        </View>
    </UserLayout>);
}
function BookingSkeleton({ count = 4 }: {
    count?: number;
}) {
    const opacity = useRef(new Animated.Value(0.45)).current;
    useEffect(() => {
        const animation = Animated.loop(Animated.sequence([
            Animated.timing(opacity, { toValue: 0.95, duration: 700, useNativeDriver: true, isInteraction: false }),
            Animated.timing(opacity, { toValue: 0.45, duration: 700, useNativeDriver: true, isInteraction: false }),
        ]));
        animation.start();
        return () => animation.stop();
    }, [opacity]);
    return <Animated.View
        style={{ opacity }}
        accessible={false}
        className="gap-2 p-2"
    >
        {Array.from({ length: count }, (_, i) => <View
            key={i}
            className="rounded-lg border border-[#DCE5F1] bg-white p-3"
        >
            <View className="flex-row items-center gap-2">
                <View className="h-6 w-6 rounded-full bg-slate-200" />
                <View className="h-3 w-28 rounded bg-slate-200" />
                <View className="flex-1" />
                <View className="h-3 w-14 rounded bg-slate-200" />
            </View>
            <View className="mt-2 flex-row gap-2.5">
                <View className="h-20 w-20 rounded-lg bg-slate-200" />
                <View className="flex-1 justify-center gap-2">
                    <View className="h-2.5 w-24 rounded bg-slate-200" />
                    <View className="h-3 w-4/5 rounded bg-slate-200" />
                    <View className="h-3 w-3/5 rounded bg-slate-200" />
                    <View className="h-3 w-20 self-end rounded bg-slate-200" />
                </View>
            </View>
            <View className="mt-3 flex-row justify-end gap-2">
                <View className="h-7 w-20 rounded bg-slate-200" />
                <View className="h-7 w-16 rounded bg-slate-200" />
            </View>
        </View>)}
    </Animated.View>;
}
function ActionButton({ icon: Icon, label, onPress, variant = "outline", disabled = false, busy = false }: any) {
    const colors = variant === "primary" ? "border-[#2F416D] bg-[#2F416D]" : variant === "danger" ? "border-[#F2D5D8] bg-[#FFF5F5]" : "border-[#DCE5F1] bg-white";
    const color = variant === "primary" ? "white" : variant === "danger" ? "#B45359" : C.navy;
    return <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: disabled || busy }}
        disabled={disabled || busy}
        onPress={onPress}
        className={`min-h-[32px] shrink-0 flex-row items-center justify-center gap-1 rounded-md border px-2.5 ${colors} ${disabled || busy ? "opacity-50" : ""}`}
    >
        {busy ? <ActivityIndicator
            size="small"
            color={color}
        /> : <Icon
            size={13}
            color={color}
            strokeWidth={1.8}
        />}
        <Text
            className="text-[11px] font-medium"
            style={{ color }}
        >{label}</Text>
    </Pressable>;
}
function BookingCard({ booking: b, review, refund, now, reviewMode, showStatus, rebookingId, onOpen, onOpenProvider, onCancel, onConfirm, onPayment, onReview, onComplaint, onRebook, onRetryReview, onRetryRefund }: any) {
    const status = normalizeStatus(b.status), cfg = getStatusConfig(status), rState = reviewState(review, now);
    const refundTag = refundDisplay(b, refund);
    const avatar = resolveImageUrl(b.providerAvatar || b.providerAvatarUrl), image = resolveImageUrl(b.serviceImage || b.serviceImageUrl || b.serviceImages?.[0]);
    const scheduled = upper(b.bookingType) === "SCHEDULED", TypeIcon = scheduled ? CalendarDays : Zap, typeColor = scheduled ? "#0F766E" : C.blue;
    const showCancel = canCancel(b), showPayment = canPay(b), showConfirm = status === "waiting_confirmation", showComplaint = canComplain(b, now), showReview = status === "completed" && rState === "unrated", showRebook = ["completed", "cancelled", "boom"].includes(status);
    const hasActions = showCancel || showPayment || showConfirm || showComplaint || showReview || showRebook;
    const remaining = getReviewRemainingMs(review?.eligibility, now);
    return <View className="mb-2 overflow-hidden rounded-xl border border-[#DCE5F1] bg-white">
        <View className="gap-2 px-2.5 pb-2.5 pt-2">
            {/* Provider is a separate link, not nested in the booking link. */}
            <View className="flex-row items-center justify-between gap-2">
                <Pressable
                    onPress={onOpenProvider}
                    disabled={!validId(b.providerId)}
                    accessibilityRole="button"
                    accessibilityLabel={`Xem cửa hàng ${b.providerName || "Nhà cung cấp"}`}
                    className="min-w-0 flex-1 flex-row items-center gap-1.5"
                >
                    {avatar ? <Image
                        source={{ uri: avatar }}
                        className="h-6 w-6 rounded-full border border-[#DCE5F1]"
                        resizeMode="cover"
                    /> : <View
                        className="h-6 w-6 items-center justify-center rounded-full border border-[#DCE5F1] bg-[#EAF0F9]"
                    >
                        <Text className="text-[10px] font-semibold text-[#2F416D]">{b.providerName?.charAt(0)?.toUpperCase() || "N"}</Text>
                    </View>}
                    <Text
                        numberOfLines={1}
                        className="min-w-0 shrink text-[11px] font-semibold text-[#2F416D]"
                    >{b.providerName || "Nhà cung cấp"}</Text>
                    <ChevronRight
                        size={12}
                        color="#94A3B8"
                    />
                </Pressable>
                <View className="max-w-[45%] shrink-0 items-end">
                    {showStatus ? (
                        <Text
                            className="text-right text-[11px] font-semibold"
                            style={{ color: cfg.color }}
                        >
                            {cfg.label}
                        </Text>
                    ) : status === "cancelled" && !!refundTag && !reviewMode ? (
                        <Pressable
                            disabled={refund?.state !== "error"}
                            onPress={onRetryRefund}
                        >
                            <Text
                                className="text-right text-[11px] font-semibold"
                                style={{ color: refundTag.color }}
                            >
                                {refundTag.label}
                            </Text>
                        </Pressable>
                    ) : null}
                </View>
            </View>
            {/* Booking code + date, service + package, booking type + price. */}
            <Pressable
                onPress={onOpen}
                accessibilityRole="button"
                accessibilityLabel={`Xem chi tiết đơn ${b.bookingId}`}
                className="flex-row items-center gap-2.5"
            >
                <View
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-[#E4EAF2] bg-[#F1F5F9]"
                >
                    {image ? <Image
                        source={{ uri: image }}
                        resizeMode="cover"
                        className="h-full w-full"
                    /> : <View className="flex-1 items-center justify-center">
                        <FileText
                            size={24}
                            color="#94A3B8"
                        />
                    </View>}
                </View>
                <View className="min-w-0 flex-1 gap-0.5">
                    <View className="flex-row items-center gap-1">
                        <Text className="text-[11px] font-semibold text-[#2F416D]">#{b.bookingId}</Text>
                        <Text
                            numberOfLines={1}
                            className="min-w-0 shrink text-[10px] text-[#8A98AC]"
                        >· {formatDate(b.createdAt || b.scheduledTime)}</Text>
                    </View>
                    <Text
                        numberOfLines={2}
                        className="text-[13px] font-semibold leading-[17px] text-[#2F416D]"
                    >{b.serviceName || "Dịch vụ"}</Text>
                    {!!b.packageName && <Text
                        numberOfLines={1}
                        className="text-[11px] font-medium leading-[15px] text-[#64748B]"
                    >{b.packageName}</Text>}
                    <View className="mt-0.5 flex-row items-center gap-1">
                        <TypeIcon
                            size={12}
                            color={typeColor}
                        />

                        <Text
                            className="text-[10px] font-semibold"
                            style={{ color: typeColor }}
                        >
                            {scheduled ? "Đặt lịch hẹn" : "Đặt ngay"}
                        </Text>

                        {scheduled && (
                            <Text
                                numberOfLines={1}
                                className="min-w-0 shrink text-[10px] text-[#71829E]"
                            >
                                · {formatTime(b.scheduledTime)}, {formatDate(b.scheduledTime)}
                            </Text>
                        )}
                    </View>

                    <Text className="self-end text-[14px] font-semibold text-[#2F416D]">
                        {formatVND(getBookingTotal(b))}
                    </Text>
                    {scheduled && <Text className="text-[10px] leading-[13px] text-[#71829E]">{formatTime(b.scheduledTime)} · {formatDate(b.scheduledTime)}</Text>}
                </View>
            </Pressable>
        </View>
        {/* Review tab has its own footer, exactly one review state at a time. */}
        {reviewMode ? rState === "rated" && review?.data ? <ReviewSummary data={review.data} /> : rState === "unrated" ? <View className="flex-row items-center gap-2 border-t border-[#EDF0F4] bg-[#FAFBFD] px-2.5 py-2">
            <Clock3
                size={13}
                color={remaining !== null && remaining <= 86400000 ? C.amber : C.teal}
            />
            <Text
                className="min-w-0 flex-1 text-[10px] leading-[14px]"
                style={{ color: remaining !== null && remaining <= 86400000 ? C.amber : C.muted }}
            >{formatReviewRemaining(remaining)}</Text>
            <ActionButton
                icon={FileText}
                label="Viết đánh giá"
                variant="primary"
                onPress={onReview}
            />
        </View> : null : <>
            {status === "completed" && rState === "loading" && <View className="flex-row items-center gap-1.5 px-2.5 pb-1">
                <ActivityIndicator
                    size="small"
                    color={C.teal}
                />
                <Text className="text-[10px] text-[#64748B]">Đang kiểm tra đánh giá...</Text>
            </View>}
            {status === "completed" && (rState === "error" || rState === "conflict") && <Pressable
                onPress={onRetryReview}
                className="px-2.5 pb-1"
            >
                <Text className="text-[10px] text-amber-700">Chưa xác minh đánh giá · Tải lại</Text>
            </Pressable>}
            {hasActions && <View
                className="flex-row flex-wrap justify-end gap-1.5 border-t border-[#EDF0F4] bg-[#FAFBFD] px-2.5 py-1.5"
            >
                {showCancel && <ActionButton
                    icon={X}
                    label="Hủy đơn"
                    variant="danger"
                    onPress={onCancel}
                />}
                {showPayment && <ActionButton
                    icon={CreditCard}
                    label="Thanh toán ngay"
                    variant="primary"
                    onPress={onPayment}
                />}
                {showConfirm && <ActionButton
                    icon={CheckCircle2}
                    label="Xác nhận hoàn thành"
                    variant="primary"
                    onPress={onConfirm}
                />}
                {showComplaint && <ActionButton
                    icon={AlertCircle}
                    label="Khiếu nại"
                    variant="danger"
                    onPress={onComplaint}
                />}
                {showReview && <ActionButton
                    icon={FileText}
                    label="Viết đánh giá"
                    onPress={onReview}
                />}
                {showRebook && <ActionButton
                    icon={RefreshCw}
                    label={rebookingId === Number(b.bookingId) ? "Đang tải..." : "Đặt lại"}
                    variant="primary"
                    busy={rebookingId === Number(b.bookingId)}
                    disabled={rebookingId !== null}
                    onPress={onRebook}
                />}
            </View>}
        </>}
    </View>;
}
function ReviewSummary({ data }: {
    data: ReviewResponse;
}) {
    const [expanded, setExpanded] = useState(false);
    const [hasMore, setHasMore] = useState(false);
    const [replyOpen, setReplyOpen] = useState(false);
    const [imagesOpen, setImagesOpen] = useState(false);
    const [index, setIndex] = useState<number | null>(null);
    const images = (Array.isArray(data.imageUrls) ? data.imageUrls : []).map(resolveImageUrl).filter((url): url is string => !!url);
    const comment = data.comment || "Không có nội dung đánh giá";
    return <View className="gap-1.5 border-t border-[#EDF0F4] bg-[#FAFBFD] px-2.5 py-2">
        <View className="flex-row items-center justify-between gap-2">
            <View className="flex-row items-center gap-0.5">
                {[1, 2, 3, 4, 5].map(n => <Star
                    key={n}
                    size={13}
                    color={n <= Number(data.rating) ? "#F59E0B" : "#CBD5E1"}
                    fill={n <= Number(data.rating) ? "#F59E0B" : "transparent"}
                />)}
            </View>
            <Text className="text-[10px] text-[#94A3B8]">{formatDate(data.createdAt)}</Text>
        </View>
        <View className="relative">
            {/* Measure full text without occupying visible layout. */}
            {!expanded && <Text
                accessible={false}
                importantForAccessibility="no-hide-descendants"
                className="absolute left-0 right-0 top-0 text-[11px] leading-[17px] opacity-0"
                onTextLayout={event => setHasMore(event.nativeEvent.lines.length > 2)}
            >{comment}</Text>}
            <Text
                numberOfLines={expanded ? undefined : 2}
                className="text-[11px] leading-[17px] text-[#475569]"
            >{comment}</Text>
        </View>
        {(hasMore || expanded) && <Pressable
            onPress={() => setExpanded(v => !v)}
            accessibilityState={{ expanded }}
        >
            <Text className="text-[10px] font-semibold text-[#2F416D]">{expanded ? "Thu gọn" : "Xem thêm"}</Text>
        </Pressable>}
        {images.length > 0 && <View>
            <Pressable
                onPress={() => setImagesOpen(v => !v)}
                accessibilityState={{ expanded: imagesOpen }}
                className="min-h-[24px] flex-row items-center gap-1.5"
            >
                <Images
                    size={13}
                    color={C.muted}
                />
                <Text className="flex-1 text-[11px] text-[#64748B]">{images.length} ảnh đính kèm</Text>
                <Text className="text-[10px] font-semibold text-[#2F416D]">{imagesOpen ? "Ẩn ảnh" : "Xem ảnh"}</Text>
                <ChevronDown
                    size={13}
                    color={C.teal}
                    style={{ transform: [{ rotate: imagesOpen ? "180deg" : "0deg" }] }}
                />
            </Pressable>
            {imagesOpen && <View className="mt-1 flex-row flex-wrap gap-1.5 border-t border-slate-100 pt-1.5">
                {images.map((url, i) => <Pressable
                    key={`${url}-${i}`}
                    onPress={() => setIndex(i)}
                    accessibilityLabel={`Xem ảnh đánh giá ${i + 1}`}
                >
                    <Image
                        source={{ uri: url }}
                        className="h-10 w-10 rounded-md border border-[#DCE5F1]"
                        resizeMode="cover"
                    />
                </Pressable>)}
            </View>}
        </View>}
        {!!data.reply && <View>
            <Pressable
                onPress={() => setReplyOpen(v => !v)}
                accessibilityState={{ expanded: replyOpen }}
                className="min-h-[24px] flex-row items-center gap-1.5"
            >
                <MessageSquare
                    size={13}
                    color={C.muted}
                />
                <Text className="flex-1 text-[11px] font-medium text-[#64748B]">Phản hồi nhà cung cấp</Text>
                <ChevronDown
                    size={13}
                    color={C.teal}
                    style={{ transform: [{ rotate: replyOpen ? "180deg" : "0deg" }] }}
                />
            </Pressable>
            {replyOpen && <View className="mt-1 rounded-r-md border-l-2 border-[#CBD5E1] bg-white px-2.5 py-2">
                <Text className="text-[11px] leading-[17px] text-[#475569]">{data.reply}</Text>
                {!!data.replyAt && <Text className="mt-1 text-[10px] text-[#94A3B8]">{formatDate(data.replyAt)}</Text>}
            </View>}
        </View>}
        <Modal
            visible={index !== null && index < images.length}
            transparent
            animationType="fade"
            onRequestClose={() => setIndex(null)}
        >
            <SafeAreaView
                edges={["top", "bottom"]}
                className="flex-1 bg-black/95"
            >
                <View className="flex-row items-center justify-between px-4 py-3">
                    <Text className="text-[13px] font-semibold text-white">Ảnh đánh giá dịch vụ</Text>
                    <Pressable
                        onPress={() => setIndex(null)}
                        hitSlop={8}
                        accessibilityLabel="Đóng ảnh"
                    >
                        <X
                            size={23}
                            color="white"
                        />
                    </Pressable>
                </View>
                {index !== null && images[index] && <>
                    <View className="min-h-0 flex-1 items-center justify-center">
                        <Image
                            source={{ uri: images[index] }}
                            className="h-full w-full"
                            resizeMode="contain"
                        />
                    </View>
                    <View className="flex-row items-center justify-center gap-5 py-3">
                        <Pressable
                            disabled={index === 0}
                            onPress={() => setIndex(v => Math.max(0, (v ?? 0) - 1))}
                            className={`p-2 ${index === 0 ? "opacity-30" : ""}`}
                        >
                            <Text className="text-white">Trước</Text>
                        </Pressable>
                        <Text className="text-white">{index + 1}/{images.length}</Text>
                        <Pressable
                            disabled={index === images.length - 1}
                            onPress={() => setIndex(v => Math.min(images.length - 1, (v ?? 0) + 1))}
                            className={`p-2 ${index === images.length - 1 ? "opacity-30" : ""}`}
                        >
                            <Text className="text-white">Sau</Text>
                        </Pressable>
                    </View>
                </>}
            </SafeAreaView>
        </Modal>
    </View>;
}
type ReviewFile = {
    uri: string;
    name: string;
    type: string;
};
function ReviewModal({ booking, eligible, remainingLabel, onClose, onSuccess, onConflict }: any) {
    const { user } = useAuth();
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState("");
    const [files, setFiles] = useState<ReviewFile[]>([]);
    const [busy, setBusy] = useState(false);
    const [picking, setPicking] = useState(false);
    const [error, setError] = useState("");
    const lock = useRef(false);
    const choose = async () => {
        if (lock.current)
            return;
        lock.current = true;
        setPicking(true);
        try {
            const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!permission.granted) {
                setError("Vui lòng cho phép truy cập thư viện ảnh.");
                return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"] as any, allowsMultipleSelection: true, quality: 0.85 });
            if (!result.canceled)
                setFiles(prev => {
                    const map = new Map(prev.map(f => [f.uri, f]));
                    result.assets.forEach((a, i) => map.set(a.uri, {
                        uri: a.uri,
                        name: a.fileName ?? `review-${Date.now()}-${i}.jpg`,
                        type: a.mimeType ?? "image/jpeg"
                    }));
                    return Array.from(map.values());
                });
        }
        catch {
            setError("Không thể chọn ảnh.");
        }
        finally {
            lock.current = false;
            setPicking(false);
        }
    };
    const submit = async () => {
        if (lock.current)
            return;
        if (!eligible || normalizeStatus(booking.status) !== "completed") {
            setError("Đơn chưa đủ điều kiện đánh giá hoặc trạng thái chưa được xác minh.");
            return;
        }
        lock.current = true;
        setBusy(true);
        setError("");
        try {
            const id = Number(booking.bookingId);
            const fresh = await loadBookingDetail(id);
            if (!user?.authId || Number(fresh.customerId) !== Number(user.authId) || upper(fresh.status) !== "COMPLETED") {
                onConflict();
                throw new Error("Đơn không đủ điều kiện đánh giá.");
            }
            const eligibility = await getReviewEligibility(id);
            if (!eligibility.canReview || eligibility.reviewed || eligibility.reviewExpired) {
                onConflict();
                throw new Error(eligibility.reviewExpired ? "Đã hết thời hạn đánh giá." : "Đơn không còn đủ điều kiện đánh giá.");
            }
            const data = await createReview({ bookingId: Number(booking.bookingId), rating, comment: comment.trim(), images: files });
            onSuccess(data);
        }
        catch (err: any) {
            setError(err?.response?.data?.message || err?.message || "Không thể gửi đánh giá. Vui lòng thử lại.");
            if (err?.response?.status === 409)
                onConflict();
        }
        finally {
            lock.current = false;
            setBusy(false);
        }
    };
    return <Modal
        visible
        transparent
        animationType="slide"
        onRequestClose={() => {
            if (!lock.current)
                onClose();
        }}
    >
        <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
            <SafeAreaView
                edges={["top", "bottom"]}
                className="flex-1 justify-end bg-black/40"
            >
                <View
                    className="max-h-[90%] rounded-t-[24px] bg-white p-4"
                    style={{ flexShrink: 1 }}
                >
                    <View className="flex-row items-center justify-between border-b border-slate-100 pb-3">
                        <Text className="text-[17px] font-semibold text-[#2F416D]">Đánh giá dịch vụ</Text>
                        <Pressable
                            disabled={busy || picking}
                            onPress={onClose}
                        >
                            <X
                                size={20}
                                color="#64748B"
                            />
                        </Pressable>
                    </View>
                    <ScrollView
                        keyboardShouldPersistTaps="handled"
                        style={{ flexShrink: 1, flexGrow: 0 }}
                    >
                        <Text className="mt-3 text-[12px] font-normal text-[#172033]">{booking.serviceName} • #{booking.bookingId}</Text>
                        <Text className="mt-1 text-[11px] text-slate-500">{booking.packageName}</Text>
                        {!!remainingLabel && <Text className="mt-2 text-[11px] text-[#587C8D]">{remainingLabel}</Text>}
                        <Text className="mt-3 text-center text-[13px] font-medium text-[#2F416D]">Bạn hài lòng với dịch vụ như thế nào?</Text>
                        <View className="mt-2 flex-row justify-center">
                            {[1, 2, 3, 4, 5].map(n => <Pressable
                                key={n}
                                disabled={busy}
                                onPress={() => setRating(n)}
                                accessibilityLabel={`${n} sao`}
                                className="p-2"
                            >
                                <Star
                                    size={30}
                                    color="#F59E0B"
                                    fill={n <= rating ? "#F59E0B" : "transparent"}
                                />
                            </Pressable>)}
                        </View>
                        <Text className="mb-3 text-center text-[12px] font-medium text-amber-700">
                            {["", "Rất không hài lòng", "Không hài lòng", "Bình thường", "Hài lòng", "Rất hài lòng"][rating]}
                        </Text>
                        <Text className="mb-1 text-[12px] font-medium text-[#2F416D]">Nội dung đánh giá (không bắt buộc)</Text>
                        <TextInput
                            editable={!busy}
                            value={comment}
                            onChangeText={setComment}
                            placeholder="Chia sẻ trải nghiệm của bạn..."
                            placeholderTextColor="#94A3B8"
                            multiline
                            textAlignVertical="top"
                            className="min-h-[100px] rounded-xl border border-slate-200 p-3 text-[12px] text-[#172033]"
                        />
                        <Text className="mb-2 mt-3 text-[11px] font-normal text-slate-500">Ảnh đánh giá ({files.length})</Text>
                        <View className="flex-row flex-wrap">
                            {files.map(f => <View
                                key={f.uri}
                                className="mb-2 mr-2 h-16 w-16"
                            >
                                <Image
                                    source={{ uri: f.uri }}
                                    className="h-full w-full rounded-lg"
                                />
                                <Pressable
                                    disabled={busy || picking}
                                    onPress={() => setFiles(prev => prev.filter(x => x.uri !== f.uri))}
                                    className="absolute right-0 top-0 rounded-full bg-black/60 p-1"
                                >
                                    <X
                                        size={12}
                                        color="white"
                                    />
                                </Pressable>
                            </View>)}
                            <Pressable
                                disabled={busy || picking}
                                onPress={() => void choose()}
                                className="h-16 w-16 items-center justify-center rounded-lg border border-dashed border-slate-300"
                            >
                                <Text className="text-xl text-slate-500">+</Text>
                                <Text className="text-[10px] text-slate-500">Thêm ảnh</Text>
                            </Pressable>
                        </View>
                        {!!error && <Text className="mt-2 text-[11px] text-rose-600">{error}</Text>}
                        {!eligible && <Text className="mt-2 text-[11px] text-amber-700">Trạng thái đánh giá chưa được xác minh. Vui lòng đóng và kiểm tra lại.</Text>}
                    </ScrollView>
                    <Pressable
                        disabled={busy || picking || !eligible}
                        onPress={() => void submit()}
                        className={`mt-3 h-[48px] items-center justify-center rounded-xl ${busy || picking || !eligible ? "bg-slate-400" : "bg-[#2F416D]"}`}
                    >
                        <Text className="text-[13px] font-semibold text-white">
                            {busy ? "Đang gửi..." : "Gửi đánh giá"}
                        </Text>
                    </Pressable>
                </View>
            </SafeAreaView>
        </KeyboardAvoidingView>
    </Modal>;
}
