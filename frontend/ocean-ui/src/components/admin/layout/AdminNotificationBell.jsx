import {
    Bell,
    Clock,
    Store,
} from "lucide-react";

import {
    useEffect,
    useRef,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import {
    getPendingProviderRequests,
} from "../../../api/ProviderApi";

const READ_KEY =
    "readProviderNotifications";

export default function AdminNotificationBell() {
    const navigate =
        useNavigate();

    const [
        open,
        setOpen,
    ] = useState(false);

    const [
        notifications,
        setNotifications,
    ] = useState([]);

    const dropdownRef =
        useRef(null);

    const getReadIds = () => {
        try {
            return JSON.parse(
                localStorage.getItem(
                    READ_KEY,
                ) || "[]",
            );
        } catch {
            return [];
        }
    };

    const saveReadId = (
        id,
    ) => {
        const readIds =
            getReadIds();

        if (
            !readIds.includes(id)
        ) {
            localStorage.setItem(
                READ_KEY,
                JSON.stringify([
                    ...readIds,
                    id,
                ]),
            );
        }
    };

    const loadNotifications =
        async () => {
            try {
                const data =
                    await getPendingProviderRequests();

                const readIds =
                    getReadIds();

                const mapped =
                    data.map(
                        (item) => ({
                            id:
                                item.requestId,

                            title:
                                "Hồ sơ nhà cung cấp mới",

                            message: `${item.shopName} đang chờ xét duyệt`,

                            time:
                                item.createdAt,

                            isRead:
                                readIds.includes(
                                    item.requestId,
                                ),
                        }),
                    );

                setNotifications(
                    mapped,
                );
            } catch (error) {
                console.error(
                    "Load admin notifications error:",
                    error,
                );
            }
        };

    useEffect(() => {
        void loadNotifications();

        const interval =
            setInterval(() => {
                void loadNotifications();
            }, 30000);

        return () => {
            clearInterval(
                interval,
            );
        };
    }, []);

    useEffect(() => {
        const handleOutside = (
            event,
        ) => {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(
                    event.target,
                )
            ) {
                setOpen(false);
            }
        };

        document.addEventListener(
            "mousedown",
            handleOutside,
        );

        return () => {
            document.removeEventListener(
                "mousedown",
                handleOutside,
            );
        };
    }, []);

    const formatTime = (
        value,
    ) => {
        if (!value) {
            return "Không rõ thời gian";
        }

        const date =
            new Date(value);

        return date.toLocaleString(
            "vi-VN",
            {
                hour: "2-digit",
                minute: "2-digit",
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
            },
        );
    };

    const unreadCount =
        notifications.filter(
            (item) =>
                !item.isRead,
        ).length;

    const hasUnread =
        unreadCount > 0;

    /*
     * Vàng khi:
     * - đang mở dropdown
     * HOẶC
     * - có thông báo chưa đọc
     */
    const isBellHighlighted =
        open ||
        hasUnread;

    const handleClickNotification =
        (id) => {
            saveReadId(id);

            setNotifications(
                (prev) =>
                    prev.map(
                        (item) =>
                            item.id === id
                                ? {
                                    ...item,
                                    isRead:
                                        true,
                                }
                                : item,
                    ),
            );

            setOpen(false);

            navigate(
                `/admin/approvals?requestId=${id}`,
            );
        };

    const goToApprovalPage =
        () => {
            setOpen(false);

            navigate(
                "/admin/approvals",
            );
        };

    return (
        <div
            ref={dropdownRef}
            className="relative"
        >
            {/* =====================
                BELL TRIGGER
            ====================== */}

            <button
                type="button"
                onClick={() => {
                    setOpen(
                        (prev) =>
                            !prev,
                    );
                }}
                className={`
                    relative

                    flex h-9 w-9
                    items-center
                    justify-center

                    rounded-lg

                    transition-all
                    duration-150

                    ${isBellHighlighted
                        ? "bg-amber-400/10 text-amber-300"
                        : "text-sky/80 hover:bg-white/10 hover:text-white"
                    }
                `}
            >
                <Bell
                    size={20}
                    strokeWidth={
                        isBellHighlighted
                            ? 2.15
                            : 1.8
                    }
                    fill={
                        isBellHighlighted
                            ? "rgba(252, 211, 77, 0.16)"
                            : "none"
                    }
                />

                {hasUnread ? (
                    <span
                        className="
                            absolute
                            right-0
                            top-0

                            flex
                            min-h-[16px]
                            min-w-[16px]

                            items-center
                            justify-center

                            rounded-full

                            bg-amber-400

                            px-1

                            text-[9px]
                            font-semibold
                            text-navy

                            ring-2
                            ring-navy
                        "
                    >
                        {unreadCount >
                            99
                            ? "99+"
                            : unreadCount}
                    </span>
                ) : null}
            </button>

            {/* =====================
                DROPDOWN
            ====================== */}

            {open ? (
                <div
                    className="
                        absolute
                        right-0
                        mt-2

                        w-[370px]

                        overflow-hidden

                        rounded-xl

                        border
                        border-slate-200

                        bg-white

                        shadow-xl
                    "
                >
                    <div
                        className="
                            border-b
                            border-slate-100

                            px-4
                            py-3
                        "
                    >
                        <div className="text-sm font-semibold text-slate-800">
                            Thông báo
                        </div>

                        <div className="mt-0.5 text-xs text-slate-400">
                            {unreadCount >
                                0
                                ? `${unreadCount} hồ sơ mới chưa xem`
                                : "Không có thông báo mới"}
                        </div>
                    </div>

                    <div className="max-h-[340px] overflow-y-auto">
                        {notifications.length ===
                            0 ? (
                            <div className="px-4 py-10 text-center">
                                <Bell
                                    size={25}
                                    strokeWidth={1.6}
                                    className="mx-auto text-slate-300"
                                />

                                <div className="mt-2 text-sm text-slate-500">
                                    Chưa có hồ sơ chờ xét duyệt
                                </div>
                            </div>
                        ) : (
                            notifications.map(
                                (item) => (
                                    <button
                                        type="button"
                                        key={
                                            item.id
                                        }
                                        onClick={() => {
                                            handleClickNotification(
                                                item.id,
                                            );
                                        }}
                                        className={`w-full border-b border-slate-100 px-4 py-3 text-left transition-colors ${item.isRead
                                            ? "bg-white hover:bg-slate-50"
                                            : "bg-amber-50/50 hover:bg-amber-50"
                                            }`}
                                    >
                                        <div className="flex gap-3">
                                            <div
                                                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.isRead
                                                    ? "bg-slate-100 text-slate-400"
                                                    : "bg-amber-100 text-amber-600"
                                                    }`}
                                            >
                                                <Store
                                                    size={16}
                                                    strokeWidth={1.8}
                                                />
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="truncate text-[13px] font-medium text-slate-700">
                                                        {
                                                            item.title
                                                        }
                                                    </div>

                                                    {!item.isRead ? (
                                                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                                                    ) : null}
                                                </div>

                                                <div className="mt-0.5 text-xs text-slate-500">
                                                    {
                                                        item.message
                                                    }
                                                </div>

                                                <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-400">
                                                    <Clock
                                                        size={11}
                                                    />

                                                    <span>
                                                        {formatTime(
                                                            item.time,
                                                        )}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </button>
                                ),
                            )
                        )}
                    </div>

                    {notifications.length >
                        0 ? (
                        <button
                            type="button"
                            onClick={
                                goToApprovalPage
                            }
                            className="
                                w-full

                                border-t
                                border-slate-100

                                px-4
                                py-3

                                text-center
                                text-xs
                                font-medium
                                text-navy

                                transition-colors

                                hover:bg-slate-50
                            "
                        >
                            Xem tất cả hồ sơ chờ duyệt
                        </button>
                    ) : null}
                </div>
            ) : null}
        </div>
    );
}
