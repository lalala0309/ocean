import {
    getBusinessToday,
} from "../../utils/dateTime";

import { useEffect, useMemo, useState } from "react";

import {
    AlertCircle,
    ArrowDownUp,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    ChevronUp,
    ClipboardList,
    Loader2,
    RefreshCw,
    Search,
    Star,
    Trophy,
    Users,
    Wallet,
} from "lucide-react";

import { API_BASE_URL } from "../../api/apiClient";
import { getProviderProfile } from "../../api/ProviderApi";

const nf = new Intl.NumberFormat("vi-VN");

const currencyFormatter = new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
});

const money = (value) =>
    currencyFormatter.format(Number(value) || 0);

const cardStyle =
    "rounded-[14px] border border-[#D9E6F2] bg-white shadow-sm";

// =====================================================
// DATE HELPERS
// =====================================================

// Date dùng để tính lịch nghiệp vụ bằng các hàm UTC, không phải timestamp lưu trữ.
function dayString(date) {
    return `${date.getUTCFullYear()}-${String(
        date.getUTCMonth() + 1
    ).padStart(2, "0")}-${String(
        date.getUTCDate()
    ).padStart(2, "0")}`;
}

function addDays(date, count) {
    const next = new Date(date);

    next.setUTCDate(
        next.getUTCDate() + count
    );

    return next;
}

function localDateTime(date) {
    const time = [
        date.getUTCHours(),
        date.getUTCMinutes(),
        date.getUTCSeconds(),
    ]
        .map((value) =>
            String(value).padStart(
                2,
                "0"
            )
        )
        .join(":");

    return `${dayString(
        date
    )}T${time}`;
}

function resolveRange(
    filter,
    offset,
    customFrom,
    customTo
) {
    const today = new Date(`${getBusinessToday()}T00:00:00Z`);

    today.setUTCHours(
        0,
        0,
        0,
        0
    );

    const formatDate = (date) =>
        date.toLocaleDateString("vi-VN", { timeZone: "UTC" });

    if (filter === "WEEK") {
        const monday = addDays(
            today,
            -(
                (today.getUTCDay() + 6) %
                7
            )
        );

        const from = addDays(
            monday,
            offset * 7
        );

        return {
            from,

            to: addDays(
                from,
                7
            ),

            label: `${formatDate(
                from
            )} - ${formatDate(
                addDays(
                    from,
                    6
                )
            )}`,
        };
    }

    if (filter === "MONTH") {
        const from = new Date(Date.UTC(
            today.getUTCFullYear(),
            today.getUTCMonth() +
            offset,
            1
        ));

        return {
            from,

            to: new Date(Date.UTC(
                from.getUTCFullYear(),
                from.getUTCMonth() +
                1,
                1
            )),

            label: `Tháng ${from.getUTCMonth() +
                1
                } năm ${from.getUTCFullYear()}`,
        };
    }

    if (filter === "YEAR") {
        const year =
            today.getUTCFullYear() +
            offset;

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

            label: `Năm ${year}`,
        };
    }

    if (
        !customFrom ||
        !customTo
    ) {
        throw new Error(
            "Vui lòng chọn đầy đủ khoảng thời gian."
        );
    }

    const from = new Date(`${customFrom}T00:00:00Z`);

    const end = new Date(`${customTo}T00:00:00Z`);

    if (
        !Number.isFinite(
            from.getTime()
        ) ||
        !Number.isFinite(
            end.getTime()
        ) ||
        dayString(from) !==
        customFrom ||
        dayString(end) !==
        customTo ||
        from > end
    ) {
        throw new Error(
            "Khoảng thời gian tùy chỉnh không hợp lệ."
        );
    }

    return {
        from,

        to: addDays(
            end,
            1
        ),

        label: `${formatDate(
            from
        )} - ${formatDate(
            end
        )}`,
    };
}

// =====================================================
// API
// =====================================================

async function requestJSON(
    path,
    signal
) {
    const token =
        localStorage.getItem(
            "token"
        );

    if (!token) {
        throw new Error(
            "Vui lòng đăng nhập lại để xem thống kê."
        );
    }

    const response =
        await fetch(
            `${API_BASE_URL}${path}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },

                signal,
            }
        );

    if (!response.ok) {
        if (
            response.status === 401
        ) {
            throw new Error(
                "Phiên đăng nhập đã hết hạn."
            );
        }

        if (
            response.status === 403
        ) {
            throw new Error(
                "Bạn không có quyền xem thống kê nhân viên."
            );
        }

        throw new Error(
            `Không thể tải dữ liệu (HTTP ${response.status}).`
        );
    }

    return response.json();
}

function normalizeList(
    response
) {
    if (
        Array.isArray(
            response
        )
    ) {
        return response;
    }

    const result =
        response?.content ??
        response?.data ??
        response?.employees ??
        [];

    return Array.isArray(
        result
    )
        ? result
        : [];
}

// =====================================================
// SMALL SUMMARY CARD
// =====================================================

function Metric({
    icon: Icon,
    label,
    value,
    hint,
    color,
}) {
    return (
        <div
            className={`${cardStyle} flex min-w-0 items-center gap-2.5 p-4`}
        >
            <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${color}`}
            >
                <Icon
                    size={15}
                />
            </div>

            <div className="min-w-0 flex-1">
                <p
                    className="truncate text-[9.5px] font-medium text-[#748B99]"
                    title={label}
                >
                    {label}
                </p>

                <p
                    className="mt-0.5 truncate text-[19px] font-bold leading-tight text-[#2F416D]"
                    title={String(
                        value
                    )}
                >
                    {value}
                </p>

                <p
                    className="truncate text-[8.5px] text-[#94A5B0]"
                    title={hint}
                >
                    {hint}
                </p>
            </div>
        </div>
    );
}

// =====================================================
// AVATAR
// =====================================================

function EmployeeAvatar({
    employee,
    small = false,
}) {
    const [
        failed,
        setFailed,
    ] = useState(false);

    const name =
        employee.displayName ||
        employee.fullName ||
        "Nhân viên";

    const avatar =
        employee.avatarUrl;

    const src = avatar
        ? /^https?:\/\//i.test(
            avatar
        )
            ? avatar
            : `${API_BASE_URL}${avatar.startsWith(
                "/"
            )
                ? ""
                : "/"
            }${avatar}`
        : "";

    const size = small
        ? "h-8 w-8 text-[11px]"
        : "h-9 w-9 text-[12px]";

    if (!src || failed) {
        return (
            <div
                className={`flex shrink-0 items-center justify-center rounded-lg bg-[#EAF0F7] font-bold text-[#2F416D] ${size}`}
            >
                {name
                    .charAt(0)
                    .toUpperCase()}
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={name}
            onError={() =>
                setFailed(true)
            }
            className={`${size} shrink-0 rounded-lg border border-[#E5EDF2] object-cover`}
        />
    );
}

// =====================================================
// STATUS
// =====================================================

function getWorkStatus(
    employee
) {
    if (
        employee.isActive ===
        false
    ) {
        return "INACTIVE";
    }

    const status =
        String(
            employee.workStatus ||
            ""
        )
            .trim()
            .toUpperCase();

    // Backend có thể trả AVAILABLE hoặc READY
    // Cả hai đều được hiển thị là Sẵn sàng
    if (
        status ===
        "AVAILABLE" ||
        status === "READY"
    ) {
        return "READY";
    }

    if (
        status === "BUSY"
    ) {
        return "BUSY";
    }

    if (
        status === "OFF"
    ) {
        return "OFF";
    }

    return "OTHER";
}

const statusInfo = {
    READY: {
        label: "Sẵn sàng",
        color: "#27B99A",
        badge:
            "bg-emerald-50 text-emerald-700",
    },

    BUSY: {
        label: "Đang bận",
        color: "#F5B84B",
        badge:
            "bg-amber-50 text-amber-700",
    },

    OFF: {
        label: "Nghỉ",
        color: "#F27D87",
        badge:
            "bg-rose-50 text-rose-700",
    },

    INACTIVE: {
        label:
            "Ngừng hoạt động",
        color: "#94A3B8",
        badge:
            "bg-slate-100 text-slate-600",
    },

    OTHER: {
        label: "Khác",
        color: "#BBC8D2",
        badge:
            "bg-slate-50 text-slate-500",
    },
};

// =====================================================
// TEAM STATUS PANEL
// =====================================================

function TeamStatus({
    employees,
}) {
    const parts =
        Object.keys(
            statusInfo
        ).map((key) => ({
            key,

            count:
                employees.filter(
                    (
                        employee
                    ) =>
                        getWorkStatus(
                            employee
                        ) ===
                        key
                ).length,
        }));

    const total =
        employees.length;

    let position = 0;

    const segments =
        parts
            .filter(
                (part) =>
                    part.count > 0
            )
            .map((part) => {
                const start =
                    position;

                position +=
                    (part.count /
                        total) *
                    100;

                return `${statusInfo[
                    part.key
                ].color
                    } ${start}% ${position}%`;
            });

    const ready =
        parts.find(
            (part) =>
                part.key ===
                "READY"
        )?.count || 0;

    const busy =
        parts.find(
            (part) =>
                part.key ===
                "BUSY"
        )?.count || 0;

    return (
        <section
            className={`${cardStyle} flex h-full min-w-0 flex-col p-4`}
        >
            <div className="flex items-center gap-2">
                <Users
                    size={15}
                    className="text-[#587C8D]"
                />

                <div>
                    <h2 className="text-[13px] font-bold text-[#2F416D]">
                        Tình hình
                        nhân sự
                    </h2>

                    <p className="text-[9px] text-[#94A5B0]">
                        Trạng thái
                        làm việc
                        hiện tại
                    </p>
                </div>
            </div>

            <div className="flex flex-1 flex-wrap items-center justify-center gap-5 py-4 sm:flex-nowrap">
                <div
                    className="relative h-[140px] w-[140px] shrink-0 rounded-full"
                    style={{
                        background:
                            total
                                ? `conic-gradient(${segments.join(
                                    ", "
                                )})`
                                : "#EAF0F4",
                    }}
                >
                    <div className="absolute inset-[21px] flex flex-col items-center justify-center rounded-full bg-white">
                        <span className="text-[27px] font-extrabold leading-none text-[#2F416D]">
                            {
                                total
                            }
                        </span>

                        <span className="mt-1 text-[9px] text-[#8196A0]">
                            Nhân
                            viên
                        </span>
                    </div>
                </div>

                <div className="w-full min-w-0 flex-1 space-y-2">
                    {parts.map(
                        (
                            part
                        ) => (
                            <div
                                key={
                                    part.key
                                }
                                className="flex items-center justify-between gap-2"
                            >
                                <div className="flex min-w-0 items-center gap-2">
                                    <span
                                        className="h-2 w-2 shrink-0 rounded-full"
                                        style={{
                                            backgroundColor:
                                                statusInfo[
                                                    part
                                                        .key
                                                ]
                                                    .color,
                                        }}
                                    />

                                    <span className="text-[10px] text-[#667F8E]">
                                        {
                                            statusInfo[
                                                part
                                                    .key
                                            ]
                                                .label
                                        }
                                    </span>
                                </div>

                                <span className="text-[10px] font-bold text-[#2F416D]">
                                    {
                                        part.count
                                    }
                                </span>
                            </div>
                        )
                    )}
                </div>
            </div>

            <div className="mt-auto border-t border-[#EDF2F5] pt-2.5">
                <p className="text-[9.5px] text-[#748B99]">
                    <span className="font-bold text-[#2F416D]">
                        {
                            ready
                        }
                    </span>{" "}
                    nhân viên
                    sẵn sàng

                    <span className="mx-2 text-[#CBD5DF]">
                        •
                    </span>

                    <span className="font-bold text-[#2F416D]">
                        {
                            busy
                        }
                    </span>{" "}
                    đang bận
                </p>
            </div>
        </section>
    );
}

// =====================================================
// MAIN
// =====================================================

export default function EmployeeStatistics() {
    const providerUserId =
        Number(
            localStorage.getItem(
                "authId"
            )
        );

    const [
        filter,
        setFilter,
    ] = useState(
        "MONTH"
    );

    const [
        offset,
        setOffset,
    ] = useState(0);

    const [
        customFrom,
        setCustomFrom,
    ] = useState(
        dayString(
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
        dayString(
            new Date(`${getBusinessToday()}T00:00:00Z`)
        )
    );

    const [
        employees,
        setEmployees,
    ] = useState([]);

    const [
        statistics,
        setStatistics,
    ] = useState([]);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState("");

    const [
        refreshKey,
        setRefreshKey,
    ] = useState(0);

    const [
        search,
        setSearch,
    ] = useState("");

    const [
        sortBy,
        setSortBy,
    ] = useState(
        "completed"
    );

    const [
        statusFilter,
        setStatusFilter,
    ] = useState(
        "ALL"
    );

    const [
        showDetails,
        setShowDetails,
    ] = useState(true);

    const range =
        useMemo(() => {
            try {
                return {
                    value: resolveRange(
                        filter,
                        offset,
                        customFrom,
                        customTo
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
            offset,
            customFrom,
            customTo,
        ]);

    // =================================================
    // LOAD DATA
    // =================================================

    useEffect(() => {
        const controller =
            new AbortController();

        let cancelled =
            false;

        async function loadData() {
            setLoading(true);
            setError("");

            if (
                !range.value ||
                !providerUserId
            ) {
                setError(
                    range.error ||
                    "Không tìm thấy tài khoản Provider."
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

                if (
                    !profile?.profileId
                ) {
                    throw new Error(
                        "Không tìm thấy hồ sơ Provider."
                    );
                }

                if (
                    String(
                        profile.providerType ||
                        ""
                    ).toUpperCase() !==
                    "ORGANIZATION"
                ) {
                    throw new Error(
                        "Chức năng chỉ dành cho nhà cung cấp tập thể."
                    );
                }

                const params =
                    new URLSearchParams(
                        {
                            from: localDateTime(
                                range
                                    .value
                                    .from
                            ),

                            to: localDateTime(
                                range
                                    .value
                                    .to
                            ),
                        }
                    );

                const [
                    employeeResponse,
                    statisticsResponse,
                ] =
                    await Promise.all(
                        [
                            requestJSON(
                                `/api/providers/${providerUserId}/employees`,
                                controller.signal
                            ),

                            requestJSON(
                                `/api/bookings/provider/${profile.profileId}/employee-statistics?${params}`,
                                controller.signal
                            ),
                        ]
                    );

                if (
                    cancelled
                ) {
                    return;
                }

                setEmployees(
                    normalizeList(
                        employeeResponse
                    )
                );

                setStatistics(
                    normalizeList(
                        statisticsResponse
                    )
                );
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
                        "Không thể tải thống kê."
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
        range.error,
        refreshKey,
    ]);

    // =================================================
    // MERGE EMPLOYEES AND STATISTICS
    // =================================================

    const rows =
        useMemo(() => {
            const statMap =
                new Map(
                    statistics.map(
                        (
                            item
                        ) => [
                                Number(
                                    item.employeeId
                                ),
                                item,
                            ]
                    )
                );

            const employeeMap =
                new Map(
                    employees.map(
                        (
                            item
                        ) => [
                                Number(
                                    item.employeeId
                                ),
                                item,
                            ]
                    )
                );

            const ids =
                new Set([
                    ...employeeMap.keys(),
                    ...statMap.keys(),
                ]);

            return [
                ...ids,
            ].map((id) => {
                const employee =
                    employeeMap.get(
                        id
                    ) || {};

                const stat =
                    statMap.get(
                        id
                    ) || {};

                return {
                    ...employee,

                    employeeId:
                        id,

                    displayName:
                        employee.displayName ||
                        employee.fullName ||
                        `Nhân viên #${id}`,

                    assignedBookings:
                        Number(
                            stat.assignedBookings ||
                            0
                        ),

                    completedBookings:
                        Number(
                            stat.completedBookings ||
                            0
                        ),

                    completedBookingValue:
                        Number(
                            stat.completedBookingValue ||
                            0
                        ),
                };
            });
        }, [
            employees,
            statistics,
        ]);

    const totals =
        useMemo(
            () =>
                rows.reduce(
                    (
                        total,
                        employee
                    ) => {
                        total.assigned +=
                            employee.assignedBookings;

                        total.completed +=
                            employee.completedBookings;

                        total.value +=
                            employee.completedBookingValue;

                        if (
                            employee.completedBookings >
                            0
                        ) {
                            total.performers +=
                                1;
                        }

                        return total;
                    },
                    {
                        assigned: 0,
                        completed: 0,
                        value: 0,
                        performers: 0,
                    }
                ),
            [rows]
        );

    // TOP 5: INCLUDING EMPLOYEES WITH ZERO BOOKINGS
    const ranking =
        useMemo(
            () =>
                [
                    ...rows,
                ]
                    .sort(
                        (
                            a,
                            b
                        ) =>
                            b.completedBookings -
                            a.completedBookings ||
                            b.completedBookingValue -
                            a.completedBookingValue ||
                            a.employeeId -
                            b.employeeId
                    )
                    .slice(
                        0,
                        5
                    ),
            [rows]
        );

    const maxCompleted =
        Math.max(
            1,

            ...ranking.map(
                (
                    employee
                ) =>
                    employee.completedBookings
            )
        );

    const visibleRows =
        useMemo(
            () =>
                rows
                    .filter(
                        (
                            employee
                        ) => {
                            const keyword =
                                search
                                    .trim()
                                    .toLowerCase();

                            const matchesSearch =
                                `${employee.displayName} ${employee.employeeId}`
                                    .toLowerCase()
                                    .includes(
                                        keyword
                                    );

                            const matchesStatus =
                                statusFilter ===
                                "ALL" ||
                                getWorkStatus(
                                    employee
                                ) ===
                                statusFilter;

                            return (
                                matchesSearch &&
                                matchesStatus
                            );
                        }
                    )
                    .sort(
                        (
                            a,
                            b
                        ) => {
                            if (
                                sortBy ===
                                "assigned"
                            ) {
                                return (
                                    b.assignedBookings -
                                    a.assignedBookings
                                );
                            }

                            if (
                                sortBy ===
                                "value"
                            ) {
                                return (
                                    b.completedBookingValue -
                                    a.completedBookingValue
                                );
                            }

                            if (
                                sortBy ===
                                "rating"
                            ) {
                                return (
                                    Number(
                                        b.ratingAvg ||
                                        0
                                    ) -
                                    Number(
                                        a.ratingAvg ||
                                        0
                                    )
                                );
                            }

                            return (
                                b.completedBookings -
                                a.completedBookings ||
                                b.completedBookingValue -
                                a.completedBookingValue
                            );
                        }
                    ),
            [
                rows,
                search,
                sortBy,
                statusFilter,
            ]
        );

    // =================================================
    // RENDER
    // =================================================

    return (
        <div className="mx-auto w-full max-w-[1440px] space-y-3.5 px-4 pb-5 pt-3 xl:px-5">
            {/* HEADER */}
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-[18px] font-bold text-[#2F416D]">
                        Thống kê
                        hiệu suất
                        nhân viên
                    </h1>

                    <p className="mt-0.5 text-[10px] text-[#748B99]">
                        Theo dõi
                        kết quả
                        làm việc
                        của đội
                        ngũ nhân
                        viên
                    </p>
                </div>

                <button
                    type="button"
                    disabled={
                        loading
                    }
                    onClick={() =>
                        setRefreshKey(
                            (
                                value
                            ) =>
                                value +
                                1
                        )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9E6F2] bg-white h-8 px-3 text-[10px] font-semibold text-[#587C8D] hover:bg-[#F4F8FB] disabled:opacity-50"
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
            </header>

            {/* TIME FILTER */}
            <section
                className={`${cardStyle} flex flex-wrap items-center gap-2 px-3.5 py-3`}
            >
                <CalendarDays
                    size={
                        14
                    }
                    className="text-[#587C8D]"
                />

                <span className="mr-1 text-[10px] font-semibold text-[#2F416D]">
                    Thời
                    gian
                </span>

                {[
                    [
                        "WEEK",
                        "Tuần",
                    ],
                    [
                        "MONTH",
                        "Tháng",
                    ],
                    [
                        "YEAR",
                        "Năm",
                    ],
                    [
                        "CUSTOM",
                        "Tùy chỉnh",
                    ],
                ].map(
                    ([
                        value,
                        label,
                    ]) => (
                        <button
                            key={
                                value
                            }
                            type="button"
                            onClick={() => {
                                setFilter(
                                    value
                                );

                                setOffset(
                                    0
                                );
                            }}
                            className={`rounded-lg px-3 py-1.5 text-[10px] font-semibold transition ${filter ===
                                value
                                ? "bg-[#2F416D] text-white"
                                : "bg-[#F2F6F8] text-[#587C8D] hover:bg-[#E6EEF4]"
                                }`}
                        >
                            {
                                label
                            }
                        </button>
                    )
                )}

                <div className="flex items-center gap-1.5 rounded-lg bg-[#F7FAFC] px-1.5 py-1 text-[10px] text-[#2F416D] sm:ml-auto">
                    {filter !==
                        "CUSTOM" && (
                            <button
                                type="button"
                                onClick={() =>
                                    setOffset(
                                        (
                                            value
                                        ) =>
                                            value -
                                            1
                                    )
                                }
                                aria-label="Kỳ trước"
                                className="rounded p-1 hover:bg-white"
                            >
                                <ChevronLeft
                                    size={
                                        13
                                    }
                                />
                            </button>
                        )}

                    <span className="whitespace-nowrap px-1 font-semibold">
                        {range
                            .value
                            ?.label ||
                            "—"}
                    </span>

                    {filter !==
                        "CUSTOM" && (
                            <button
                                type="button"
                                disabled={
                                    offset ===
                                    0
                                }
                                onClick={() =>
                                    setOffset(
                                        (
                                            value
                                        ) =>
                                            Math.min(
                                                0,
                                                value +
                                                1
                                            )
                                    )
                                }
                                aria-label="Kỳ tiếp theo"
                                className="rounded p-1 hover:bg-white disabled:opacity-30"
                            >
                                <ChevronRight
                                    size={
                                        13
                                    }
                                />
                            </button>
                        )}
                </div>

                {filter ===
                    "CUSTOM" && (
                        <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#587C8D]">
                            <span>
                                Từ
                            </span>

                            <input
                                type="date"
                                aria-label="Từ ngày"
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
                                className="rounded-lg border border-[#D9E6F2] px-2 py-1"
                            />

                            <span>
                                Đến
                            </span>

                            <input
                                type="date"
                                aria-label="Đến ngày"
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
                                className="rounded-lg border border-[#D9E6F2] px-2 py-1"
                            />
                        </div>
                    )}
            </section>

            {/* ERROR */}
            {error && (
                <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-[11px] text-red-700"
                >
                    <AlertCircle
                        size={
                            15
                        }
                    />

                    {error}
                </div>
            )}

            {/* LOADING */}
            {loading && (
                <div
                    className={`${cardStyle} flex items-center justify-center gap-2 p-8 text-[11px] text-[#587C8D]`}
                >
                    <Loader2
                        size={
                            15
                        }
                        className="animate-spin"
                    />

                    Đang tải
                    dữ liệu
                    thống kê...
                </div>
            )}

            {!loading &&
                !error && (
                    <>
                        {/* SUMMARY */}
                        <section className="grid grid-cols-2 gap-3.5 xl:grid-cols-4">
                            <Metric
                                icon={
                                    ClipboardList
                                }
                                label="Đơn phân công ghi nhận"
                                value={nf.format(
                                    totals.assigned
                                )}
                                hint="Theo ngày phân công"
                                color="bg-blue-50 text-blue-600"
                            />

                            <Metric
                                icon={
                                    CheckCircle2
                                }
                                label="Đơn hoàn thành"
                                value={nf.format(
                                    totals.completed
                                )}
                                hint="Theo ngày hoàn thành"
                                color="bg-emerald-50 text-emerald-600"
                            />

                            <Metric
                                icon={
                                    Users
                                }
                                label="Nhân viên hoàn thành đơn"
                                value={`${totals.performers} / ${rows.length}`}
                                hint="Có ít nhất một đơn hoàn thành"
                                color="bg-violet-50 text-violet-600"
                            />

                            <Metric
                                icon={
                                    Wallet
                                }
                                label="Giá trị đơn hoàn thành"
                                value={money(
                                    totals.value
                                )}
                                hint="Chưa trừ phí, hoàn tiền"
                                color="bg-amber-50 text-amber-600"
                            />
                        </section>

                        {/* CHART AREA */}
                        <section className="grid grid-cols-1 items-stretch gap-3.5 lg:grid-cols-5">
                            {/* TOP 5 */}
                            <section
                                className={`${cardStyle} flex h-full min-w-0 flex-col p-4 lg:col-span-3`}
                            >
                                <div className="mb-3 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <Trophy
                                            size={
                                                15
                                            }
                                            className="text-amber-500"
                                        />

                                        <div>
                                            <h2 className="text-[13px] font-bold text-[#2F416D]">
                                                Xếp
                                                hạng
                                                nhân
                                                viên
                                            </h2>

                                            <p className="text-[9px] text-[#94A5B0]">
                                                Theo
                                                số
                                                đơn
                                                hoàn
                                                thành
                                                trong
                                                kỳ
                                            </p>
                                        </div>
                                    </div>

                                    <span className="rounded-md bg-[#EEF3F8] px-2 py-1 text-[9px] font-semibold text-[#587C8D]">
                                        Top
                                        5
                                    </span>
                                </div>

                                {ranking.length ===
                                    0 ? (
                                    <div className="py-8 text-center text-[10px] text-[#8196A0]">
                                        Chưa
                                        có
                                        nhân
                                        viên
                                        để
                                        xếp
                                        hạng.
                                    </div>
                                ) : (
                                    <div className="space-y-2">
                                        {ranking.map(
                                            (
                                                employee,
                                                index
                                            ) => (
                                                <div
                                                    key={
                                                        employee.employeeId
                                                    }
                                                    className="grid grid-cols-[18px_32px_minmax(90px,1fr)_minmax(60px,1fr)_45px] items-center gap-2"
                                                >
                                                    <span className="text-center text-[10px] font-bold text-[#6A8492]">
                                                        {index +
                                                            1}
                                                    </span>

                                                    <EmployeeAvatar
                                                        employee={
                                                            employee
                                                        }
                                                        small
                                                    />

                                                    <div className="min-w-0">
                                                        <p className="truncate text-[10.5px] font-bold text-[#2F416D]">
                                                            {
                                                                employee.displayName
                                                            }
                                                        </p>

                                                        <p className="truncate text-[9px] text-[#8196A0]">
                                                            {money(
                                                                employee.completedBookingValue
                                                            )}
                                                        </p>
                                                    </div>

                                                    <div className="h-2 overflow-hidden rounded-full bg-[#ECF1F6]">
                                                        <div
                                                            className="h-full rounded-full bg-[#4C78A8]"
                                                            style={{
                                                                width: `${(employee.completedBookings /
                                                                    maxCompleted) *
                                                                    100
                                                                    }%`,
                                                            }}
                                                        />
                                                    </div>

                                                    <span className="text-right text-[10px] font-bold text-[#2F416D]">
                                                        {
                                                            employee.completedBookings
                                                        }{" "}
                                                        đơn
                                                    </span>
                                                </div>
                                            )
                                        )}
                                    </div>
                                )}

                                <p className="mt-3 text-[9px] text-[#94A5B0]">
                                    Thanh biểu
                                    thị mức độ
                                    hoàn thành
                                    so với nhân
                                    viên đứng
                                    đầu.
                                </p>
                            </section>

                            {/* TEAM STATUS */}
                            <div className="min-w-0 lg:col-span-2">
                                <div className="h-full">
                                    <TeamStatus
                                        employees={
                                            employees
                                        }
                                    />
                                </div>
                            </div>
                        </section>

                        {/* DETAILS */}
                        <section
                            className={`${cardStyle} overflow-hidden`}
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7EEF3] bg-[#FAFCFD] px-4 py-3">
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowDetails(
                                            (
                                                value
                                            ) =>
                                                !value
                                        )
                                    }
                                    aria-expanded={
                                        showDetails
                                    }
                                    className="flex items-center gap-2 text-left"
                                >
                                    <span className="text-[13px] font-bold text-[#2F416D]">
                                        Chi
                                        tiết
                                        hiệu
                                        suất
                                        nhân
                                        viên
                                    </span>

                                    <span className="text-[9px] text-[#8196A0]">
                                        (
                                        {
                                            visibleRows.length
                                        }
                                        )
                                    </span>

                                    {showDetails ? (
                                        <ChevronUp
                                            size={
                                                14
                                            }
                                            className="text-[#8196A0]"
                                        />
                                    ) : (
                                        <ChevronDown
                                            size={
                                                14
                                            }
                                            className="text-[#8196A0]"
                                        />
                                    )}
                                </button>

                                {showDetails && (
                                    <div className="flex flex-wrap gap-1.5">
                                        <label className="flex items-center gap-1.5 rounded-lg border border-[#D9E6F2] bg-white px-2">
                                            <Search
                                                size={
                                                    13
                                                }
                                                className="text-[#8196A0]"
                                            />

                                            <input
                                                aria-label="Tìm nhân viên"
                                                value={
                                                    search
                                                }
                                                onChange={(
                                                    event
                                                ) =>
                                                    setSearch(
                                                        event
                                                            .target
                                                            .value
                                                    )
                                                }
                                                placeholder="Tìm nhân viên..."
                                                className="w-[125px] bg-transparent py-1.5 text-[10px] outline-none"
                                            />
                                        </label>

                                        <select
                                            aria-label="Trạng thái nhân viên"
                                            value={
                                                statusFilter
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                setStatusFilter(
                                                    event
                                                        .target
                                                        .value
                                                )
                                            }
                                            className="rounded-lg border border-[#D9E6F2] bg-white px-2 py-1.5 text-[10px] text-[#587C8D]"
                                        >
                                            <option value="ALL">
                                                Tất
                                                cả
                                                trạng
                                                thái
                                            </option>

                                            {Object.entries(
                                                statusInfo
                                            ).map(
                                                ([
                                                    key,
                                                    info,
                                                ]) => (
                                                    <option
                                                        key={
                                                            key
                                                        }
                                                        value={
                                                            key
                                                        }
                                                    >
                                                        {
                                                            info.label
                                                        }
                                                    </option>
                                                )
                                            )}
                                        </select>

                                        <label className="flex items-center gap-1 rounded-lg border border-[#D9E6F2] bg-white px-2">
                                            <ArrowDownUp
                                                size={
                                                    12
                                                }
                                                className="text-[#8196A0]"
                                            />

                                            <select
                                                aria-label="Sắp xếp"
                                                value={
                                                    sortBy
                                                }
                                                onChange={(
                                                    event
                                                ) =>
                                                    setSortBy(
                                                        event
                                                            .target
                                                            .value
                                                    )
                                                }
                                                className="max-w-[155px] bg-transparent py-1.5 text-[10px] text-[#587C8D] outline-none"
                                            >
                                                <option value="completed">
                                                    Đơn
                                                    hoàn
                                                    thành
                                                </option>

                                                <option value="assigned">
                                                    Đơn
                                                    phân
                                                    công
                                                </option>

                                                <option value="value">
                                                    Giá
                                                    trị
                                                    đơn
                                                </option>

                                                <option value="rating">
                                                    Đánh
                                                    giá
                                                </option>
                                            </select>
                                        </label>
                                    </div>
                                )}
                            </div>

                            {showDetails && (
                                <div className="overflow-x-auto">
                                    <table className="w-full min-w-[780px] text-left">
                                        <thead className="bg-[#F7FAFC] text-[9.5px] text-[#6A8492]">
                                            <tr>
                                                <th className="px-3.5 py-2.5">
                                                    Nhân
                                                    viên
                                                </th>

                                                <th className="px-2.5 py-2.5 text-center">
                                                    Phân
                                                    công
                                                </th>

                                                <th className="px-2.5 py-2.5 text-center">
                                                    Hoàn
                                                    thành
                                                </th>

                                                <th className="px-2.5 py-2.5 text-right">
                                                    Giá
                                                    trị
                                                    đơn
                                                </th>

                                                <th className="px-2.5 py-2.5 text-center">
                                                    Đánh
                                                    giá
                                                </th>

                                                <th className="px-3.5 py-2.5 text-center">
                                                    Trạng
                                                    thái
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody className="divide-y divide-[#EDF2F5]">
                                            {visibleRows.map(
                                                (
                                                    employee
                                                ) => {
                                                    const status =
                                                        statusInfo[
                                                        getWorkStatus(
                                                            employee
                                                        )
                                                        ];

                                                    return (
                                                        <tr
                                                            key={
                                                                employee.employeeId
                                                            }
                                                            className="hover:bg-[#FAFCFD]"
                                                        >
                                                            <td className="px-3.5 py-2">
                                                                <div className="flex items-center gap-2">
                                                                    <EmployeeAvatar
                                                                        employee={
                                                                            employee
                                                                        }
                                                                        small
                                                                    />

                                                                    <div className="min-w-0">
                                                                        <p className="truncate text-[10.5px] font-bold text-[#2F416D]">
                                                                            {
                                                                                employee.displayName
                                                                            }
                                                                        </p>

                                                                        <p className="text-[8.5px] text-[#8196A0]">
                                                                            Mã
                                                                            NV:{" "}
                                                                            {
                                                                                employee.employeeId
                                                                            }
                                                                        </p>
                                                                    </div>
                                                                </div>
                                                            </td>

                                                            <td className="px-2.5 py-2 text-center text-[10.5px] text-[#587C8D]">
                                                                {
                                                                    employee.assignedBookings
                                                                }
                                                            </td>

                                                            <td className="px-2.5 py-2 text-center text-[10.5px] font-bold text-[#2F416D]">
                                                                {
                                                                    employee.completedBookings
                                                                }
                                                            </td>

                                                            <td className="px-2.5 py-2 text-right text-[10.5px] font-semibold text-[#2F416D]">
                                                                {money(
                                                                    employee.completedBookingValue
                                                                )}
                                                            </td>

                                                            <td className="px-2.5 py-2 text-center text-[10px] text-[#587C8D]">
                                                                <span className="inline-flex items-center gap-1">
                                                                    <Star
                                                                        size={
                                                                            12
                                                                        }
                                                                        className="fill-amber-400 text-amber-400"
                                                                    />

                                                                    {Number(
                                                                        employee.ratingCount ||
                                                                        0
                                                                    ) >
                                                                        0
                                                                        ? Number(
                                                                            employee.ratingAvg ||
                                                                            0
                                                                        ).toFixed(
                                                                            1
                                                                        )
                                                                        : "—"}
                                                                </span>
                                                            </td>

                                                            <td className="px-3.5 py-2 text-center">
                                                                <span
                                                                    className={`inline-block whitespace-nowrap rounded-md px-2 py-1 text-[9px] font-medium ${status.badge}`}
                                                                >
                                                                    {
                                                                        status.label
                                                                    }
                                                                </span>
                                                            </td>
                                                        </tr>
                                                    );
                                                }
                                            )}
                                        </tbody>
                                    </table>

                                    {visibleRows.length ===
                                        0 && (
                                            <p className="py-8 text-center text-[10px] text-[#8196A0]">
                                                Không
                                                tìm
                                                thấy
                                                nhân
                                                viên
                                                phù
                                                hợp.
                                            </p>
                                        )}
                                </div>
                            )}
                        </section>

                        {/* DATA NOTE */}
                        <p className="text-[9px] leading-relaxed text-[#8196A0]">
                            Lưu ý:
                            Đơn phân
                            công tính
                            theo thời
                            điểm giao
                            nhân viên,
                            đơn hoàn
                            thành tính
                            theo thời
                            điểm hoàn
                            tất dịch
                            vụ. Các
                            phân công
                            cũ thiếu
                            ngày phân
                            công có
                            thể không
                            xuất hiện
                            trong
                            thống kê
                            theo kỳ.
                            Giá trị
                            đơn không
                            phải doanh
                            thu thực
                            nhận. Đánh
                            giá nhân
                            viên là
                            dữ liệu
                            tích lũy;
                            trạng thái
                            nhân viên
                            là dữ liệu
                            hiện tại.
                        </p>
                    </>
                )}
        </div>
    );
}
