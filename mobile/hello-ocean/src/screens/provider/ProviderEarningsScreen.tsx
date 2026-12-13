import {
    businessCalendarDate,
    paymentDate,
} from "../../utils/dateTime";

import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Platform,
    Pressable,
    RefreshControl,
    ScrollView,
    Text,
    View,
} from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";

import {
    useNavigation,
} from "@react-navigation/native";

import {
    AlertCircle,
    ArrowLeft,
    Banknote,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Percent,
    ReceiptText,
    RefreshCw,
    Info,
    Wallet,
} from "lucide-react-native";

import ProviderHeader from "../../components/provider/ProviderHeader";
import ProviderLayout from "../../layouts/ProviderLayout";

import {
    getMyProviderPayoutSummary,
    getMyProviderPayouts,
} from "../../api/ProviderPayoutApi";

import type {
    ProviderPayout,
    ProviderPayoutSummary,
} from "../../api/ProviderPayoutApi";

import { getMyOceanWallet } from "../../api/OceanPayApi";
import type { OceanWallet } from "../../api/OceanPayApi";

// =====================================================
// FORMAT
// =====================================================

const COLORS = {
    primary: "#2F416D",
    secondary: "#587C8D",
};

const pad = (value: number) => String(value).padStart(2, "0");

const formatMoney = (value?: number | string | null) =>
    `${Number(value || 0).toLocaleString("vi-VN")}đ`;

const formatDate = (date: Date) =>
    `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;

const formatDateTime = (value?: string | null) => {
    if (!value) return "—";

    const date = businessCalendarDate(paymentDate(value));

    if (Number.isNaN(date.getTime())) return "—";

    return `${pad(date.getHours())}:${pad(date.getMinutes())} ${formatDate(date)}`;
};

// Giống STATUS_LABELS của web.
const STATUS_LABELS: Record<string, { text: string; color: string; background: string }> = {
    COMPLETED: { text: "Đã nhận", color: "#276749", background: "#ECF8F1" },
    PENDING: { text: "Đang xử lý", color: "#925B12", background: "#FFF7E6" },
    WAITING_BANK_INFO: { text: "Chờ thông tin nhận tiền", color: "#925B12", background: "#FFF7E6" },
    FAILED: { text: "Thất bại", color: "#A63D3D", background: "#FFF0F0" },
    REVIEW_REQUIRED: { text: "Cần kiểm tra", color: "#A63D3D", background: "#FFF0F0" },
    CANCELLED: { text: "Đã hủy", color: "#475569", background: "#F1F5F9" },
};

const PAGE_SIZE = 10;

type FilterKey = "ALL" | "WEEK" | "MONTH" | "YEAR" | "CUSTOM";

const FILTERS: [FilterKey, string][] = [
    ["ALL", "Tất cả"],
    ["WEEK", "Tuần"],
    ["MONTH", "Tháng"],
    ["YEAR", "Năm"],
    ["CUSTOM", "Tùy chỉnh"],
];

// =====================================================
// KHOẢNG THỜI GIAN (giống resolveRange / describeRange của web)
// =====================================================

const toApiDateTime = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T00:00:00`;

const addDays = (date: Date, days: number) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
};

// Tuần bắt đầu từ thứ Hai.
const startOfWeek = (date: Date) => {
    const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = result.getDay();
    result.setDate(result.getDate() + (day === 0 ? -6 : 1 - day));
    return result;
};

type ApiRange = {
    from: string | null;
    to: string | null;
    label: string;
    error: string;
};

function resolveRange(
    filter: FilterKey,
    offset: number,
    customFrom: Date | null,
    customTo: Date | null,
): ApiRange {
    const now = businessCalendarDate();

    if (filter === "WEEK") {
        const start = addDays(startOfWeek(now), offset * 7);

        return {
            from: toApiDateTime(start),
            to: toApiDateTime(addDays(start, 7)),
            label: `${formatDate(start)} - ${formatDate(addDays(start, 6))}`,
            error: "",
        };
    }

    if (filter === "MONTH") {
        const start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
        const end = new Date(now.getFullYear(), now.getMonth() + offset + 1, 1);

        return {
            from: toApiDateTime(start),
            to: toApiDateTime(end),
            label: `Tháng ${start.getMonth() + 1} năm ${start.getFullYear()}`,
            error: "",
        };
    }

    if (filter === "YEAR") {
        const year = now.getFullYear() + offset;

        return {
            from: toApiDateTime(new Date(year, 0, 1)),
            to: toApiDateTime(new Date(year + 1, 0, 1)),
            label: `Năm ${year}`,
            error: "",
        };
    }

    if (filter === "CUSTOM") {
        // Ngày kết thúc tính trọn ngày nên cộng thêm 1 ngày.
        const end = customTo ? addDays(customTo, 1) : null;

        if (customFrom && end && customFrom >= end) {
            return {
                from: null,
                to: null,
                label: "Tùy chỉnh",
                error: "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.",
            };
        }

        const label =
            customFrom && customTo
                ? `${formatDate(customFrom)} - ${formatDate(customTo)}`
                : customFrom
                ? `Từ ${formatDate(customFrom)}`
                : customTo
                ? `Đến ${formatDate(customTo)}`
                : "Tùy chỉnh";

        return {
            from: customFrom ? toApiDateTime(customFrom) : null,
            to: end ? toApiDateTime(end) : null,
            label,
            error: "",
        };
    }

    return { from: null, to: null, label: "Tất cả thời gian", error: "" };
}

// =====================================================
// Ô TÓM TẮT
// =====================================================

function SummaryCard({
    Icon,
    label,
    value,
    hint,
    iconColor = COLORS.secondary,
    iconBackground = "#EDF3F8",
    compact = false,
}: {
    Icon: React.ElementType;
    label: string;
    value: string;
    hint: string;
    iconColor?: string;
    iconBackground?: string;
    compact?: boolean;
}) {
    return (
        <View
            className="flex-1 rounded-xl border border-[#D9E6F2] px-3 py-2.5"
            style={{ backgroundColor: "#FFFFFF", minWidth: 0 }}
        >
            <View className="flex-row items-center gap-2">
                <View
                    className="h-7 w-7 items-center justify-center rounded-lg"
                    style={{ backgroundColor: iconBackground }}
                >
                    <Icon size={15} color={iconColor} />
                </View>
                <Text className="flex-1 text-[11px] font-medium text-[#475569]">
                    {label}
                </Text>
            </View>
            <Text
                className={`${compact ? "mt-1 text-[17px]" : "mt-2 text-[19px]"} font-bold text-[#2F416D]`}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.65}
                style={{ fontVariant: ["tabular-nums"] }}
            >
                {value}
            </Text>
            <Text className="mt-1 text-[10px] leading-[15px] text-[#64748B]">
                {hint}
            </Text>
        </View>
    );
}

// =====================================================
// MÀN "THU NHẬP"
// =====================================================

export default function ProviderEarningsScreen() {
    const navigation = useNavigation<any>();

    const [summary, setSummary] = useState<ProviderPayoutSummary | null>(null);
    const [wallet, setWallet] = useState<OceanWallet | null>(null); 
    const [payouts, setPayouts] = useState<ProviderPayout[]>([]);

    const [filter, setFilter] = useState<FilterKey>("ALL");
    const [offset, setOffset] = useState(0);
    const [customFrom, setCustomFrom] = useState<Date | null>(null);
    const [customTo, setCustomTo] = useState<Date | null>(null);
    const [dateTarget, setDateTarget] = useState<"from" | "to" | null>(null);

    const [page, setPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [totalElements, setTotalElements] = useState(0);

    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const range = useMemo(
        () => resolveRange(filter, offset, customFrom, customTo),
        [filter, offset, customFrom, customTo],
    );

    const canNavigate = filter === "WEEK" || filter === "MONTH" || filter === "YEAR";

    const loadData = useCallback(
        async (isRefresh = false) => {
            if (range.error) {
                setError(range.error);
                setLoading(false);
                return;
            }

            try {
                if (isRefresh) {
                    setRefreshing(true);
                } else {
                    setLoading(true);
                }

                setError("");

                const [summaryData, pageData] = await Promise.all([
                    getMyProviderPayoutSummary({
                        from: range.from,
                        to: range.to,
                    }),
                    getMyProviderPayouts({
                        page,
                        size: PAGE_SIZE,
                        from: range.from,
                        to: range.to,
                    }),
                ]);

                setSummary(summaryData);
                setPayouts(pageData?.content ?? []);

                // Số dư ví OceanPay (lỗi ví không làm hỏng cả màn, giống web).
                try {
                    setWallet(await getMyOceanWallet());
                } catch {
                    setWallet(null);
                }
                setTotalPages(pageData?.totalPages ?? 0);
                setTotalElements(pageData?.totalElements ?? 0);
            } catch (caught: any) {
                setError(
                    caught?.response?.data?.message ||
                        caught?.response?.data?.error ||
                        "Không tải được dữ liệu thu nhập.",
                );
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [page, range],
    );

    useEffect(() => {
        void loadData();
    }, [loadData]);

    const changeFilter = (key: FilterKey) => {
        setFilter(key);
        setOffset(0);
        setPage(0);
    };

    // delta = -1: kỳ trước, +1: kỳ sau (không vượt quá kỳ hiện tại).
    const shiftPeriod = (delta: number) => {
        setOffset((current) => Math.min(0, current + delta));
        setPage(0);
    };

    return (
        <ProviderLayout>
            <ProviderHeader />

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 16,
                    paddingBottom: 32,
                }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={() => void loadData(true)}
                        tintColor={COLORS.primary}
                    />
                }
            >
                {/* TIÊU ĐỀ */}
                <View className="mb-3 flex-row items-center gap-3">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white active:opacity-70"
                    >
                        <ArrowLeft size={18} color={COLORS.primary} />
                    </Pressable>

                    <View className="flex-1">
                        <Text className="text-[19px] font-bold text-[#2F416D]">
                            Thu nhập
                        </Text>

                        <Text className="mt-0.5 text-[11px] text-[#475569]">
                            Tiền từ các đơn đã hoàn thành
                        </Text>
                    </View>

                    <Pressable
                        onPress={() => void loadData(true)}
                        disabled={loading || refreshing}
                        className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white active:opacity-70"
                        style={{ opacity: loading || refreshing ? 0.5 : 1 }}
                    >
                        <RefreshCw size={16} color={COLORS.secondary} />
                    </Pressable>
                </View>

                <View className="mb-3 flex-row items-start gap-2 rounded-xl border border-[#D9E6F2] bg-[#EDF3F8] px-3 py-2">
                    <Info size={14} color="#587C8D" style={{ marginTop: 1 }} />
                    <Text className="flex-1 text-[10px] leading-[15px] text-[#64748B]">
                        Đơn thanh toán online được cộng vào ví OceanPay sau khi trừ phí sàn. Đơn tiền mặt bạn tự thu của khách, phí sàn được trừ vào ví.
                    </Text>
                </View>

                {/* BỘ LỌC THỜI GIAN */}
                <View className="mb-3 rounded-2xl border border-[#D9E6F2] p-3"
                    style={{ backgroundColor: "#FFFFFF" }}
                >
                    <View className="mb-2 flex-row items-center">
                        <CalendarDays size={15} color={COLORS.secondary} />

                        <Text className="ml-2 text-[12px] font-semibold text-[#2F416D]">
                            Khoảng thời gian
                        </Text>
                    </View>

                    <View className="flex-row flex-wrap gap-1 rounded-lg bg-[#F1F5F8] p-1">
                        {FILTERS.map(([key, label]) => {
                            const active = filter === key;

                            return (
                                <Pressable
                                    key={key}
                                    onPress={() => changeFilter(key)}
                                    className="flex-1 items-center rounded-md px-1 py-2 active:opacity-70"
                                    style={{
                                        backgroundColor: active ? COLORS.primary : "transparent",
                                        minWidth: key === "CUSTOM" ? 65 : 40,
                                    }}
                                >
                                    <Text
                                        className="text-[11px] font-medium"
                                        style={{ color: active ? "#FFFFFF" : "#475569" }}
                                    >
                                        {label}
                                    </Text>
                                </Pressable>
                            );
                        })}
                    </View>

                    {filter !== "ALL" && (
                        <View className="mt-2 flex-row items-center justify-between rounded-lg bg-[#F7FAFC] px-2 py-0.5">
                            {canNavigate ? (
                                <Pressable
                                    onPress={() => shiftPeriod(-1)}
                                    className="h-8 w-8 items-center justify-center"
                                    accessibilityLabel="Kỳ trước"
                                >
                                    <ChevronLeft size={16} color={COLORS.primary} />
                                </Pressable>
                            ) : (
                                <View className="w-8" />
                            )}

                            <Text className="flex-1 text-center text-[11px] font-semibold text-[#2F416D]">
                                {range.label}
                            </Text>

                            {canNavigate ? (
                                <Pressable
                                    onPress={() => shiftPeriod(1)}
                                    disabled={offset === 0}
                                    className="h-8 w-8 items-center justify-center"
                                    style={{ opacity: offset === 0 ? 0.3 : 1 }}
                                    accessibilityLabel="Kỳ tiếp theo"
                                >
                                    <ChevronRight size={16} color={COLORS.primary} />
                                </Pressable>
                            ) : (
                                <View className="w-8" />
                            )}
                        </View>
                    )}

                    {filter === "CUSTOM" && (
                        <View className="mt-2 flex-row gap-2">
                            {(["from", "to"] as const).map((key) => {
                                const value = key === "from" ? customFrom : customTo;

                                return (
                                    <Pressable
                                        key={key}
                                        onPress={() => setDateTarget(key)}
                                        className="flex-1 rounded-lg border border-[#D9E6F2] px-3 py-2"
                                    >
                                        <Text className="text-[10px] text-[#64748B]">
                                            {key === "from" ? "Từ ngày" : "Đến ngày"}
                                        </Text>

                                        <Text className="mt-0.5 text-[12px] font-medium text-[#2F416D]">
                                            {value ? formatDate(value) : "Chọn ngày"}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    )}

                    {dateTarget && (
                        <DateTimePicker
                            value={(dateTarget === "from" ? customFrom : customTo) ?? new Date()}
                            mode="date"
                            display={Platform.OS === "ios" ? "spinner" : "default"}
                            maximumDate={new Date()}
                            onChange={(event, date) => {
                                const target = dateTarget;

                                if (Platform.OS === "android") {
                                    setDateTarget(null);
                                }

                                if (event.type === "set" && date) {
                                    if (target === "from") {
                                        setCustomFrom(date);
                                    } else {
                                        setCustomTo(date);
                                    }

                                    setPage(0);
                                }
                            }}
                        />
                    )}

                    {dateTarget && Platform.OS === "ios" && (
                        <Pressable
                            onPress={() => setDateTarget(null)}
                            className="mt-2 items-center rounded-xl bg-[#2F416D] py-2"
                        >
                            <Text className="text-[12px] font-medium text-white">
                                Xong
                            </Text>
                        </Pressable>
                    )}
                </View>

                {!!error && (
                    <View className="mb-3 flex-row items-center rounded-xl border border-rose-200 bg-rose-50 p-3">
                        <AlertCircle size={15} color="#BE123C" />

                        <Text className="ml-2 flex-1 text-[11px] text-rose-700">
                            {error}
                        </Text>
                    </View>
                )}

                {/* SỐ DƯ VÍ OCEANPAY (bấm để mở ví) */}
                <Pressable
                    onPress={() => navigation.navigate("ProviderWallet")}
                    className="mb-2 rounded-xl border border-[#D9E6F2] bg-white px-3 py-3"
                >
                    <View className="flex-row items-center gap-2">
                        <View className="h-7 w-7 items-center justify-center rounded-lg bg-[#EAF0FA]">
                            <Wallet size={15} color="#2F416D" />
                        </View>

                        <Text className="flex-1 text-[11px] font-medium text-[#475569]">
                            Số dư ví OceanPay
                        </Text>

                        <Text className="text-[11px] font-semibold text-[#587C8D]">
                            Mở ví
                        </Text>

                        <ChevronRight size={14} color="#587C8D" />
                    </View>

                    <Text
                        className="mt-2 text-[21px] font-bold"
                        style={{
                            color: wallet && Number(wallet.balance) < 0 ? "#E11D48" : "#2F416D",
                            fontVariant: ["tabular-nums"],
                        }}
                    >
                        {wallet ? formatMoney(wallet.balance) : "—"}
                    </Text>

                    <Text className="mt-1 text-[10px] leading-[15px] text-[#64748B]">
                        {wallet && Number(wallet.balance) < 0
                            ? "Bạn đang nợ phí sàn, sẽ được bù từ các đơn online tiếp theo."
                            : wallet && !wallet.activated
                              ? "Ví chưa kích hoạt, cần kích hoạt để rút tiền."
                              : "Số dư hiện tại, không phụ thuộc bộ lọc."}
                    </Text>
                </Pressable>

                {/* TỔNG QUAN */}
                <View style={{ gap: 8 }}>
                    <View className="flex-row gap-2">
                        <SummaryCard
                            Icon={ReceiptText}
                            iconColor="#5275A5"
                            iconBackground="#EDF3FB"
                            label="Đơn online đã vào ví"
                            value={summary ? formatMoney(summary.totalReceived) : "—"}
                            hint={`Đã trừ phí sàn · ${range.label}`}
                        />

                        <SummaryCard
                            Icon={Banknote}
                            iconColor="#47705B"
                            iconBackground="#ECF8F1"
                            label="Tiền mặt đã thu"
                            value={summary ? formatMoney(summary.cashCollected) : "—"}
                            hint={`Bạn tự giữ · ${range.label}`}
                        />

                    </View>

                    <SummaryCard
                        Icon={Percent}
                        compact
                        iconColor="#B7791F"
                        iconBackground="#FFF7E6"
                        label="Tổng phí sàn"
                        value={summary ? formatMoney(summary.totalFee) : "—"}
                        hint={
                            summary
                                ? `Trong đó ${formatMoney(summary.cashFee)} từ đơn tiền mặt (trừ vào ví)`
                                : range.label
                        }
                    />
                </View>

                {/* LỊCH SỬ */}
                <View className="mt-4">
                    <View className="mb-2.5 flex-row items-center justify-between">
                        <Text className="text-[14px] font-semibold text-[#2F416D]">
                            Lịch sử thu nhập ({totalElements} khoản)
                        </Text>
                    </View>

                    {loading && payouts.length === 0 ? (
                        <View className="flex-row items-center justify-center rounded-xl border border-[#D9E6F2] bg-white p-6">
                            <ActivityIndicator size="small" color={COLORS.primary} />

                            <Text className="ml-2 text-[11px] font-medium text-[#475569]">
                                Đang tải...
                            </Text>
                        </View>
                    ) : payouts.length === 0 ? (
                        <Text className="rounded-xl border border-[#D9E6F2] bg-white p-6 text-center text-[11px] font-medium text-[#475569]">
                            {filter === "ALL"
                                ? "Chưa có khoản thu nhập nào."
                                : "Không có khoản thu nhập nào trong khoảng thời gian này."}
                        </Text>
                    ) : (
                        payouts.map((item) => {
                            const status = STATUS_LABELS[String(item.status)] ?? {
                                text: String(item.status ?? "—"),
                                color: "#475569",
                                background: "#F1F5F9",
                            };

                            const isCash = item.paymentMethod === "CASH";

                            return (
                                <View
                                    key={item.payoutId}
                                    className="mb-2 rounded-xl border border-[#D9E6F2] px-3 py-2.5"
                                    style={{ backgroundColor: "#FFFFFF" }}
                                >
                                    <View className="flex-row flex-wrap items-center justify-between gap-y-1">
                                        <View className="flex-row items-center gap-2">
                                            <View
                                                className="h-7 w-7 items-center justify-center rounded-lg"
                                                style={{ backgroundColor: isCash ? "#ECF8F1" : "#EDF3FB" }}
                                            >
                                                {isCash ? (
                                                    <Banknote size={14} color="#47705B" />
                                                ) : (
                                                    <ReceiptText size={14} color="#5275A5" />
                                                )}
                                            </View>
                                            <Text className="text-[12px] font-semibold text-[#2F416D]">
                                                Đơn #{item.bookingId}
                                            </Text>
                                        </View>

                                        <View className="flex-row flex-wrap items-center">
                                            <View
                                                className="mr-1.5 rounded-full px-2 py-1"
                                                style={{ backgroundColor: isCash ? "#FFF7E6" : "#E0F2FE" }}
                                            >
                                                <Text
                                                    className="text-[9px] font-semibold"
                                                    style={{ color: isCash ? "#B45309" : "#0369A1" }}
                                                >
                                                    {isCash ? "Tiền mặt" : "Online"}
                                                </Text>
                                            </View>

                                            <View
                                                className="rounded-full px-2 py-1"
                                                style={{ backgroundColor: status.background }}
                                            >
                                                <Text
                                                    className="text-[9px] font-semibold"
                                                    style={{ color: status.color }}
                                                >
                                                    {status.text}
                                                </Text>
                                            </View>
                                        </View>
                                    </View>

                                    <Text className="mt-1 text-[10px] text-[#64748B]">
                                        {item.payoutCode} · {formatDateTime(item.completedAt || item.createdAt)}
                                    </Text>

                                    <View className="mt-2 flex-row items-end justify-between gap-2 border-t border-[#EDF2F5] pt-2">
                                        <View className="flex-1">
                                            <Text className="text-[11px] font-medium text-[#475569]">
                                                Tiền đơn {formatMoney(item.grossAmount)}
                                            </Text>

                                            <Text className="mt-0.5 text-[11px] font-medium text-[#475569]">
                                                Phí {formatMoney(item.platformFee)}
                                                {item.feeRate != null
                                                    ? ` (${Number((Number(item.feeRate) * 100).toFixed(2))}%${isCash ? ", trừ vào ví" : ""})`
                                                    : ""}
                                            </Text>
                                        </View>

                                        <View className="items-end">
                                            <Text className="text-[15px] font-bold text-[#2F416D]"
                                                style={{ fontVariant: ["tabular-nums"] }}>
                                                {formatMoney(item.netAmount)}
                                            </Text>

                                            <Text className="text-[9px] text-[#64748B]">
                                                {isCash ? "thu tiền mặt" : "đã vào ví"}
                                            </Text>
                                        </View>
                                    </View>
                                </View>
                            );
                        })
                    )}

                    {/* PHÂN TRANG */}
                    {totalPages > 1 && (
                        <View className="flex-row items-center justify-between rounded-xl border border-[#D9E6F2] bg-white px-3 py-2">
                            <Text className="text-[11px] font-medium text-[#475569]">
                                Trang {page + 1} / {totalPages}
                            </Text>

                            <View className="flex-row gap-2">
                                <Pressable
                                    onPress={() => setPage((p) => Math.max(0, p - 1))}
                                    disabled={page === 0 || loading}
                                    className="h-8 w-8 items-center justify-center rounded-lg border border-[#D9E6F2]"
                                    style={{ opacity: page === 0 || loading ? 0.4 : 1 }}
                                >
                                    <ChevronLeft size={15} color={COLORS.primary} />
                                </Pressable>

                                <Pressable
                                    onPress={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                                    disabled={page >= totalPages - 1 || loading}
                                    className="h-8 w-8 items-center justify-center rounded-lg border border-[#D9E6F2]"
                                    style={{ opacity: page >= totalPages - 1 || loading ? 0.4 : 1 }}
                                >
                                    <ChevronRight size={15} color={COLORS.primary} />
                                </Pressable>
                            </View>
                        </View>
                    )}
                </View>
            </ScrollView>
        </ProviderLayout>
    );
}
