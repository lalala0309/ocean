import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, FlatList, Image, Linking, Pressable, RefreshControl, ScrollView, Text, View } from "react-native";
import { ChevronDown, ChevronUp, ChevronRight, FileText, ImageOff, MessageSquareText } from "lucide-react-native";
import { useIsFocused } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { UserStackParamList } from "../../navigation/types";
import { useAuth } from "../../hooks/useAuth";
import { getMyComplaints } from "../../api/ComplaintApi";
import { getCustomerBookings } from "../../api/BookingApi";

import ComplaintDetailModal from "../../components/complaint/ComplaintDetailModal";
import EvidenceViewer, { type EvidencePreview } from "../../components/profile/EvidenceViewer";
import { ProfilePage, Button, Notice, SearchBox, EmptyState, ListSkeleton, CARD, TEAL, dateTime, dateValue, normalizeSearch, validId, accountAssetUrl } from "../../components/profile/ProfileUi";

type AccountRecord = Record<string, any>;
type Props = NativeStackScreenProps<UserStackParamList, "UserComplaints">;
const STATUS: Record<string, [string, string, string]> = {
    PENDING: ["Chờ xử lý", "#B45309", "pending"],
    UNDER_REVIEW: ["Đang xem xét", "#2563EB", "review"],
    RESOLVED: ["Đã giải quyết", "#059669", "finished"],
    REJECTED: ["Đã từ chối", "#DC2626", "finished"],
    CANCELLED: ["Đã hủy", "#64748B", "finished"],
    CLOSED: ["Đã đóng", "#64748B", "finished"],
};
const FILTERS = [["all", "Tất cả"], ["pending", "Chờ xử lý"], ["review", "Đang xem xét"], ["finished", "Đã kết thúc"]];
const status = (r: AccountRecord) => STATUS[String(r.status || "").toUpperCase()] ?? [r.status || "Chưa xác định", "#64748B", "other"];
const match = (r: AccountRecord, f: string) => f === "all" || status(r)[2] === f;
function roleLabel(value: any): string {
    const r = String(value || "").toUpperCase();
    if (r.includes("CUSTOMER")) return "Bạn";
    if (r.includes("PROVIDER")) return "Nhà cung cấp";
    if (r.includes("STAFF")) return "Nhân viên hỗ trợ";
    if (r.includes("ADMIN")) return "Bộ phận hỗ trợ Ocean";
    return "Chưa xác định";
}
// Giữ kích thước cố định để ảnh tải muộn không làm nhảy bố cục.
function Skeleton({ width = "100%", height = 12 }: {
    width?: number | `${number}%`;
    height?: number;
}) {
    return <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={{ width, height, borderRadius: 4, backgroundColor: "#E2E8F0" }} />;
}

const SkeletonPhoto = memo(function SkeletonPhoto({ url, size = 64, round = false, pending = false }: {
    url?: string | null;
    size?: number;
    round?: boolean;
    pending?: boolean;
}) {
    const uri = url ? accountAssetUrl(url) : undefined;
    return <PhotoFrame key={uri || "empty"} uri={uri || undefined} size={size} round={round} pending={pending} />;
});

function PhotoFrame({ uri, size, round, pending }: {
    uri?: string; size: number; round: boolean; pending: boolean;
}) {
    const [state, setState] = useState<"loading" | "ready" | "error">("loading");
    const waiting = uri ? state === "loading" : pending;
    return (
        <View style={{ width: size, height: size, borderRadius: round ? size / 2 : 6, overflow: "hidden", backgroundColor: "#E2E8F0", alignItems: "center", justifyContent: "center" }}>
            {!waiting && (!uri || state === "error") && <ImageOff size={Math.min(20, size / 2)} color="#94A3B8" />}
            {!!uri && state !== "error" && (
                <Image source={{ uri }} resizeMode="cover"
                    style={{ position: "absolute", top: 0, left: 0, width: size, height: size, opacity: state === "ready" ? 1 : 0 }}
                    onLoad={() => setState("ready")}
                    onError={() => setState("error")}
                />
            )}
        </View>
    );
}

const Attachments = memo(function Attachments({ items, onPreview }: { items: any; onPreview: (p: EvidencePreview) => void }) {
    const attachments: { url: string; image: boolean; key: string }[] = (Array.isArray(items) ? items : []).flatMap((item: any, index: number) => {
        const url = accountAssetUrl(item?.fileUrl || item?.evidenceUrl || item?.url || item?.imageUrl);
        if (!url) return [];
        const type = String(item?.evidenceType || item?.type || item?.contentType || "").toUpperCase();
        return [{ url, image: /IMAGE|PHOTO/.test(type) || /\.(jpe?g|png|webp|gif)(?:\?|$)/i.test(url), key: `${item?.evidenceId ?? item?.replyEvidenceId ?? item?.id ?? "file"}-${index}` }];
    });
    const images = attachments.filter(x => x.image);
    const files = attachments.filter(x => !x.image);
    if (!attachments.length) return null;
    return (
        <View className="gap-2 border-t border-slate-200 pt-2">
            {!!images.length && <>
                <Text className="text-[11px] font-semibold text-[#587C8D]">Hình ảnh minh chứng ({images.length})</Text>
                <View className="flex-row flex-wrap gap-1.5">{images.map((a, i) => <Pressable key={a.key} onPress={() => onPreview({ images: images.map(x => x.url), index: i })} accessibilityLabel={`Xem ảnh minh chứng ${i + 1}`}><SkeletonPhoto url={a.url} size={56} /></Pressable>)}</View>
            </>}
            {!!files.length && <>
                <Text className="text-[11px] font-semibold text-[#587C8D]">Tệp minh chứng ({files.length})</Text>
                {files.map((a, i) => <Pressable key={a.key} className="flex-row items-center gap-2 rounded-md border border-slate-200 bg-white p-2" onPress={() => void Linking.openURL(a.url).catch(() => Alert.alert("Thông báo", "Không thể mở tệp minh chứng."))}><FileText size={15} color={TEAL} /><Text className="flex-1 text-[11px] text-[#2F416D]">Tệp đính kèm {i + 1}</Text><ChevronRight size={14} color={TEAL} /></Pressable>)}
            </>}
        </View>
    );
});
const Reply = memo(function Reply({ item, original = false, onPreview }: { item: AccountRecord; original?: boolean; onPreview: (p: EvidencePreview) => void }) {
    const role = original ? "Bạn" : roleLabel(item.responderRole);
    const mine = role === "Bạn";
    const heading = original ? "Khiếu nại ban đầu" : mine ? "Phản hồi bổ sung từ bạn" : role === "Chưa xác định" ? "Phản hồi xử lý" : `Phản hồi từ ${role.toLowerCase()}`;
    return (
        <View className={`w-[94%] gap-2 rounded-md border border-[#DCE5F1] p-2.5 ${mine ? "self-end border-r-[3px] border-r-[#2F416D] bg-[#EDF3F8]" : "self-start border-l-[3px] border-l-[#587C8D] bg-white"}`}>
            <Text className="text-[12px] font-semibold text-[#2F416D]">{heading}</Text>
            <Text className="text-[10px] text-[#647B8E]">{original ? "Người gửi: Bạn (khách hàng)" : `Người phản hồi: ${role}`} · {dateTime(item.createdAt)}</Text>
            <View className="gap-1 rounded-md border border-slate-200 bg-[#F8FAFC] p-2">
                <Text className="text-[10px] font-semibold text-[#587C8D]">{original ? "Nội dung khiếu nại" : "Nội dung phản hồi"}</Text>
                <Text className="text-[12px] leading-[18px] text-[#2F416D]">{(original ? item.description : (item.message || item.content || item.responseContent)) || "Không có nội dung."}</Text>
            </View>
            <Attachments items={item.evidences} onPreview={onPreview} />
        </View>
    );
});

export default function UserComplaintsScreen({ navigation }: Props) {
    const { user, accessToken } = useAuth();
    const customerId = validId(user?.authId);

    // Remount on session changes without using the token as a React key.
    const session = useRef({ token: accessToken, customerId, generation: 0 });
    if (session.current.token !== accessToken || session.current.customerId !== customerId) {
        session.current = { token: accessToken, customerId, generation: session.current.generation + 1 };
    }
    return (
        <ComplaintContent
            key={session.current.generation}
            navigation={navigation}
            customerId={customerId}
            accessToken={accessToken ?? null}
        />
    );
}

// =====================================================
// DATA AND REQUEST LIFECYCLE
// =====================================================

const COMPLAINT_CACHE_MS = 60_000;
const BOOKING_CACHE_MS = 120_000;

function ComplaintContent({ navigation, customerId, accessToken }: {
    navigation: Props["navigation"];
    customerId: number | null;
    accessToken: string | null;
}) {
    const focused = useIsFocused();
    const [records, setRecords] = useState<AccountRecord[]>([]);
    const [bookings, setBookings] = useState<Record<string, AccountRecord>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [bookingWarning, setBookingWarning] = useState(false);
    const [bookingsLoading, setBookingsLoading] = useState(false);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [count, setCount] = useState(10);
    const [expanded, setExpanded] = useState<number | null>(null);
    const [preview, setPreview] = useState<EvidencePreview | null>(null);
    const [detailId, setDetailId] = useState<number | null>(null);

    // Cache only within this mounted account screen, with the Web TTLs.
    const complaintCache = useRef<{ items: AccountRecord[]; savedAt: number } | null>(null);
    const bookingCache = useRef<{ savedAt: number } | null>(null);
    const complaintRequest = useRef<Promise<AccountRecord[] | null> | null>(null);
    const bookingControllerRef = useRef<AbortController | null>(null);
    const mounted = useRef(true);
    const focusedRef = useRef(focused);
    focusedRef.current = focused;

    useEffect(() => {
        mounted.current = true;
        return () => {
            mounted.current = false;
            bookingControllerRef.current?.abort();
        };
    }, []);

    const loadComplaints = useCallback((force = false): Promise<AccountRecord[] | null> => {
        if (!accessToken || !customerId) {
            setLoading(false);
            setError("Bạn cần đăng nhập.");
            return Promise.resolve(null);
        }
        if (complaintRequest.current) return complaintRequest.current;
        const cached = complaintCache.current;
        if (!force && cached && Date.now() - cached.savedAt < COMPLAINT_CACHE_MS) {
            setLoading(false);
            return Promise.resolve(cached.items);
        }
        setLoading(true);
        setError("");
        const request = (async () => {
            try {
                const response = await getMyComplaints();
                const data = response.data;
                const items = [data, data?.content, data?.data, data?.data?.content].find(Array.isArray);
                if (!Array.isArray(items)) throw new Error("Dữ liệu khiếu nại không hợp lệ.");
                const unique = new Map<number, AccountRecord>();
                for (const item of items) {
                    const id = validId(item?.complaintId);
                    if (id) unique.set(id, item);
                }
                const sorted = [...unique.values()].sort((a, b) => dateValue(b.createdAt) - dateValue(a.createdAt));
                if (mounted.current) {
                    complaintCache.current = { items: sorted, savedAt: Date.now() };
                    setRecords(sorted);
                }
                return sorted;
            } catch (e: any) {
                if (mounted.current) {
                    setError(e?.response?.status === 401
                        ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
                        : "Không thể tải danh sách khiếu nại. Vui lòng thử lại.");
                }
                return null;
            } finally {
                if (mounted.current) setLoading(false);
            }
        })();
        complaintRequest.current = request;
        void request.finally(() => {
            if (complaintRequest.current === request) complaintRequest.current = null;
        });
        return request;
    }, [accessToken, customerId]);

    const loadBookings = useCallback(async (force = false) => {
        if (!accessToken || !customerId || !mounted.current || !focusedRef.current) return;
        if (bookingControllerRef.current) return;
        if (!force && bookingCache.current && Date.now() - bookingCache.current.savedAt < BOOKING_CACHE_MS) {
            setBookingsLoading(false);
            return;
        }
        const controller = new AbortController();
        bookingControllerRef.current = controller;
        const active = () => mounted.current && !controller.signal.aborted;
        setBookingsLoading(true);
        setBookingWarning(false);
        try {
            const items = await getCustomerBookings(customerId, controller.signal);
            if (!Array.isArray(items)) throw new Error("Dữ liệu đơn không hợp lệ.");
            if (active()) {
                setBookings(Object.fromEntries(
                    items.filter(b => validId(b?.bookingId)).map(b => [String(b.bookingId), b])
                ));
                bookingCache.current = { savedAt: Date.now() };
            }
        } catch {
            if (active()) setBookingWarning(true);
        } finally {
            if (bookingControllerRef.current === controller) {
                bookingControllerRef.current = null;
                if (mounted.current) setBookingsLoading(false);
            }
        }
    }, [accessToken, customerId]);

    // Like Web: show complaints first; only fetch bookings if there are complaints.
    const refresh = useCallback(async (force = true) => {
        const items = await loadComplaints(force);
        if (!mounted.current || !focusedRef.current) return;
        if ((items ?? complaintCache.current?.items ?? []).length > 0) {
            await loadBookings(force);
        }
    }, [loadComplaints, loadBookings]);

    useEffect(() => {
        if (focused) void refresh(false);
        return () => {
            const controller = bookingControllerRef.current;
            bookingControllerRef.current = null;
            controller?.abort();
        };
    }, [focused, refresh]);

    const closeDetail = useCallback(() => {
        setDetailId(null);
        void refresh(true);
    }, [refresh]);

    const keyword = useMemo(() => normalizeSearch(search), [search]);
    const filtered = useMemo(() => records.filter(r => {
        const b = bookings[String(r.bookingId)];
        return match(r, filter) && (!keyword || [
            r.bookingId, r.complaintId, r.title, r.description,
            b?.serviceName || r.serviceName,
            b?.packageName || r.packageName,
            b?.providerName || r.providerName,
        ].some(v => normalizeSearch(v).includes(keyword)));
    }), [records, bookings, filter, keyword]);

    const visibleRecords = useMemo(() => filtered.slice(0, count), [filtered, count]);
    const filterCounts = useMemo(() => {
        const totals: Record<string, number> = { all: records.length };
        for (const r of records) {
            const key = status(r)[2];
            totals[key] = (totals[key] ?? 0) + 1;
        }
        return totals;
    }, [records]);

    const showBooking = useCallback((id: any) => {
        const bookingId = validId(id);
        if (bookingId) navigation.navigate("UserBookingDetail", { bookingId });
    }, [navigation]);
    const renderCard = useCallback(({ item: r }: { item: AccountRecord }) => {
        const b = bookings[String(r.bookingId)];
        const id = Number(r.complaintId);
        const s = status(r);
        const open = expanded === id;
        const bookingPending = !b && (bookingsLoading || (!bookingCache.current && !bookingWarning));
        const providerId = validId(b?.providerId ?? b?.providerProfileId ?? b?.provider?.profileId ?? r.providerId);
        const responses = open && Array.isArray(r.responses)
            ? [...r.responses].sort((a, b) => dateValue(a.createdAt) - dateValue(b.createdAt))
            : [];
        return (
            <View className={`${CARD} overflow-hidden`}>
                <View className="flex-row items-center gap-2 border-b border-slate-100 px-2.5 py-2">
                    <Pressable disabled={!providerId} onPress={() => providerId && navigation.navigate("UserProviderStore", { profileId: providerId })} className="min-w-0 flex-1 flex-row items-center gap-1.5">
                        <SkeletonPhoto round size={24} pending={bookingPending} url={b?.providerAvatar || b?.providerAvatarUrl || b?.provider?.avatarUrl || b?.provider?.avatar || r.providerAvatar || r.providerAvatarUrl} />
                        {bookingPending && !r.providerName ? <View className="flex-1"><Skeleton width="75%" /></View> : <Text numberOfLines={1} className="flex-1 text-[12px] font-semibold text-[#2F416D]">{b?.providerName || b?.provider?.name || r.providerName || "Nhà cung cấp"}</Text>}
                        {!!providerId && <ChevronRight size={13} color={TEAL} />}
                    </Pressable>
                    <Text className="max-w-[43%] text-right text-[11px] font-semibold" style={{ color: s[1] }}>{s[0]}</Text>
                </View>
                <Pressable onPress={() => showBooking(r.bookingId)} className="flex-row items-center gap-2 p-2.5">
                    <SkeletonPhoto pending={bookingPending} url={b?.serviceImage || b?.serviceImageUrl || b?.serviceThumbnail || r.serviceImage} />
                    <View className="min-w-0 flex-1 gap-1">
                        <Text className="text-[11px] text-[#587C8D]">Mã đơn #{r.bookingId ?? "—"}{b?.createdAt ? ` · ${dateTime(b.createdAt)}` : bookingPending ? "" : " · Chưa rõ ngày đặt"}</Text>
                        {bookingPending && <Skeleton width="48%" height={10} />}
                        {bookingPending && !r.serviceName ? <Skeleton width="85%" height={14} /> : <Text className="text-[13px] font-semibold text-[#2F416D]">{b?.serviceName || r.serviceName || "Dịch vụ đã đặt"}</Text>}
                        {bookingPending && !r.packageName ? <Skeleton width="65%" height={11} /> : <Text className="text-[11px] text-[#587C8D]">{b?.packageName || r.packageName || "Chưa có thông tin gói"}</Text>}
                    </View>
                </Pressable>
                <Pressable onPress={() => setExpanded(current => current === id ? null : id)} className="flex-row items-center gap-2 border-t border-slate-200 bg-[#F4F7FA] p-2.5" accessibilityState={{ expanded: open }}>
                    <MessageSquareText size={17} color={TEAL} />
                    <View className="min-w-0 flex-1"><Text className="text-[11px] font-semibold text-[#2F416D]">Tin khiếu nại</Text><Text numberOfLines={1} className="text-[11px] text-[#587C8D]">{r.title || "Khiếu nại dịch vụ"}</Text></View>
                    <ChevronDown size={16} color={TEAL} style={{ transform: [{ rotate: open ? "180deg" : "0deg" }] }} />
                </Pressable>
                {open && <View className="gap-2 p-2.5">
                    <View className="flex-row items-center justify-between gap-1"><Text className="flex-1 text-[12px] font-semibold text-[#2F416D]">Lịch sử khiếu nại và phản hồi</Text><Text className="text-[10px] text-[#64748B]">{Array.isArray(r.responses) ? `${responses.length} phản hồi` : "—"}</Text></View>
                    <Reply item={r} original onPreview={setPreview} />
                    {responses.map((reply, index) => <Reply key={reply.responseId ?? index} item={reply} onPreview={setPreview} />)}
                    {!responses.length && <Notice tone="neutral">{Array.isArray(r.responses) ? "Chưa có phản hồi. Phản hồi của nhà cung cấp hoặc bộ phận hỗ trợ sẽ xuất hiện tại đây khi được cập nhật." : "Mở chi tiết khiếu nại để kiểm tra phản hồi."}</Notice>}
                    <View className="flex-row flex-wrap items-center justify-between gap-2">
                        <Text className="text-[10px] text-[#64748B]">Khiếu nại #{id}</Text>
                        <Button
                            secondary
                            label="Xem đầy đủ khiếu nại"
                            icon={ChevronRight}
                            onPress={() => setDetailId(id)}
                        />
                    </View>
                    <Pressable
                        onPress={() => setExpanded(current => current === id ? null : current)}
                        accessibilityRole="button"
                        accessibilityLabel="Thu gọn nội dung khiếu nại"
                        className="flex-row items-center justify-center gap-1 border-t border-slate-100 py-2"
                        hitSlop={6}
                    >
                        <Text className="text-[11px] font-medium text-[#587C8D]">Thu gọn</Text>
                        <ChevronUp size={14} color={TEAL} />
                    </Pressable>
                </View>}
            </View>
        );
    }, [bookings, bookingsLoading, bookingWarning, expanded, navigation, showBooking]);
    return (
        <ProfilePage title="Khiếu nại" onBack={() => navigation.navigate("UserTabs", { openProfileDrawer: true })}>
            <View className="gap-2 p-2">
                <SearchBox value={search} onChange={v => { setSearch(v); setCount(10); setExpanded(null); }} placeholder="Tìm mã đơn, dịch vụ, khiếu nại" />
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
                    {FILTERS.map(([key, label]) => <Pressable key={key} onPress={() => { setFilter(key); setCount(10); setExpanded(null); }} className={`rounded-md border px-2.5 py-2 ${key === filter ? "border-[#2F416D] bg-[#2F416D]" : "border-[#CBD9E6] bg-white"}`}><Text className={`text-[11px] font-medium ${key === filter ? "text-white" : "text-[#587C8D]"}`}>{label}{loading && !records.length ? "" : ` (${filterCounts[key] ?? 0})`}</Text></Pressable>)}
                </ScrollView>
                {!!bookingWarning && (
                    <View className="gap-1">
                        <Notice tone="warning">Chưa tải được một số thông tin đơn dịch vụ.</Notice>
                        <Pressable onPress={() => void loadBookings(true)} hitSlop={6}>
                            <Text className="text-[11px] font-medium text-[#587C8D]">Tải lại thông tin đơn</Text>
                        </Pressable>
                    </View>
                )}
                {loading && !records.length ? <Skeleton width={90} height={11} /> : <Text className="text-[11px] text-[#587C8D]">{filtered.length} khiếu nại</Text>}
            </View>
            <FlatList data={visibleRecords} extraData={expanded} keyExtractor={r => String(r.complaintId)} style={{ flex: 1 }} contentContainerStyle={{ padding: 8, paddingTop: 0, gap: 8 }} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={(loading || bookingsLoading) && records.length > 0} onRefresh={() => void refresh(true)} tintColor="#2F416D" />} renderItem={renderCard}
                ListEmptyComponent={loading ? <ListSkeleton /> : !error ? <EmptyState text={records.length ? "Không tìm thấy kết quả phù hợp" : "Bạn chưa gửi khiếu nại nào"} /> : null}
                ListFooterComponent={<View className="gap-2">{!!error && <><Notice>{error}</Notice><Button secondary label="Thử lại" onPress={() => void refresh(true)} /></>}{filtered.length > count && <Button secondary label={`Xem thêm ${Math.min(10, filtered.length - count)} khiếu nại`} onPress={() => setCount(c => c + 10)} />}</View>}
            />
            {detailId !== null && (
                <ComplaintDetailModal
                    complaintId={detailId}
                    onClose={closeDetail}
                />
            )}
            {preview && <EvidenceViewer preview={preview} onClose={() => setPreview(null)} />}
        </ProfilePage>
    );
}
