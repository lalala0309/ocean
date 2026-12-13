import {
    formatApiDateTime,
    formatBookingScheduledTime,
    getBusinessToday,
    parseApiTimestamp,
    parseBookingScheduledTimestamp,
} from "../../utils/dateTime";

import {
    AlertCircle,
    BarChart3,
    CalendarDays,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    ClipboardCheck,
    Loader2,
    PackageCheck,
    RefreshCw,
    Star,
    Wallet,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import { getProviderBookings } from "../../api/BookingApi";
import { getProviderProfile } from "../../api/ProviderApi";
import { API_BASE_URL } from "../../api/apiClient";

// =====================================================
// CONFIG
// =====================================================

const numberFormatter = new Intl.NumberFormat("vi-VN");

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
});

// =====================================================
// DATE HELPERS
// =====================================================

// Date dùng để tính lịch nghiệp vụ bằng các hàm UTC, không phải timestamp lưu trữ.
function dateInputValue(date) {
    const year = date.getUTCFullYear();

    const month = String(
        date.getUTCMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getUTCDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function startOfDay(date) {
    const result = new Date(date);

    result.setUTCHours(0, 0, 0, 0);

    return result;
}

function addDays(date, days) {
    const result = new Date(date);

    result.setUTCDate(
        result.getUTCDate() + days
    );

    return result;
}

function formatDate(date) {
    return date.toLocaleDateString("vi-VN", {
        timeZone: "UTC",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

function localDateTime(date) {
    const datePart =
        dateInputValue(date);

    const hours = String(
        date.getUTCHours()
    ).padStart(2, "0");

    const minutes = String(
        date.getUTCMinutes()
    ).padStart(2, "0");

    const seconds = String(
        date.getUTCSeconds()
    ).padStart(2, "0");

    return `${datePart}T${hours}:${minutes}:${seconds}`;
}

// Hiển thị timestamp hệ thống theo giờ Việt Nam.
function displayDateTime(value) {
    return formatApiDateTime(value);
}

function formatPeriod(
    period,
    groupBy
) {
    if (groupBy === "MONTH") {
        const [year, month] =
            period.split("-");

        return `T${Number(
            month
        )}/${year.slice(-2)}`;
    }

    const [, month, day] =
        period.split("-");

    return `${day}/${month}`;
}

// =====================================================
// DATE RANGE
// =====================================================

function resolveRange(
    filter,
    customFrom,
    customTo,
    periodOffset = 0
) {
    const today =
        startOfDay(
            new Date(`${getBusinessToday()}T00:00:00Z`)
        );

    // WEEK: Monday -> next Monday
    if (filter === "WEEK") {
        const dayOfWeek =
            (today.getUTCDay() + 6) %
            7;

        const monday =
            addDays(
                today,
                -dayOfWeek
            );

        const from =
            addDays(
                monday,
                periodOffset * 7
            );

        return {
            from,
            to: addDays(
                from,
                7
            ),
            groupBy: "DAY",
        };
    }

    // MONTH
    if (filter === "MONTH") {
        const from =
            new Date(Date.UTC(
                today.getUTCFullYear(),
                today.getUTCMonth() +
                periodOffset,
                1
            ));

        const to =
            new Date(Date.UTC(
                from.getUTCFullYear(),
                from.getUTCMonth() + 1,
                1
            ));

        return {
            from,
            to,
            groupBy: "DAY",
        };
    }

    // YEAR
    if (filter === "YEAR") {
        const year =
            today.getUTCFullYear() +
            periodOffset;

        return {
            from: new Date(Date.UTC(
                year,
                0,
                1
            )),
            to: new Date(Date.UTC(
                year + 1,
                0,
                1
            )),
            groupBy: "MONTH",
        };
    }

    // CUSTOM
    if (
        filter !== "CUSTOM"
    ) {
        throw new Error(
            "Bộ lọc thời gian không hợp lệ."
        );
    }

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(
            customFrom
        ) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(
            customTo
        )
    ) {
        throw new Error(
            "Vui lòng chọn đầy đủ ngày bắt đầu và kết thúc."
        );
    }

    const from =
        new Date(`${customFrom}T00:00:00Z`);

    const end =
        new Date(`${customTo}T00:00:00Z`);

    if (
        Number.isNaN(
            from.getTime()
        ) ||
        Number.isNaN(
            end.getTime()
        ) ||
        dateInputValue(from) !==
        customFrom ||
        dateInputValue(end) !==
        customTo ||
        from > end
    ) {
        throw new Error(
            "Khoảng ngày tùy chỉnh không hợp lệ."
        );
    }

    const dayCount =
        Math.round(
            (
                Date.UTC(
                    end.getUTCFullYear(),
                    end.getUTCMonth(),
                    end.getUTCDate()
                ) -
                Date.UTC(
                    from.getUTCFullYear(),
                    from.getUTCMonth(),
                    from.getUTCDate()
                )
            ) /
            86400000
        ) + 1;

    const groupBy =
        dayCount > 60
            ? "MONTH"
            : "DAY";

    const monthCount =
        (end.getUTCFullYear() -
            from.getUTCFullYear()) *
        12 +
        end.getUTCMonth() -
        from.getUTCMonth() +
        1;

    if (
        groupBy === "MONTH" &&
        monthCount > 60
    ) {
        throw new Error(
            "Khoảng tùy chỉnh tối đa 60 tháng."
        );
    }

    return {
        from,
        to: addDays(
            end,
            1
        ),
        groupBy,
    };
}

// =====================================================
// LABEL DISPLAYED BELOW CHART TITLE
// =====================================================

function getPeriodLabel(
    filter,
    range
) {
    if (!range) return "";

    const { from, to } =
        range;

    // TUẦN: 19/10/2026 - 25/10/2026
    if (filter === "WEEK") {
        const sunday =
            addDays(
                to,
                -1
            );

        return `${formatDate(
            from
        )} - ${formatDate(
            sunday
        )}`;
    }

    // THÁNG: Tháng 10 năm 2026
    if (filter === "MONTH") {
        return `Tháng ${from.getUTCMonth() + 1
            } năm ${from.getUTCFullYear()}`;
    }

    // NĂM: Năm 2026
    if (filter === "YEAR") {
        return `Năm ${from.getUTCFullYear()}`;
    }

    // TÙY CHỈNH
    return `${formatDate(
        from
    )} - ${formatDate(
        addDays(
            to,
            -1
        )
    )}`;
}

// =====================================================
// REVENUE API
// =====================================================

async function requestRevenue(
    providerId,
    resource,
    range,
    signal
) {
    const token =
        localStorage.getItem(
            "token"
        );

    if (!token) {
        throw new Error(
            "Không tìm thấy token đăng nhập. Vui lòng đăng nhập lại."
        );
    }

    const params =
        new URLSearchParams({
            from: localDateTime(
                range.from
            ),
            to: localDateTime(
                range.to
            ),
        });

    if (
        resource === "chart"
    ) {
        params.set(
            "groupBy",
            range.groupBy
        );
    }

    const response =
        await fetch(
            `${API_BASE_URL}/api/providers/${providerId}/revenue/${resource}?${params}`,
            {
                method: "GET",

                headers: {
                    Authorization: `Bearer ${token}`,
                },

                signal,
            }
        );

    if (!response.ok) {
        if (
            response.status ===
            401
        ) {
            throw new Error(
                "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
            );
        }

        if (
            response.status ===
            403
        ) {
            throw new Error(
                "Bạn không có quyền xem thống kê của nhà cung cấp này."
            );
        }

        throw new Error(
            `Không tải được thống kê (HTTP ${response.status}).`
        );
    }

    return response.json();
}

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function RevenueStatistics() {
    const providerUserId =
        Number(
            localStorage.getItem(
                "authId"
            )
        );

    // Provider and bookings
    const [
        providerProfile,
        setProviderProfile,
    ] = useState(null);

    const [
        bookings,
        setBookings,
    ] = useState([]);

    // =====================================================
    // FILTER STATE
    // =====================================================

    const [
        filter,
        setFilter,
    ] = useState("YEAR");

    const [
        periodOffset,
        setPeriodOffset,
    ] = useState(0);

    const [
        customFrom,
        setCustomFrom,
    ] = useState(
        dateInputValue(
            addDays(
                new Date(`${getBusinessToday()}T00:00:00Z`),
                -29
            )
        )
    );

    const [
        customTo,
        setCustomTo,
    ] = useState(
        dateInputValue(
            new Date(`${getBusinessToday()}T00:00:00Z`)
        )
    );

    // API data
    const [
        stats,
        setStats,
    ] = useState(null);

    const [
        chart,
        setChart,
    ] = useState(null);

    // UI
    const [
        refreshKey,
        setRefreshKey,
    ] = useState(0);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState("");

    const [
        bookingNotice,
        setBookingNotice,
    ] = useState("");

    const [
        showRecentCompleted,
        setShowRecentCompleted,
    ] = useState(false);

    // =====================================================
    // FILTER HANDLERS
    // =====================================================

    const changeFilter = (
        nextFilter
    ) => {
        setFilter(
            nextFilter
        );

        setPeriodOffset(
            0
        );
    };

    const changePeriod = (
        direction
    ) => {
        setPeriodOffset(
            (current) =>
                Math.min(
                    0,
                    current +
                    direction
                )
        );
    };

    // =====================================================
    // RESOLVE RANGE
    // =====================================================

    const range =
        useMemo(() => {
            try {
                return {
                    value:
                        resolveRange(
                            filter,
                            customFrom,
                            customTo,
                            periodOffset
                        ),

                    error: "",
                };
            } catch (
            caught
            ) {
                return {
                    value: null,

                    error:
                        caught.message,
                };
            }
        }, [
            filter,
            customFrom,
            customTo,
            periodOffset,
        ]);

    const currentPeriodLabel =
        useMemo(
            () =>
                getPeriodLabel(
                    filter,
                    range.value
                ),
            [
                filter,
                range.value,
            ]
        );

    // =====================================================
    // LOAD REAL DATA
    // =====================================================

    useEffect(() => {
        const controller =
            new AbortController();

        let cancelled =
            false;

        async function loadData() {
            setLoading(true);
            setError("");
            setStats(null);
            setChart(null);

            if (
                range.error
            ) {
                setError(
                    range.error
                );

                setLoading(
                    false
                );

                return;
            }

            if (
                !providerUserId
            ) {
                setError(
                    "Không tìm thấy tài khoản Provider. Vui lòng đăng nhập lại."
                );

                setLoading(
                    false
                );

                return;
            }

            try {
                const profile =
                    await getProviderProfile(
                        providerUserId
                    );

                if (
                    cancelled
                ) {
                    return;
                }

                setProviderProfile(
                    profile
                );

                if (
                    !profile?.profileId
                ) {
                    throw new Error(
                        "Không tìm thấy hồ sơ nhà cung cấp."
                    );
                }

                const providerId =
                    profile.profileId;

                // REAL REVENUE DATA
                const [
                    summaryResponse,
                    chartResponse,
                ] =
                    await Promise.all(
                        [
                            requestRevenue(
                                providerId,
                                "statistics",
                                range.value,
                                controller.signal
                            ),

                            requestRevenue(
                                providerId,
                                "chart",
                                range.value,
                                controller.signal
                            ),
                        ]
                    );

                if (
                    cancelled
                ) {
                    return;
                }

                setStats(
                    summaryResponse
                );

                setChart(
                    chartResponse
                );

                // SUPPLEMENTARY BOOKING DATA
                try {
                    const response =
                        await getProviderBookings(
                            providerId
                        );

                    if (
                        cancelled
                    ) {
                        return;
                    }

                    const bookingList =
                        Array.isArray(
                            response
                        )
                            ? response
                            : response?.content ??
                            response?.data ??
                            [];

                    setBookings(
                        Array.isArray(
                            bookingList
                        )
                            ? bookingList
                            : []
                    );

                    setBookingNotice(
                        ""
                    );
                } catch (
                caught
                ) {
                    if (
                        !cancelled
                    ) {
                        setBookings(
                            []
                        );

                        setBookingNotice(
                            "Chưa tải được danh sách đơn để hiển thị dịch vụ nổi bật và đơn gần đây."
                        );
                    }
                }
            } catch (
            caught
            ) {
                if (
                    !cancelled &&
                    caught.name !==
                    "AbortError"
                ) {
                    setError(
                        caught.message ||
                        "Không thể tải báo cáo thống kê."
                    );
                }
            } finally {
                if (
                    !cancelled
                ) {
                    setLoading(
                        false
                    );
                }
            }
        }

        loadData();

        return () => {
            cancelled = true;

            controller.abort();
        };
    }, [
        providerUserId,
        range.value?.from?.getTime(),
        range.value?.to?.getTime(),
        range.value?.groupBy,
        range.error,
        refreshKey,
    ]);

    // =====================================================
    // COMPLETED BOOKINGS
    // =====================================================

    const completedBookings =
        useMemo(
            () =>
                bookings.filter(
                    (
                        booking
                    ) =>
                        booking.status ===
                        "COMPLETED"
                ),
            [bookings]
        );

    // =====================================================
    // TOP SERVICES
    // =====================================================

    const topServices =
        useMemo(() => {
            const counts =
                new Map();

            completedBookings.forEach(
                (
                    booking
                ) => {
                    const name =
                        booking.serviceName ||
                        booking.packageName ||
                        "Dịch vụ chưa xác định";

                    counts.set(
                        name,
                        (counts.get(
                            name
                        ) ||
                            0) +
                        1
                    );
                }
            );

            return [
                ...counts,
            ]
                .map(
                    ([
                        name,
                        count,
                    ]) => ({
                        name,
                        count,
                    })
                )
                .sort(
                    (
                        a,
                        b
                    ) =>
                        b.count -
                        a.count
                )
                .slice(
                    0,
                    5
                );
        }, [
            completedBookings,
        ]);

    // =====================================================
    // RECENT BOOKINGS
    // =====================================================

    const recentCompletedBookings =
        useMemo(
            () =>
                [
                    ...completedBookings,
                ]
                    .sort(
                        (
                            a,
                            b
                        ) =>
                            (parseApiTimestamp(b.completedAt) ||
                                parseBookingScheduledTimestamp(b.scheduledTime, b.bookingType) || 0) -
                            (parseApiTimestamp(a.completedAt) ||
                                parseBookingScheduledTimestamp(a.scheduledTime, a.bookingType) || 0)
                    )
                    .slice(
                        0,
                        5
                    ),
            [
                completedBookings,
            ]
        );

    // =====================================================
    // SUMMARY
    // =====================================================

    const completedCount =
        Number(
            stats?.completedBookings ||
            0
        );

    const completedValue =
        Number(
            stats?.completedBookingValue ||
            0
        );

    const averagePerOrder =
        completedCount > 0
            ? completedValue /
            completedCount
            : 0;

    const rating =
        Number(
            providerProfile?.ratingAvg ??
            0
        );

    const ratingCount =
        Number(
            providerProfile?.ratingCount ??
            0
        );

    // =====================================================
    // CHART
    // =====================================================

    const chartPoints =
        chart?.points || [];

    const maxValue =
        Math.max(
            1,

            ...chartPoints.map(
                (
                    point
                ) =>
                    Number(
                        point.completedBookingValue ||
                        0
                    )
            )
        );

    // =====================================================
    // RENDER
    // =====================================================

    return (
        <div className="mx-auto w-full max-w-[1440px] space-y-3.5 px-4 pb-5 pt-3 xl:px-5">
            {/* HEADER */}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-[18px] font-bold text-[#2F416D]">
                        Thống kê doanh thu
                    </h1>

                    <p className="mt-0.5 text-[10px] text-[#6A8492]">
                        Báo cáo giá trị các đơn dịch vụ đã hoàn thành theo thời gian.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={() =>
                        setRefreshKey(
                            (
                                prev
                            ) =>
                                prev +
                                1
                        )
                    }
                    disabled={
                        loading
                    }
                    className="
                        inline-flex items-center gap-1.5
                        rounded-lg border border-[#D9E6F2]
                        bg-white h-8 px-3
                        text-[10px] font-semibold
                        text-[#587C8D] transition
                        hover:bg-[#F5F9FC]
                        disabled:opacity-60
                    "
                >
                    <RefreshCw
                        size={
                            13
                        }
                        className={
                            loading
                                ? "animate-spin"
                                : ""
                        }
                    />

                    Làm mới
                </button>
            </div>

            {/* =====================================================
                TIME FILTER - ONLY FOUR OPTIONS
            ===================================================== */}

            <section className="rounded-[14px] border border-[#D9E6F2] bg-white px-3.5 py-3 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                    <CalendarDays
                        size={
                            15
                        }
                        className="text-[#587C8D]"
                    />

                    <span className="mr-1 text-[11px] font-semibold text-[#2F416D]">
                        Khoảng thời gian
                    </span>

                    {[
                        [
                            "WEEK",
                            "Tuần này",
                        ],
                        [
                            "MONTH",
                            "Tháng này",
                        ],
                        [
                            "YEAR",
                            "Năm nay",
                        ],
                        [
                            "CUSTOM",
                            "Tùy chỉnh",
                        ],
                    ].map(
                        ([
                            key,
                            label,
                        ]) => (
                            <button
                                key={
                                    key
                                }
                                type="button"
                                onClick={() =>
                                    changeFilter(
                                        key
                                    )
                                }
                                className={`
                                    rounded-lg px-3 py-1.5
                                    text-[10px] font-semibold
                                    transition
                                    ${filter ===
                                        key
                                        ? "bg-[#2F416D] text-white"
                                        : "bg-[#F2F6F8] text-[#587C8D] hover:bg-[#E6EEF4]"
                                    }
                                `}
                            >
                                {
                                    label
                                }
                            </button>
                        )
                    )}
                </div>

                {/* CUSTOM DATE INPUTS ONLY */}

                {filter ===
                    "CUSTOM" && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] text-[#587C8D]">
                            <label htmlFor="revenue-date-from">
                                Từ ngày
                            </label>

                            <input
                                id="revenue-date-from"
                                type="date"
                                value={
                                    customFrom
                                }
                                onChange={(
                                    event
                                ) =>
                                    setCustomFrom(
                                        event
                                            .target
                                            .value
                                    )
                                }
                                className="
                                rounded-lg border border-[#D9E6F2]
                                bg-white px-2 py-1.5
                                text-[#2F416D]
                            "
                            />

                            <label htmlFor="revenue-date-to">
                                Đến ngày
                            </label>

                            <input
                                id="revenue-date-to"
                                type="date"
                                value={
                                    customTo
                                }
                                onChange={(
                                    event
                                ) =>
                                    setCustomTo(
                                        event
                                            .target
                                            .value
                                    )
                                }
                                className="
                                rounded-lg border border-[#D9E6F2]
                                bg-white px-2 py-1.5
                                text-[#2F416D]
                            "
                            />
                        </div>
                    )}
            </section>

            {/* ERROR */}

            {error && (
                <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-[11px] text-rose-700"
                >
                    <AlertCircle
                        size={
                            15
                        }
                        className="mt-0.5 shrink-0"
                    />

                    {error}
                </div>
            )}

            {/* LOADING */}

            {loading && (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-[#D9E6F2] bg-white p-6 text-[11px] text-[#587C8D]">
                    <Loader2
                        size={
                            15
                        }
                        className="animate-spin"
                    />

                    Đang tải số liệu từ hệ thống...
                </div>
            )}

            {/* =====================================================
                DASHBOARD
            ===================================================== */}

            {!loading &&
                !error &&
                stats &&
                chart && (
                    <>
                        {/* SUMMARY */}

                        <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
                            <SummaryCard
                                icon={
                                    Wallet
                                }
                                label="Giá trị đơn hoàn thành"
                                value={currencyFormatter.format(
                                    completedValue
                                )}
                                description="Chưa trừ hoàn tiền và phí nền tảng"
                                tone="blue"
                            />

                            <SummaryCard
                                icon={
                                    ClipboardCheck
                                }
                                label="Đơn hoàn thành"
                                value={numberFormatter.format(
                                    completedCount
                                )}
                                description="Theo khoảng thời gian đã chọn"
                                tone="teal"
                            />

                            <SummaryCard
                                icon={
                                    BarChart3
                                }
                                label="Giá trị trung bình / đơn"
                                value={currencyFormatter.format(
                                    averagePerOrder
                                )}
                                description="Tổng giá trị chia số đơn hoàn thành"
                                tone="amber"
                            />

                            <SummaryCard
                                icon={
                                    Star
                                }
                                label="Đánh giá trung bình"
                                value={`${rating.toFixed(
                                    1
                                )} / 5`}
                                description={
                                    ratingCount
                                        ? `${ratingCount} lượt đánh giá (toàn thời gian)`
                                        : "Chưa có đánh giá"
                                }
                                tone="yellow"
                            />
                        </section>

                        {/* =====================================================
                            CHART + TOP SERVICES
                        ===================================================== */}

                        <section className="grid grid-cols-1 gap-3.5 xl:grid-cols-12">
                            {/* REVENUE CHART */}

                            <div className="overflow-hidden rounded-[14px] border border-[#D9E6F2] bg-white shadow-sm xl:col-span-8">
                                {/* CHART HEADER */}

                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7EEF3] bg-[#FAFCFD] px-4 py-3">
                                    <div className="min-w-0">
                                        <h2 className="text-[13px] font-bold text-[#2F416D]">
                                            Giá trị đơn hoàn thành theo{" "}
                                            {chart.groupBy ===
                                                "MONTH"
                                                ? "tháng"
                                                : "ngày"}
                                        </h2>

                                        {/* =====================================
                                            SMALL PERIOD NAVIGATION
                                            UNDER CHART TITLE
                                        ===================================== */}

                                        <div className="mt-1 flex items-center gap-1.5">
                                            {/* PREVIOUS PERIOD */}

                                            {filter !==
                                                "CUSTOM" && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            changePeriod(
                                                                -1
                                                            )
                                                        }
                                                        title="Xem kỳ trước"
                                                        aria-label="Xem kỳ trước"
                                                        className="
                                                        flex h-5 w-5 shrink-0
                                                        items-center justify-center
                                                        rounded-md
                                                        border border-[#D9E6F2]
                                                        bg-white text-[#587C8D]
                                                        transition
                                                        hover:bg-[#EDF3F7]
                                                    "
                                                    >
                                                        <ChevronLeft
                                                            size={
                                                                12
                                                            }
                                                        />
                                                    </button>
                                                )}

                                            {/* PERIOD LABEL */}

                                            <span className="whitespace-nowrap text-[9.5px] font-medium text-[#6A8492]">
                                                {
                                                    currentPeriodLabel
                                                }
                                            </span>

                                            {/* NEXT PERIOD */}

                                            {filter !==
                                                "CUSTOM" && (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            changePeriod(
                                                                1
                                                            )
                                                        }
                                                        disabled={
                                                            periodOffset ===
                                                            0
                                                        }
                                                        title="Xem kỳ tiếp theo"
                                                        aria-label="Xem kỳ tiếp theo"
                                                        className="
                                                        flex h-5 w-5 shrink-0
                                                        items-center justify-center
                                                        rounded-md
                                                        border border-[#D9E6F2]
                                                        bg-white text-[#587C8D]
                                                        transition
                                                        hover:bg-[#EDF3F7]
                                                        disabled:cursor-not-allowed
                                                        disabled:opacity-35
                                                    "
                                                    >
                                                        <ChevronRight
                                                            size={
                                                                12
                                                            }
                                                        />
                                                    </button>
                                                )}
                                        </div>
                                    </div>

                                    {/* CHART TYPE */}

                                    <span className="rounded-md bg-blue-50 px-2 py-1 text-[9px] font-semibold text-blue-700">
                                        {chart.groupBy ===
                                            "MONTH"
                                            ? "Theo tháng"
                                            : "Theo ngày"}
                                    </span>
                                </div>

                                {/* CHART CONTENT */}

                                <div className="px-4 pb-4 pt-5">
                                    {chartPoints.length ===
                                        0 ? (
                                        <div className="py-12 text-center text-[11px] text-[#8196A0]">
                                            Không có dữ liệu trong khoảng thời gian này.
                                        </div>
                                    ) : (
                                        <div className="overflow-x-auto pb-2">
                                            <div
                                                className="flex h-[225px] items-end gap-2"
                                                style={{
                                                    minWidth: `${Math.max(
                                                        500,
                                                        chartPoints.length *
                                                        36
                                                    )}px`,
                                                }}
                                            >
                                                {chartPoints.map(
                                                    (
                                                        point
                                                    ) => {
                                                        const value =
                                                            Number(
                                                                point.completedBookingValue ||
                                                                0
                                                            );

                                                        const height =
                                                            value >
                                                                0
                                                                ? Math.max(
                                                                    5,
                                                                    (value /
                                                                        maxValue) *
                                                                    100
                                                                )
                                                                : 0;

                                                        return (
                                                            <div
                                                                key={
                                                                    point.period
                                                                }
                                                                className="
                                                                    flex h-full min-w-0 flex-1
                                                                    flex-col items-center
                                                                    justify-end gap-1.5
                                                                "
                                                                title={`${point.period}: ${point.completedBookings} đơn · ${currencyFormatter.format(
                                                                    value
                                                                )}`}
                                                            >
                                                                <span className="whitespace-nowrap text-[8px] font-semibold text-[#587C8D]">
                                                                    {value
                                                                        ? numberFormatter.format(
                                                                            value
                                                                        )
                                                                        : ""}
                                                                </span>

                                                                <div className="flex h-[165px] w-full items-end justify-center rounded-md bg-[#F2F6F8] px-1">
                                                                    <div
                                                                        className="
                                                                            w-full max-w-[26px]
                                                                            rounded-t-md
                                                                            bg-[#5F84A2]
                                                                            transition-all
                                                                        "
                                                                        style={{
                                                                            height: `${height}%`,
                                                                        }}
                                                                    />
                                                                </div>

                                                                <span className="whitespace-nowrap text-[8px] text-[#7A919C]">
                                                                    {formatPeriod(
                                                                        point.period,
                                                                        chart.groupBy
                                                                    )}
                                                                </span>
                                                            </div>
                                                        );
                                                    }
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    <p className="mt-1 text-[9px] text-[#8196A0]">
                                        Di chuột lên cột để xem số đơn và giá trị.
                                        Kéo ngang để xem đầy đủ các ngày.
                                    </p>
                                </div>
                            </div>

                            {/* =====================================================
                                TOP SERVICES
                            ===================================================== */}

                            <div className="rounded-[14px] border border-[#D9E6F2] bg-white p-4 shadow-sm xl:col-span-4">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                                        <PackageCheck
                                            size={
                                                14
                                            }
                                        />
                                    </div>

                                    <div>
                                        <h2 className="text-[13px] font-bold text-[#2F416D]">
                                            Dịch vụ nổi bật
                                        </h2>

                                        <p className="text-[9.5px] text-[#6A8492]">
                                            Theo các đơn hiện có trong danh sách Booking
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3 overflow-hidden rounded-xl border border-[#E5EDF2]">
                                    {topServices.length ===
                                        0 ? (
                                        <div className="px-4 py-8 text-center text-[10px] text-[#8196A0]">
                                            Chưa có dữ liệu dịch vụ.
                                        </div>
                                    ) : (
                                        topServices.map(
                                            (
                                                service,
                                                index
                                            ) => (
                                                <div
                                                    key={
                                                        service.name
                                                    }
                                                    className="flex items-center gap-2.5 border-b border-[#EDF2F5] px-3 py-2.5 last:border-b-0"
                                                >
                                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F7] text-[10px] font-bold text-[#2F416D]">
                                                        {index +
                                                            1}
                                                    </div>

                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-[10.5px] font-semibold text-[#2F416D]">
                                                            {
                                                                service.name
                                                            }
                                                        </p>

                                                        <p className="text-[9px] text-[#7A919C]">
                                                            {
                                                                service.count
                                                            }{" "}
                                                            đơn hoàn thành trong danh sách
                                                        </p>
                                                    </div>
                                                </div>
                                            )
                                        )
                                    )}
                                </div>
                            </div>
                        </section>

                        {/* =====================================================
                            RECENT COMPLETED BOOKINGS
                        ===================================================== */}

                        <section className="overflow-hidden rounded-[14px] border border-[#D9E6F2] bg-white shadow-sm">
                            <button
                                type="button"
                                onClick={() =>
                                    setShowRecentCompleted(
                                        (
                                            prev
                                        ) =>
                                            !prev
                                    )
                                }
                                aria-expanded={
                                    showRecentCompleted
                                }
                                className="flex w-full items-center justify-between gap-3 bg-[#FAFCFD] px-4 py-3 text-left hover:bg-[#F7FAFC]"
                            >
                                <div>
                                    <h2 className="text-[13px] font-bold text-[#2F416D]">
                                        Đơn hoàn thành gần đây
                                    </h2>

                                    <p className="text-[9.5px] text-[#6A8492]">
                                        Từ danh sách Booking hiện có,
                                        không phụ thuộc bộ lọc báo cáo.
                                    </p>
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                    <span className="rounded-md bg-emerald-50 px-2 py-1 text-[9px] font-medium text-emerald-600">
                                        {
                                            recentCompletedBookings.length
                                        }{" "}
                                        đơn gần nhất
                                    </span>

                                    {showRecentCompleted ? (
                                        <ChevronUp
                                            size={
                                                15
                                            }
                                        />
                                    ) : (
                                        <ChevronDown
                                            size={
                                                15
                                            }
                                        />
                                    )}
                                </div>
                            </button>

                            {showRecentCompleted && (
                                <div className="divide-y divide-[#EDF2F5] border-t border-[#E7EEF3]">
                                    {recentCompletedBookings.length ===
                                        0 ? (
                                        <p className="px-4 py-7 text-center text-[10px] text-[#8196A0]">
                                            Chưa có đơn hoàn thành.
                                        </p>
                                    ) : (
                                        recentCompletedBookings.map(
                                            (
                                                booking,
                                                index
                                            ) => (
                                                <div
                                                    key={
                                                        booking.bookingId ??
                                                        index
                                                    }
                                                    className="flex items-center justify-between gap-3 px-4 py-3"
                                                >
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
                                                            <ClipboardCheck
                                                                size={
                                                                    14
                                                                }
                                                            />
                                                        </div>

                                                        <div className="min-w-0">
                                                            <p className="truncate text-[10.5px] font-semibold text-[#2F416D]">
                                                                {booking.serviceName ||
                                                                    booking.packageName ||
                                                                    "Dịch vụ"}
                                                            </p>

                                                            {booking.packageName && (
                                                                <p className="truncate text-[9px] text-[#7A919C]">
                                                                    {
                                                                        booking.packageName
                                                                    }
                                                                </p>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div className="shrink-0 text-right">
                                                        <span className="rounded-md bg-emerald-50 px-2 py-1 text-[9px] font-semibold text-emerald-600">
                                                            Hoàn thành
                                                        </span>

                                                        <p className="mt-1 text-[9px] text-[#8196A0]">
                                                            {booking.completedAt
                                                                ? displayDateTime(booking.completedAt)
                                                                : formatBookingScheduledTime(booking.scheduledTime, booking.bookingType)}
                                                        </p>
                                                    </div>
                                                </div>
                                            )
                                        )
                                    )}
                                </div>
                            )}
                        </section>

                        {bookingNotice && (
                            <p className="text-[10px] text-amber-700">
                                {
                                    bookingNotice
                                }
                            </p>
                        )}

                        <p className="text-[9.5px] text-[#8196A0]">
                            Lưu ý: Đây là tổng giá trị đơn hàng đã hoàn thành,
                            chưa phải doanh thu thực nhận.
                            Chưa đối soát thanh toán, hoàn tiền và phí nền tảng.
                        </p>
                    </>
                )}
        </div>
    );
}

// =====================================================
// SUMMARY CARD
// =====================================================

function SummaryCard({
    icon: Icon,
    label,
    value,
    description,
    tone = "blue",
}) {
    const toneStyles = {
        blue:
            "bg-blue-50 text-blue-600",

        teal:
            "bg-teal-50 text-teal-600",

        amber:
            "bg-amber-50 text-amber-600",

        yellow:
            "bg-yellow-50 text-yellow-600",
    };

    return (
        <div className="rounded-[14px] border border-[#D9E6F2] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-3">
                <div
                    className={`
                        flex h-9 w-9 shrink-0
                        items-center justify-center
                        rounded-[10px]
                        ${toneStyles[
                        tone
                        ] ||
                        toneStyles.blue
                        }
                    `}
                >
                    <Icon
                        size={
                            15
                        }
                        strokeWidth={
                            1.8
                        }
                    />
                </div>

                <div className="min-w-0">
                    <p className="text-[9.5px] font-semibold text-[#6A8492]">
                        {label}
                    </p>

                    <p className="mt-0.5 break-words text-[18px] font-bold leading-tight text-[#2F416D]">
                        {value}
                    </p>

                    <p className="mt-0.5 text-[8.5px] text-[#8A9DA7]">
                        {
                            description
                        }
                    </p>
                </div>
            </div>
        </div>
    );
}
