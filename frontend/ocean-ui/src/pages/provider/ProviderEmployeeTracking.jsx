import {
    Briefcase,
    Clock3,
    MapPinned,
    Navigation,
    RefreshCw,
    Search,
    Users,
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


    if (loading) {
        return (
            <div className="flex min-h-[480px] items-center justify-center bg-[#F5EFEB]">
                <div className="text-center">

                    <div className="mx-auto h-8 w-8 animate-spin rounded-full border-[3px] border-[#44598A] border-t-transparent" />

                    <p className="mt-2 text-[11px] font-semibold text-slate-500">
                        Đang tải vị trí nhân viên...
                    </p>

                </div>
            </div>
        );
    }


    return (
        <div className="min-h-full bg-[#F5EFEB] px-5 py-4">

            {/* HEADER */}
            <div className="mb-3 flex items-end justify-between gap-4 border-b border-[#C8D9E6] pb-3">

                <div>
                    <h1 className="text-[15px] font-extrabold uppercase tracking-[0.02em] text-[#2F416D]">
                        Theo dõi nhân viên
                    </h1>

                    <p className="mt-1 text-[11px] text-[#587C8D]">
                        Theo dõi vị trí và trạng thái thực hiện đơn của nhân viên
                    </p>
                </div>


                <button
                    type="button"
                    onClick={() =>
                        loadEmployees(false)
                    }
                    disabled={refreshing}
                    className="
                        flex
                        h-8
                        items-center
                        gap-1.5
                        rounded-lg
                        border
                        border-[#9DB4C7]
                        bg-white
                        px-3
                        text-[11px]
                        font-bold
                        text-[#2F416D]
                        transition
                        hover:bg-[#F8FAFC]
                        disabled:opacity-60
                    "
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
                <div className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
                    {String(error)}
                </div>
            )}


            {/* CONTROL BAR */}
            <div
                className="
                    mb-3
                    flex
                    flex-col
                    gap-2
                    rounded-lg
                    border
                    border-[#C8D9E6]
                    bg-white
                    px-3
                    py-2.5
                    xl:flex-row
                    xl:items-center
                    xl:justify-between
                "
            >

                {/* SEARCH */}
                <div className="relative w-full xl:w-[260px]">

                    <Search
                        size={13}
                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7895A5]"
                    />

                    <input
                        value={search}
                        onChange={(event) =>
                            setSearch(
                                event.target.value
                            )
                        }
                        placeholder="Tìm tên nhân viên..."
                        className="
                            h-8
                            w-full
                            rounded-md
                            border
                            border-[#D4DEE6]
                            bg-white
                            pl-8
                            pr-3
                            text-[11px]
                            font-medium
                            text-[#2F416D]
                            outline-none
                            transition
                            placeholder:font-normal
                            placeholder:text-slate-400
                            focus:border-[#7895A5]
                        "
                    />

                </div>


                {/* FILTER */}
                <div
                    className="
                        flex
                        flex-wrap
                        items-center
                        gap-1
                    "
                >

                    {FILTERS.map(
                        (item) => {
                            const active =
                                filter
                                === item.key;

                            return (
                                <button
                                    key={
                                        item.key
                                    }
                                    type="button"
                                    onClick={() =>
                                        setFilter(
                                            item.key
                                        )
                                    }
                                    className={`
                                        flex
                                        h-7
                                        items-center
                                        gap-1.5
                                        rounded-md
                                        border
                                        px-2.5
                                        text-[10px]
                                        font-bold
                                        transition
                                        ${
                                            active
                                                ? "border-[#44598A] bg-[#44598A] text-white"
                                                : "border-transparent bg-transparent text-[#587C8D] hover:border-[#C8D9E6] hover:bg-[#F7F9FB]"
                                        }
                                    `}
                                >

                                    {item.label}

                                    <span
                                        className={`
                                            flex
                                            min-w-[17px]
                                            items-center
                                            justify-center
                                            rounded-full
                                            px-1
                                            py-[1px]
                                            text-[8px]
                                            ${
                                                active
                                                    ? "bg-white text-[#44598A]"
                                                    : "bg-[#EEF2F5] text-[#7895A5]"
                                            }
                                        `}
                                    >
                                        {
                                            filterCounts[
                                                item.key
                                            ]
                                        }
                                    </span>

                                </button>
                            );
                        }
                    )}

                </div>

            </div>


            {/* MAIN WORKSPACE */}
            <div
                className="
                    grid
                    min-h-[560px]
                    overflow-hidden
                    rounded-lg
                    border
                    border-[#9DB4C7]
                    bg-white
                    shadow-sm
                    xl:h-[calc(100vh-245px)]
                    xl:grid-cols-[285px_minmax(0,1fr)]
                "
            >

                {/* EMPLOYEE LIST */}
                <section
                    className="
                        flex
                        min-h-0
                        flex-col
                        border-b
                        border-[#C8D9E6]
                        xl:border-b-0
                        xl:border-r
                    "
                >

                    {/* LIST HEADER */}
                    <div
                        className="
                            flex
                            h-[46px]
                            shrink-0
                            items-center
                            justify-between
                            border-b
                            border-[#D7E0E7]
                            bg-[#F8FAFB]
                            px-3
                        "
                    >
                        <div>
                            <p className="text-[10px] font-extrabold uppercase tracking-[0.04em] text-[#587C8D]">
                                Danh sách nhân viên
                            </p>

                            <p className="mt-[1px] text-[9px] text-slate-400">
                                Chọn để xem vị trí
                            </p>
                        </div>


                        <span className="rounded-full border border-[#C8D9E6] bg-white px-2 py-[2px] text-[9px] font-bold text-[#44598A]">
                            {filteredEmployees.length}
                        </span>

                    </div>


                    {/* LIST */}
                    <div
                        className="
                            min-h-0
                            flex-1
                            overflow-y-auto
                            [scrollbar-width:thin]
                        "
                    >

                        {filteredEmployees.map(
                            (employee) => (
                                <EmployeeRow
                                    key={
                                        employee.userId
                                    }
                                    employee={
                                        employee
                                    }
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


                        {filteredEmployees.length
                            === 0 && (
                            <div className="flex h-40 flex-col items-center justify-center px-4 text-center">

                                <Users
                                    size={22}
                                    className="mb-2 text-slate-300"
                                />

                                <p className="text-[10px] font-semibold text-slate-400">
                                    Không tìm thấy nhân viên phù hợp
                                </p>

                            </div>
                        )}

                    </div>

                </section>


                {/* MAP AREA */}
                <section className="flex min-h-0 flex-col">

                    {/* MAP HEADER */}
                    <div
                        className="
                            flex
                            h-[46px]
                            shrink-0
                            items-center
                            justify-between
                            border-b
                            border-[#D7E0E7]
                            bg-[#F8FAFB]
                            px-3
                        "
                    >

                        <div className="flex items-center gap-2">

                            <MapPinned
                                size={14}
                                className="text-[#44598A]"
                            />

                            <div>
                                <p className="text-[10px] font-extrabold uppercase tracking-[0.04em] text-[#587C8D]">
                                    Bản đồ vị trí
                                </p>

                                <p className="mt-[1px] text-[9px] text-slate-400">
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
                    <div className="min-h-0 flex-1 p-2">

                        <ProviderEmployeeMap
                            employees={
                                filteredEmployees
                            }
                            selectedUserId={
                                selectedUserId
                            }
                        />

                    </div>

                </section>

            </div>

        </div>
    );
}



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
                group
                relative
                flex
                w-full
                items-center
                gap-2.5
                border-b
                border-slate-100
                px-3
                py-2.5
                text-left
                transition
                ${
                    selected
                        ? "bg-[#EDF2F7]"
                        : "bg-white hover:bg-[#F8FAFB]"
                }
            `}
        >

            {/* SELECTED LINE */}
            {selected && (
                <span className="absolute inset-y-0 left-0 w-[3px] bg-[#44598A]" />
            )}


            {/* AVATAR */}
            <div className="relative shrink-0">

                {avatar ? (
                    <img
                        src={avatar}
                        alt={
                            employee.displayName
                        }
                        className="h-9 w-9 rounded-full border border-[#D7E0E7] object-cover"
                    />
                ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#44598A] text-[9px] font-extrabold text-white">
                        {getInitials(
                            employee.displayName
                        )}
                    </div>
                )}


                <span
                    className={`
                        absolute
                        bottom-0
                        right-0
                        h-2.5
                        w-2.5
                        rounded-full
                        border-2
                        border-white
                        ${status.dotClass}
                    `}
                />

            </div>


            {/* INFO */}
            <div className="min-w-0 flex-1">

                <p className="truncate text-[11px] font-extrabold text-[#2F416D]">
                    {employee.displayName}
                </p>


                <p
                    className={`
                        mt-[1px]
                        truncate
                        text-[9px]
                        font-bold
                        ${status.textClass}
                    `}
                >
                    {status.label}
                </p>


                {(employee.bookingId
                    || employee.updatedAt) && (

                    <div
                        className="
                            mt-1
                            flex
                            items-center
                            gap-2.5
                            text-[8px]
                            text-[#7895A5]
                        "
                    >

                        {employee.bookingId && (
                            <span className="flex items-center gap-1">

                                <Briefcase
                                    size={8}
                                />

                                Đơn #
                                {
                                    employee.bookingId
                                }

                            </span>
                        )}


                        {employee.updatedAt && (
                            <span className="flex items-center gap-1">

                                <Clock3
                                    size={8}
                                />

                                {formatTime(
                                    employee.updatedAt
                                )}

                            </span>
                        )}

                    </div>
                )}

            </div>


            {/* LOCATION */}
            {employee.hasLocation && (
                <div
                    className={`
                        flex
                        h-6
                        w-6
                        shrink-0
                        items-center
                        justify-center
                        rounded-md
                        ${
                            selected
                                ? "bg-[#44598A] text-white"
                                : "text-[#7895A5] group-hover:text-[#44598A]"
                        }
                    `}
                >
                    <Navigation
                        size={11}
                    />
                </div>
            )}

        </button>
    );
}



function Legend({
    color,
    label,
}) {
    return (
        <div className="flex items-center gap-1.5">

            <span
                className={`
                    h-2
                    w-2
                    rounded-full
                    ${color}
                `}
            />

            <span className="text-[9px] font-semibold text-[#7895A5]">
                {label}
            </span>

        </div>
    );
}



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

    const baseUrl = API_BASE_URL.replace(/\/$/, "");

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