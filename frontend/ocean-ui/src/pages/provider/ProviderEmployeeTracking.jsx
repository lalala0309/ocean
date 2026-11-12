
import {
    Briefcase,
    Clock3,
    MapPinned,
    Navigation,
    RefreshCw,
    Search,
    Users,
    X,
} from "lucide-react";

import {
    useEffect,
    useMemo,
    useState,
} from "react";

import { API_BASE_URL } from "../../api/apiClient";

import {
    getProviderEmployeeLocations,
} from "../../api/ProviderEmployeeTrackingApi";

import {
    connectProviderEmployeeTrackingSocket,
    disconnectProviderEmployeeTrackingSocket,
} from "../../api/ProviderEmployeeTrackingSocket";

import ProviderEmployeeMap
    from "../../components/map/ProviderEmployeeMap";

// =====================================================
// CONSTANTS
// =====================================================

const FILTERS = [
    {
        key: "ALL",
        label: "Tất cả",
    },
    {
        key: "MOVING",
        label: "Đang di chuyển",
    },
    {
        key: "SERVING",
        label: "Đang phục vụ",
    },
    {
        key: "LAST",
        label: "Vị trí cuối",
    },
    {
        key: "NO_LOCATION",
        label: "Không GPS",
    },
];

const LIVE_THRESHOLD_MS = 30_000;

// =====================================================
// MAIN COMPONENT
// =====================================================

export default function ProviderEmployeeTracking() {
    const [employees, setEmployees] =
        useState([]);

    const [loading, setLoading] =
        useState(true);

    const [refreshing, setRefreshing] =
        useState(false);

    const [error, setError] =
        useState("");

    const [search, setSearch] =
        useState("");

    const [filter, setFilter] =
        useState("ALL");

    const [
        selectedUserId,
        setSelectedUserId,
    ] = useState(null);

    const providerId = useMemo(() => {
        const employee =
            employees.find(
                (item) =>
                    item.providerId !== undefined
                    && item.providerId !== null
            );

        return employee?.providerId ?? null;
    }, [employees]);

    // =================================================
    // LOAD EMPLOYEE LOCATIONS
    // =================================================

    const loadEmployees = async (
        showLoading = true
    ) => {
        try {
            if (showLoading) {
                setLoading(true);
            } else {
                setRefreshing(true);
            }

            setError("");

            const data =
                await getProviderEmployeeLocations();

            setEmployees(
                Array.isArray(data)
                    ? data
                    : []
            );

        } catch (err) {
            console.error(
                "LOAD EMPLOYEE LOCATIONS ERROR:",
                err
            );

            setError(
                err?.response?.data?.message
                || err?.response?.data
                || err?.message
                || "Không thể tải vị trí nhân viên"
            );

        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        loadEmployees();
    }, []);

    // =================================================
    // REALTIME TRACKING SOCKET
    // =================================================

    useEffect(() => {
        if (!providerId) {
            return;
        }

        const token =
            localStorage.getItem("token");

        if (!token) {
            return;
        }

        connectProviderEmployeeTrackingSocket({
            token,
            providerId,

            onConnected: () => {
                console.log(
                    "PROVIDER EMPLOYEE TRACKING CONNECTED:",
                    providerId
                );
            },

            onLocation: (data) => {
                console.log(
                    "PROVIDER NHẬN GPS REALTIME:",
                    data
                );

                const moverUserId =
                    Number(data?.moverUserId);

                if (
                    !Number.isFinite(
                        moverUserId
                    )
                ) {
                    console.warn(
                        "moverUserId không hợp lệ:",
                        data
                    );

                    return;
                }

                /*
                 * Booking kết thúc tracking:
                 * xóa vị trí khỏi nhân viên
                 * để marker biến mất ngay.
                 */

                if (data?.stopped === true) {
                    console.log(
                        "NHÂN VIÊN DỪNG TRACKING:",
                        moverUserId
                    );

                    setEmployees(
                        (previousEmployees) =>
                            previousEmployees.map(
                                (employee) => {
                                    if (
                                        Number(
                                            employee.userId
                                        )
                                        !== moverUserId
                                    ) {
                                        return employee;
                                    }

                                    return {
                                        ...employee,

                                        hasLocation:
                                            false,

                                        isLive:
                                            false,

                                        latitude:
                                            null,

                                        longitude:
                                            null,

                                        trackingStatus:
                                            data.trackingStatus
                                            ?? "COMPLETION_CONFIRMING",

                                        updatedAt:
                                            data.updatedAt
                                            ?? employee.updatedAt,
                                    };
                                }
                            )
                    );

                    return;
                }

                const latitude =
                    Number(data?.latitude);

                const longitude =
                    Number(data?.longitude);

                if (
                    !Number.isFinite(latitude)
                    || !Number.isFinite(longitude)
                ) {
                    console.warn(
                        "GPS realtime không hợp lệ:",
                        data
                    );

                    return;
                }

                setEmployees(
                    (previousEmployees) =>
                        previousEmployees.map(
                            (employee) => {
                                if (
                                    Number(
                                        employee.userId
                                    )
                                    !== moverUserId
                                ) {
                                    return employee;
                                }

                                return {
                                    ...employee,

                                    hasLocation:
                                        true,

                                    bookingId:
                                        data.bookingId
                                        ?? employee.bookingId,

                                    latitude,
                                    longitude,

                                    trackingStatus:
                                        data.trackingStatus
                                        ?? employee.trackingStatus,

                                    updatedAt:
                                        data.updatedAt
                                        ?? new Date()
                                            .toISOString(),

                                    isLive:
                                        true,
                                };
                            }
                        )
                );
            },

            onDisconnected: () => {
                console.log(
                    "PROVIDER EMPLOYEE TRACKING DISCONNECTED"
                );
            },

            onError: (socketError) => {
                console.error(
                    "PROVIDER EMPLOYEE TRACKING ERROR:",
                    socketError
                );
            },
        });

        return () => {
            disconnectProviderEmployeeTrackingSocket();
        };
    }, [providerId]);

    // =================================================
    // LIVE LOCATION TIMEOUT
    // =================================================

    useEffect(() => {
        const intervalId =
            window.setInterval(() => {
                const now =
                    Date.now();

                setEmployees(
                    (previousEmployees) =>
                        previousEmployees.map(
                            (employee) => {
                                if (
                                    !employee.hasLocation
                                    || !employee.updatedAt
                                ) {
                                    return employee;
                                }

                                const updatedTime =
                                    new Date(
                                        employee.updatedAt
                                    ).getTime();

                                if (
                                    !Number.isFinite(
                                        updatedTime
                                    )
                                ) {
                                    return employee;
                                }

                                const isLive =
                                    now - updatedTime
                                    <= LIVE_THRESHOLD_MS;

                                if (
                                    employee.isLive
                                    === isLive
                                ) {
                                    return employee;
                                }

                                return {
                                    ...employee,
                                    isLive,
                                };
                            }
                        )
                );
            }, 5000);

        return () => {
            window.clearInterval(
                intervalId
            );
        };
    }, []);

    // =================================================
    // FILTER COUNTS
    // =================================================

    const filterCounts = useMemo(() => {
        return {
            ALL:
                employees.length,

            MOVING:
                employees.filter(
                    isMovingEmployee
                ).length,

            SERVING:
                employees.filter(
                    (employee) =>
                        employee.trackingStatus
                        === "IN_PROGRESS"
                ).length,

            LAST:
                employees.filter(
                    (employee) =>
                        employee.hasLocation
                        && !employee.isLive
                ).length,

            NO_LOCATION:
                employees.filter(
                    (employee) =>
                        !employee.hasLocation
                ).length,
        };
    }, [employees]);

    // =================================================
    // FILTERED EMPLOYEES
    // =================================================

    const filteredEmployees =
        useMemo(() => {
            const keyword =
                search
                    .trim()
                    .toLowerCase();

            return employees.filter(
                (employee) => {
                    const matchesSearch =
                        !keyword
                        || String(
                            employee.displayName
                            || ""
                        )
                            .toLowerCase()
                            .includes(keyword);

                    if (!matchesSearch) {
                        return false;
                    }

                    switch (filter) {
                        case "MOVING":
                            return isMovingEmployee(
                                employee
                            );

                        case "SERVING":
                            return (
                                employee.trackingStatus
                                === "IN_PROGRESS"
                            );

                        case "LAST":
                            return (
                                employee.hasLocation
                                && !employee.isLive
                            );

                        case "NO_LOCATION":
                            return (
                                !employee.hasLocation
                            );

                        default:
                            return true;
                    }
                }
            );
        }, [
            employees,
            search,
            filter,
        ]);

    // =================================================
    // LOADING
    // =================================================

    if (loading) {
        return (
            <div className="flex min-h-[480px] items-center justify-center bg-[#F5EFEB]">
                <div className="text-center">
                    <div className="mx-auto h-8 w-8 animate-spin rounded-full border-[3px] border-[#587C8D] border-t-transparent" />

                    <p className="mt-3 text-[11px] font-medium text-[#587C8D]">
                        Đang tải vị trí nhân viên...
                    </p>
                </div>
            </div>
        );
    }

    // =================================================
    // RENDER
    // =================================================

    return (
        <div className="min-h-full bg-[#F5EFEB] px-4 pt-3 pb-5 xl:px-5">
            <div className="mx-auto max-w-[1440px] space-y-3.5">

                {/* HEADER */}

                <div className="flex flex-col gap-3 border-b border-[#CBD9E6] pb-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <MapPinned
                                size={17}
                                className="text-[#587C8D]"
                            />

                            <h1 className="text-[18px] font-bold leading-tight text-[#2F416D]">
                                Theo dõi nhân viên
                            </h1>
                        </div>

                        <p className="mt-1 text-[10px] leading-relaxed text-[#587C8D]">
                            Theo dõi vị trí và trạng thái thực hiện đơn của nhân viên.
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() =>
                            loadEmployees(false)
                        }
                        disabled={refreshing}
                        className="inline-flex h-8 items-center justify-center gap-1.5 self-start rounded-md border border-[#CBD9E6] bg-white px-3 text-[10px] font-semibold text-[#587C8D] shadow-sm transition-colors hover:bg-[#F3F7FA] disabled:cursor-not-allowed disabled:opacity-50 md:self-auto"
                    >
                        <RefreshCw
                            size={13}
                            className={
                                refreshing
                                    ? "animate-spin"
                                    : ""
                            }
                        />

                        Làm mới
                    </button>
                </div>

                {/* ERROR */}

                {error && (
                    <div className="rounded-md border border-[#F1D8DB] bg-[#FFF0F1] px-3 py-2.5 text-[10px] text-[#C65360]">
                        {String(error)}
                    </div>
                )}

                {/* FILTER AND SEARCH */}

                <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">

                    {/* FILTERS */}

                    <div className="flex flex-wrap items-center gap-1.5">
                        {FILTERS.map((item) => {
                            const active =
                                filter === item.key;

                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() =>
                                        setFilter(item.key)
                                    }
                                    className={`
                                        inline-flex h-8 items-center
                                        gap-1.5 rounded-md border
                                        px-3 text-[10px] font-semibold
                                        transition-colors
                                        ${
                                            active
                                                ? "border-[#2F416D] bg-[#2F416D] text-white"
                                                : "border-[#DDE5EC] bg-white text-[#587C8D] hover:bg-[#F8FAFC]"
                                        }
                                    `}
                                >
                                    {item.label}

                                    <span
                                        className={`
                                            rounded px-1.5 py-0.5
                                            text-[9px]
                                            ${
                                                active
                                                    ? "bg-white/15 text-white"
                                                    : "bg-[#EEF3F7] text-[#587C8D]"
                                            }
                                        `}
                                    >
                                        {filterCounts[item.key]}
                                    </span>
                                </button>
                            );
                        })}
                    </div>

                    {/* SEARCH */}

                    <div className="flex h-8 w-full items-center gap-2 rounded-md border border-[#DDE5EC] bg-white px-3 focus-within:border-[#587C8D] lg:w-[280px]">
                        <Search
                            size={14}
                            className="shrink-0 text-[#587C8D]"
                        />

                        <input
                            type="text"
                            value={search}
                            onChange={(event) =>
                                setSearch(event.target.value)
                            }
                            placeholder="Tìm tên nhân viên..."
                            className="h-full min-w-0 flex-1 bg-transparent text-[10px] text-[#2F416D] outline-none placeholder:text-[#9AAEB8]"
                        />

                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch("")}
                                className="text-[#8AA0AC] hover:text-[#2F416D]"
                                aria-label="Xóa tìm kiếm"
                            >
                                <X size={13} />
                            </button>
                        )}
                    </div>
                </div>

                {/* TRACKING WORKSPACE */}

                <div className="grid min-h-[560px] overflow-hidden rounded-lg border border-[#DDE5EC] bg-white shadow-sm xl:h-[calc(100vh-230px)] xl:grid-cols-[285px_minmax(0,1fr)]">

                    {/* EMPLOYEE LIST */}

                    <section className="flex min-h-0 flex-col border-b border-[#DDE5EC] xl:border-b-0 xl:border-r">

                        {/* LIST HEADER */}

                        <div className="flex h-[49px] shrink-0 items-center justify-between border-b border-[#DDE5EC] bg-[#F8FAFC] px-3.5">
                            <div>
                                <h2 className="text-[11px] font-semibold text-[#2F416D]">
                                    Danh sách nhân viên
                                </h2>

                                <p className="mt-0.5 text-[9px] text-[#8AA0AC]">
                                    Chọn nhân viên để xem vị trí
                                </p>
                            </div>

                            <span className="rounded-md border border-[#DDE5EC] bg-white px-2 py-1 text-[9px] font-semibold text-[#587C8D]">
                                {filteredEmployees.length}
                            </span>
                        </div>

                        {/* LIST CONTENT */}

                        <div className="min-h-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
                            {filteredEmployees.map(
                                (employee) => (
                                    <EmployeeRow
                                        key={employee.userId}
                                        employee={employee}
                                        selected={
                                            selectedUserId
                                            === employee.userId
                                        }
                                        onClick={() =>
                                            setSelectedUserId(
                                                employee.userId
                                            )
                                        }
                                    />
                                )
                            )}

                            {filteredEmployees.length === 0 && (
                                <div className="flex min-h-[200px] flex-col items-center justify-center px-4 text-center">
                                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF5FB] text-[#587C8D]">
                                        <Users size={20} />
                                    </div>

                                    <p className="mt-3 text-[11px] font-semibold text-[#2F416D]">
                                        Không tìm thấy nhân viên
                                    </p>

                                    <p className="mt-1 text-[10px] leading-relaxed text-[#8AA0AC]">
                                        Thử thay đổi từ khóa hoặc bộ lọc.
                                    </p>
                                </div>
                            )}
                        </div>
                    </section>

                    {/* MAP AREA */}

                    <section className="flex min-h-[420px] min-w-0 flex-col xl:min-h-0">

                        {/* MAP HEADER */}

                        <div className="flex h-[49px] shrink-0 items-center justify-between gap-3 border-b border-[#DDE5EC] bg-[#F8FAFC] px-3.5">
                            <div className="flex items-center gap-2">
                                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[#E8F0F6] text-[#587C8D]">
                                    <MapPinned size={14} />
                                </div>

                                <div>
                                    <h2 className="text-[11px] font-semibold text-[#2F416D]">
                                        Bản đồ vị trí
                                    </h2>

                                    <p className="mt-0.5 text-[9px] text-[#8AA0AC]">
                                        Vị trí mới nhất của nhân viên
                                    </p>
                                </div>
                            </div>

                            {/* LEGEND */}

                            <div className="hidden items-center gap-3 md:flex">
                                <Legend
                                    color="bg-emerald-500"
                                    label="Realtime"
                                />

                                <Legend
                                    color="bg-amber-400"
                                    label="Vị trí cuối"
                                />

                                <Legend
                                    color="bg-violet-500"
                                    label="Đang phục vụ"
                                />
                            </div>
                        </div>

                        {/* MAP */}

                        <div className="min-h-0 flex-1 bg-[#F8FAFC] p-2">
                            <ProviderEmployeeMap
                                employees={filteredEmployees}
                                selectedUserId={selectedUserId}
                            />
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}

// =====================================================
// EMPLOYEE ROW
// =====================================================

function EmployeeRow({
    employee,
    selected,
    onClick,
}) {
    const avatar =
        getAvatarUrl(
            employee.avatarUrl
        );

    const status =
        getEmployeeStatus(
            employee
        );

    return (
        <button
            type="button"
            onClick={onClick}
            className={`
                group relative flex w-full
                items-center gap-2.5
                border-b border-[#EDF2F6]
                px-3.5 py-3 text-left
                transition-colors
                ${
                    selected
                        ? "bg-[#EDF3F8]"
                        : "bg-white hover:bg-[#F8FAFC]"
                }
            `}
        >
            {/* SELECTED INDICATOR */}

            {selected && (
                <span className="absolute inset-y-0 left-0 w-[3px] bg-[#2F416D]" />
            )}

            {/* AVATAR */}

            <div className="relative shrink-0">
                {avatar ? (
                    <img
                        src={avatar}
                        alt={employee.displayName}
                        className="h-10 w-10 rounded-full border border-[#DDE5EC] object-cover"
                    />
                ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#2F416D] text-[10px] font-semibold text-white">
                        {getInitials(
                            employee.displayName
                        )}
                    </div>
                )}

                <span
                    className={`
                        absolute bottom-0 right-0
                        h-2.5 w-2.5 rounded-full
                        border-2 border-white
                        ${status.dotClass}
                    `}
                />
            </div>

            {/* EMPLOYEE INFO */}

            <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-semibold text-[#2F416D]">
                    {employee.displayName}
                </p>

                <p
                    className={`
                        mt-1 truncate
                        text-[10px] font-medium
                        ${status.textClass}
                    `}
                >
                    {status.label}
                </p>

                {(employee.bookingId || employee.updatedAt) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[9px] text-[#8AA0AC]">
                        {employee.bookingId && (
                            <span className="flex items-center gap-1">
                                <Briefcase size={10} />

                                Đơn #{employee.bookingId}
                            </span>
                        )}

                        {employee.updatedAt && (
                            <span className="flex items-center gap-1">
                                <Clock3 size={10} />

                                {formatTime(
                                    employee.updatedAt
                                )}
                            </span>
                        )}
                    </div>
                )}
            </div>

            {/* LOCATION ICON */}

            {employee.hasLocation && (
                <div
                    className={`
                        flex h-7 w-7 shrink-0
                        items-center justify-center
                        rounded-md transition-colors
                        ${
                            selected
                                ? "bg-[#2F416D] text-white"
                                : "bg-[#F0F5F9] text-[#587C8D] group-hover:bg-[#E3EDF5]"
                        }
                    `}
                >
                    <Navigation size={13} />
                </div>
            )}
        </button>
    );
}

// =====================================================
// LEGEND
// =====================================================

function Legend({
    color,
    label,
}) {
    return (
        <div className="flex items-center gap-1.5">
            <span
                className={`h-2 w-2 rounded-full ${color}`}
            />

            <span className="text-[9px] font-medium text-[#587C8D]">
                {label}
            </span>
        </div>
    );
}

// =====================================================
// EXISTING BUSINESS HELPERS - UNCHANGED
// =====================================================

function isMovingEmployee(employee) {
    return [
        "ON_THE_WAY",
        "ARRIVAL_CONFIRMING",
        "ARRIVED",
    ].includes(
        employee.trackingStatus
    );
}

function getEmployeeStatus(employee) {
    if (
        employee.trackingStatus
        === "IN_PROGRESS"
    ) {
        return {
            label:
                "Đang phục vụ khách",

            dotClass:
                "bg-violet-500",

            textClass:
                "text-violet-600",
        };
    }

    if (
        employee.hasLocation
        && employee.isLive
    ) {
        return {
            label:
                employee.trackingStatus
                    === "ON_THE_WAY"
                    ? "Đang di chuyển"
                    : "GPS realtime",

            dotClass:
                "bg-emerald-500",

            textClass:
                "text-emerald-600",
        };
    }

    if (employee.hasLocation) {
        return {
            label:
                "Vị trí gần nhất",

            dotClass:
                "bg-amber-400",

            textClass:
                "text-amber-600",
        };
    }

    return {
        label:
            employee.workStatus
            === "BUSY"
                ? "Đang bận"
                : "Chưa có vị trí",

        dotClass:
            "bg-slate-300",

        textClass:
            employee.workStatus
            === "BUSY"
                ? "text-slate-500"
                : "text-slate-400",
    };
}

function getAvatarUrl(avatarUrl) {
    if (!avatarUrl) {
        return null;
    }

    if (
        avatarUrl.startsWith("http://")
        || avatarUrl.startsWith("https://")
    ) {
        return avatarUrl;
    }

    const baseUrl =
        API_BASE_URL.replace(/\/$/, "");

    return `${baseUrl}${
        avatarUrl.startsWith("/")
            ? ""
            : "/"
    }${avatarUrl}`;
}

function getInitials(name) {
    if (!name) {
        return "NV";
    }

    const parts =
        name
            .trim()
            .split(/\s+/);

    if (parts.length === 1) {
        return parts[0]
            .slice(0, 2)
            .toUpperCase();
    }

    return (
        parts[
            parts.length - 2
        ][0]
        + parts[
            parts.length - 1
        ][0]
    ).toUpperCase();
}

function formatTime(value) {
    const date =
        new Date(value);

    if (
        Number.isNaN(
            date.getTime()
        )
    ) {
        return "";
    }

    return date.toLocaleTimeString(
        "vi-VN",
        {
            hour: "2-digit",
            minute: "2-digit",
        }
    );
}
