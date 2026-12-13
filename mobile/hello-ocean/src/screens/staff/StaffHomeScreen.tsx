import {
    bookingDate,
    businessDayKey,
    businessCalendarDate,
} from "../../utils/dateTime";

import React, {
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    CalendarDays,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    CircleDollarSign,
    ClipboardList,
    MessageSquareWarning,
    PackageCheck,
    RefreshCw,
    Star,
    TrendingUp,
    UserRound,
    Wallet,
    MapPin,
    Store,
} from "lucide-react-native";

import apiClient from "../../api/apiClient";
import { AuthContext } from "../../contexts/AuthContext";
import StaffHeader from "../../components/staff/StaffHeader";

import {
    getStaffRatingSummary,
} from "../../api/ReviewApi";

import {
    getMyPayroll,
    getPublicProviderProfile,
} from "../../api/ProviderApi";

import type {
    PayrollEmployeeDetail,
} from "../../api/ProviderApi";

// ======================================================
// COLORS
// ======================================================

const COLORS = {
    page: "#F5EFEB",
    primary: "#2F416D",
    secondary: "#587C8D",
    green: "#16856D",
    border: "#DDE5EC",
};

// ======================================================
// TYPES
// ======================================================

type Period = "week" | "month" | "year";

type Range = {
    from: Date;
    to: Date;
    groupBy: "DAY" | "MONTH";
};

type StaffSummary = {
    assignedBookings?: number;
    completedBookings?: number;
    completedServiceValue?: number;
};

type ChartPoint = {
    period: string;
    completedBookings?: number;
    completedServiceValue?: number;
};

type StaffChart = {
    groupBy?: "DAY" | "MONTH";
    points?: ChartPoint[];
};

type StaffOrder = {
    bookingId: number;
    serviceName?: string;
    customerName?: string;
    scheduledTime?: string;
    bookingType?: "INSTANT" | "SCHEDULED";
    status?: string;
};

type EmployeeProfile = {
    ratingAvg?: number;
    ratingCount?: number;
    providerId?: number;
    shopName?: string;
    workStatus?: string;
};

type StoreInfo = {
    shopName?: string;
    fullAddress?: string;
    addressDetail?: string;
    ownerFullName?: string;
    ratingAvg?: number;
    ratingCount?: number;
};

const WORK_STATUS_TEXT: Record<string, string> = {
    AVAILABLE: "Sẵn sàng",
    BUSY: "Đang làm đơn",
    OFF: "Đang nghỉ",
    LOCKED: "Đã khóa",
};

// ======================================================
// FORMAT HELPERS
// ======================================================

function formatMoney(value?: number) {
    const amount = Number(value ?? 0);

    if (!Number.isFinite(amount)) return "0đ";

    return `${amount.toLocaleString("vi-VN")}đ`;
}

function pad(value: number) {
    return String(value).padStart(2, "0");
}

function dateKey(date: Date) {
    return (
        `${date.getFullYear()}-` +
        `${pad(date.getMonth() + 1)}-` +
        `${pad(date.getDate())}`
    );
}

function localDateTime(date: Date) {
    return (
        `${dateKey(date)}T` +
        `${pad(date.getHours())}:` +
        `${pad(date.getMinutes())}:` +
        `${pad(date.getSeconds())}`
    );
}

function formatDate(date: Date) {
    return (
        `${pad(date.getDate())}/` +
        `${pad(date.getMonth() + 1)}/` +
        `${date.getFullYear()}`
    );
}

function parseLocalDate(value?: string, bookingType?: string) {
    if (!value) return null;

    const date = bookingDate(value, bookingType);

    return Number.isNaN(date.getTime()) ? null : date;
}

function formatTime(value?: string, bookingType?: string) {
    const date = businessCalendarDate(bookingDate(value, bookingType));

    if (!Number.isFinite(date.getTime())) return "--:--";

    return (
        `${pad(date.getHours())}:` +
        `${pad(date.getMinutes())}`
    );
}

// ======================================================
// PERIOD HELPERS
// ======================================================

function getRange(
    period: Period,
    offset: number
): Range {
    const now = businessCalendarDate();

    const today = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate()
    );

    let from: Date;
    let to: Date;
    let groupBy: "DAY" | "MONTH" = "DAY";

    if (period === "week") {
        const weekday = (today.getDay() + 6) % 7;

        from = new Date(today);

        from.setDate(
            today.getDate() - weekday + offset * 7
        );

        to = new Date(from);
        to.setDate(from.getDate() + 7);
    } else if (period === "month") {
        from = new Date(
            today.getFullYear(),
            today.getMonth() + offset,
            1
        );

        to = new Date(
            from.getFullYear(),
            from.getMonth() + 1,
            1
        );
    } else {
        const year = today.getFullYear() + offset;

        from = new Date(year, 0, 1);
        to = new Date(year + 1, 0, 1);

        groupBy = "MONTH";
    }

    return { from, to, groupBy };
}

function formatPeriod(
    period: Period,
    range: Range
) {
    if (period === "week") {
        const end = new Date(range.to);
        end.setDate(end.getDate() - 1);

        return (
            `${formatDate(range.from)} - ` +
            `${formatDate(end)}`
        );
    }

    if (period === "month") {
        return (
            `Tháng ${range.from.getMonth() + 1} ` +
            `năm ${range.from.getFullYear()}`
        );
    }

    return `Năm ${range.from.getFullYear()}`;
}

function formatChartLabel(
    value: string,
    groupBy: "DAY" | "MONTH"
) {
    const parts = String(value).split("-");

    if (groupBy === "MONTH") {
        if (parts.length >= 2) {
            return `T${Number(parts[1])}`;
        }
        return value;
    }

    if (parts.length >= 3) {
        return `${parts[2]}/${parts[1]}`;
    }

    return value;
}

// ======================================================
// API - SỬ DỤNG AXIOS CLIENT CỦA MOBILE
// ======================================================

async function fetchStaffStatistics<T>(
    resource: "" | "chart",
    range: Range
): Promise<T> {
    const params = {
        from: localDateTime(range.from),
        to: localDateTime(range.to),
        ...(resource === "chart"
            ? { groupBy: range.groupBy }
            : {}),
    };

    const suffix = resource ? `/${resource}` : "";

    const response = await apiClient.get<T>(
        `/api/bookings/staff/me/statistics${suffix}`,
        { params }
    );

    return response.data;
}

async function fetchEmployeeProfile(
    staffId: string
): Promise<EmployeeProfile> {
    const response = await apiClient.get<EmployeeProfile>(
        `/api/providers/employees/me/${staffId}`
    );

    return response.data;
}

async function fetchStaffOrders(
    staffId: string
): Promise<StaffOrder[]> {
    const response = await apiClient.get<StaffOrder[]>(
        `/api/bookings/staff/${staffId}`
    );

    return Array.isArray(response.data)
        ? response.data
        : [];
}

function getErrorMessage(error: unknown) {
    const caught = error as {
        response?: {
            status?: number;
            data?: {
                message?: string;
            };
        };
        message?: string;
    };

    if (caught?.response?.status === 401) {
        return "Phiên đăng nhập đã hết hạn.";
    }

    if (caught?.response?.status === 403) {
        return "Bạn không có quyền xem thống kê.";
    }

    return (
        caught?.response?.data?.message ||
        caught?.message ||
        "Không thể tải dữ liệu."
    );
}

// ======================================================
// SECTION HEADING
// ======================================================

function SectionHeading({
    title,
    subtitle,
    icon: Icon,
}: {
    title: string;
    subtitle?: string;
    icon: React.ElementType;
}) {
    return (
        <View className="mb-3 flex-row items-center">
            <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#EEF2F7]">
                <Icon size={16} color={COLORS.primary} />
            </View>

            <View className="ml-2 flex-1">
                <Text className="text-[15px] font-bold text-[#2F416D]">
                    {title}
                </Text>

                {!!subtitle && (
                    <Text className="mt-0.5 text-[11px] text-[#64748B]">
                        {subtitle}
                    </Text>
                )}
            </View>
        </View>
    );
}

// ======================================================
// UTILITY ITEM
// ======================================================

function UtilityItem({
    title,
    description,
    Icon,
    iconColor,
    iconBackground,
    onPress,
    badge,
    last = false,
    disabled = false,
}: {
    title: string;
    description: string;
    Icon: React.ElementType;
    iconColor: string;
    iconBackground: string;
    onPress?: () => void;
    badge?: string;
    last?: boolean;
    disabled?: boolean;
}) {
    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityLabel={title}
            className={`flex-row items-center px-3 py-3 active:bg-slate-50 ${
                last
                    ? ""
                    : "border-b border-[#EDF1F4]"
            }`}
        >
            <View
                className="h-9 w-9 items-center justify-center rounded-xl"
                style={{
                    backgroundColor: iconBackground,
                }}
            >
                <Icon
                    size={18}
                    color={iconColor}
                />
            </View>

            <View className="ml-3 flex-1">
                <View className="flex-row items-center">
                    <Text className="text-[13px] font-semibold text-[#2F416D]">
                        {title}
                    </Text>

                    {!!badge && (
                        <View className="ml-2 min-w-[24px] items-center rounded-full bg-[#EEF2F7] px-2 py-0.5">
                            <Text className="text-[10px] font-bold text-[#2F416D]">
                                {badge}
                            </Text>
                        </View>
                    )}
                </View>

                <Text className="mt-1 text-[11px] text-[#64748B]">
                    {description}
                </Text>
            </View>

            <ChevronRight
                size={17}
                color="#94A3B8"
            />
        </Pressable>
    );
}

// ======================================================
// STAFF HOME SCREEN
// ======================================================

export default function StaffHomeScreen({
    navigation,
}: any) {
    // ==================================================
    // AUTH CONTEXT
    // ==================================================

    const auth = useContext(AuthContext);

    const user = auth?.user;
    const accessToken = auth?.accessToken;
    const isInitializing =
        auth?.isInitializing ?? true;

    const staffId =
        user?.authId != null
            ? String(user.authId)
            : null;

    const isReady =
        !isInitializing &&
        Boolean(accessToken && staffId);

    // ==================================================
    // FILTER STATES
    // ==================================================

    const [period, setPeriod] =
        useState<Period>("month");

    const [periodOffsets, setPeriodOffsets] =
        useState({
            week: 0,
            month: 0,
            year: 0,
        });

    const currentOffset =
        periodOffsets[period];

    const range = useMemo(
        () => getRange(period, currentOffset),
        [period, currentOffset]
    );

    const fromValue = localDateTime(range.from);
    const toValue = localDateTime(range.to);

    const changePeriod = (direction: number) => {
        setPeriodOffsets((previous) => ({
            ...previous,
            [period]: Math.min(
                0,
                previous[period] + direction
            ),
        }));
    };

    // ==================================================
    // DATA STATES
    // ==================================================

    const [summary, setSummary] =
        useState<StaffSummary | null>(null);

    const [chart, setChart] =
        useState<StaffChart | null>(null);

    const [orders, setOrders] =
        useState<StaffOrder[]>([]);

    const [employee, setEmployee] =
        useState<EmployeeProfile | null>(null);

    const [loading, setLoading] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState("");

    const [refreshKey, setRefreshKey] =
        useState(0);

    // Hoa hồng thật trong kỳ đang xem (giống web)
    const [commission, setCommission] =
        useState<PayrollEmployeeDetail | null>(null);

    // Cửa hàng nhân viên đang làm
    const [store, setStore] =
        useState<StoreInfo | null>(null);

    // ==================================================
    // RESET DATA KHI ĐỔI TÀI KHOẢN
    // ==================================================

    useEffect(() => {
        setEmployee(null);
        setOrders([]);
        setSummary(null);
        setChart(null);


        setCommission(null);
        setStore(null);
    }, [staffId, accessToken]);

    // ==================================================
    // LOAD PROFILE + ORDERS
    // ==================================================

    useEffect(() => {
        if (!isReady || !staffId) {
            setEmployee(null);
            setOrders([]);
            return;
        }

        let cancelled = false;

        async function loadStaffData() {
            const results = await Promise.allSettled([
                fetchEmployeeProfile(staffId!),
                fetchStaffOrders(staffId!),
            ]);

            if (cancelled) return;

            const [
                profileResult,
                ordersResult,
            ] = results;

            if (profileResult.status === "fulfilled") {
                let profile = profileResult.value;

                // Số sao lưu sẵn có thể thiếu, tính lại từ đánh giá thật
                try {
                    const summary =
                        await getStaffRatingSummary(staffId!);

                    if (summary.ratingCount > 0) {
                        profile = {
                            ...profile,
                            ...summary,
                        };
                    }
                } catch (caught) {
                    console.warn(
                        "STAFF RATING ERROR:",
                        getErrorMessage(caught)
                    );
                }

                if (cancelled) return;

                setEmployee(profile);
            } else {
                setEmployee(null);
                console.warn(
                    "STAFF PROFILE ERROR:",
                    getErrorMessage(profileResult.reason)
                );
            }

            if (ordersResult.status === "fulfilled") {
                setOrders(ordersResult.value);
            } else {
                setOrders([]);
                console.warn(
                    "STAFF ORDERS ERROR:",
                    getErrorMessage(ordersResult.reason)
                );
            }
        }

        void loadStaffData();

        return () => {
            cancelled = true;
        };
    }, [
        isReady,
        staffId,
        accessToken,
        refreshKey,
    ]);

    // ==================================================
    // LOAD STATISTICS
    // ==================================================

    useEffect(() => {
        if (!isReady) {
            setSummary(null);
            setChart(null);

            setLoading(false);
            setRefreshing(false);

            if (!isInitializing) {
                setError(
                    "Không xác định được phiên đăng nhập của nhân viên."
                );
            }

            return;
        }

        let cancelled = false;

        async function loadStatistics() {
            setLoading(true);
            setError("");

            // Không giữ số liệu của kỳ trước trên kỳ mới.
            setSummary(null);
            setChart(null);



            try {
                const [
                    summaryData,
                    chartData,

                ] = await Promise.all([
                    fetchStaffStatistics<StaffSummary>(
                        "",
                        range
                    ),
                    fetchStaffStatistics<StaffChart>(
                        "chart",
                        range
                    ),
                ]);

                if (cancelled) return;

                setSummary(summaryData);
                setChart(chartData);

            } catch (caught) {
                if (!cancelled) {
                    console.error(
                        "STAFF STATISTICS ERROR:",
                        caught
                    );

                    setSummary(null);
                    setChart(null);


                    setError(
                        getErrorMessage(caught)
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        }

        void loadStatistics();

        return () => {
            cancelled = true;
        };
    }, [
        isReady,
        staffId,
        accessToken,
        fromValue,
        toValue,
        range.groupBy,
        refreshKey,
    ]);

    // LOAD COMMISSION (GET /api/providers/payroll/me)
    useEffect(() => {
        if (!isReady) {
            setCommission(null);
            return;
        }

        let cancelled = false;

        setCommission(null);

        getMyPayroll(fromValue, toValue)
            .then((data) => {
                if (!cancelled) setCommission(data);
            })
            .catch((caught) => {
                if (!cancelled) {
                    setCommission(null);
                    console.warn(
                        "STAFF COMMISSION ERROR:",
                        getErrorMessage(caught)
                    );
                }
            });

        return () => {
            cancelled = true;
        };
    }, [
        isReady,
        staffId,
        accessToken,
        fromValue,
        toValue,
        refreshKey,
    ]);

    // LOAD STORE (cơ sở trực thuộc)
    const storeId = employee?.providerId;

    useEffect(() => {
        if (!storeId) {
            setStore(null);
            return;
        }

        let cancelled = false;

        getPublicProviderProfile(Number(storeId))
            .then((data) => {
                if (!cancelled) setStore(data ?? null);
            })
            .catch((caught) => {
                if (!cancelled) {
                    setStore(null);
                    console.warn(
                        "STAFF STORE ERROR:",
                        getErrorMessage(caught)
                    );
                }
            });

        return () => {
            cancelled = true;
        };
    }, [storeId, refreshKey]);

    // ==================================================
    // REFRESH
    // ==================================================

    const refresh = useCallback(() => {
        if (!isReady) return;

        setRefreshing(true);

        setRefreshKey((previous) => previous + 1);
    }, [isReady]);

    // ==================================================
    // TODAY AGENDA
    // ==================================================

    const today = businessDayKey();

    const agenda = useMemo(() => {
        const activeStatuses = [
            "CONFIRMED",
            "ON_THE_WAY",
            "ARRIVAL_CONFIRMING",
            "ARRIVED",
            "IN_PROGRESS",
            "COMPLETION_CONFIRMING",
        ];

        return orders
            .filter((order) => {
                const scheduled = parseLocalDate(order.scheduledTime, order.bookingType);

                if (!scheduled) return false;

                return (
                    businessDayKey(scheduled) === today &&
                    activeStatuses.includes(
                        order.status || ""
                    )
                );
            })
            .sort((a, b) => {
                const aTime =
                    parseLocalDate(a.scheduledTime, a.bookingType)?.getTime() ?? 0;

                const bTime =
                    parseLocalDate(b.scheduledTime, b.bookingType)?.getTime() ?? 0;

                return aTime - bTime;
            });
    }, [orders, today]);

    // ==================================================
    // CHART
    // ==================================================

    const chartPoints = Array.isArray(chart?.points)
        ? chart.points
        : [];

    const maxChartValue = Math.max(
        1,
        ...chartPoints.map((point) =>
            Number(point.completedServiceValue || 0)
        )
    );

    // ==================================================
    // QUICK STATISTICS
    // ==================================================

    const quickStats = [
        {
            label: "Đơn phân công",
            value: summary
                ? String(summary.assignedBookings ?? 0)
                : "—",
            description: "Trong kỳ đang chọn",
            icon: ClipboardList,
            screen: "StaffOrders",
            color: COLORS.primary,
            background: "#EEF2F7",
        },
        {
            label: "Đánh giá",
            value:
                Number(employee?.ratingCount || 0) > 0
                    ? Number(
                        employee?.ratingAvg || 0
                    ).toFixed(1)
                    : "—",
            description:
                Number(employee?.ratingCount || 0) > 0
                    ? `${employee?.ratingCount} lượt đánh giá`
                    : "Chưa có đánh giá",
            icon: Star,
            screen: "StaffReviews",
            color: "#D59A22",
            background: "#FFF8E7",
        },
        {
            label: "Hoàn thành",
            value: summary
                ? String(summary.completedBookings ?? 0)
                : "—",
            description: "Trong kỳ đang chọn",
            icon: PackageCheck,
            screen: "StaffOrders",
            color: COLORS.green,
            background: "#EEF7F2",
        },
        {
            label: "Hoa hồng",
            value: commission
                ? formatMoney(commission.totalCommission ?? 0)
                : "—",
            description: commission
                ? `Chờ nhận ${formatMoney(commission.unpaidAmount ?? 0)}`
                : "Trong kỳ đang chọn",
            icon: CircleDollarSign,
            screen: "StaffPayroll",
            color: COLORS.secondary,
            background: "#EEF2F7",
        },
    ];

    // ==================================================
    // RENDER
    // ==================================================

    return (
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.page }}>
            <StaffHeader />

            <ScrollView
                style={{ flex: 1, backgroundColor: COLORS.page }}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{
                    paddingBottom: 36,
                    backgroundColor: COLORS.page,
                }}
                refreshControl={
                    <RefreshControl
                        refreshing={refreshing}
                        onRefresh={refresh}
                        tintColor={COLORS.primary}
                    />
                }
            >
                {/* =====================================
                   OVERVIEW
                ====================================== */}

                <View className="px-4 pt-4">
                    <View className="mb-3 flex-row items-center justify-between">
                        <View>
                            <Text className="text-[19px] font-bold text-[#2F416D]">
                                Tổng quan công việc
                            </Text>

                            <Text className="mt-1 text-[11px] text-[#64748B]">
                                Kết quả công việc cá nhân
                            </Text>
                        </View>

                        <Pressable
                            onPress={refresh}
                            disabled={!isReady || loading}
                            accessibilityRole="button"
                            accessibilityLabel="Làm mới"
                            className="h-9 w-9 items-center justify-center rounded-lg border border-[#D9E6F2] bg-white"
                        >
                            <RefreshCw
                                size={15}
                                color={COLORS.secondary}
                            />
                        </Pressable>
                    </View>

                    <View className="rounded-2xl border border-[#D9E6F2] bg-white p-3">
                        <View className="flex-row flex-wrap justify-between" style={{ rowGap: 6 }}>
                            {quickStats.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <Pressable
                                        key={item.label}
                                        onPress={() =>
                                            navigation.navigate(item.screen)
                                        }
                                        accessibilityRole="button"
                                        className="w-[48.5%] rounded-xl border border-[#D9E6F2] bg-white px-2.5 py-1.5 active:bg-slate-50"
                                        style={{ minHeight: 80 }}
                                    >
                                        <View className="flex-row items-center gap-2">
                                            <View
                                                className="h-7 w-7 items-center justify-center rounded-lg"
                                                style={{ backgroundColor: item.background }}
                                            >
                                                <Icon size={14} color={item.color} />
                                            </View>

                                            <Text
                                                numberOfLines={1}
                                                adjustsFontSizeToFit
                                                minimumFontScale={0.7}
                                                className="flex-1 text-[20px] font-bold text-[#2F416D]"
                                            >
                                                {item.value}
                                            </Text>
                                        </View>

                                        <Text numberOfLines={2} className="mt-1 text-[11px] font-semibold text-[#475569]">
                                            {item.label}
                                        </Text>

                                        <Text numberOfLines={2} className="mt-0.5 text-[10px] text-[#64748B]">
                                            {item.description}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>
                    </View>
                </View>

                {/* =====================================
                   ERROR
                ====================================== */}

                {!!error && (
                    <View
                        className="mx-4 mb-3 rounded-xl border border-amber-200 bg-amber-50 p-3"
                    >
                        <Text className="text-[12px] text-amber-800">
                            {error}
                        </Text>
                    </View>
                )}

                {/* =====================================
                   TODAY AGENDA
                ====================================== */}

                <View className="px-4 pt-4">
                    <SectionHeading
                        title="Lịch trình hôm nay"
                        subtitle="Các công việc được phân công trong ngày"
                        icon={CalendarDays}
                    />

                    <View className="overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white px-4">

                        {agenda.length === 0 ? (
                            <View className="items-center py-5">
                                <CalendarDays
                                    size={24}
                                    color="#BBC8D4"
                                />

                                <Text className="mt-2 text-[12px] text-[#64748B]">
                                    Hôm nay chưa có lịch trình công việc.
                                </Text>
                            </View>
                        ) : (
                            agenda.map((item, index) => {
                                const active =
                                    item.status !== "CONFIRMED";

                                return (
                                    <View
                                        key={item.bookingId}
                                        className={`flex-row items-center py-3 ${
                                            index < agenda.length - 1
                                                ? "border-b border-[#EDF1F4]"
                                                : ""
                                        }`}
                                    >
                                        <View
                                            className={`h-10 w-10 items-center justify-center rounded-xl ${
                                                active
                                                    ? "bg-[#E7F5EF]"
                                                    : "bg-[#EEF2F7]"
                                            }`}
                                        >
                                            <Text
                                                className={`text-[11px] font-bold ${
                                                    active
                                                        ? "text-[#16856D]"
                                                        : "text-[#2F416D]"
                                                }`}
                                            >
                                                {formatTime(item.scheduledTime, item.bookingType)}
                                            </Text>
                                        </View>

                                        <View className="ml-3 flex-1">
                                            <Text
                                                numberOfLines={1}
                                                className="text-[13px] font-semibold text-[#1E293B]"
                                            >
                                                {item.serviceName ||
                                                    "Dịch vụ"}
                                            </Text>

                                            <Text className="mt-1 text-[11px] text-[#64748B]">
                                                {item.customerName ||
                                                    "Khách hàng"}{" "}
                                                · #{item.bookingId}
                                            </Text>
                                        </View>

                                        <Text className={`rounded-md px-2 py-1 text-[10px] font-semibold ${active ? "bg-emerald-50 text-[#16856D]" : "bg-[#EEF2F7] text-[#587C8D]"}`}>
                                            {active
                                                ? "Đang xử lý"
                                                : "Chờ thực hiện"}
                                        </Text>
                                    </View>
                                );
                            })
                        )}
                    </View>
                </View>

                {/* =====================================
                   PERFORMANCE
                ====================================== */}

                <View className="px-4 pt-4">
                    <SectionHeading
                        title="Hiệu suất công việc"
                        subtitle="Thống kê theo khoảng thời gian"
                        icon={TrendingUp}
                    />

                    <View className="rounded-2xl border border-[#D9E6F2] bg-white p-3">

                        {/* PERIOD FILTER */}

                        <View className="flex-row rounded-xl border border-[#E7EDF2] bg-[#F8FAFC] p-1">
                            {[
                                {
                                    key: "week",
                                    label: "Theo tuần",
                                },
                                {
                                    key: "month",
                                    label: "Theo tháng",
                                },
                                {
                                    key: "year",
                                    label: "Theo năm",
                                },
                            ].map((item) => {
                                const active =
                                    period === item.key;

                                return (
                                    <Pressable
                                        key={item.key}
                                        onPress={() =>
                                            setPeriod(
                                                item.key as Period
                                            )
                                        }
                                        className={`flex-1 items-center rounded-md py-2 ${
                                            active
                                                ? "bg-[#E5EDF8]"
                                                : ""
                                        }`}
                                    >
                                        <Text
                                            className={`text-[11px] font-semibold ${
                                                active
                                                    ? "text-[#2F416D]"
                                                    : "text-[#64748B]"
                                            }`}
                                        >
                                            {item.label}
                                        </Text>
                                    </Pressable>
                                );
                            })}
                        </View>

                        {/* COMPLETED SERVICE VALUE */}

                        <View className="mt-3 rounded-xl bg-[#F0F5FA] px-3 py-2.5">
                            <View className="flex-row items-center justify-between">
                                <Text className="flex-1 text-[11px] font-medium text-[#475569]">
                                    Giá trị dịch vụ hoàn thành
                                </Text>

                                {loading && (
                                    <ActivityIndicator
                                        size="small"
                                        color={COLORS.secondary}
                                    />
                                )}
                            </View>

                            <Text className="mt-1 text-[20px] font-bold text-[#2F416D]">
                                {summary
                                    ? formatMoney(
                                        summary.completedServiceValue
                                    )
                                    : "—"}
                            </Text>

                            {/* PERIOD NAVIGATION */}

                            <View className="mt-2 flex-row items-center justify-center border-t border-[#D9E6F2] pt-1">
                                <Pressable
                                    onPress={() =>
                                        changePeriod(-1)
                                    }
                                    disabled={loading}
                                    accessibilityRole="button"
                                    accessibilityLabel="Kỳ trước"
                                    className="h-8 w-8 items-center justify-center"
                                >
                                    <ChevronLeft
                                        size={18}
                                        color={COLORS.secondary}
                                    />
                                </Pressable>

                                <Text
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                    className="mx-1 flex-1 text-center text-[12px] font-bold text-[#2F416D]"
                                >
                                    {formatPeriod(period, range)}
                                </Text>

                                <Pressable
                                    onPress={() =>
                                        changePeriod(1)
                                    }
                                    disabled={
                                        loading ||
                                        currentOffset >= 0
                                    }
                                    accessibilityRole="button"
                                    accessibilityLabel="Kỳ tiếp theo"
                                    className="h-8 w-8 items-center justify-center"
                                >
                                    <ChevronRight
                                        size={18}
                                        color={
                                            currentOffset >= 0
                                                ? "#C4CDD5"
                                                : COLORS.secondary
                                        }
                                    />
                                </Pressable>
                            </View>
                        </View>

                        {/* COUNTERS */}

                        <View className="mt-2 flex-row justify-between py-2.5">

                            <View className="flex-1 items-center">
                                <Text className="text-[12px] text-[#64748B]">
                                    Được giao
                                </Text>

                                <Text className="mt-1 text-[15px] font-bold text-[#2F416D]">
                                    {summary
                                        ? summary.assignedBookings ?? 0
                                        : "—"}
                                </Text>
                            </View>

                            <View className="w-px bg-[#DDE5EC]" />

                            <View className="flex-1 items-center">
                                <Text className="text-[12px] text-[#64748B]">
                                    Hoàn thành
                                </Text>

                                <Text className="mt-1 text-[15px] font-bold text-[#16856D]">
                                    {summary
                                        ? summary.completedBookings ?? 0
                                        : "—"}
                                </Text>
                            </View>

                            <View className="w-px bg-[#DDE5EC]" />

                            <View className="flex-1 items-center">
                                <Text className="text-[12px] text-[#64748B]">
                                    Hoa hồng
                                </Text>

                                <Text
                                    numberOfLines={1}
                                    adjustsFontSizeToFit
                                    className="mt-1 text-[13px] font-bold text-[#2F416D]"
                                >
                                    {commission
                                        ? formatMoney(commission.totalCommission ?? 0)
                                        : "—"}
                                </Text>
                            </View>
                        </View>

                        {/* CHART */}

                        <View className="mt-1 border-t border-[#E7EDF2] pt-3">

                            <View className="flex-row items-center">
                                <View className="mr-1.5 h-1.5 w-1.5 rounded-full bg-[#587C8D]" />

                                <Text className="text-[11px] font-semibold text-[#475569]">
                                    Giá trị dịch vụ theo{" "}
                                    {range.groupBy === "MONTH"
                                        ? "tháng"
                                        : "ngày"}
                                </Text>
                            </View>

                            {chartPoints.length === 0 ? (
                                <View className="h-24 items-center justify-center">
                                    <Text className="text-[12px] text-[#64748B]">
                                        {loading
                                            ? "Đang tải biểu đồ..."
                                            : "Chưa có dữ liệu"}
                                    </Text>
                                </View>
                            ) : (
                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    className="mt-3"
                                >
                                    <View className="flex-row items-end">
                                        {chartPoints.map((point) => {
                                            const value = Number(
                                                point.completedServiceValue || 0
                                            );

                                            const height =
                                                value <= 0
                                                    ? 0
                                                    : Math.max(
                                                        4,
                                                        (value /
                                                            maxChartValue) *
                                                            98
                                                    );

                                            return (
                                                <View
                                                    key={point.period}
                                                    className="mr-2 items-center"
                                                    style={{
                                                        width: 27,
                                                    }}
                                                >
                                                    <View className="h-[104px] w-5 justify-end rounded-t-md bg-[#F1F5F9]">
                                                        <View
                                                            className="w-full rounded-t-md bg-[#6688B2]"
                                                            style={{
                                                                height,
                                                            }}
                                                        />
                                                    </View>

                                                    <Text
                                                        numberOfLines={1}
                                                        className="mt-1 text-[10px] font-semibold text-[#64748B]"
                                                    >
                                                        {formatChartLabel(
                                                            point.period,
                                                            chart?.groupBy ||
                                                                range.groupBy
                                                        )}
                                                    </Text>
                                                </View>
                                            );
                                        })}
                                    </View>
                                </ScrollView>
                            )}
                        </View>

                        <Text className="mt-3 text-[11px] leading-4 text-[#64748B]">
                            Giá trị dịch vụ không phải là tiền lương
                            hoặc hoa hồng thực nhận.
                        </Text>
                    </View>
                </View>

                {/* =====================================
                STORE
                ====================================== */}

                <View className="px-4 pt-4">
                    <Text className="mb-3 text-[15px] font-bold text-[#2F416D]">
                        Cơ sở trực thuộc
                    </Text>

                    <View
                        className="rounded-2xl border border-[#D9E6F2] p-3"
                        style={{ backgroundColor: "#FFFFFF" }}
                    >
                        <View className="flex-row items-center">
                            <View
                                className="h-10 w-10 items-center justify-center rounded-xl"
                                style={{ backgroundColor: "#EEF2F7" }}
                            >
                                <Store size={20} color={COLORS.primary} />
                            </View>

                            <View className="ml-3 flex-1">
                                <Text
                                    numberOfLines={1}
                                    className="text-[13px] font-bold text-[#2F416D]"
                                >
                                    {store?.shopName ||
                                        employee?.shopName ||
                                        "Chưa có thông tin cửa hàng"}
                                </Text>

                                <View className="mt-1 flex-row items-center">
                                    <MapPin size={11} color="#94A3B8" />

                                    <Text
                                        numberOfLines={2}
                                        className="ml-1 flex-1 text-[12px] text-slate-500"
                                    >
                                        {store?.fullAddress ||
                                            store?.addressDetail ||
                                            "Chưa cập nhật địa chỉ"}
                                    </Text>
                                </View>
                            </View>
                        </View>

                        <View
                            className="mt-3 rounded-xl p-3"
                            style={{ backgroundColor: "#F6F8FB" }}
                        >
                            {[
                                {
                                    icon: UserRound,
                                    label: "Chủ cửa hàng",
                                    value:
                                        store?.ownerFullName ||
                                        "Chưa cập nhật",
                                },
                                {
                                    icon: Star,
                                    label: "Đánh giá cửa hàng",
                                    value:
                                        Number(store?.ratingCount || 0) > 0
                                            ? `${Number(store?.ratingAvg || 0).toFixed(1)}/5 (${store?.ratingCount} lượt)`
                                            : "Chưa có đánh giá",
                                },
                                {
                                    icon: CheckCircle2,
                                    label: "Trạng thái làm việc",
                                    value: employee?.workStatus
                                        ? WORK_STATUS_TEXT[employee.workStatus] ||
                                          employee.workStatus
                                        : "Chưa có dữ liệu",
                                },
                            ].map((row, index) => {
                                const RowIcon = row.icon;

                                return (
                                    <View
                                        key={row.label}
                                        className={`flex-row items-center ${index > 0 ? "mt-2" : ""}`}
                                    >
                                        <RowIcon
                                            size={13}
                                            color={COLORS.secondary}
                                        />

                                        <Text className="ml-2 text-[12px] text-[#64748B]">
                                            {row.label}:
                                        </Text>

                                        <Text
                                            numberOfLines={2}
                                            className="ml-2 flex-1 text-right text-[12px] font-semibold text-[#2F416D]"
                                        >
                                            {row.value}
                                        </Text>
                                    </View>
                                );
                            })}
                        </View>
                    </View>
                </View>

                {/* =====================================
                UTILITIES
                ====================================== */}

                <View className="px-4 pt-4">
                    <Text className="mb-3 text-[15px] font-bold text-[#2F416D]">
                        Tiện ích
                    </Text>

                    <View className="overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">

                        {/* LEAVE REQUESTS */}
                        <UtilityItem
                            title="Nghỉ phép"
                            description="Gửi đơn và theo dõi trạng thái xét duyệt"
                            Icon={CalendarDays}
                            iconColor="#7C62A8"
                            iconBackground="#F1EDFA"
                            onPress={() =>
                                navigation.navigate("StaffLeaveRequests")
                            }
                        />

                        {/* PAYROLL */}
                        <UtilityItem
                            title="Lương của tôi"
                            description="Hoa hồng theo tháng, đã nhận và chờ nhận"
                            Icon={Wallet}
                            iconColor="#16856D"
                            iconBackground="#EEF7F2"
                            onPress={() =>
                                navigation.navigate("StaffPayroll")
                            }
                        />

                        {/* COMPLAINTS */}
                        <UtilityItem
                            title="Khiếu nại được giao"
                            description="Kiểm tra và gửi phản hồi khiếu nại"
                            Icon={MessageSquareWarning}
                            iconColor="#D97706"
                            iconBackground="#FFF4E8"
                            onPress={() =>
                                navigation.navigate("StaffComplaints")
                            }
                        />

                        {/* REVIEWS */}
                        <UtilityItem
                            title="Đánh giá khách hàng"
                            description="Xem nhận xét và điểm đánh giá"
                            Icon={Star}
                            iconColor="#D59A22"
                            iconBackground="#FFF8E7"
                            onPress={() =>
                                navigation.navigate("StaffReviews")
                            }
                            last
                        />

                    </View>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}
