import {
    formatApiDateTime,
    formatBookingScheduledTime,
    getBusinessDateKey,
    getBusinessToday,
    parseApiTimestamp,
    parseBookingScheduledTimestamp,
} from "../../utils/dateTime";

import {
    AlertCircle,
    Calendar,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    ClipboardList,
    Clock,
    Coins,
    History,
    Loader2,
    Package,
    RefreshCw,
    Star,
    TrendingUp,
    User,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import { Link } from "react-router-dom";
import { API_BASE_URL } from "../../api/apiClient";
import { getStaffBookings } from "../../api/BookingApi";
import { getStaffReviews } from "../../api/ReviewApi";

import {
    getMyEmployeeProfile,
    getMyPayroll,
    getPublicProviderProfile,
} from "../../api/ProviderApi";

import { useAuth } from "../../context/AuthContext";

// =====================================================
// FORMAT HELPERS
// =====================================================

const numberFormatter = new Intl.NumberFormat("vi-VN");

function money(value) {
    const number = Number(value ?? 0);

    if (!Number.isFinite(number)) return "0đ";

    return `${numberFormatter.format(number)}đ`;
}

// Timestamp lịch hẹn được đọc theo loại đơn.
function getScheduledTimestamp(order) {
    return parseBookingScheduledTimestamp(
        order?.scheduledTime,
        order?.bookingType
    );
}

function formatDate(date) {
    return date.toLocaleDateString("vi-VN", {
        timeZone: "UTC",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

// Hiển thị thời điểm hoàn thành theo giờ Việt Nam.
function formatDateTime(value) {
    return formatApiDateTime(value);
}

// Date ở đây chỉ biểu diễn ngày lịch, không phải timestamp API.
function dayKey(date) {
    const year = date.getUTCFullYear();
    const month = String(
        date.getUTCMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getUTCDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Gửi LocalDateTime nghiệp vụ, backend chịu trách nhiệm đổi sang UTC.
function localDateTime(date) {
    const hours = String(
        date.getUTCHours()
    ).padStart(2, "0");

    const minutes = String(
        date.getUTCMinutes()
    ).padStart(2, "0");

    const seconds = String(
        date.getUTCSeconds()
    ).padStart(2, "0");

    return `${dayKey(date)}T${hours}:${minutes}:${seconds}`;
}

function imageUrl(value) {
    if (!value) return "";

    if (/^(https?:\/\/|blob:|data:)/i.test(value)) {
        return value;
    }

    return `${API_BASE_URL.replace(/\/$/, "")}/${String(
        value
    ).replace(/^\//, "")}`;
}

// =====================================================
// TIME RANGE - WEEK / MONTH / YEAR
// =====================================================

function getRange(period, offset = 0, businessToday = getBusinessToday()) {
    // Ngày lịch Việt Nam, dùng UTC làm trục tính toán lịch độc lập thiết bị.
    const today = new Date(`${businessToday}T00:00:00Z`);

    let from;
    let to;
    let groupBy = "DAY";

    if (period === "week") {
        const weekday = (today.getUTCDay() + 6) % 7;

        const monday = new Date(today);
        monday.setUTCDate(monday.getUTCDate() - weekday);

        from = new Date(monday);
        from.setUTCDate(from.getUTCDate() + offset * 7);

        to = new Date(from);
        to.setUTCDate(to.getUTCDate() + 7);

    } else if (period === "month") {
        from = new Date(Date.UTC(today.getUTCFullYear(),
            today.getUTCMonth() + offset,
            1));

        to = new Date(Date.UTC(from.getUTCFullYear(),
            from.getUTCMonth() + 1,
            1));

    } else {
        const year = today.getUTCFullYear() + offset;

        from = new Date(Date.UTC(year, 0, 1));
        to = new Date(Date.UTC(year + 1, 0, 1));

        groupBy = "MONTH";
    }

    return {
        from,
        to,
        groupBy,
    };
}

function periodText(period, range) {
    if (!range) return "";

    if (period === "week") {
        const end = new Date(range.to);
        end.setUTCDate(end.getUTCDate() - 1);

        return (
            `${formatDate(range.from)} - ` +
            `${formatDate(end)}`
        );
    }

    if (period === "month") {
        return (
            `Tháng ${range.from.getUTCMonth() + 1} ` +
            `năm ${range.from.getUTCFullYear()}`
        );
    }

    return `Năm ${range.from.getUTCFullYear()}`;
}

function chartLabel(value, groupBy) {
    if (!value) return "";

    const parts = String(value).split("-");

    if (groupBy === "MONTH") {
        return parts.length >= 2
            ? `T${Number(parts[1])}`
            : value;
    }

    if (parts.length >= 3) {
        return `${parts[2]}/${parts[1]}`;
    }

    return value;
}

// =====================================================
// STAFF STATISTICS API
// GIỮ CÁCH GỌI TỪ TRANG THỐNG KÊ CŨ
// =====================================================

async function fetchStatistics(
    resource,
    range,
    signal
) {
    const token = localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Không tìm thấy phiên đăng nhập. Vui lòng đăng nhập lại."
        );
    }

    const params = new URLSearchParams({
        from: localDateTime(range.from),
        to: localDateTime(range.to),
    });

    if (resource === "chart") {
        params.set("groupBy", range.groupBy);
    }

    const path = resource ? `/${resource}` : "";

    const response = await fetch(
        `${API_BASE_URL}/api/bookings/staff/me/statistics${path}?${params}`,
        {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`,
            },
            signal,
        }
    );

    if (!response.ok) {
        if (response.status === 401) {
            throw new Error(
                "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
            );
        }

        if (response.status === 403) {
            throw new Error(
                "Bạn không có quyền xem thống kê công việc."
            );
        }

        throw new Error(
            `Không tải được thống kê (HTTP ${response.status}).`
        );
    }

    return response.json();
}

function getErrorMessage(error) {
    if (error?.response?.status === 401) {
        return "Phiên đăng nhập hết hạn.";
    }

    if (error?.response?.status === 403) {
        return "Tài khoản không có quyền xem dữ liệu.";
    }

    return (
        error?.response?.data?.message ||
        error?.message ||
        "Không thể tải dữ liệu."
    );
}

// =====================================================
// HISTORY PANEL
// =====================================================

function HistoryPanel({ history, loading }) {
    const [showAll, setShowAll] = useState(false);

    const sortedHistory = useMemo(() => {
        return [...history].sort(
            (a, b) =>
                (parseApiTimestamp(b.completedAt) || 0) -
                (parseApiTimestamp(a.completedAt) || 0)
        );
    }, [history]);

    useEffect(() => {
        setShowAll(false);
    }, [history]);

    const visibleHistory = showAll
        ? sortedHistory
        : sortedHistory.slice(0, 5);

    return (
        <section className="overflow-hidden rounded-[14px] border border-[#D9E6F2] bg-white shadow-sm">

            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
                <h3 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#2F416D]">
                    <History size={16} />
                    Lịch sử công việc
                </h3>

                <span className="rounded-lg bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">
                    {sortedHistory.length} đơn
                </span>
            </div>

            <div className="space-y-2 p-3">

                {sortedHistory.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 text-center">
                        <History
                            size={24}
                            className="mb-2 text-[#CBD9E6]"
                        />

                        <p className="text-[11px] font-bold text-[#587C8D]">
                            {loading
                                ? "Đang tải lịch sử..."
                                : "Chưa có đơn hoàn thành trong khoảng thời gian này."}
                        </p>
                    </div>
                ) : (
                    visibleHistory.map((item) => (
                        <div
                            key={item.bookingId}
                            className="rounded-xl border border-[#CBD9E6]/50 bg-[#F5EFEB]/20 p-3 transition hover:border-[#587C8D]/50 hover:bg-[#F5EFEB]/40"
                        >
                            <div className="flex items-start justify-between gap-3">

                                <div className="min-w-0 flex-1">

                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <span className="rounded bg-white px-1.5 py-0.5 text-[9px] font-black text-[#2F416D]">
                                            #{item.bookingId}
                                        </span>

                                        <span className="flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                                            <CheckCircle2 size={10} />
                                            Hoàn thành
                                        </span>
                                    </div>

                                    <p className="mt-1.5 truncate text-[11px] font-extrabold text-[#2F416D]">
                                        {item.serviceName || "Dịch vụ"}
                                    </p>

                                    <p className="truncate text-[10px] text-[#587C8D]">
                                        {item.packageName || "Không có gói"}
                                    </p>
                                </div>

                                <span className="shrink-0 text-[11px] font-black text-[#2F416D]">
                                    {money(item.completedServiceValue)}
                                </span>
                            </div>

                            <div className="mt-2 flex flex-wrap items-center justify-between gap-1 border-t border-[#CBD9E6]/40 pt-2 text-[9px] text-[#587C8D]">
                                <span className="truncate">
                                    {item.customerName || "Khách hàng"}
                                </span>

                                <span className="flex items-center gap-1">
                                    <Clock size={10} />
                                    {formatDateTime(item.completedAt)}
                                </span>
                            </div>
                        </div>
                    ))
                )}

                {sortedHistory.length > 5 && (
                    <button
                        type="button"
                        onClick={() =>
                            setShowAll((previous) => !previous)
                        }
                        className="flex w-full items-center justify-center gap-1 rounded-lg bg-[#F5EFEB]/70 px-3 py-2 text-[10px] font-bold text-[#2F416D] transition hover:bg-[#CBD9E6]/40"
                    >
                        {showAll ? (
                            <ChevronUp size={12} />
                        ) : (
                            <ChevronDown size={12} />
                        )}

                        {showAll
                            ? "Thu gọn"
                            : `Xem tất cả ${sortedHistory.length} đơn`}
                    </button>
                )}
            </div>
        </section>
    );
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function StaffDashboard() {
    const { user } = useAuth();

    const staffId =
        user?.authId ||
        localStorage.getItem("authId");

    // =====================================================
    // FILTER STATE
    // =====================================================

    const [revenuePeriod, setRevenuePeriod] =
        useState("month");

    // Mỗi chế độ nhớ kỳ đang xem riêng
    const [periodOffsets, setPeriodOffsets] = useState({
        week: 0,
        month: 0,
        year: 0,
    });

    const currentOffset =
        periodOffsets[revenuePeriod] ?? 0;

    const [refreshKey, setRefreshKey] = useState(0);

    const today = getBusinessToday();

    const range = useMemo(
        () => getRange(revenuePeriod, currentOffset, today),
        [revenuePeriod, currentOffset, today]
    );

    const currentPeriodLabel = periodText(
        revenuePeriod,
        range
    );

    function changePeriod(direction) {
        setPeriodOffsets((previous) => ({
            ...previous,
            [revenuePeriod]: Math.min(
                0,
                (previous[revenuePeriod] ?? 0) + direction
            ),
        }));
    }

    // =====================================================
    // DATA STATE
    // =====================================================

    const [employee, setEmployee] = useState(null);
    const [store, setStore] = useState(null);
    const [orders, setOrders] = useState([]);

    const [summary, setSummary] = useState(null);
    const [chart, setChart] = useState(null);
    const [history, setHistory] = useState([]);

    // Hoa hồng thật của nhân viên trong kỳ đang xem (null = chưa có / lỗi)
    const [commission, setCommission] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // =====================================================
    // LOAD PROFILE + STORE + BOOKINGS
    // =====================================================

    useEffect(() => {
        if (!staffId) return;

        let cancelled = false;

        async function loadProfileData() {
            try {
                const employeeData =
                    await getMyEmployeeProfile(staffId);

                if (cancelled) return;

                // Số sao lưu sẵn có thể thiếu, tính lại từ đánh giá thật
                let employeeWithRating = employeeData;

                try {
                    const reviews = await getStaffReviews(
                        localStorage.getItem("token"),
                        staffId
                    );

                    const valid = (Array.isArray(reviews) ? reviews : [])
                        .filter((review) => {
                            const rating = Number(review?.rating);
                            return rating >= 1 && rating <= 5;
                        });

                    if (valid.length > 0) {
                        employeeWithRating = {
                            ...employeeData,
                            ratingCount: valid.length,
                            ratingAvg:
                                valid.reduce(
                                    (sum, review) =>
                                        sum + Number(review.rating),
                                    0
                                ) / valid.length,
                        };
                    }
                } catch (reviewError) {
                    console.warn("LOAD STAFF RATING ERROR", reviewError);
                }

                if (cancelled) return;

                setEmployee(employeeWithRating);

                const [
                    storeResult,
                    bookingsResult,
                ] = await Promise.allSettled([
                    employeeData?.providerId
                        ? getPublicProviderProfile(
                            employeeData.providerId
                        )
                        : Promise.resolve(null),

                    getStaffBookings(staffId),
                ]);

                if (cancelled) return;

                if (storeResult.status === "fulfilled") {
                    setStore(storeResult.value);
                } else {
                    console.error(
                        "LOAD STORE ERROR",
                        storeResult.reason
                    );
                }

                if (bookingsResult.status === "fulfilled") {
                    setOrders(
                        Array.isArray(bookingsResult.value)
                            ? bookingsResult.value
                            : []
                    );
                } else {
                    console.error(
                        "LOAD BOOKINGS ERROR",
                        bookingsResult.reason
                    );
                }

            } catch (caught) {
                if (!cancelled) {
                    console.error(
                        "LOAD STAFF PROFILE ERROR",
                        caught
                    );
                }
            }
        }

        loadProfileData();

        return () => {
            cancelled = true;
        };
    }, [staffId, refreshKey]);

    // =====================================================
    // LOAD REAL STATISTICS
    // =====================================================

    useEffect(() => {
        if (!staffId) {
            setLoading(false);
            setError("Không xác định được nhân viên.");
            return;
        }

        const controller = new AbortController();
        let cancelled = false;

        async function loadStatistics() {
            setLoading(true);
            setError("");

            try {
                const [
                    summaryData,
                    chartData,
                    historyData,
                ] = await Promise.all([
                    fetchStatistics(
                        "",
                        range,
                        controller.signal
                    ),

                    fetchStatistics(
                        "chart",
                        range,
                        controller.signal
                    ),

                    fetchStatistics(
                        "history",
                        range,
                        controller.signal
                    ),
                ]);

                if (cancelled) return;

                setSummary(summaryData);
                setChart(chartData);

                setHistory(
                    Array.isArray(historyData)
                        ? historyData
                        : []
                );

            } catch (caught) {
                if (
                    !cancelled &&
                    caught.name !== "AbortError"
                ) {
                    setSummary(null);
                    setChart(null);
                    setHistory([]);

                    setError(getErrorMessage(caught));
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadStatistics();

        return () => {
            cancelled = true;
            controller.abort();
        };

    }, [
        staffId,
        range.from.getTime(),
        range.to.getTime(),
        range.groupBy,
        refreshKey,
    ]);

    // =====================================================
    // LOAD COMMISSION (hoa hồng thật trong kỳ đang xem)
    // =====================================================

    useEffect(() => {
        if (!staffId) return;

        let cancelled = false;

        async function loadCommission() {
            try {
                const data = await getMyPayroll(
                    localDateTime(range.from),
                    localDateTime(range.to)
                );

                if (!cancelled) {
                    setCommission(data);
                }
            } catch {
                if (!cancelled) {
                    setCommission(null);
                }
            }
        }

        loadCommission();

        return () => {
            cancelled = true;
        };

    }, [
        staffId,
        range.from.getTime(),
        range.to.getTime(),
        refreshKey,
    ]);

    // =====================================================
    // TODAY AGENDA
    // =====================================================

    const todayAgenda = useMemo(() => {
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
                const scheduledTimestamp = getScheduledTimestamp(order);

                if (!Number.isFinite(scheduledTimestamp)) {
                    return false;
                }

                return (
                    getBusinessDateKey(scheduledTimestamp) === today &&
                    activeStatuses.includes(order.status)
                );
            })
            .sort(
                (a, b) =>
                    getScheduledTimestamp(a) -
                    getScheduledTimestamp(b)
            );
    }, [orders, today]);

    const activeToday = todayAgenda.filter(
        (order) => order.status !== "CONFIRMED"
    ).length;

    // =====================================================
    // SUMMARY CARDS
    // =====================================================

    const cards = [
        {
            title: "Đơn phân công",
            value: summary
                ? numberFormatter.format(
                    Number(summary.assignedBookings || 0)
                )
                : "—",
            icon: ClipboardList,
            link: "/staff/orders",
            desc: "Được phân công trong kỳ",
            color: "text-[#2F416D] bg-[#CBD9E6]/30",
        },
        {
            title: "Đánh giá cá nhân",
            value:
                Number(employee?.ratingCount || 0) > 0
                    ? `${Number(employee.ratingAvg).toFixed(1)}/5`
                    : "—",
            icon: Star,
            link: "/staff/reviews",
            desc: employee
                ? `${Number(employee.ratingCount || 0)} lượt đánh giá`
                : "Chưa có dữ liệu",
            color: "text-amber-600 bg-amber-50",
        },
        {
            title: "Đơn hoàn thành",
            value: summary
                ? numberFormatter.format(
                    Number(summary.completedBookings || 0)
                )
                : "—",
            icon: Package,
            link: "/staff/orders",
            desc: "Hoàn thành trong kỳ",
            color: "text-emerald-600 bg-emerald-50",
        },
        {
            title: "Hoa hồng nhận được",
            value: commission
                ? money(commission.totalCommission)
                : "—",
            icon: Coins,
            link: "/staff/payroll",
            desc: commission
                ? `Chờ nhận ${money(commission.unpaidAmount)}`
                : "Hoàn thành trong kỳ",
            color: "text-[#587C8D] bg-[#F5EFEB]",
        },
    ];

    // =====================================================
    // CHART
    // =====================================================

    const points = Array.isArray(chart?.points)
        ? chart.points
        : [];

    const maxValue = Math.max(
        1,
        ...points.map((point) =>
            Number(point.completedServiceValue || 0)
        )
    );

    const shortcuts = [
        {
            title: "Đơn được phân công",
            path: "/staff/orders",
        },
        {
            title: "Xem phản hồi khách",
            path: "/staff/reviews",
        },
        {
            title: "Hồ sơ của tôi",
            path: "/staff/profile",
        },
    ];

    // =====================================================
    // RENDER
    // =====================================================

    return (
        <div className="mx-auto min-h-screen max-w-7xl space-y-3.5 rounded-xl bg-[#F5EFEB] px-2 pb-4 pt-0 text-[#2F416D]">

            {/* HEADER */}

            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">

                <div>
                    <h1 className="text-[18px] font-bold">
                        Trang tổng quan nhân viên
                    </h1>

                    <p className="mt-0.5 text-[10px] text-[#6A8492]">
                        Lịch làm việc, kết quả thực hiện dịch vụ và thông tin cửa hàng.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">

                    <button
                        type="button"
                        disabled={loading}
                        onClick={() =>
                            setRefreshKey((current) => current + 1)
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#D9E6F2] bg-white px-3 text-[10px] font-semibold text-[#587C8D] transition hover:bg-[#F5F9FC] disabled:opacity-60"
                    >
                        <RefreshCw
                            size={13}
                            className={loading ? "animate-spin" : ""}
                        />
                        Làm mới
                    </button>

                    <Link
                        to="/staff/orders"
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg bg-[#2F416D] px-3 text-[10px] font-semibold text-white shadow-sm transition hover:bg-[#587C8D]"
                    >
                        <ClipboardList size={13} />
                        Mở đơn phân công
                    </Link>
                </div>
            </div>

            {/* ERROR */}

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800"
                >
                    <AlertCircle
                        size={15}
                        className="shrink-0"
                    />
                    {error}
                </div>
            )}

            {/* MAIN GRID */}

            <div className="grid items-start gap-4 lg:grid-cols-3">

                {/* LEFT */}

                <div className="space-y-4 lg:col-span-2">

                    {/* FOUR CARDS */}

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">

                        {cards.map((item) => {
                            const Icon = item.icon;

                            return (
                                <Link
                                    key={item.title}
                                    to={item.link}
                                    className="group flex min-h-[100px] flex-col justify-between rounded-[14px] border border-[#D9E6F2] bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                                >
                                    <div className="flex items-start justify-between gap-1.5">

                                        <div className="min-w-0">
                                            <p className="truncate text-[9px] font-extrabold uppercase tracking-wider text-[#587C8D]">
                                                {item.title}
                                            </p>

                                            <h2 className="mt-1 truncate text-base font-black leading-tight text-[#2F416D]">
                                                {item.value}
                                            </h2>
                                        </div>

                                        <div
                                            className={`shrink-0 rounded-xl p-2 ${item.color}`}
                                        >
                                            <Icon size={14} />
                                        </div>
                                    </div>

                                    <p className="mt-1.5 truncate text-[9px] font-bold text-slate-400">
                                        {item.desc}
                                    </p>
                                </Link>
                            );
                        })}
                    </div>

                    {/* PERFORMANCE */}

                    <section className="space-y-3.5 rounded-[14px] border border-[#D9E6F2] bg-white p-4 shadow-sm">

                        {/* HEADER + FILTER */}

                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">

                            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#2F416D]">
                                <TrendingUp size={16} />
                                Thống kê hiệu suất công việc
                            </h3>

                            <div className="flex shrink-0 rounded-lg border border-[#CBD9E6]/40 bg-[#F5EFEB] p-0.5">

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
                                ].map((option) => (
                                    <button
                                        key={option.key}
                                        type="button"
                                        onClick={() =>
                                            setRevenuePeriod(option.key)
                                        }
                                        className={`rounded-md px-2.5 py-1 text-[9px] font-black transition ${revenuePeriod === option.key
                                            ? "bg-[#2F416D] text-white shadow-sm"
                                            : "text-[#587C8D] hover:bg-white/70"
                                            }`}
                                    >
                                        {option.label}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* VALUE + PERIOD NAVIGATION */}

                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#CBD9E6]/30 border-l-[3px] border-l-[#587C8D] bg-[#F5EFEB]/20 p-3">

                            {/* LEFT: VALUE */}

                            <div className="min-w-0">
                                <p className="text-[9px] font-bold uppercase text-[#587C8D]">
                                    Giá trị dịch vụ hoàn thành
                                </p>

                                <p className="mt-1 text-base font-black text-[#2F416D]">
                                    {loading && !summary
                                        ? "Đang tải..."
                                        : summary
                                            ? money(summary.completedServiceValue)
                                            : "—"}
                                </p>
                            </div>

                            {/* RIGHT: ARROWS + PERIOD LABEL */}

                            <div className="ml-auto flex items-center gap-1">

                                {/* PREVIOUS PERIOD */}

                                <button
                                    type="button"
                                    onClick={() => changePeriod(-1)}
                                    disabled={loading}
                                    title="Xem kỳ trước"
                                    aria-label="Xem kỳ trước"
                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-transparent text-[#587C8D] transition hover:border-[#CBD9E6] hover:bg-white disabled:opacity-40"
                                >
                                    <ChevronLeft size={16} />
                                </button>

                                {/* PERIOD TEXT */}

                                <span
                                    className="min-w-[128px] whitespace-nowrap px-1 text-center text-[10px] font-extrabold text-[#587C8D] sm:min-w-[150px]"
                                >
                                    {currentPeriodLabel}
                                </span>

                                {/* NEXT PERIOD */}

                                <button
                                    type="button"
                                    onClick={() => changePeriod(1)}
                                    disabled={
                                        loading ||
                                        currentOffset >= 0
                                    }
                                    title="Xem kỳ tiếp theo"
                                    aria-label="Xem kỳ tiếp theo"
                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-transparent text-[#587C8D] transition hover:border-[#CBD9E6] hover:bg-white disabled:cursor-not-allowed disabled:opacity-30"
                                >
                                    <ChevronRight size={16} />
                                </button>

                            </div>
                        </div>

                        {/* SUMMARY + CHART */}

                        <div className="grid items-stretch gap-3 md:grid-cols-3">

                            {/* SUMMARY DETAIL */}

                            <div className="flex flex-col justify-center space-y-2 rounded-xl border border-[#CBD9E6]/40 bg-[#F5EFEB]/30 p-3 text-[11px] font-bold text-[#587C8D] md:col-span-1">

                                <div className="flex items-center justify-between gap-2">
                                    <span>Đơn được giao</span>

                                    <span className="font-extrabold text-[#2F416D]">
                                        {summary
                                            ? Number(summary.assignedBookings || 0)
                                            : "—"}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between gap-2">
                                    <span>Đơn hoàn thành</span>

                                    <span className="font-extrabold text-emerald-700">
                                        {summary
                                            ? Number(summary.completedBookings || 0)
                                            : "—"}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between gap-2 border-t border-dashed border-[#CBD9E6] pt-2">
                                    <span>Hoa hồng</span>

                                    <span className="font-extrabold text-[#2F416D]">
                                        {commission
                                            ? money(commission.totalCommission)
                                            : "—"}
                                    </span>
                                </div>
                            </div>

                            {/* CHART */}

                            <div className="flex min-w-0 flex-col justify-between rounded-xl border border-[#CBD9E6]/20 bg-slate-50/40 p-2.5 md:col-span-2">

                                <div className="flex items-center gap-1.5">
                                    <span className="h-1.5 w-1.5 rounded-full bg-[#587C8D]" />

                                    <span className="text-[9px] font-black uppercase tracking-wider text-[#587C8D]">
                                        Giá trị dịch vụ hoàn thành theo{" "}
                                        {range.groupBy === "MONTH" ? "tháng" : "ngày"}
                                    </span>
                                </div>

                                {loading && !chart ? (
                                    <div className="flex h-24 items-center justify-center gap-2 text-[10px] text-[#587C8D]">
                                        <Loader2
                                            size={14}
                                            className="animate-spin"
                                        />
                                        Đang tải biểu đồ...
                                    </div>
                                ) : points.length === 0 ? (
                                    <p className="flex h-24 items-center justify-center text-[10px] text-[#587C8D]">
                                        Chưa có dữ liệu trong kỳ này.
                                    </p>
                                ) : (
                                    <div className="mt-2 overflow-x-auto pb-1">

                                        <div
                                            className="flex h-24 min-w-full items-end gap-1.5"
                                            style={{
                                                width: `${Math.max(
                                                    300,
                                                    points.length * 34
                                                )}px`,
                                            }}
                                        >
                                            {points.map((point) => {
                                                const value = Number(
                                                    point.completedServiceValue || 0
                                                );

                                                const height =
                                                    value > 0
                                                        ? Math.max(
                                                            5,
                                                            (value / maxValue) * 100
                                                        )
                                                        : 0;

                                                return (
                                                    <div
                                                        key={point.period}
                                                        className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
                                                        title={`${point.period}: ${point.completedBookings || 0
                                                            } đơn · ${money(value)}`}
                                                    >
                                                        <div className="flex h-[75%] w-full items-end rounded-t bg-[#CBD9E6]/30">
                                                            <div
                                                                style={{
                                                                    height: `${height}%`,
                                                                }}
                                                                className="w-full rounded-t bg-[#587C8D] transition-colors group-hover:bg-[#2F416D]"
                                                            />
                                                        </div>

                                                        <span className="whitespace-nowrap text-[8px] font-black text-[#587C8D]">
                                                            {chartLabel(
                                                                point.period,
                                                                chart?.groupBy || range.groupBy
                                                            )}
                                                        </span>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <p className="text-[9px] text-[#8297A3]">
                            Giá trị dịch vụ không phải là tiền lương
                            hoặc hoa hồng thực nhận.
                        </p>
                    </section>

                    {/* HISTORY */}

                    <HistoryPanel
                        history={history}
                        loading={loading}
                    />
                </div>

                {/* RIGHT */}

                <div className="space-y-4 lg:col-span-1">

                    {/* STORE PROFILE */}

                    <section className="flex flex-col overflow-hidden rounded-[14px] border border-[#D9E6F2] bg-white shadow-sm">

                        <div className="relative h-20 w-full shrink-0 bg-[#CBD9E6]/40">

                            {store?.coverUrl && (
                                <img
                                    src={imageUrl(store.coverUrl)}
                                    alt="Ảnh bìa cửa hàng"
                                    className="h-full w-full object-cover"
                                />
                            )}

                            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />

                            <div className="absolute -bottom-4 left-3.5 flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border-2 border-white bg-white shadow">

                                {store?.avatarUrl ? (
                                    <img
                                        src={imageUrl(store.avatarUrl)}
                                        alt="Ảnh cửa hàng"
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <User
                                        size={20}
                                        className="text-[#587C8D]"
                                    />
                                )}
                            </div>
                        </div>

                        <div className="space-y-2.5 p-3.5 pt-5">

                            <div>
                                <span className="block text-[8px] font-black uppercase tracking-wider text-[#587C8D]">
                                    Cơ sở trực thuộc
                                </span>

                                <h3 className="mt-0.5 text-xs font-black leading-tight text-[#2F416D]">
                                    {store?.shopName ||
                                        employee?.shopName ||
                                        "Chưa có thông tin cửa hàng"}
                                </h3>

                                <p className="mt-0.5 text-[9px] font-bold text-slate-400">
                                    {store?.fullAddress ||
                                        store?.addressDetail ||
                                        "Chưa cập nhật địa chỉ"}
                                </p>
                            </div>

                            <div className="space-y-1 rounded-xl border border-[#CBD9E6]/40 bg-[#F5EFEB]/40 p-2 text-[9px] font-bold text-slate-700">

                                <div className="flex items-center gap-1.5">
                                    <User
                                        size={11}
                                        className="text-[#587C8D]"
                                    />

                                    <span>
                                        Chủ cửa hàng:{" "}
                                        <span className="font-extrabold text-[#2F416D]">
                                            {store?.ownerFullName || "Chưa cập nhật"}
                                        </span>
                                    </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <Star
                                        size={11}
                                        className="text-[#587C8D]"
                                    />

                                    <span>
                                        Đánh giá cửa hàng:{" "}
                                        <span className="font-extrabold text-[#2F416D]">
                                            {Number(store?.ratingCount || 0) > 0
                                                ? `${Number(store.ratingAvg).toFixed(1)}/5`
                                                : "Chưa có đánh giá"}
                                        </span>
                                    </span>
                                </div>

                                <div className="flex items-center gap-1.5">
                                    <CheckCircle2
                                        size={11}
                                        className="text-[#587C8D]"
                                    />

                                    <span>
                                        Trạng thái làm việc:{" "}
                                        <span className="font-extrabold text-[#2F416D]">
                                            {employee?.workStatus === "AVAILABLE"
                                                ? "Sẵn sàng"
                                                : employee?.workStatus ||
                                                "Chưa có dữ liệu"}
                                        </span>
                                    </span>
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* TODAY AGENDA */}

                    <section className="space-y-3 rounded-[14px] border border-[#D9E6F2] bg-white p-3.5 shadow-sm">

                        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">

                            <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-[#2F416D]">
                                <Calendar size={14} />
                                Lịch trình hôm nay
                            </h3>

                            <span className="text-[9px] font-bold text-[#587C8D]">
                                {todayAgenda.length} đơn
                            </span>
                        </div>

                        {todayAgenda.length === 0 ? (
                            <p className="py-1 text-center text-[11px] font-bold text-[#587C8D]">
                                Hôm nay chưa có lịch trình công việc.
                            </p>
                        ) : (
                            <div className="relative space-y-3 before:absolute before:bottom-2 before:left-3 before:top-2 before:w-0.5 before:bg-[#CBD9E6]/40">

                                {todayAgenda.map((item) => (
                                    <Link
                                        key={item.bookingId}
                                        to="/staff/orders"
                                        className="relative flex items-start gap-3"
                                    >
                                        <div
                                            className={`z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[9px] font-bold ${item.status === "CONFIRMED"
                                                ? "border-amber-200 bg-amber-50 text-amber-600"
                                                : "border-indigo-200 bg-indigo-50 text-indigo-600"
                                                }`}
                                        >
                                            <Clock size={11} />
                                        </div>

                                        <div className="min-w-0 flex-1 rounded-lg border border-[#CBD9E6]/20 bg-[#F5EFEB]/20 p-2 transition hover:bg-slate-50">

                                            <div className="flex items-center justify-between gap-1">

                                                <span className="truncate text-[10px] font-black text-[#2F416D]">
                                                    {item.serviceName || "Dịch vụ"}
                                                </span>

                                                <span className="shrink-0 text-[8px] font-bold text-[#587C8D]">
                                                    #{item.bookingId}
                                                </span>
                                            </div>

                                            <p className="mt-0.5 truncate text-[9px] font-bold text-slate-500">
                                                {formatBookingScheduledTime(
                                                    item.scheduledTime,
                                                    item.bookingType
                                                )}
                                                {" · "}
                                                {item.customerName || "Khách hàng"}
                                            </p>

                                            <p className="mt-1 text-[9px] text-[#587C8D]">
                                                {item.status === "CONFIRMED"
                                                    ? "Chờ thực hiện"
                                                    : "Đang xử lý"}
                                            </p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}

                        {activeToday > 0 && (
                            <p className="text-[9px] text-[#587C8D]">
                                Có {activeToday} đơn đang xử lý trong hôm nay.
                            </p>
                        )}
                    </section>

                    {/* SHORTCUTS */}

                    <div className="grid grid-cols-3 gap-2">
                        {shortcuts.map((item) => (
                            <Link
                                key={`${item.path}-${item.title}`}
                                to={item.path}
                                className="flex flex-col justify-between rounded-xl border border-[#CBD9E6]/60 bg-white p-2 text-center shadow-sm transition hover:border-[#587C8D] hover:shadow"
                            >
                                <span className="line-clamp-2 text-[9px] font-extrabold leading-tight text-[#2F416D]">
                                    {item.title}
                                </span>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
