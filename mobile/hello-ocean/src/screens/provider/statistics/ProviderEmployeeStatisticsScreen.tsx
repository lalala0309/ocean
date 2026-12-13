import {
    businessCalendarDate,
} from "../../../utils/dateTime";

import { useEffect, useMemo, useState } from "react";
import type { ComponentType } from "react";
import {
    ActivityIndicator,
    Image,
    Platform,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useNavigation } from "@react-navigation/native";

import {
    ArrowLeft,
    ArrowDownUp,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    ClipboardList,
    RefreshCw,
    Search,
    Star,
    Trophy,
    Users,
    Wallet,
} from "lucide-react-native";

import { useAuth } from "../../../hooks/useAuth";
import ProviderHeader from "../../../components/provider/ProviderHeader";
import ProviderLayout from "../../../layouts/ProviderLayout";

import {
    getProviderProfile,
    getProviderEmployees,
    getProviderEmployeeStatistics,
} from "../../../api/ProviderApi";

import type {
    ProviderEmployee,
    ProviderEmployeeStatisticsItem,
} from "../../../api/ProviderApi";

// =====================================================
// TYPES
// =====================================================

type FilterType = "WEEK" | "MONTH" | "YEAR" | "CUSTOM";
type DateTarget = "from" | "to" | null;

type SortType =
    | "completed"
    | "assigned"
    | "value"
    | "rating";

type WorkStatus =
    | "READY"
    | "BUSY"
    | "OFF"
    | "INACTIVE"
    | "OTHER";

type StatusFilter = "ALL" | WorkStatus;

type EmployeeRow = ProviderEmployee & {
    displayName: string;
    assignedBookings: number;
    completedBookings: number;
    completedBookingValue: number;
    ratingAvg?: number | null;
    ratingCount?: number | null;
};

type DateRange = {
    from: Date;
    to: Date;
    label: string;
};

type IconComponent = ComponentType<{
    size?: number;
    color?: string;
}>;

// =====================================================
// CONFIG
// =====================================================

const COLORS = {
    primary: "#2F416D",
    secondary: "#587C8D",
    muted: "#8196A0",
    border: "#D9E6F2",
};

const STATUS_INFO: Record<
    WorkStatus,
    { label: string; color: string; background: string }
> = {
    READY: {
        label: "Sẵn sàng",
        color: "#17866A",
        background: "#E9F7F1",
    },
    BUSY: {
        label: "Đang bận",
        color: "#AA751F",
        background: "#FFF5E2",
    },
    OFF: {
        label: "Nghỉ",
        color: "#BB5966",
        background: "#FFF0F2",
    },
    INACTIVE: {
        label: "Ngừng hoạt động",
        color: "#64748B",
        background: "#F1F5F9",
    },
    OTHER: {
        label: "Khác",
        color: "#728697",
        background: "#F2F6F8",
    },
};

const STATUS_KEYS: WorkStatus[] = [
    "READY",
    "BUSY",
    "OFF",
    "INACTIVE",
    "OTHER",
];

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

        return {
            from,
            to: addDays(from, 7),
            label:
                `${formatDate(from)} - ` +
                formatDate(addDays(from, 6)),
        };
    }

    if (filter === "MONTH") {
        const from = new Date(
            today.getFullYear(),
            today.getMonth() + offset,
            1,
        );

        return {
            from,
            to: new Date(
                from.getFullYear(),
                from.getMonth() + 1,
                1,
            ),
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

    return {
        from,
        to: addDays(end, 1),
        label: `${formatDate(from)} - ${formatDate(end)}`,
    };
}

// =====================================================
// STATUS HELPERS
// =====================================================

function getWorkStatus(
    employee: ProviderEmployee,
): WorkStatus {
    if (employee.isActive === false) {
        return "INACTIVE";
    }

    const status = String(
        employee.workStatus || "",
    ).trim().toUpperCase();

    if (status === "AVAILABLE" || status === "READY") {
        return "READY";
    }

    if (status === "BUSY") return "BUSY";
    if (status === "OFF") return "OFF";

    return "OTHER";
}

function normalizeList<T>(response: unknown): T[] {
    if (Array.isArray(response)) {
        return response as T[];
    }

    if (!response || typeof response !== "object") {
        return [];
    }

    const payload = response as {
        content?: unknown;
        data?: unknown;
        employees?: unknown;
    };

    const list =
        payload.content ??
        payload.data ??
        payload.employees ??
        [];

    return Array.isArray(list) ? (list as T[]) : [];
}

// =====================================================
// SMALL KPI CARD
// =====================================================

function MetricCard({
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
            className="w-[48.5%] rounded-xl border border-[#D9E6F2] px-3 py-2.5"
            style={{ backgroundColor: "#FFFFFF", minHeight: 88 }}
        >
            <View className="flex-row items-center gap-2">
                <View
                    className="h-7 w-7 items-center justify-center rounded-lg"
                    style={{ backgroundColor: background }}
                >
                    <Icon size={15} color={color} />
                </View>

                <Text className="flex-1 text-[11px] font-medium leading-[15px] text-[#475569]">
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
// AVATAR
// =====================================================

function EmployeeAvatar({
    employee,
    size = 36,
}: {
    employee: EmployeeRow;
    size?: number;
}) {
    const [failed, setFailed] = useState(false);

    const name =
        employee.displayName ||
        employee.fullName ||
        "Nhân viên";

    // Chỉ sử dụng URL ảnh tuyệt đối.
    // Nếu Backend trả đường dẫn tương đối,
    // tạm hiển thị chữ cái đại diện.
    const uri = employee.avatarUrl || "";

    if (
        !failed &&
        /^https?:\/\//i.test(uri)
    ) {
        return (
            <Image
                source={{ uri }}
                onError={() => setFailed(true)}
                style={{
                    width: size,
                    height: size,
                    borderRadius: 10,
                }}
            />
        );
    }

    return (
        <View
            className="items-center justify-center rounded-xl bg-[#EAF0F7]"
            style={{
                width: size,
                height: size,
            }}
        >
            <Text className="text-[13px] font-bold text-[#2F416D]">
                {name.charAt(0).toUpperCase()}
            </Text>
        </View>
    );
}

// =====================================================
// MAIN SCREEN
// =====================================================

export default function ProviderEmployeeStatisticsScreen() {
    const navigation = useNavigation();
    const { user } = useAuth();

    const authUser = user as
        | {
              authId?: number;
              userId?: number;
              id?: number;
              role?: string;
          }
        | null
        | undefined;

    const providerUserId = Number(
        authUser?.authId ??
        authUser?.userId ??
        authUser?.id ??
        0,
    );

    // FILTER
    const [filter, setFilter] =
        useState<FilterType>("MONTH");

    const [offset, setOffset] = useState(0);

    const [customFrom, setCustomFrom] = useState(
        addDays(businessCalendarDate(), -29),
    );

    const [customTo, setCustomTo] = useState(
        businessCalendarDate(),
    );

    const [dateTarget, setDateTarget] =
        useState<DateTarget>(null);

    // DATA
    const [employees, setEmployees] =
        useState<ProviderEmployee[]>([]);

    const [statistics, setStatistics] =
        useState<ProviderEmployeeStatisticsItem[]>([]);

    // UI
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshKey, setRefreshKey] = useState(0);

    const [search, setSearch] = useState("");
    const [sortBy, setSortBy] =
        useState<SortType>("completed");

    const [statusFilter, setStatusFilter] =
        useState<StatusFilter>("ALL");

    const [showDetails, setShowDetails] =
        useState(true);

    const [showSortOptions, setShowSortOptions] =
        useState(false);

    // =================================================
    // DATE RANGE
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

            if (!providerUserId || !range) {
                setEmployees([]);
                setStatistics([]);

                setError(
                    rangeResult.error ||
                    "Không tìm thấy tài khoản Provider.",
                );

                setLoading(false);
                return;
            }

            if (
                authUser?.role &&
                authUser.role !== "SERVICE_PROVIDER_ORGANIZATION"
            ) {
                setEmployees([]);
                setStatistics([]);
                setError(
                    "Chức năng chỉ dành cho Provider tổ chức.",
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

                if (
                    String(
                        profile.providerType || "",
                    ).toUpperCase() !== "ORGANIZATION"
                ) {
                    throw new Error(
                        "Chức năng chỉ dành cho nhà cung cấp tập thể.",
                    );
                }

                const params = {
                    from: localDateTime(range.from),
                    to: localDateTime(range.to),
                };

                const [employeeResponse, statsResponse] =
                    await Promise.all([
                        getProviderEmployees(providerUserId),
                        getProviderEmployeeStatistics(
                            profile.profileId,
                            params,
                        ),
                    ]);

                if (cancelled) return;

                setEmployees(
                    normalizeList<ProviderEmployee>(
                        employeeResponse,
                    ),
                );

                setStatistics(
                    normalizeList<ProviderEmployeeStatisticsItem>(
                        statsResponse,
                    ),
                );
            } catch (caught: any) {
                if (cancelled) return;

                setEmployees([]);
                setStatistics([]);

                const status = caught?.response?.status;

                setError(
                    status === 401
                        ? "Phiên đăng nhập đã hết hạn."
                        : status === 403
                          ? "Bạn không có quyền xem thống kê nhân viên."
                          : caught?.message ||
                            "Không thể tải thống kê nhân viên.",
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
        authUser?.role,
        range?.from.getTime(),
        range?.to.getTime(),
        rangeResult.error,
        refreshKey,
    ]);

    // =================================================
    // MERGE EMPLOYEES AND STATISTICS
    // =================================================

    const rows = useMemo<EmployeeRow[]>(() => {
        const employeeMap = new Map(
            employees.map((employee) => [
                Number(employee.employeeId),
                employee,
            ]),
        );

        const statMap = new Map(
            statistics.map((item) => [
                Number(item.employeeId),
                item,
            ]),
        );

        const ids = new Set([
            ...employeeMap.keys(),
            ...statMap.keys(),
        ]);

        return [...ids].map((id) => {
            const employee = employeeMap.get(id);
            const stat = statMap.get(id);

            return {
                employeeId: id,
                userId: employee?.userId ?? 0,
                ...employee,
                displayName:
                    employee?.displayName ||
                    employee?.fullName ||
                    employee?.name ||
                    `Nhân viên #${id}`,
                assignedBookings: Number(
                    stat?.assignedBookings || 0,
                ),
                completedBookings: Number(
                    stat?.completedBookings || 0,
                ),
                completedBookingValue: Number(
                    stat?.completedBookingValue || 0,
                ),
                ratingAvg: (
                    employee as
                        | (ProviderEmployee & {
                              ratingAvg?: number;
                          })
                        | undefined
                )?.ratingAvg,
                ratingCount: (
                    employee as
                        | (ProviderEmployee & {
                              ratingCount?: number;
                          })
                        | undefined
                )?.ratingCount,
            };
        });
    }, [employees, statistics]);

    // =================================================
    // SUMMARY
    // =================================================

    const totals = useMemo(() => {
        return rows.reduce(
            (sum, employee) => ({
                assigned:
                    sum.assigned +
                    employee.assignedBookings,
                completed:
                    sum.completed +
                    employee.completedBookings,
                value:
                    sum.value +
                    employee.completedBookingValue,
                performers:
                    sum.performers +
                    (employee.completedBookings > 0 ? 1 : 0),
            }),
            {
                assigned: 0,
                completed: 0,
                value: 0,
                performers: 0,
            },
        );
    }, [rows]);

    // =================================================
    // RANKING
    // =================================================

    const ranking = useMemo(
        () =>
            [...rows]
                .sort(
                    (a, b) =>
                        b.completedBookings -
                            a.completedBookings ||
                        b.completedBookingValue -
                            a.completedBookingValue ||
                        a.employeeId - b.employeeId,
                )
                .slice(0, 5),
        [rows],
    );

    const maxCompleted = Math.max(
        1,
        ...ranking.map(
            (employee) => employee.completedBookings,
        ),
    );

    // =================================================
    // STATUS SUMMARY
    // =================================================

    const statusCounts = useMemo(() => {
        const counts: Record<WorkStatus, number> = {
            READY: 0,
            BUSY: 0,
            OFF: 0,
            INACTIVE: 0,
            OTHER: 0,
        };

        // Theo Web: trạng thái lấy từ danh sách
        // nhân viên thực tế, không phải thống kê kỳ.
        employees.forEach((employee) => {
            counts[getWorkStatus(employee)] += 1;
        });

        return counts;
    }, [employees]);

    // =================================================
    // SEARCH, FILTER AND SORT
    // =================================================

    const visibleRows = useMemo(() => {
        const keyword = search.trim().toLowerCase();

        return rows
            .filter((employee) => {
                const matchSearch =
                    `${employee.displayName} ${employee.employeeId}`
                        .toLowerCase()
                        .includes(keyword);

                const matchStatus =
                    statusFilter === "ALL" ||
                    getWorkStatus(employee) === statusFilter;

                return matchSearch && matchStatus;
            })
            .sort((a, b) => {
                if (sortBy === "assigned") {
                    return (
                        b.assignedBookings - a.assignedBookings ||
                        a.employeeId - b.employeeId
                    );
                }

                if (sortBy === "value") {
                    return (
                        b.completedBookingValue -
                            a.completedBookingValue ||
                        a.employeeId - b.employeeId
                    );
                }

                if (sortBy === "rating") {
                    return (
                        Number(b.ratingAvg || 0) -
                            Number(a.ratingAvg || 0) ||
                        a.employeeId - b.employeeId
                    );
                }

                return (
                    b.completedBookings - a.completedBookings ||
                    b.completedBookingValue -
                        a.completedBookingValue ||
                    a.employeeId - b.employeeId
                );
            });
    }, [rows, search, statusFilter, sortBy]);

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
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingTop: 16,
                    paddingBottom: 32,
                }}
            >
                {/* HEADER */}

                <View className="mb-3 flex-row items-center gap-2.5">
                    <Pressable
                        onPress={() => navigation.goBack()}
                        className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                    >
                        <ArrowLeft
                            size={18}
                            color={COLORS.primary}
                        />
                    </Pressable>

                    <View className="flex-1">
                        <Text
                            className="text-[19px] font-bold text-[#2F416D]"
                            numberOfLines={2}
                        >
                            Hiệu suất nhân viên
                        </Text>

                        <Text className="mt-1 text-[11px] text-[#475569]">
                            Theo dõi kết quả làm việc
                        </Text>
                    </View>

                    <Pressable
                        disabled={loading}
                        onPress={() =>
                            setRefreshKey((v) => v + 1)
                        }
                        className="h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                        style={{
                            opacity: loading ? 0.5 : 1,
                        }}
                    >
                        <RefreshCw
                            size={17}
                            color={COLORS.secondary}
                        />
                    </Pressable>
                </View>

                {/* TIME FILTER */}

                <View className="rounded-2xl border border-[#D9E6F2] bg-white p-3">
                    <View className="flex-row gap-1 rounded-xl bg-[#F1F5F8] p-1">
                        {([
                            ["WEEK", "Tuần"],
                            ["MONTH", "Tháng"],
                            ["YEAR", "Năm"],
                            ["CUSTOM", "Tùy chỉnh"],
                        ] as const).map(([key, label]) => (
                            <Pressable
                                key={key}
                                onPress={() => changeFilter(key)}
                                className={`min-h-[32px] flex-1 items-center justify-center rounded-lg ${
                                    filter === key
                                        ? "bg-[#2F416D]"
                                        : "bg-[#F2F6F8]"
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

                    <View className="mt-2 flex-row items-center justify-between gap-2 gap-2 rounded-lg bg-[#F7FAFC] px-1.5">
                        {filter !== "CUSTOM" && (
                            <Pressable
                                onPress={() =>
                                    setOffset((v) => v - 1)
                                }
                                className="h-8 w-8 items-center justify-center rounded-lg bg-white"
                            >
                                <ChevronLeft
                                    size={18}
                                    color={COLORS.secondary}
                                />
                            </Pressable>
                        )}

                        <Text
                            className="flex-1 text-center text-[12px] font-semibold text-[#475569]"
                            numberOfLines={2}
                        >
                            {range?.label || "—"}
                        </Text>

                        {filter !== "CUSTOM" && (
                            <Pressable
                                disabled={offset === 0}
                                onPress={() =>
                                    setOffset((v) =>
                                        Math.min(0, v + 1),
                                    )
                                }
                                className="h-8 w-8 items-center justify-center rounded-lg bg-white"
                                style={{
                                    opacity: offset === 0 ? 0.3 : 1,
                                }}
                            >
                                <ChevronRight
                                    size={18}
                                    color={COLORS.secondary}
                                />
                            </Pressable>
                        )}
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

                                        <Text className="mt-1 text-[12px] font-semibold text-[#2F416D]">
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

                            if (
                                Platform.OS === "ios" &&
                                event.type === "set" &&
                                date
                            ) {
                                if (target === "from") {
                                    setCustomFrom(date);
                                } else {
                                    setCustomTo(date);
                                }
                                return;
                            }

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

                {dateTarget && Platform.OS === "ios" && (
                    <Pressable
                        onPress={() => setDateTarget(null)}
                        className="mt-2 items-center rounded-lg bg-[#2F416D] py-2.5"
                    >
                        <Text className="text-[12px] font-bold text-white">
                            Xong
                        </Text>
                    </Pressable>
                )}

                {/* ERROR */}

                {!!error && (
                    <View className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3">
                        <Text className="text-[12px] text-red-700">
                            {error}
                        </Text>
                    </View>
                )}

                {/* LOADING */}

                {loading && (
                    <View className="mt-3 items-center rounded-2xl bg-white p-6">
                        <ActivityIndicator
                            color={COLORS.primary}
                        />
                        <Text className="mt-3 text-[11px] text-[#475569]">
                            Đang tải thống kê nhân viên...
                        </Text>
                    </View>
                )}

                {/* DASHBOARD */}

                {!loading && !error && (
                    <>
                        {/* FOUR KPIs */}

                        <View className="mt-3 flex-row flex-wrap justify-between gap-y-2.5">
                            <MetricCard
                                icon={ClipboardList}
                                label="Đơn phân công ghi nhận"
                                value={numberFormat.format(
                                    totals.assigned,
                                )}
                                color="#5275A5"
                                background="#EDF3FB"
                            />

                            <MetricCard
                                icon={CheckCircle2}
                                label="Đơn hoàn thành"
                                value={numberFormat.format(
                                    totals.completed,
                                )}
                                color="#269D86"
                                background="#EAF7F1"
                            />

                            <MetricCard
                                icon={Users}
                                label="Nhân viên hoàn thành đơn"
                                value={`${totals.performers} / ${rows.length}`}
                                color="#8063AD"
                                background="#F3EDFF"
                            />

                            <MetricCard
                                icon={Wallet}
                                label="Giá trị đơn hoàn thành"
                                value={money(totals.value)}
                                color="#CE943B"
                                background="#FFF5E6"
                            />
                        </View>

                        {/* RANKING */}

                        <View className="mt-3 rounded-2xl border border-[#D9E6F2] bg-white p-3">
                            <View className="mb-3 flex-row items-center gap-2">
                                <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#FFF5E6]">
                                    <Trophy
                                    size={17}
                                    color="#C99B3A"
                                />
                                </View>

                                <View className="flex-1">
                                    <Text className="text-[14px] font-semibold text-[#2F416D]">
                                        Xếp hạng nhân viên
                                    </Text>

                                    <Text className="mt-0.5 text-[11px] text-[#64748B]">
                                        Theo số đơn hoàn thành trong kỳ
                                    </Text>
                                </View>

                                <View className="rounded-lg bg-[#EEF3F8] px-2 py-1">
                                    <Text className="text-[11px] font-bold text-[#475569]">
                                        Top 5
                                    </Text>
                                </View>
                            </View>

                            {ranking.length === 0 ? (
                                <Text className="py-6 text-center text-[12px] text-[#64748B]">
                                    Chưa có nhân viên để xếp hạng.
                                </Text>
                            ) : (
                                ranking.map((employee, index) => (
                                    <View
                                        key={employee.employeeId}
                                        className="border-b border-[#EDF2F5] py-2.5"
                                    >
                                        <View className="flex-row items-center gap-2.5">
                                            <Text className="w-6 rounded-md bg-[#EDF3F8] py-1 text-center text-[11px] font-semibold text-[#2F416D]">
                                                {index + 1}
                                            </Text>

                                            <EmployeeAvatar
                                                employee={employee}
                                                size={32}
                                            />

                                            <View className="flex-1">
                                                <Text
                                                    className="text-[12px] font-semibold text-[#2F416D]"
                                                    numberOfLines={1}
                                                >
                                                    {employee.displayName}
                                                </Text>

                                                <Text className="mt-0.5 text-[11px] text-[#64748B]">
                                                    {money(
                                                        employee.completedBookingValue,
                                                    )}
                                                </Text>
                                            </View>

                                            <Text className="text-[12px] font-semibold text-[#2F416D]">
                                                {employee.completedBookings} đơn
                                            </Text>
                                        </View>

                                        <View className="ml-[72px] mt-1.5 h-1 overflow-hidden rounded-full bg-[#ECF1F6]">
                                            <View
                                                className="h-full rounded-full bg-[#6487A5]"
                                                style={{
                                                    width: `${
                                                        (
                                                            employee.completedBookings /
                                                            maxCompleted
                                                        ) * 100
                                                    }%`,
                                                }}
                                            />
                                        </View>
                                    </View>
                                ))
                            )}
                        </View>

                        {/* TEAM STATUS */}

                        <View className="mt-3 rounded-2xl border border-[#D9E6F2] bg-white p-3">
                            <View className="mb-3 flex-row items-center gap-2">
                                <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#EDF3F8]">
                                    <Users
                                    size={17}
                                    color={COLORS.secondary}
                                />
                                </View>

                                <View>
                                    <Text className="text-[14px] font-semibold text-[#2F416D]">
                                        Tình hình nhân sự
                                    </Text>

                                    <Text className="mt-0.5 text-[11px] text-[#64748B]">
                                        Trạng thái làm việc hiện tại
                                    </Text>
                                </View>
                            </View>

                            <View className="mb-3 flex-row overflow-hidden rounded-full bg-[#EAF0F4]">
                                {STATUS_KEYS.map((key) => {
                                    const count = statusCounts[key];

                                    return count > 0 ? (
                                        <View
                                            key={key}
                                            style={{
                                                height: 7,
                                                flex: count,
                                                backgroundColor:
                                                    STATUS_INFO[key].color,
                                            }}
                                        />
                                    ) : null;
                                })}

                                {employees.length === 0 && (
                                    <View style={{ height: 7, flex: 1 }} />
                                )}
                            </View>

                            <View className="flex-row flex-wrap gap-y-2.5">
                                {STATUS_KEYS.map((key) => (
                                    <View
                                        key={key}
                                        className="w-1/2 flex-row items-center gap-2"
                                    >
                                        <View
                                            className="h-2 w-2 rounded-full"
                                            style={{
                                                backgroundColor:
                                                    STATUS_INFO[key].color,
                                            }}
                                        />

                                        <Text className="text-[11px] text-[#475569]">
                                            {STATUS_INFO[key].label}
                                        </Text>

                                        <Text className="text-[12px] font-semibold text-[#2F416D]">
                                            {statusCounts[key]}
                                        </Text>
                                    </View>
                                ))}
                            </View>

                            <Text className="mt-3 border-t border-[#EDF2F5] pt-3 text-[11px] text-[#64748B]">
                                {statusCounts.READY} nhân viên sẵn sàng ·{" "}
                                {statusCounts.BUSY} đang bận
                            </Text>
                        </View>

                        {/* DETAILS */}

                        <View className="mt-3 overflow-hidden rounded-2xl border border-[#D9E6F2] bg-white">
                            <Pressable
                                onPress={() =>
                                    setShowDetails((v) => !v)
                                }
                                className="min-h-[52px] flex-row items-center justify-between px-3.5 py-3"
                            >
                                <View className="flex-1">
                                    <Text className="text-[14px] font-semibold text-[#2F416D]">
                                        Chi tiết hiệu suất nhân viên
                                    </Text>

                                    <Text className="mt-1 text-[11px] text-[#64748B]">
                                        {visibleRows.length} nhân viên
                                    </Text>
                                </View>

                                {showDetails ? (
                                    <ChevronUp
                                        size={17}
                                        color={COLORS.secondary}
                                    />
                                ) : (
                                    <ChevronDown
                                        size={17}
                                        color={COLORS.secondary}
                                    />
                                )}
                            </Pressable>

                            {showDetails && (
                                <View className="border-t border-[#EDF2F5] px-3 pb-3">
                                    {/* SEARCH */}

                                    <View className="mt-3 flex-row items-center rounded-xl border border-[#D9E6F2] bg-[#FAFCFD] px-3">
                                        <Search
                                            size={17}
                                            color={COLORS.muted}
                                        />

                                        <TextInput
                                            value={search}
                                            onChangeText={setSearch}
                                            placeholder="Tìm tên hoặc mã nhân viên..."
                                            placeholderTextColor="#64748B"
                                            className="ml-2 flex-1 py-2.5 text-[12px] text-[#2F416D]"
                                        />
                                    </View>

                                    {/* STATUS FILTER */}

                                    <Text className="mb-2 mt-3 text-[12px] font-semibold text-[#2F416D]">
                                        Trạng thái
                                    </Text>

                                    <ScrollView
                                        horizontal
                                        showsHorizontalScrollIndicator={false}
                                    >
                                        {([
                                            ["ALL", "Tất cả"],
                                            ...STATUS_KEYS.map(
                                                (key) =>
                                                    [
                                                        key,
                                                        STATUS_INFO[key].label,
                                                    ] as const,
                                            ),
                                        ] as [StatusFilter, string][]).map(
                                            ([key, label]) => (
                                                <Pressable
                                                    key={key}
                                                    onPress={() =>
                                                        setStatusFilter(key)
                                                    }
                                                    className={`mr-2 rounded-lg px-3 py-2 ${
                                                        statusFilter === key
                                                            ? "bg-[#2F416D]"
                                                            : "bg-[#F2F6F8]"
                                                    }`}
                                                >
                                                    <Text
                                                        className={`text-[11px] font-semibold ${
                                                            statusFilter === key
                                                                ? "text-white"
                                                                : "text-[#475569]"
                                                        }`}
                                                    >
                                                        {label}
                                                    </Text>
                                                </Pressable>
                                            ),
                                        )}
                                    </ScrollView>

                                    {/* SORT */}

                                    <Pressable
                                        onPress={() =>
                                            setShowSortOptions((v) => !v)
                                        }
                                        className="mt-3 flex-row items-center justify-between rounded-xl border border-[#D9E6F2] bg-[#FAFCFD] px-3 py-2.5"
                                    >
                                        <View className="flex-row items-center gap-2">
                                            <ArrowDownUp
                                                size={17}
                                                color={COLORS.secondary}
                                            />

                                            <Text className="text-[12px] font-semibold text-[#475569]">
                                                Sắp xếp:{" "}
                                                {sortBy === "completed"
                                                    ? "Đơn hoàn thành"
                                                    : sortBy === "assigned"
                                                      ? "Đơn phân công"
                                                      : sortBy === "value"
                                                        ? "Giá trị đơn"
                                                        : "Đánh giá"}
                                            </Text>
                                        </View>

                                        <ChevronDown
                                            size={17}
                                            color={COLORS.secondary}
                                        />
                                    </Pressable>

                                    {showSortOptions && (
                                        <View className="mt-2 overflow-hidden rounded-xl border border-[#D9E6F2]">
                                            {([
                                                ["completed", "Đơn hoàn thành"],
                                                ["assigned", "Đơn phân công"],
                                                ["value", "Giá trị đơn"],
                                                ["rating", "Đánh giá"],
                                            ] as const).map(
                                                ([key, label]) => (
                                                    <Pressable
                                                        key={key}
                                                        onPress={() => {
                                                            setSortBy(key);
                                                            setShowSortOptions(false);
                                                        }}
                                                        className="border-b border-[#EDF2F5] px-3 py-3"
                                                    >
                                                        <Text
                                                            className={`text-[12px] ${
                                                                sortBy === key
                                                                    ? "font-bold text-[#2F416D]"
                                                                    : "text-[#475569]"
                                                            }`}
                                                        >
                                                            {label}
                                                        </Text>
                                                    </Pressable>
                                                ),
                                            )}
                                        </View>
                                    )}

                                    {/* EMPLOYEE LIST */}

                                    <View className="mt-3">
                                        {visibleRows.length === 0 ? (
                                            <Text className="py-6 text-center text-[12px] text-[#64748B]">
                                                Không tìm thấy nhân viên phù hợp.
                                            </Text>
                                        ) : (
                                            visibleRows.map((employee) => {
                                                const status =
                                                    STATUS_INFO[
                                                        getWorkStatus(employee)
                                                    ];

                                                const hasRating =
                                                    Number(
                                                        employee.ratingCount || 0,
                                                    ) > 0;

                                                return (
                                                    <View
                                                        key={employee.employeeId}
                                                        className="mb-2 rounded-xl border border-[#D9E6F2] px-3 py-2.5"
                                                        style={{ backgroundColor: "#FFFFFF" }}
                                                    >
                                                        <View className="flex-row items-center gap-2.5">
                                                            <EmployeeAvatar
                                                                employee={employee}
                                                                size={32}
                                                            />

                                                            <View className="flex-1">
                                                                <Text
                                                                    className="text-[13px] font-semibold text-[#2F416D]"
                                                                    numberOfLines={1}
                                                                >
                                                                    {employee.displayName}
                                                                </Text>

                                                                <Text className="mt-0.5 text-[11px] text-[#64748B]">
                                                                    Mã NV: {employee.employeeId}
                                                                </Text>
                                                            </View>

                                                            <View
                                                                className="rounded-lg px-2 py-1"
                                                                style={{
                                                                    backgroundColor:
                                                                        status.background,
                                                                }}
                                                            >
                                                                <Text
                                                                    className="text-[10px] font-semibold"
                                                                    style={{
                                                                        color:
                                                                            status.color,
                                                                    }}
                                                                >
                                                                    {status.label}
                                                                </Text>
                                                            </View>
                                                        </View>

                                                        <View className="mt-2 flex-row justify-between border-y border-[#EDF2F5] py-2">
                                                            <View>
                                                                <Text className="text-[10px] text-[#64748B]">
                                                                    Phân công
                                                                </Text>

                                                                <Text className="mt-1 text-[13px] font-semibold text-[#2F416D]">
                                                                    {employee.assignedBookings}
                                                                </Text>
                                                            </View>

                                                            <View>
                                                                <Text className="text-[10px] text-[#64748B]">
                                                                    Hoàn thành
                                                                </Text>

                                                                <Text className="mt-1 text-[13px] font-semibold text-[#2F416D]">
                                                                    {employee.completedBookings}
                                                                </Text>
                                                            </View>

                                                            <View className="items-end">
                                                                <Text className="text-[10px] text-[#64748B]">
                                                                    Đánh giá
                                                                </Text>

                                                                <View className="mt-1 flex-row items-center gap-1">
                                                                    <Star
                                                                        size={12}
                                                                        color="#D9A441"
                                                                        fill="#D9A441"
                                                                    />

                                                                    <Text className="text-[12px] font-semibold text-[#2F416D]">
                                                                        {hasRating
                                                                            ? Number(
                                                                                  employee.ratingAvg || 0,
                                                                              ).toFixed(1)
                                                                            : "—"}
                                                                    </Text>
                                                                </View>
                                                            </View>
                                                        </View>

                                                        <View className="mt-2 flex-row items-center justify-between gap-2">
                                                            <Text className="text-[11px] text-[#64748B]">
                                                                Giá trị đơn hoàn thành
                                                            </Text>

                                                            <Text className="text-[12px] font-semibold text-[#2F416D]">
                                                                {money(
                                                                    employee.completedBookingValue,
                                                                )}
                                                            </Text>
                                                        </View>
                                                    </View>
                                                );
                                            })
                                        )}
                                    </View>
                                </View>
                            )}
                        </View>

                        {/* DATA NOTE */}

                        <Text className="mt-4 text-[11px] leading-5 text-[#64748B]">
                            Lưu ý: Đơn phân công tính theo thời điểm
                            giao nhân viên, đơn hoàn thành tính theo
                            thời điểm hoàn tất dịch vụ. Các phân công
                            cũ thiếu ngày phân công có thể không xuất
                            hiện trong kỳ. Giá trị đơn chưa phải doanh
                            thu thực nhận. Đánh giá là dữ liệu tích lũy,
                            còn trạng thái nhân viên là dữ liệu hiện tại.
                        </Text>
                    </>
                )}
            </ScrollView>
        </ProviderLayout>
    );
}
