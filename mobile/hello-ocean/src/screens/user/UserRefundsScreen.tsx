import { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, Modal, Pressable, RefreshControl, ScrollView, Text, TextInput, View } from "react-native";
import { AlertCircle, Check, ChevronDown, ChevronRight, Search, SlidersHorizontal, Wallet, X } from "lucide-react-native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { UserStackParamList } from "../../navigation/types";
import { useAuth } from "../../hooks/useAuth";
import { useIsFocused } from "@react-navigation/native";
import {
    getMyRefunds,
    getRefundBookingInfo,
    getRefundBookingPayment,
} from "../../api/RefundApi";

import { ProfilePage, Button, Notice, InfoRow, Photo, EmptyState, ListSkeleton, CARD, TEAL, money, dateTime, dateValue, normalizeSearch, validId, amountNumber } from "../../components/profile/ProfileUi";

type AccountRecord = Record<string, any>;
type Props = NativeStackScreenProps<UserStackParamList, "UserRefunds">;
type RecordItem = AccountRecord & { booking?: AccountRecord; paymentDetail?: AccountRecord };
const SIZE = 4;
const STATUS: Record<string, [string, string, string]> = {
    WAITING_BANK_INFO: ["Chờ thông tin nhận tiền", "#B45309", "pending"],
    PENDING: ["Chờ hoàn tiền", "#B45309", "pending"],
    PROCESSING: ["Đang hoàn tiền", "#2563EB", "processing"],
    COMPLETED: ["Hoàn tiền thành công", "#059669", "completed"],
    REVIEW_REQUIRED: ["Cần kiểm tra", "#B45309", "processing"],
    FAILED: ["Hoàn tiền thất bại", "#DC2626", "rejected"],
    CANCELLED: ["Đã hủy", "#64748B", "rejected"],
};
const FILTERS = [
    ["all", "Tất cả trạng thái"], ["pending", "Chờ xử lý"],
    ["processing", "Đang xử lý"], ["completed", "Hoàn tất"],
    ["rejected", "Không thành công"], ["other", "Trạng thái khác"],
];
function status(r: RecordItem): [string, string, string] {
    const key = String(r.status || "").toUpperCase();
    const group = ["PENDING", "OPEN", "WAITING_BANK_INFO"].includes(key)
        ? "pending"
        : ["PROCESSING", "IN_PROGRESS", "REVIEW_REQUIRED"].includes(key)
            ? "processing"
            : ["COMPLETED", "RESOLVED", "CLOSED"].includes(key)
                ? "completed"
                : ["REJECTED", "FAILED", "CANCELLED"].includes(key)
                    ? "rejected"
                    : "other";
    return STATUS[key] ?? [key || "Chưa xác định", "#64748B", group];
}
const keyOf = (r: RecordItem) => String(r.refundId ?? r.id ?? r.bookingId);
const timeOf = (r: RecordItem) => r.createdAt || r.requestedAt || r.submittedAt;
const sortTimeOf = (r: RecordItem) => r.requestedAt || r.createdAt || r.submittedAt;
const amountOf = (r: RecordItem) => r.amount ?? r.refundAmount ?? r.totalRefundAmount;
function prices(r: RecordItem) {
    const b = r.booking;
    const p = r.paymentDetail;
    const paid = ["PAID", "SUCCESS", "SUCCEEDED", "COMPLETED", "REFUNDED", "PARTIALLY_REFUNDED"].includes(String(p?.status || "").toUpperCase()) ? amountNumber(p?.amount) : null;
    const base = amountNumber(b?.basePrice), final = amountNumber(b?.finalPrice), total = amountNumber(b?.totalPrice), discount = amountNumber(b?.discountAmount);
    const original = b?.hasDiscount === true && base != null && final != null && base > final && discount != null && discount > 0 && total != null ? total + discount : null;
    return { paid, original: paid != null && original != null && original > paid ? original : null };
}
function reason(r: RecordItem) {
    const raw = r.refundReason ?? r.reason ?? r.cancellationReason ?? r.booking?.cancellationReason;
    const labels: Record<string, string> = {
        CUSTOMER_CANCELLED: "Khách hàng hủy đơn", CUSTOMER_CANCELED: "Khách hàng hủy đơn",
        PROVIDER_CANCELLED: "Nhà cung cấp hủy đơn", PROVIDER_CANCELED: "Nhà cung cấp hủy đơn",
        SYSTEM_CANCELLED: "Hệ thống hủy đơn", SYSTEM_CANCELED: "Hệ thống hủy đơn",
        COMPLAINT_RESOLVED: "Hoàn tiền theo kết quả giải quyết khiếu nại",
    };
    const text = String(raw ?? "").trim();
    if (text) return labels[text.toUpperCase()] ?? text;
    return String(r.booking?.status ?? "").toUpperCase() === "REJECTED"
        ? "Nhà cung cấp từ chối yêu cầu đặt dịch vụ"
        : "Chưa có thông tin lý do hoàn tiền.";
}
function ServiceCard({ item, onProvider, onService, detail = false }: { item: RecordItem; onProvider: (id: number) => void; onService: (id: number) => void; detail?: boolean }) {
    const b = item.booking;
    const providerId = validId(b?.providerId ?? item.providerId);
    const serviceId = validId(b?.serviceId ?? item.serviceId);
    const p = prices(item);
    const s = status(item);
    return (
        <View className={detail ? "overflow-hidden rounded-xl border border-[#DCE5F1] bg-white" : "overflow-hidden"}>
            <View className="flex-row items-center gap-2 px-2.5 pt-2">
                <Pressable disabled={!providerId} onPress={() => providerId && onProvider(providerId)} className="min-w-0 flex-1 flex-row items-center gap-1.5">
                    <Photo size={24} round url={b?.providerAvatarUrl || b?.providerAvatar || b?.shopAvatarUrl || b?.shopAvatar || item.providerAvatarUrl || item.providerAvatar} />
                    <Text numberOfLines={1} className="min-w-0 flex-1 text-[11px] font-semibold text-[#2F416D]">{b?.providerName || b?.shopName || item.providerName || "Nhà cung cấp"}</Text>
                    {!!providerId && <ChevronRight size={13} color={TEAL} />}
                </Pressable>
                {!detail && <Text className="max-w-[45%] text-right text-[10px] font-semibold" style={{ color: s[1] }}>{s[0]}</Text>}
            </View>
            <Pressable disabled={!detail || !serviceId} onPress={() => serviceId && onService(serviceId)} className="flex-row items-center gap-2.5 px-2.5 pb-2.5 pt-2">
                <Photo size={80} url={b?.serviceImageUrl || b?.serviceImage || b?.imageUrl || b?.packageImageUrl || item.serviceImage} />
                <View className="min-w-0 flex-1 gap-0.5">
                    <View className="flex-row items-center gap-1"><Text className="text-[11px] font-semibold text-[#2F416D]">#{item.bookingId ?? "—"}</Text><Text numberOfLines={1} className="min-w-0 shrink text-[10px] text-[#8A98AC]">· {dateTime(timeOf(item))}</Text></View>
                    <Text numberOfLines={2} className="text-[13px] font-semibold leading-[17px] text-[#2F416D]">{b?.serviceName || item.serviceName || "Dịch vụ đã đặt"}</Text>
                    <Text numberOfLines={1} className="text-[11px] font-medium leading-[15px] text-[#64748B]">{b?.packageName || b?.servicePackageName || item.packageName || "—"}</Text>
                    {p.paid != null ? <View className="flex-row flex-wrap justify-end gap-1.5">{p.original != null && <Text className="text-[11px] text-slate-400 line-through">{money(p.original)}</Text>}<Text className="text-[12px] font-semibold text-[#2F416D]">{money(p.paid)}</Text></View> : <Text className="text-right text-[10px] text-[#587C8D]">Chưa xác minh số tiền đã thanh toán</Text>}
                    {!detail && <Text className="text-right text-[12px] font-semibold text-red-600">Số tiền hoàn: {money(amountOf(item))}</Text>}
                </View>
            </Pressable>
        </View>
    );
}
export default function UserRefundsScreen({ navigation }: Props) {
    const { accessToken, user } = useAuth();
    const focused = useIsFocused();
    const session = useRef({ token: accessToken, id: user?.authId, focused });
    session.current = { token: accessToken, id: user?.authId, focused };
    const [records, setRecords] = useState<RecordItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [more, setMore] = useState(true);
    const [total, setTotal] = useState<number | null>(null);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState("all");
    const [filterOpen, setFilterOpen] = useState(false);
    const [selected, setSelected] = useState<string | null>(null);
    // =====================================================
    // PAGINATION AND REQUEST LIFECYCLE
    // =====================================================
    const generation = useRef(0);
    const busy = useRef(false);
    const page = useRef(0);
    const abort = useRef<AbortController | null>(null);
    const cache = useRef(new Map<number, {
        booking?: AccountRecord;
        paymentDetail?: AccountRecord;
    }>());
    const [refreshing, setRefreshing] = useState(false);

    const load = useCallback(async (reset = false, pull = false) => {
        if (!accessToken || !focused || (busy.current && !reset)) return;
        if (reset) {
            abort.current?.abort();
            generation.current++;
            page.current = 0;
            cache.current.clear();
            if (!pull) {
                setRecords([]);
                setTotal(null);
            }
            setMore(true);
        }

        const gen = generation.current;
        const controller = new AbortController();
        abort.current = controller;
        const isCurrent = () => (
            gen === generation.current &&
            !controller.signal.aborted &&
            session.current.token === accessToken &&
            session.current.id === user?.authId &&
            session.current.focused
        );
        busy.current = true;
        setLoading(true);
        setRefreshing(pull);
        setError("");

        try {
            const target = page.current;
            const payload = await getMyRefunds(
                accessToken,
                target,
                SIZE,
                controller.signal,
            );
            if (!isCurrent()) return;

            const incoming = payload.content.filter(r =>
                r && (r.refundId ?? r.id ?? r.bookingId) != null,
            );
            setRecords(old => [...new Map([
                ...(target === 0 ? [] : old),
                ...incoming,
            ].map(r => [keyOf(r), r])).values()]);
            page.current = target + 1;
            setTotal(payload.totalElements);
            setMore(
                payload.last !== true &&
                payload.content.length > 0 &&
                (target + 1) * SIZE < payload.totalElements,
            );

            // One auxiliary booking/payment pair per distinct booking ID.
            const ids = [...new Set(incoming.map(r => validId(r.bookingId)))];
            await Promise.all(ids.map(async id => {
                if (!id || !isCurrent()) return;
                const previous = cache.current.get(id) ?? {};
                const [booking, payment] = await Promise.allSettled([
                    previous.booking ?? getRefundBookingInfo(accessToken, id, controller.signal),
                    previous.paymentDetail ?? getRefundBookingPayment(accessToken, id, controller.signal),
                ]);
                if (!isCurrent()) return;

                const next = {
                    booking: booking.status === "fulfilled" && booking.value &&
                        Number(booking.value.bookingId) === id
                        ? booking.value : previous.booking,
                    paymentDetail: payment.status === "fulfilled" && payment.value &&
                        typeof payment.value === "object" && !Array.isArray(payment.value)
                        ? payment.value : previous.paymentDetail,
                };
                cache.current.set(id, next);
                setRecords(old => old.map(r =>
                    validId(r.bookingId) === id
                        ? {
                            ...r,
                            booking: next.booking ?? r.booking,
                            paymentDetail: next.paymentDetail ?? r.paymentDetail,
                        }
                        : r,
                ));
            }));
        } catch (error: any) {
            if (isCurrent()) {
                setError(error?.response?.status === 404
                    ? "API danh sách hoàn tiền chưa khả dụng."
                    : "Không thể tải danh sách hoàn tiền. Vui lòng thử lại.");
            }
        } finally {
            if (isCurrent()) {
                busy.current = false;
                setLoading(false);
                setRefreshing(false);
            }
        }
    }, [accessToken, user?.authId, focused]);

    useEffect(() => {
        setSelected(null);
        setSearch("");
        setFilter("all");
        setFilterOpen(false);
        setRecords([]);
        setTotal(null);
    }, [accessToken, user?.authId]);

    useEffect(() => {
        if (!accessToken) {
            setLoading(false);
            setRefreshing(false);
            setError("Bạn cần đăng nhập.");
        } else if (focused) {
            void load(true);
        }
        return () => {
            generation.current++;
            abort.current?.abort();
            busy.current = false;
        };
    }, [load, focused, accessToken]);

    const keyword = normalizeSearch(search);
    const filtered = filter !== "all" || !!keyword;
    const items = records.filter(r => (filter === "all" || status(r)[2] === filter) && (!keyword || (/^\d+$/.test(keyword) ? String(r.booking?.bookingId ?? r.bookingId ?? "").trim() === keyword : [r.booking?.serviceName || r.serviceName, r.booking?.providerName || r.booking?.shopName || r.providerName].some(x => normalizeSearch(x).includes(keyword))))).sort((a, b) => dateValue(sortTimeOf(b)) - dateValue(sortTimeOf(a)));
    const onProvider = (profileId: number) => {
        setSelected(null);
        navigation.navigate("UserProviderStore", { profileId });
    };
    const onService = (serviceId: number) => {
        setSelected(null);
        navigation.navigate("UserServiceDetail", { serviceId });
    };
    useEffect(() => {
        if (focused && !loading && !error && more && !filtered && items.length < 3 && accessToken) {
            void load();
        }
    }, [focused, loading, error, more, filtered, items.length, accessToken, load]);

    const record = records.find(r => keyOf(r) === selected);
    if (record) {
        const s = status(record);
        const finished = record.completedAt || record.refundedAt;
        const failed = ["FAILED", "CANCELLED"].includes(String(record.status || "").toUpperCase());
        return (
            <ProfilePage title="Chi tiết hoàn tiền" onBack={() => setSelected(null)}>
                <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 8, gap: 8 }}>
                    <View className={`${CARD} items-center gap-2 p-4`}>
                        {failed ? <AlertCircle size={36} color="#DC2626" /> : <Wallet size={36} color={s[1]} />}
                        <Text style={{ color: s[1] }} className="text-[13px] font-semibold">{String(record.status || "").toUpperCase() === "COMPLETED" ? "Đã hoàn tiền" : s[0]}</Text>
                        <Text className="text-[20px] font-semibold text-[#2F416D]">{money(amountOf(record))}</Text>
                    </View>
                    <Text className="text-[13px] font-semibold text-[#2F416D]">Thông tin dịch vụ</Text>
                    <ServiceCard item={record} detail onProvider={onProvider} onService={onService} />
                    <View className={`${CARD} px-3 py-2`}>
                        <Text className="text-[13px] font-semibold text-[#2F416D]">Thông tin hoàn tiền</Text>
                        <InfoRow label="Mã hoàn tiền" value={record.refundCode ?? record.refundId ?? record.id} />
                        <InfoRow label="Thời gian yêu cầu" value={dateTime(timeOf(record))} />
                        {!!finished && <InfoRow label="Thời gian hoàn tiền" value={dateTime(finished)} />}
                        {!!(record.refundMethod || record.paymentMethod) && <InfoRow label="Phương thức nhận" value={record.refundMethod || record.paymentMethod} />}
                        <InfoRow label="Lý do hoàn tiền" value={reason(record)} />
                        <InfoRow label="Tổng tiền hoàn" value={money(amountOf(record))} />
                    </View>
                    {!!record.failureReason && <Notice>{record.failureReason}</Notice>}
                </ScrollView>
            </ProfilePage>
        );
    }
    return (
        <ProfilePage title="Hoàn tiền" onBack={() => navigation.navigate("UserTabs", { openProfileDrawer: true })}>
            <View className="gap-2 border-b border-[#DCE5F1] bg-white px-3 py-2">
                <View className="flex-row items-center gap-2">
                    <View className="h-10 min-w-0 flex-1 flex-row items-center gap-2 rounded-lg border border-[#DCE5F1] bg-[#F8FAFC] px-2.5">
                        <Search size={15} color={TEAL} />
                        <TextInput
                            value={search}
                            onChangeText={setSearch}
                            placeholder="Tìm mã đơn, dịch vụ, nhà cung cấp..."
                            placeholderTextColor="#94A3B8"
                            className="min-w-0 flex-1 p-0 text-[12px] text-[#334155]"
                            returnKeyType="search"
                            autoCorrect={false}
                        />
                        {!!search && (
                            <Pressable onPress={() => setSearch("")} hitSlop={6} accessibilityLabel="Xóa tìm kiếm">
                                <X size={14} color="#94A3B8" />
                            </Pressable>
                        )}
                    </View>
                    <Pressable
                        onPress={() => setFilterOpen(true)}
                        accessibilityRole="button"
                        accessibilityLabel="Lọc trạng thái hoàn tiền"
                        accessibilityState={{ expanded: filterOpen }}
                        className="h-10 shrink-0 flex-row items-center gap-1.5 rounded-lg bg-[#2F416D] px-2.5"
                    >
                        <SlidersHorizontal size={14} color="white" />
                        <Text className="text-[11px] font-medium text-white">{filter === "all" ? "Tất cả" : "Đang lọc"}</Text>
                        <ChevronDown size={13} color="white" />
                    </Pressable>
                </View>
                <View className="flex-row flex-wrap items-center justify-between gap-1">
                    <Text className="text-[11px] text-[#64748B]">{total == null ? "Danh sách hoàn tiền" : `${total} yêu cầu hoàn tiền`}{filtered ? ` · ${items.length} kết quả đã tải` : ""}</Text>
                    {filter !== "all" && <Pressable onPress={() => setFilter("all")} className="flex-row items-center gap-1 rounded-md bg-[#EDF3FB] px-2 py-1" accessibilityLabel="Bỏ lọc trạng thái"><Text className="text-[10px] font-medium text-[#2F416D]">{FILTERS.find(x => x[0] === filter)?.[1]}</Text><X size={12} color={TEAL} /></Pressable>}
                </View>
                {filtered && more && <Notice tone="neutral">Tìm kiếm và lọc chỉ áp dụng cho các yêu cầu đã tải.</Notice>}
            </View>
            <Modal visible={filterOpen} transparent animationType="fade" onRequestClose={() => setFilterOpen(false)}>
                <View className="flex-1 justify-center bg-black/30 px-6">
                    <Pressable className="absolute inset-0" onPress={() => setFilterOpen(false)} accessibilityLabel="Đóng bộ lọc" />
                    <View className="rounded-xl border border-[#DCE5F1] bg-white p-2">
                        <View className="flex-row items-center justify-between border-b border-slate-100 px-2 py-2">
                            <Text className="text-[14px] font-semibold text-[#2F416D]">Trạng thái hoàn tiền</Text>
                            <Pressable onPress={() => setFilterOpen(false)} hitSlop={8} accessibilityLabel="Đóng"><X size={18} color="#64748B" /></Pressable>
                        </View>
                        {FILTERS.map(([key, label]) => (
                            <Pressable key={key} onPress={() => { setFilter(key); setFilterOpen(false); }} accessibilityRole="button" accessibilityState={{ selected: key === filter }} className={`mt-1 min-h-[43px] flex-row items-center gap-2.5 rounded-md px-3 ${key === filter ? "bg-[#EDF3FB]" : "bg-white"}`}>
                                <Text className="flex-1 text-[13px] text-[#2F416D]">{label}</Text>
                                {key === filter && <Check size={16} color="#2F416D" />}
                            </Pressable>
                        ))}
                    </View>
                </View>
            </Modal>
            <FlatList
                style={{ flex: 1 }}
                contentContainerStyle={{ padding: 8, gap: 8 }}
                data={items}
                keyExtractor={keyOf}
                keyboardShouldPersistTaps="handled"
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => void load(true, true)}
                        tintColor="#2F416D"
                    />
                }
                onEndReachedThreshold={0.25}
                onEndReached={() => {
                    if (more && !loading && !error && !filtered) {
                        void load();
                    }
                }}
                renderItem={({ item }) => (
                    <View className="overflow-hidden rounded-xl border border-[#DCE5F1] bg-white">
                        <ServiceCard
                            item={item}
                            onProvider={onProvider}
                            onService={onService}
                        />
                        <View className="items-end border-t border-slate-100 px-2.5 py-1.5">
                            <Button
                                label="Xem chi tiết"
                                icon={ChevronRight}
                                onPress={() => setSelected(keyOf(item))}
                            />
                        </View>
                    </View>
                )}
                ListEmptyComponent={
                    loading ? <ListSkeleton /> : !error && !more ? (
                        <EmptyState
                            text={filtered
                                ? "Không tìm thấy kết quả phù hợp"
                                : "Bạn chưa có yêu cầu hoàn tiền"}
                        />
                    ) : null
                }
                ListFooterComponent={
                    <View className="gap-2 pb-2">
                        {!!error && (
                            <>
                                <Notice>{error}</Notice>
                                <Button
                                    secondary
                                    label="Thử lại"
                                    onPress={() => void load()}
                                />
                            </>
                        )}
                        {loading && records.length > 0 && !refreshing && <ListSkeleton />}
                        {more && !error && !loading && filtered && (
                            <Button
                                secondary
                                label="Tải thêm để tìm trong các trang tiếp theo"
                                onPress={() => void load()}
                            />
                        )}
                    </View>
                }
            />
        </ProfilePage>
    );
}
