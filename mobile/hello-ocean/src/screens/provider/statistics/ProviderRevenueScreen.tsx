import {
    bookingDate,
    bookingTimestamp,
    parseApiTimestamp,
    businessCalendarDate,
    DISPLAY_TIME_ZONE,
} from "../../../utils/dateTime";

import { useEffect, useMemo, useState } from "react";
import type { ComponentType } from "react";
import {
    ActivityIndicator,
    Platform,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import DateTimePicker from "@react-native-community/datetimepicker";

import {
    ArrowLeft,
    BarChart3,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    ClipboardCheck,
    PackageCheck,
    RefreshCw,
    Star,
    Wallet,
} from "lucide-react-native";

import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../../hooks/useAuth";
import apiClient from "../../../api/apiClient";

import ProviderHeader from "../../../components/provider/ProviderHeader";
import ProviderLayout from "../../../layouts/ProviderLayout";

import {
    getProviderProfile,
    getProviderRevenueStatistics,
    getProviderRevenueChart,
} from "../../../api/ProviderApi";

import type {
    ProviderRevenueStatistics,
    ProviderRevenueChart,
} from "../../../api/ProviderApi";

// =====================================================
// TYPES
// =====================================================

type FilterType = "WEEK" | "MONTH" | "YEAR" | "CUSTOM";
type DateTarget = "from" | "to" | null;

type BookingItem = {
    bookingId?: number;
    status?: string;
    serviceName?: string;
    packageName?: string;
    completedAt?: string;
    scheduledTime?: string;
    bookingType?: string;
};

type DateRange = {
    from: Date;
    to: Date;
    groupBy: "DAY" | "MONTH";
    label: string;
};

type IconComponent = ComponentType<{
    size?: number;
    color?: string;
}>;

// =====================================================
// COLORS
// =====================================================

const C = {
    primary: "#2F416D",
    secondary: "#587C8D",
    muted: "#64748B",
    border: "#D9E6F2",
};

const numberFormat = new Intl.NumberFormat("vi-VN");

const money = (value: number) =>
    `${numberFormat.format(Math.round(value || 0))} đ`;

// =====================================================
// DATE HELPERS
// =====================================================

function addDays(date: Date, count: number) {
    const result = new Date(date);
    result.setDate(result.getDate() + count);
    return result;
}

function startOfDay(date: Date) {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
}

function formatDate(date: Date) {
    const pad = (n: number) =>
        String(n).padStart(2, "0");

    return (
        `${pad(date.getDate())}/` +
        `${pad(date.getMonth() + 1)}/` +
        date.getFullYear()
    );
}

function localDateTime(date: Date) {
    const pad = (n: number) =>
        String(n).padStart(2, "0");

    return (
        `${date.getFullYear()}-` +
        `${pad(date.getMonth() + 1)}-` +
        `${pad(date.getDate())}T` +
        `${pad(date.getHours())}:` +
        `${pad(date.getMinutes())}:` +
        `${pad(date.getSeconds())}`
    );
}

function formatPeriod(
    period: string,
    groupBy: "DAY" | "MONTH",
) {
    const parts = period.split("-");

    if (groupBy === "MONTH") {
        return `T${Number(parts[1])}`;
    }

    return `${parts[2]}/${parts[1]}`;
}

function formatBookingDate(value?: string, bookingType?: string) {
    if (!value) return "—";

    const date = bookingDate(value, bookingType);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString("vi-VN", { timeZone: DISPLAY_TIME_ZONE, 
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

// =====================================================
// DATE RANGE
// =====================================================

function resolveRange(
    filter: FilterType,
    offset: number,
    customFrom: Date,
    customTo: Date,
): DateRange {
    const today = startOfDay(businessCalendarDate());

    if (filter === "WEEK") {
        const monday = addDays(
            today,
            -((today.getDay() + 6) % 7),
        );

        const from = addDays(monday, offset * 7);
        const to = addDays(from, 7);

        return {
            from,
            to,
            groupBy: "DAY",
            label:
                `${formatDate(from)} - ` +
                formatDate(addDays(to, -1)),
        };
    }

    if (filter === "MONTH") {
        const from = new Date(
            today.getFullYear(),
            today.getMonth() + offset,
            1,
        );

        const to = new Date(
            from.getFullYear(),
            from.getMonth() + 1,
            1,
        );

        return {
            from,
            to,
            groupBy: "DAY",
            label:
                `Tháng ${from.getMonth() + 1} ` +
                `năm ${from.getFullYear()}`,
        };
    }

    if (filter === "YEAR") {
        const year = today.getFullYear() + offset;

        return {
            from: new Date(year, 0, 1),
            to: new Date(year + 1, 0, 1),
            groupBy: "MONTH",
            label: `Năm ${year}`,
        };
    }

    const from = startOfDay(customFrom);
    const end = startOfDay(customTo);

    if (from > end) {
        throw new Error(
            "Ngày bắt đầu không được lớn hơn ngày kết thúc.",
        );
    }

    const dayCount =
        Math.round(
            (
                Date.UTC(
                    end.getFullYear(),
                    end.getMonth(),
                    end.getDate(),
                ) -
                Date.UTC(
                    from.getFullYear(),
                    from.getMonth(),
                    from.getDate(),
                )
            ) / 86400000,
        ) + 1;

    const groupBy: "DAY" | "MONTH" =
        dayCount > 60 ? "MONTH" : "DAY";

    const monthCount =
        (end.getFullYear() - from.getFullYear()) * 12 +
        end.getMonth() -
        from.getMonth() +
        1;

    if (groupBy === "MONTH" && monthCount > 60) {
        throw new Error(
            "Khoảng thời gian tùy chỉnh tối đa 60 tháng.",
        );
    }

    return {
        from,
        to: addDays(end, 1),
        groupBy,
        label: `${formatDate(from)} - ${formatDate(end)}`,
    };
}

// =====================================================
// KPI CARD - HOMESCREEN SIZING
// =====================================================


function StatCard({
    icon: Icon,
    label,
    value,
    color,
    background,
}: {
    icon: IconComponent;
    label: string;
    value: string;
    color: string;
    background: string;
}) {
    return (
        <View
            className="flex-1 rounded-xl border border-[#D9E6F2] px-3 py-3"
            style={{ backgroundColor: "#FFFFFF", minWidth: 0 }}
        >
            <View className="flex-row items-center gap-2">
                <View
                    className="h-7 w-7 items-center justify-center rounded-lg"
                    style={{ backgroundColor: background }}
                >
                    <Icon size={15} color={color} />
                </View>

                <Text
                    className="flex-1 text-[11px] font-medium text-[#475569]"
                    numberOfLines={2}
                >
                    {label}
                </Text>
            </View>

            <Text
                className="mt-2 text-[17px] font-bold text-[#2F416D]"
                style={{ fontVariant: ["tabular-nums"] }}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
            >
                {value}
            </Text>
        </View>
    );
}


// =====================================================
// SECTION HEADER
// =====================================================

function SectionHeader({
    title,
    subtitle,
    icon: Icon,
}: {
    title: string;
    subtitle?: string;
    icon: IconComponent;
}) {
    return (
        <View className="flex-row items-center gap-3">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2F7]">
                <Icon size={17} color={C.secondary} />
            </View>

            <View className="flex-1">
                <Text className="text-[14px] font-semibold text-[#2F416D]">
                    {title}
                </Text>

                {!!subtitle && (
                    <Text className="mt-1 text-[11px] text-[#64748B]">
                        {subtitle}
                    </Text>
                )}
            </View>
        </View>
    );
}

// =====================================================
// MAIN SCREEN
// =====================================================

export default function ProviderRevenueScreen() {
    const navigation = useNavigation();
    const { user } = useAuth();

    const authUser = user as
        | {
              authId?: number;
              userId?: number;
              id?: number;
          }
        | null
        | undefined;

    const providerUserId = Number(
        authUser?.authId ??
        authUser?.userId ??
        authUser?.id ??
        0,
    );

    // =================================================
    // FILTER STATE
    // =================================================

    const [filter, setFilter] =
        useState<FilterType>("YEAR");

    const [offset, setOffset] = useState(0);

    const [customFrom, setCustomFrom] = useState(
        addDays(businessCalendarDate(), -29),
    );

    const [customTo, setCustomTo] = useState(
        businessCalendarDate(),
    );

    const [dateTarget, setDateTarget] =
        useState<DateTarget>(null);

    // =================================================
    // DATA STATE
    // =================================================

    const [stats, setStats] =
        useState<ProviderRevenueStatistics | null>(null);

    const [chart, setChart] =
        useState<ProviderRevenueChart | null>(null);

    const [rating, setRating] = useState(0);
    const [ratingCount, setRatingCount] = useState(0);

    const [bookings, setBookings] =
        useState<BookingItem[]>([]);

    const [bookingNotice, setBookingNotice] =
        useState("");

    // =================================================
    // UI STATE
    // =================================================

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    const [showRecent, setShowRecent] =
        useState(false);

    const [selectedPeriod, setSelectedPeriod] =
        useState<string | null>(null);

    // =================================================
    // RESOLVE DATE RANGE
    // =================================================

    const rangeResult = useMemo(() => {
        try {
            return {
                value: resolveRange(
                    filter,
                    offset,
                    customFrom,
                    customTo,
                ),
                error: "",
            };
        } catch (caught: any) {
            return {
                value: null,
                error:
                    caught?.message ||
                    "Khoảng thời gian không hợp lệ.",
            };
        }
    }, [filter, offset, customFrom, customTo]);

    const range = rangeResult.value;

    // =================================================
    // LOAD DATA
    // =================================================

    useEffect(() => {
        let cancelled = false;

        async function loadData() {
            setLoading(true);
            setError("");
            setBookingNotice("");

            if (!providerUserId || !range) {
                setStats(null);
                setChart(null);

                setError(
                    rangeResult.error ||
                    "Không tìm thấy tài khoản Provider.",
                );

                setLoading(false);
                return;
            }

            try {
                const profile = await getProviderProfile(
                    providerUserId,
                );

                if (cancelled) return;

                if (!profile?.profileId) {
                    throw new Error(
                        "Không tìm thấy hồ sơ Provider.",
                    );
                }

                const params = {
                    from: localDateTime(range.from),
                    to: localDateTime(range.to),
                };

                const [summary, chartData] =
                    await Promise.all([
                        getProviderRevenueStatistics(
                            profile.profileId,
                            params,
                        ),
                        getProviderRevenueChart(
                            profile.profileId,
                            {
                                ...params,
                                groupBy: range.groupBy,
                            },
                        ),
                    ]);

                if (cancelled) return;

                setStats(summary);
                setChart(chartData);
                setSelectedPeriod(null);

                setRating(
                    Number(profile.ratingAvg || 0),
                );

                setRatingCount(
                    Number(
                        (
                            profile as typeof profile & {
                                ratingCount?: number;
                            }
                        ).ratingCount || 0,
                    ),
                );

                // Danh sách Booking là dữ liệu bổ sung.
                // Nếu lỗi vẫn giữ dashboard doanh thu.

                try {
                    const response = await apiClient.get(
                        `/api/bookings/provider/${profile.profileId}`,
                    );

                    if (cancelled) return;

                    const payload = response.data;

                    const list = Array.isArray(payload)
                        ? payload
                        : payload?.content ??
                          payload?.data ??
                          [];

                    setBookings(
                        Array.isArray(list) ? list : [],
                    );
                } catch {
                    if (!cancelled) {
                        setBookings([]);
                        setBookingNotice(
                            "Chưa tải được danh sách Booking.",
                        );
                    }
                }
            } catch (caught: any) {
                if (cancelled) return;

                setStats(null);
                setChart(null);
                setBookings([]);

                const status = caught?.response?.status;

                setError(
                    status === 401
                        ? "Phiên đăng nhập đã hết hạn."
                        : status === 403
                          ? "Bạn không có quyền xem thống kê."
                          : caught?.message ||
                            "Không thể tải thống kê doanh thu.",
                );
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadData();

        return () => {
            cancelled = true;
        };
    }, [
        providerUserId,
        range?.from.getTime(),
        range?.to.getTime(),
        range?.groupBy,
        rangeResult.error,
        refreshKey,
    ]);

    // =================================================
    // COMPUTED STATISTICS
    // =================================================

    const completedCount = Number(
        stats?.completedBookings || 0,
    );

    const completedValue = Number(
        stats?.completedBookingValue || 0,
    );

    const averageValue =
        completedCount > 0
            ? completedValue / completedCount
            : 0;

    // =================================================
    // CHART
    // =================================================

    const points = chart?.points || [];

    const maxValue = Math.max(
        1,
        ...points.map((point) =>
            Number(point.completedBookingValue || 0),
        ),
    );

    const selectedPoint = points.find(
        (point) => point.period === selectedPeriod,
    );

    // =================================================
    // COMPLETED BOOKINGS
    // =================================================

    const completedBookings = useMemo(
        () =>
            bookings.filter(
                (booking) =>
                    booking.status === "COMPLETED",
            ),
        [bookings],
    );

    // =================================================
    // TOP SERVICES
    // =================================================

    const topServices = useMemo(() => {
        const counts = new Map<string, number>();

        completedBookings.forEach((booking) => {
            const name =
                booking.serviceName ||
                booking.packageName ||
                "Dịch vụ chưa xác định";

            counts.set(
                name,
                (counts.get(name) || 0) + 1,
            );
        });

        return [...counts.entries()]
            .map(([name, count]) => ({
                name,
                count,
            }))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    }, [completedBookings]);

    // =================================================
    // RECENT BOOKINGS
    // =================================================

    const recentCompleted = useMemo(
        () =>
            [...completedBookings]
                .sort(
                    (a, b) =>
                        (parseApiTimestamp(b.completedAt) || bookingTimestamp(b.scheduledTime, b.bookingType) || 0) -
                        (parseApiTimestamp(a.completedAt) || bookingTimestamp(a.scheduledTime, a.bookingType) || 0),
                )
                .slice(0, 5),
        [completedBookings],
    );

    const changeFilter = (next: FilterType) => {
        setFilter(next);
        setOffset(0);
    };

    // =================================================
    // RENDER
    // =================================================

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
            >
                {/* ===================================
                    HEADER
                =================================== */}

                <View className="mb-3 flex-row items-center gap-3">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                    >
                        <ArrowLeft
                            size={20}
                            color={C.primary}
                        />
                    </Pressable>

                    <View className="flex-1">
                        <Text
                            className="text-[19px] font-bold text-[#2F416D]"
                            numberOfLines={1}
                            adjustsFontSizeToFit
                        >
                            Thống kê doanh thu
                        </Text>

                        <Text className="mt-0.5 text-[11px] text-[#475569]">
                            Báo cáo hoạt động kinh doanh
                        </Text>
                    </View>

                    <Pressable
                        disabled={loading}
                        onPress={() =>
                            setRefreshKey((value) => value + 1)
                        }
                        className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                        style={{
                            opacity: loading ? 0.5 : 1,
                        }}
                    >
                        <RefreshCw
                            size={19}
                            color={C.secondary}
                        />
                    </Pressable>
                </View>

                {/* ===================================
                    TIME FILTER
                =================================== */}

                <View
                            className="rounded-xl border border-[#D9E6F2] bg-white p-3"
                            style={{ backgroundColor: "#FFFFFF" }}
                        >
                    <View className="flex-row gap-1 rounded-lg bg-[#F1F5F8] p-1">
                        {([
                            ["WEEK", "Tuần"],
                            ["MONTH", "Tháng"],
                            ["YEAR", "Năm"],
                            ["CUSTOM", "Tùy chỉnh"],
                        ] as const).map(([key, label]) => (
                            <Pressable
                                key={key}
                                onPress={() =>
                                    changeFilter(key)
                                }
                                className={`min-h-[36px] flex-1 items-center justify-center rounded-lg ${
                                    filter === key
                                        ? "bg-[#2F416D]"
                                        : "bg-[#F1F5F8]"
                                }`}
                            >
                                <Text
                                    className={`text-[11px] font-semibold ${
                                        filter === key
                                            ? "text-white"
                                            : "text-[#475569]"
                                    }`}
                                >
                                    {label}
                                </Text>
                            </Pressable>
                        ))}
                    </View>

                    {filter === "CUSTOM" && (
                        <View className="mt-3 flex-row gap-2">
                            {([
                                ["from", "Từ ngày", customFrom],
                                ["to", "Đến ngày", customTo],
                            ] as const).map(
                                ([key, label, date]) => (
                                    <Pressable
                                        key={key}
                                        onPress={() =>
                                            setDateTarget(key)
                                        }
                                        className="min-h-[48px] flex-1 rounded-xl bg-[#F7FAFC] px-3 py-2"
                                    >
                                        <Text className="text-[11px] text-[#64748B]">
                                            {label}
                                        </Text>

                                        <Text className="mt-1 text-[12px] font-bold text-[#2F416D]">
                                            {formatDate(date)}
                                        </Text>
                                    </Pressable>
                                ),
                            )}
                        </View>
                    )}
                </View>

                {/* DATE PICKER */}

                {dateTarget && (
                    <DateTimePicker
                        value={
                            dateTarget === "from"
                                ? customFrom
                                : customTo
                        }
                        mode="date"
                        display={
                            Platform.OS === "ios"
                                ? "spinner"
                                : "default"
                        }
                        maximumDate={new Date()}
                        onChange={(event, date) => {
                            const target = dateTarget;
                            setDateTarget(null);

                            if (
                                event.type !== "set" ||
                                !date
                            ) {
                                return;
                            }

                            if (target === "from") {
                                setCustomFrom(date);
                            } else {
                                setCustomTo(date);
                            }
                        }}
                    />
                )}

                {/* ===================================
                    ERROR
                =================================== */}

                {!!error && (
                    <View className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                        <Text className="text-[12px] text-red-700">
                            {error}
                        </Text>
                    </View>
                )}

                {/* ===================================
                    LOADING
                =================================== */}

                {loading && (
                    <View className="mt-3 items-center rounded-2xl bg-white p-6">
                        <ActivityIndicator
                            color={C.primary}
                        />

                        <Text className="mt-3 text-[12px] text-[#475569]">
                            Đang tải thống kê...
                        </Text>
                    </View>
                )}

                {/* ===================================
                    DASHBOARD
                =================================== */}

                {!loading && !error && stats && chart && (
                    <>
                        {/* KPI */}

                        <View className="mt-3 gap-2.5">
                            <View className="flex-row gap-2.5">
                                <StatCard
                                    icon={Wallet}
                                    label="Giá trị đơn hoàn thành"
                                    value={money(completedValue)}
                                    color="#5275A5"
                                    background="#EDF3FB"
                                />

                                <StatCard
                                    icon={ClipboardCheck}
                                    label="Đơn hoàn thành"
                                    value={numberFormat.format(
                                        completedCount,
                                    )}
                                    color="#269D86"
                                    background="#EAF7F1"
                                />

                            </View>
                            <View className="flex-row gap-2.5">
                                <StatCard
                                    icon={BarChart3}
                                    label="Trung bình / đơn"
                                    value={money(averageValue)}
                                    color="#CE943B"
                                    background="#FFF5E6"
                                />

                                <StatCard
                                    icon={Star}
                                    label="Đánh giá trung bình"
                                    value={
                                        ratingCount > 0
                                            ? `${rating.toFixed(1)} / 5`
                                            : "—"
                                    }
                                    color="#C79B2A"
                                    background="#FFF9E6"
                                />
                            </View>
                        </View>

                        {/* ===================================
                            REVENUE CHART
                        =================================== */}

                        <View className="mt-4 rounded-xl border border-[#D9E6F2] bg-white p-3.5">
                            <View className="flex-row items-center justify-between gap-2">
                                <Text className="flex-1 text-[14px] font-semibold text-[#2F416D]">
                                    Giá trị đơn hoàn thành
                                </Text>

                                <View className="rounded-lg bg-[#EDF3F8] px-2.5 py-1.5">
                                    <Text className="text-[11px] font-semibold text-[#475569]">
                                        {chart.groupBy === "MONTH"
                                            ? "Theo tháng"
                                            : "Theo ngày"}
                                    </Text>
                                </View>
                            </View>

                            {/* PERIOD NAVIGATION */}

                            <View className="mt-3 flex-row items-center justify-between gap-2 rounded-lg bg-[#F7FAFC] px-2 py-1">
                                {filter !== "CUSTOM" && (
                                    <Pressable
                                        onPress={() =>
                                            setOffset(
                                                (value) => value - 1,
                                            )
                                        }
                                        className="h-8 w-8 items-center justify-center rounded-lg bg-white"
                                    >
                                        <ChevronLeft
                                            size={18}
                                            color={C.secondary}
                                        />
                                    </Pressable>
                                )}

                                <Text
                                    className="flex-shrink text-center text-[12px] font-semibold text-[#475569]"
                                    numberOfLines={2}
                                >
                                    {range?.label}
                                </Text>

                                {filter !== "CUSTOM" && (
                                    <Pressable
                                        disabled={offset === 0}
                                        onPress={() =>
                                            setOffset((value) =>
                                                Math.min(
                                                    0,
                                                    value + 1,
                                                ),
                                            )
                                        }
                                        className="h-8 w-8 items-center justify-center rounded-lg bg-white"
                                        style={{
                                            opacity:
                                                offset === 0
                                                    ? 0.3
                                                    : 1,
                                        }}
                                    >
                                        <ChevronRight
                                            size={18}
                                            color={C.secondary}
                                        />
                                    </Pressable>
                                )}
                            </View>

                            {/* SELECTED CHART POINT */}

                            {selectedPoint && (
                                <View className="mt-2 rounded-lg border border-[#D9E6F2] bg-[#F3F7FA] px-3 py-2">
                                    <Text className="text-[12px] font-bold text-[#2F416D]">
                                        {formatPeriod(
                                            selectedPoint.period,
                                            chart.groupBy,
                                        )}
                                        {"  ·  "}
                                        {money(
                                            Number(
                                                selectedPoint.completedBookingValue ||
                                                0,
                                            ),
                                        )}
                                    </Text>

                                    <Text className="mt-1 text-[11px] text-[#475569]">
                                        {selectedPoint.completedBookings} đơn hoàn thành
                                    </Text>
                                </View>
                            )}

                            {/* CHART BARS */}

                            {points.length === 0 ? (
                                <Text className="py-8 text-center text-[12px] text-[#64748B]">
                                    Chưa có dữ liệu trong kỳ.
                                </Text>
                            ) : (
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    className="mt-4"
                                >
                                    <View
                                        className="flex-row items-end gap-2"
                                        style={{
                                            minWidth: Math.max(
                                                280,
                                                points.length * 36,
                                            ),
                                        }}
                                    >
                                        {points.map((point) => {
                                            const value = Number(
                                                point.completedBookingValue ||
                                                0,
                                            );

                                            const height =
                                                value > 0
                                                    ? Math.max(
                                                          5,
                                                          (value / maxValue) *
                                                              120,
                                                      )
                                                    : 0;

                                            const selected =
                                                selectedPeriod ===
                                                point.period;

                                            return (
                                                <Pressable
                                                    key={point.period}
                                                    onPress={() =>
                                                        setSelectedPeriod(
                                                            point.period,
                                                        )
                                                    }
                                                    className="w-[28px] items-center"
                                                >
                                                    <View className="h-[124px] w-[20px] justify-end overflow-hidden rounded-t-md bg-[#F1F5F8]">
                                                        <View
                                                            className="rounded-t-md"
                                                            style={{
                                                                height,
                                                                backgroundColor:
                                                                    selected
                                                                        ? C.primary
                                                                        : "#688DAA",
                                                            }}
                                                        />
                                                    </View>

                                                    <Text className="mt-1.5 text-[10px] font-medium text-[#475569]">
                                                        {formatPeriod(
                                                            point.period,
                                                            chart.groupBy,
                                                        )}
                                                    </Text>
                                                </Pressable>
                                            );
                                        })}
                                    </View>
                                </ScrollView>
                            )}

                            <Text className="mt-3 text-[11px] leading-4 text-[#64748B]">
                                Chạm vào cột để xem chi tiết.
                                Kéo ngang để xem thêm.
                            </Text>
                        </View>

                        {/* ===================================
                            TOP SERVICES
                        =================================== */}

                        <View className="mt-4 rounded-xl border border-[#D9E6F2] bg-white p-3.5">
                            <SectionHeader
                                icon={PackageCheck}
                                title="Dịch vụ nổi bật"
                                subtitle="Theo danh sách Booking hiện có"
                            />

                            {topServices.length === 0 ? (
                                <Text className="py-6 text-center text-[12px] text-[#64748B]">
                                    Chưa có dữ liệu dịch vụ.
                                </Text>
                            ) : (
                                <View className="mt-3">
                                    {topServices.map(
                                        (service, index) => (
                                            <View
                                                key={service.name}
                                                className="flex-row items-center border-b border-[#EDF2F5] py-2.5"
                                            >
                                                <View className="h-8 w-8 items-center justify-center rounded-xl bg-[#F2F6F8]">
                                                    <Text className="text-[12px] font-bold text-[#2F416D]">
                                                        {index + 1}
                                                    </Text>
                                                </View>

                                                <Text
                                                    className="ml-3 flex-1 text-[12px] font-semibold text-[#2F416D]"
                                                    numberOfLines={2}
                                                >
                                                    {service.name}
                                                </Text>

                                                <Text className="ml-2 text-[11px] font-semibold text-[#475569]">
                                                    {service.count} đơn
                                                </Text>
                                            </View>
                                        ),
                                    )}
                                </View>
                            )}
                        </View>

                        {/* ===================================
                            RECENT COMPLETED BOOKINGS
                        =================================== */}

                        <View
                            className="mt-3 overflow-hidden rounded-xl border border-[#D9E6F2] bg-white"
                            style={{ backgroundColor: "#FFFFFF" }}
                        >
                            <Pressable
                                onPress={() =>
                                    setShowRecent(
                                        (value) => !value,
                                    )
                                }
                                className="min-h-[52px] flex-row items-center justify-between px-3.5 py-3"
                            >
                                <View className="flex-1">
                                    <Text className="text-[14px] font-semibold text-[#2F416D]">
                                        Đơn hoàn thành gần đây
                                    </Text>

                                    <Text className="mt-1 text-[11px] text-[#64748B]">
                                        Không phụ thuộc bộ lọc báo cáo
                                    </Text>
                                </View>

                                {showRecent ? (
                                    <ChevronUp
                                        size={19}
                                        color={C.secondary}
                                    />
                                ) : (
                                    <ChevronDown
                                        size={19}
                                        color={C.secondary}
                                    />
                                )}
                            </Pressable>

                            {showRecent && (
                                <View className="border-t border-[#EDF2F5] px-3.5">
                                    {recentCompleted.length === 0 ? (
                                        <Text className="py-5 text-center text-[12px] text-[#64748B]">
                                            Chưa có đơn hoàn thành.
                                        </Text>
                                    ) : (
                                        recentCompleted.map(
                                            (booking, index) => (
                                                <View
                                                    key={
                                                        booking.bookingId ??
                                                        index
                                                    }
                                                    className="flex-row items-center border-b border-[#EDF2F5] py-2.5"
                                                >
                                                    <View className="h-9 w-9 items-center justify-center rounded-xl bg-[#EAF7F1]">
                                                        <ClipboardCheck
                                                            size={18}
                                                            color="#269D86"
                                                        />
                                                    </View>

                                                    <View className="ml-3 flex-1">
                                                        <Text
                                                            className="text-[12px] font-semibold text-[#2F416D]"
                                                            numberOfLines={2}
                                                        >
                                                            {booking.serviceName ||
                                                                booking.packageName ||
                                                                "Dịch vụ"}
                                                        </Text>

                                                        <Text className="mt-1 text-[11px] text-[#64748B]">
                                                            {formatBookingDate(
                                                                booking.completedAt ||
                                                                booking.scheduledTime,
                                                                booking.completedAt ? "INSTANT" : booking.bookingType,
                                                            )}
                                                        </Text>
                                                    </View>

                                                    <View className="ml-2 rounded-lg bg-[#EAF7F1] px-2 py-1">
                                                        <Text className="text-[10px] font-semibold text-[#2F855A]">
                                                            Hoàn thành
                                                        </Text>
                                                    </View>
                                                </View>
                                            ),
                                        )
                                    )}
                                </View>
                            )}
                        </View>

                        {/* ===================================
                            BOOKING NOTICE
                        =================================== */}

                        {!!bookingNotice && (
                            <Text className="mt-3 text-[11px] text-amber-700">
                                {bookingNotice}
                            </Text>
                        )}

                        {/* ===================================
                            FOOTNOTE
                        =================================== */}

                        <Text className="mt-4 text-[11px] leading-5 text-[#64748B]">
                            Lưu ý: Đây là tổng giá trị đơn hoàn thành,
                            chưa phải doanh thu thực nhận.
                            Chưa đối soát thanh toán, hoàn tiền
                            và phí nền tảng.
                        </Text>
                    </>
                )}
            </ScrollView>
        </ProviderLayout>
    );
}
