import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    SafeAreaView,
} from "react-native-safe-area-context";

import {
    useNavigation,
} from "@react-navigation/native";

import {
    AlertCircle,
    ArrowLeft,
    Banknote,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Percent,
    ReceiptText,
    RefreshCw,
} from "lucide-react-native";

import StaffHeader from "../../components/staff/StaffHeader";

import {
    getMyPayroll,
} from "../../api/ProviderApi";

import type {
    PayrollEmployeeDetail,
} from "../../api/ProviderApi";

import {
    currentMonth,
    formatDateTime,
    formatMoney,
    getPayrollError,
    monthLabel,
    monthToRange,
    shiftMonth,
} from "../../utils/payrollMonth";

// =====================================================
// MÀU (đặt màu nền trong style để chắc chắn hiện)
// =====================================================

const C = {
    primary: "#2F416D",
    secondary: "#587C8D",
    muted: "#64748B",
    page: "#F5EFEB",
    card: "#FFFFFF",
    border: "#D9E6F2",
    soft: "#EDF3F8",
    green: "#21856F",
    greenSoft: "#EAF7F1",
    amber: "#A66C22",
    amberSoft: "#FFF5E6",
};

// =====================================================
// Ô SỐ LIỆU NHỎ (dưới thẻ chính)
// =====================================================

function InfoChip({
    Icon,
    label,
    value,
}: {
    Icon: React.ElementType;
    label: string;
    value: string;
}) {
    return (
        <View style={{ flex: 1, minWidth: 0, alignItems: "flex-start" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Icon size={12} color={C.secondary} />
                <Text style={{ flexShrink: 1, fontSize: 11, color: C.secondary }}>
                    {label}
                </Text>
            </View>

            <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={{
                    marginTop: 5,
                    fontSize: 13,
                    fontWeight: "700",
                    color: C.primary,
                    fontVariant: ["tabular-nums"],
                }}
            >
                {value}
            </Text>
        </View>
    );
}

// =====================================================
// MÀN "LƯƠNG CỦA TÔI"
// =====================================================

export default function StaffPayrollScreen() {
    const navigation = useNavigation<any>();

    const [month, setMonth] = useState(currentMonth());
    const [data, setData] = useState<PayrollEmployeeDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const range = useMemo(() => monthToRange(month), [month]);
    const isCurrentMonth = month === currentMonth();

    const loadData = useCallback(
        async (isRefresh = false) => {
            try {
                if (isRefresh) {
                    setRefreshing(true);
                } else {
                    setLoading(true);
                }

                setError("");

                const result = await getMyPayroll(range.from, range.to);

                setData(result);
            } catch (caught: any) {
                setData(null);
                setError(
                    getPayrollError(caught, "Không thể tải dữ liệu lương."),
                );
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [range],
    );

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const items = data?.items ?? [];

    const total = Number(data?.totalCommission || 0);
    const paid = Number(data?.paidAmount || 0);
    const unpaid = Number(data?.unpaidAmount || 0);
    const paidPercent = total > 0 ? Math.min(100, (paid / total) * 100) : 0;

    return (
        <SafeAreaView
            edges={["top", "left", "right"]}
            style={{ flex: 1, backgroundColor: C.page }}
        >
            <StaffHeader />

            <ScrollView
                style={{ backgroundColor: C.page }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 16,
                    paddingBottom: 40,
                }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => void loadData(true)}
                        tintColor={C.primary}
                    />
                }
            >
                {/* ===== TIÊU ĐỀ ===== */}
                <View className="mb-3 flex-row items-center">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        accessibilityLabel="Quay lại"
                        className="h-9 w-9 items-center justify-center rounded-xl"
                        style={{
                            backgroundColor: C.card,
                            borderWidth: 1,
                            borderColor: C.border,
                        }}
                    >
                        <ArrowLeft size={18} color={C.primary} />
                    </Pressable>

                    <View className="ml-2 flex-1">
                        <Text
                            style={{
                                fontSize: 19,
                                fontWeight: "700",
                                color: C.primary,
                            }}
                        >
                            Lương của tôi
                        </Text>

                        <Text style={{ marginTop: 2, fontSize: 11, color: C.secondary }}>
                            Hoa hồng từ các đơn bạn đã hoàn thành
                        </Text>
                    </View>

                    <Pressable
                        onPress={() => void loadData(true)}
                        disabled={loading || refreshing}
                        accessibilityLabel="Làm mới"
                        className="h-9 w-9 items-center justify-center rounded-xl"
                        style={{
                            backgroundColor: C.card,
                            borderWidth: 1,
                            borderColor: C.border,
                            opacity: loading || refreshing ? 0.5 : 1,
                        }}
                    >
                        <RefreshCw size={16} color={C.secondary} />
                    </Pressable>
                </View>

                {/* Bộ chọn tháng */}
                <View
                    style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        backgroundColor: C.card,
                        borderColor: C.border,
                        borderWidth: 1,
                        borderRadius: 12,
                        paddingHorizontal: 6,
                        paddingVertical: 4,
                    }}
                >
                    <Pressable
                        onPress={() => setMonth(shiftMonth(month, -1))}
                        accessibilityLabel="Tháng trước"
                        style={{ width: 36, height: 36, alignItems: "center", justifyContent: "center" }}
                    >
                        <ChevronLeft size={17} color={C.primary} />
                    </Pressable>

                    <Text style={{ fontSize: 13, fontWeight: "700", color: C.primary }}>
                        {monthLabel(month)}
                    </Text>

                    <Pressable
                        onPress={() => setMonth(shiftMonth(month, 1))}
                        disabled={isCurrentMonth}
                        accessibilityLabel="Tháng sau"
                        style={{
                            width: 36,
                            height: 36,
                            alignItems: "center",
                            justifyContent: "center",
                            opacity: isCurrentMonth ? 0.35 : 1,
                        }}
                    >
                        <ChevronRight size={17} color={C.primary} />
                    </Pressable>
                </View>

                {/* Tổng quan hoa hồng */}
                <View
                    style={{
                        marginTop: 10,
                        backgroundColor: C.card,
                        borderWidth: 1,
                        borderColor: C.border,
                        borderRadius: 16,
                        padding: 12,
                    }}
                >
                    {/* Tổng hoa hồng: số tiền là điểm nhấn chính */}
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                        <View style={{ flex: 1, minWidth: 0 }}>
                            <Text style={{ fontSize: 12, color: C.secondary, fontWeight: "500" }}>
                                Tổng hoa hồng trong tháng
                            </Text>
                            {loading && !data ? (
                                <View style={{ height: 26, justifyContent: "center" }}>
                                    <ActivityIndicator size="small" color={C.primary} />
                                </View>
                            ) : (
                                <Text
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                    minimumFontScale={0.7}
                                    style={{
                                        marginTop: 3,
                                        fontSize: 20,
                                        fontWeight: "700",
                                        color: C.primary,
                                        fontVariant: ["tabular-nums"],
                                    }}
                                >
                                    {data ? formatMoney(total) : "—"}
                                </Text>
                            )}
                        </View>
                        <View className="h-8 w-8 items-center justify-center rounded-xl" style={{ backgroundColor: C.soft }}>
                            <Banknote size={17} color={C.primary} />
                        </View>
                    </View>

                    {/* Tiến độ nhận hoa hồng */}
                    <View
                        style={{
                            marginTop: 11,
                            height: 4,
                            borderRadius: 4,
                            overflow: "hidden",
                            backgroundColor: C.amberSoft,
                        }}
                    >
                        <View
                            style={{
                                height: 4,
                                width: `${paidPercent}%`,
                                backgroundColor: C.green,
                            }}
                        />
                    </View>

                    <View style={{ flexDirection: "row", marginTop: 10, gap: 10 }}>
                        <View style={{ flex: 1, minWidth: 0 }}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                                <CheckCircle2 size={12} color={C.green} />
                                <Text style={{ fontSize: 11, color: C.secondary }}>
                                    Đã nhận
                                </Text>
                            </View>
                            <Text
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.7}
                                style={{ marginTop: 3, fontSize: 14, fontWeight: "700", color: C.green }}
                            >
                                {data ? formatMoney(paid) : "—"}
                            </Text>
                        </View>

                        <View style={{ flex: 1, minWidth: 0, paddingLeft: 12, borderLeftWidth: 1, borderLeftColor: C.border }}>
                            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                                <Clock3 size={12} color={C.amber} />
                                <Text style={{ fontSize: 11, color: C.secondary }}>
                                    Chờ nhận
                                </Text>
                            </View>
                            <Text
                                numberOfLines={1}
                                adjustsFontSizeToFit
                                minimumFontScale={0.7}
                                style={{ marginTop: 3, fontSize: 14, fontWeight: "700", color: C.amber }}
                            >
                                {data ? formatMoney(unpaid) : "—"}
                            </Text>
                        </View>
                    </View>

                    {/* Số liệu trong tháng */}
                    <View
                        style={{
                            flexDirection: "row",
                            alignItems: "flex-start",
                            gap: 10,
                            marginTop: 11,
                            paddingTop: 10,
                            borderTopWidth: 1,
                            borderTopColor: C.border,
                        }}
                    >
                        <InfoChip
                            Icon={ReceiptText}
                            label="Đơn hoàn thành"
                            value={data ? String(data.orderCount ?? 0) : "—"}
                        />
                        <InfoChip
                            Icon={Banknote}
                            label="Tiền đơn"
                            value={data ? formatMoney(data.totalBase) : "—"}
                        />
                        <InfoChip
                            Icon={Percent}
                            label="Tỷ lệ"
                            value={data ? `${Number(data.commissionRate ?? 0)}%` : "—"}
                        />
                    </View>
                </View>

                {!!error && (
                    <View
                        className="mt-3 flex-row items-center rounded-xl p-3"
                        style={{
                            backgroundColor: "#FFF1F2",
                            borderWidth: 1,
                            borderColor: "#FECDD3",
                        }}
                    >
                        <AlertCircle size={15} color="#BE123C" />

                        <Text style={{ marginLeft: 8, flex: 1, fontSize: 11, color: "#BE123C" }}>
                            {error}
                        </Text>
                    </View>
                )}

                {/* ===== DANH SÁCH ĐƠN ===== */}
                <View className="mb-2 mt-4 flex-row items-center justify-between">
                    <Text style={{ fontSize: 15, fontWeight: "700", color: C.primary }}>
                        Chi tiết từng đơn
                    </Text>

                    <View
                        className="rounded-full px-2.5 py-1"
                        style={{ backgroundColor: C.soft }}
                    >
                        <Text style={{ fontSize: 11, fontWeight: "600", color: C.secondary }}>
                            {items.length} đơn
                        </Text>
                    </View>
                </View>

                {loading && !data ? (
                    <View
                        className="flex-row items-center justify-center rounded-xl p-5"
                        style={{ backgroundColor: C.card }}
                    >
                        <ActivityIndicator size="small" color={C.primary} />

                        <Text style={{ marginLeft: 8, fontSize: 11, color: C.secondary }}>
                            Đang tải...
                        </Text>
                    </View>
                ) : items.length === 0 ? (
                    <View
                        className="items-center rounded-xl p-5"
                        style={{
                            backgroundColor: C.card,
                            borderWidth: 1,
                            borderColor: C.border,
                        }}
                    >
                        <View
                            className="h-12 w-12 items-center justify-center rounded-full"
                            style={{ backgroundColor: C.soft }}
                        >
                            <Banknote size={22} color={C.secondary} />
                        </View>

                        <Text style={{ marginTop: 10, fontSize: 13, fontWeight: "700", color: C.primary }}>
                            Chưa có hoa hồng trong {monthLabel(month).toLowerCase()}
                        </Text>

                        <Text style={{ marginTop: 4, textAlign: "center", fontSize: 11, color: C.muted }}>
                            Hoa hồng được ghi khi đơn bạn phụ trách hoàn thành.
                        </Text>
                    </View>
                ) : (
                    items.map((item, index) => {
                        const isPaid = item.payStatus === "PAID";

                        return (
                            <View
                                key={item.commissionId ?? index}
                                style={{
                                    flexDirection: "row",
                                    alignItems: "center",
                                    marginBottom: 7,
                                    paddingHorizontal: 12,
                                    paddingVertical: 11,
                                    backgroundColor: "#FFFFFF",
                                    borderWidth: 1,
                                    borderColor: C.border,
                                    borderRadius: 12,
                                }}
                            >
                                <View
                                    className="h-8 w-8 items-center justify-center rounded-lg"
                                    style={{
                                        backgroundColor: isPaid ? C.greenSoft : C.amberSoft,
                                    }}
                                >
                                    {isPaid ? (
                                        <CheckCircle2 size={14} color={C.green} />
                                    ) : (
                                        <Clock3 size={14} color={C.amber} />
                                    )}
                                </View>

                                <View className="ml-2 flex-1">
                                    <Text style={{ fontSize: 13, fontWeight: "700", color: C.primary }}>
                                        Đơn #{item.bookingId}
                                    </Text>

                                    <Text style={{ marginTop: 2, fontSize: 11, color: C.muted }}>
                                        {formatDateTime(item.completedAt)}
                                    </Text>

                                    <Text style={{ marginTop: 2, fontSize: 11, color: C.secondary }}>
                                        {formatMoney(item.baseAmount)} × {Number(item.commissionRate ?? 0)}%
                                    </Text>
                                </View>

                                <View style={{ alignItems: "flex-end", flexShrink: 0, maxWidth: "40%", marginLeft: 6 }}>
                                    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontSize: 14, fontWeight: "700", color: C.primary }}>
                                        +{formatMoney(item.commissionAmount)}
                                    </Text>

                                    <View
                                        className="mt-1 rounded-md px-1.5 py-0.5"
                                        style={{
                                            backgroundColor: isPaid ? C.greenSoft : C.amberSoft,
                                        }}
                                    >
                                        <Text
                                            style={{
                                                fontSize: 10,
                                                fontWeight: "700",
                                                color: isPaid ? C.green : C.amber,
                                            }}
                                        >
                                            {isPaid ? "Đã nhận" : "Chờ nhận"}
                                        </Text>
                                    </View>
                                </View>
                            </View>
                        );
                    })
                )}

                {!!data && items.length > 0 && (
                    <Text style={{ marginTop: 6, fontSize: 10, lineHeight: 15, color: C.muted }}>
                        Mỗi đơn dùng tỷ lệ hoa hồng tại thời điểm đơn hoàn thành. "Đã nhận" là khi chủ cửa hàng ghi nhận đã trả.
                    </Text>
                )}
            </ScrollView>
        </SafeAreaView>
    );
}
