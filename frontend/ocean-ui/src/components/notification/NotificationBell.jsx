import {
    formatApiDate,
    formatApiDateTime,
    parseApiTimestamp,
} from "../../utils/dateTime";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";

import {
    AlertCircle,
    Bell,
    CalendarClock,
    CheckCheck,
    CheckCircle2,
    ChevronRight,
    Clock3,
    LoaderCircle,
    Package,
    Star,
    Wallet,
    X,
} from "lucide-react";

import { API_BASE_URL } from "../../api/apiClient";
import useCustomerNotifications from "../../hooks/useCustomerNotifications";

// =========================================================
// HELPERS
// =========================================================

// Hiển thị thời điểm thông báo theo giờ Việt Nam.
function formatTime(value) {
    const formatted = formatApiDateTime(value);
    return formatted === "—" ? "" : formatted;
}

// Phân nhóm thông báo theo ngày nghiệp vụ Việt Nam.
function formatDate(value) {
    const formatted = formatApiDate(value);
    return formatted === "—" ? "Thông báo khác" : formatted;
}

function groupByDate(notifications) {
    const groups = new Map();

    const sorted = [...notifications].sort((a, b) => {
        const aTime = parseApiTimestamp(a?.eventOccurredAt || a?.createdAt);
        const bTime = parseApiTimestamp(b?.eventOccurredAt || b?.createdAt);

        return (Number.isFinite(bTime) ? bTime : 0) -
            (Number.isFinite(aTime) ? aTime : 0);
    });

    sorted.forEach((notification) => {
        const date = formatDate(
            notification?.eventOccurredAt || notification?.createdAt
        );

        if (!groups.has(date)) {
            groups.set(date, []);
        }

        groups.get(date).push(notification);
    });

    return [...groups.entries()].map(([title, items]) => ({
        title,
        notifications: items,
    }));
}

function getTypeIcon(type) {
    const value = String(type || "");

    if (
        value.includes("CANCELLED") ||
        value.includes("BOOM") ||
        value.includes("REJECTED") ||
        value.includes("COMPLAINT")
    ) {
        return { Icon: AlertCircle, color: "text-red-500", bg: "bg-red-50" };
    }

    if (value.includes("COMPLETED") || value.includes("APPROVED")) {
        return {
            Icon: CheckCircle2,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
        };
    }

    if (value.includes("REMINDER") || value.includes("LEAVE_REQUEST")) {
        return {
            Icon: CalendarClock,
            color: "text-amber-600",
            bg: "bg-amber-50",
        };
    }

    if (value.includes("REVIEW")) {
        return { Icon: Star, color: "text-amber-500", bg: "bg-amber-50" };
    }

    if (value.includes("PAYROLL") || value.includes("WALLET")) {
        return { Icon: Wallet, color: "text-emerald-600", bg: "bg-emerald-50" };
    }

    return { Icon: Package, color: "text-[#4F7A8C]", bg: "bg-[#E6F0F4]" };
}

// Phân loại thông báo để lọc theo thẻ trên chuông
function getCategory(notification) {
    const type = String(notification?.type || "");

    if (type.includes("LEAVE")) return "LEAVE";
    if (type.includes("COMPLAINT")) return "COMPLAINT";
    if (type.includes("REVIEW")) return "REVIEW";
    if (type.includes("PAYROLL")) return "PAYROLL";
    if (type.includes("WALLET")) return "WALLET";

    return "ORDER";
}

// =========================================================
// IMAGE
// =========================================================

function getImageUrl(notification) {
    const path =
        notification?.serviceImageUrl ||
        notification?.serviceImage ||
        notification?.metadata?.serviceImageUrl ||
        notification?.metadata?.serviceImage;

    if (typeof path !== "string" || !path.trim()) {
        return null;
    }

    const value = path.trim();

    if (/^(https?:|blob:|data:)/i.test(value)) {
        return value;
    }

    return (
        `${API_BASE_URL.replace(/\/+$/, "")}/` +
        value.replace(/^\/+/, "")
    );
}

function NotificationImage({ notification }) {
    const src = getImageUrl(notification);

    const [failedSrc, setFailedSrc] = useState(null);

    if (!src || failedSrc === src) {
        const { Icon, color, bg } = getTypeIcon(notification?.type);

        return (
            <div
                className={`flex h-[86px] w-[86px] shrink-0 items-center justify-center rounded-lg border border-[#E5EAF0] ${bg}`}
            >
                <Icon size={28} strokeWidth={1.6} className={color} />
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={notification?.serviceName || "Hình ảnh dịch vụ"}
            loading="lazy"
            onError={() => setFailedSrc(src)}
            className="h-[86px] w-[86px] shrink-0 rounded-lg border border-[#E5EAF0] object-cover"
        />
    );
}

// =========================================================
// ITEM
// =========================================================

function NotificationItem({ notification, onClick }) {
    const isUnread = notification?.isRead === false;

    const serviceName = notification?.serviceName;
    const packageName = notification?.packageName;

    const referenceLabel = notification?.bookingCode
        ? `Đơn #${String(notification.bookingCode).replace(/^#?(?:SO)?/i, "")}`
        : "Thông báo";

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={() => onClick?.(notification)}
            onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onClick?.(notification);
                }
            }}
            className={`
                group relative w-full cursor-pointer
                border-b-[1.5px] border-[#A8B8C9]
                px-4 py-3 text-left
                transition-colors last:border-b-0
                ${isUnread
                    ? "bg-[#E5F0FF] hover:bg-[#D9E9FF]"
                    : "bg-white hover:bg-[#F9FAFC]"
                }
            `}
        >
            <div className="flex items-start gap-3">
                <NotificationImage notification={notification} />

                <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="truncate text-[10px] font-bold text-[#587C8D]">
                            {referenceLabel}
                        </span>

                        {isUnread && (
                            <span
                                className="h-2 w-2 shrink-0 rounded-full bg-red-500"
                                title="Chưa đọc"
                            />
                        )}
                    </div>

                    <div className="flex items-start gap-1">
                        <h4
                            className={`min-w-0 flex-1 text-[13px] leading-[19px] text-[#2F416D] ${isUnread ? "font-medium" : "font-normal"
                                }`}
                        >
                            {notification?.title}
                        </h4>

                        <ChevronRight
                            size={15}
                            className="mt-0.5 shrink-0 text-[#B1BEC9] group-hover:text-[#587C8D]"
                        />
                    </div>

                    {(serviceName || packageName) && (
                        <p
                            className="mt-0.5 truncate text-[11px] font-normal text-[#0D9488]"
                            title={[serviceName, packageName]
                                .filter(Boolean)
                                .join(" · ")}
                        >
                            {serviceName}
                            {serviceName && packageName ? " · " : ""}
                            {packageName}
                        </p>
                    )}

                    {notification?.content && (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-[17px] text-[#7890A3]">
                            {String(notification.content).replace(/#SO(?=\d)/gi, "#")}
                        </p>
                    )}

                    <div className="mt-1.5 flex items-center gap-1 text-[10px] text-[#9AAABA]">
                        <Clock3 size={11} className="shrink-0" />

                        <span className="truncate">
                            {formatTime(
                                notification?.eventOccurredAt ||
                                notification?.createdAt
                            )}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

// =========================================================
// MAIN
// =========================================================

/**
 * Chuông thông báo dùng chung cho Provider và Staff.
 * Giao diện theo đúng bảng thông báo bên khách.
 *
 * ordersPath: trang đơn hàng sẽ mở khi bấm vào một thông báo.
 */
export default function NotificationBell({ ordersPath, leavePath, complaintPath, reviewPath, payrollPath, walletPath }) {
    const navigate = useNavigate();

    const {
        notifications,
        unreadCount,
        loading,
        loadingMore,
        updating,
        hasMore,
        error,
        refresh,
        loadMore,
        markAsRead,
        markAllAsRead,
    } = useCustomerNotifications();

    const [open, setOpen] = useState(false);

    const buttonRef = useRef(null);
    const panelRef = useRef(null);

    const [filter, setFilter] = useState("ALL");

    // Thẻ nào hiện tùy theo trang mà vai trò đó có (provider không có Đánh giá/Lương)
    const tabs = useMemo(() => {
        const list = [
            { key: "ALL", label: "Tất cả" },
            { key: "ORDER", label: "Đơn hàng" },
        ];

        if (leavePath) list.push({ key: "LEAVE", label: "Nghỉ phép" });
        if (complaintPath) list.push({ key: "COMPLAINT", label: "Khiếu nại" });
        if (reviewPath) list.push({ key: "REVIEW", label: "Đánh giá" });
        if (payrollPath) list.push({ key: "PAYROLL", label: "Lương" });
        if (walletPath) list.push({ key: "WALLET", label: "Ví" });

        return list;
    }, [leavePath, complaintPath, reviewPath, payrollPath, walletPath]);

    // Số chưa đọc của từng loại
    const unreadByCategory = useMemo(() => {
        const result = {};

        (notifications || []).forEach((item) => {
            if (item?.isRead === false) {
                const key = getCategory(item);
                result[key] = (result[key] || 0) + 1;
            }
        });

        return result;
    }, [notifications]);

    const filtered = useMemo(
        () =>
            filter === "ALL"
                ? notifications
                : notifications.filter((item) => getCategory(item) === filter),
        [notifications, filter]
    );

    const sections = useMemo(
        () => groupByDate(filtered),
        [filtered]
    );

    // Báo cho trang nghỉ phép tải lại khi có thông báo nghỉ phép MỚI
    const lastNotificationIdRef = useRef(null);

    useEffect(() => {
        if (loading) return;

        const list = Array.isArray(notifications) ? notifications : [];

        const newest = list.reduce(
            (max, item) =>
                Number(item?.notificationId) > Number(max?.notificationId)
                    ? item
                    : max,
            list[0]
        );

        const newestId = Number(newest?.notificationId);
        const safeNewestId = Number.isFinite(newestId) ? newestId : 0;

        // Lần đầu tải xong: chỉ ghi nhớ, không phát tín hiệu
        if (lastNotificationIdRef.current === null) {
            lastNotificationIdRef.current = safeNewestId;
            return;
        }

        if (safeNewestId > lastNotificationIdRef.current) {
            lastNotificationIdRef.current = safeNewestId;

            if (String(newest?.type || "").includes("LEAVE")) {
                window.dispatchEvent(new Event("ocean:leave-notification"));
            } else if (getCategory(newest) === "ORDER") {
                // Thông báo liên quan đơn hàng: báo trang đơn hàng tải lại
                window.dispatchEvent(new Event("ocean:order-notification"));
            }
        }
    }, [notifications, loading]);

    // Click ngoài / nhấn Esc để đóng
    useEffect(() => {
        if (!open) return undefined;

        const handleClickOutside = (event) => {
            const insidePanel = panelRef.current?.contains(event.target);
            const insideButton = buttonRef.current?.contains(event.target);

            if (!insidePanel && !insideButton) {
                setOpen(false);
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleEscape);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleEscape);
        };
    }, [open]);

    const handleItemClick = async (notification) => {
        try {
            if (notification?.isRead === false) {
                await markAsRead(notification.notificationId);
            }
        } catch (err) {
            console.error("MARK NOTIFICATION READ ERROR:", err);
        }

        setOpen(false);

        const type = String(notification?.type || "");

        if (type.includes("LEAVE") && leavePath) {
            navigate(leavePath);
        } else if (type.includes("COMPLAINT") && complaintPath) {
            navigate(complaintPath);
        } else if (type.includes("REVIEW") && reviewPath) {
            navigate(reviewPath);
        } else if (type.includes("PAYROLL") && payrollPath) {
            navigate(payrollPath);
        } else if (type.includes("WALLET") && walletPath) {
            navigate(walletPath);
        } else if (ordersPath) {
            navigate(ordersPath);
        }
    };

    const handleMarkAll = async () => {
        try {
            await markAllAsRead();
        } catch (err) {
            console.error("MARK ALL READ ERROR:", err);
        }
    };

    const showInitialLoading = loading && notifications.length === 0;

    const panel = (
        <div
            ref={panelRef}
            role="dialog"
            aria-label="Thông báo"
            aria-hidden={!open}
            inert={!open}
            className={`
                fixed right-0 top-[64px] z-[60]
                flex flex-col
                h-[calc(100dvh-64px)]
                w-full sm:w-[520px] lg:w-[560px]
                border-l border-[#E5EAF0]
                bg-white text-[#2F416D]
                shadow-[-12px_14px_35px_rgba(47,65,109,0.12)]
                transition-transform duration-300 ease-in-out
                ${open ? "translate-x-0" : "translate-x-full"}
            `}
        >
            {/* HEADER */}
            <div className="shrink-0 border-b border-[#E5EAF0] bg-white px-4 py-3.5">
                <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2">
                        <Bell
                            size={19}
                            className="shrink-0 text-[#2F416D]"
                        />

                        <h3 className="truncate text-[16px] font-bold text-[#2F416D]">
                            Thông báo
                        </h3>

                        {unreadCount > 0 && (
                            <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
                                {unreadCount > 99 ? "99+" : unreadCount}
                            </span>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        aria-label="Đóng thông báo"
                        className="shrink-0 rounded-lg p-1.5 text-[#8296A7] hover:bg-[#F1F5F9]"
                    >
                        <X size={17} />
                    </button>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-medium text-[#8DA0B0]">
                        Đơn hàng và hoạt động của bạn
                    </span>

                    <button
                        type="button"
                        onClick={handleMarkAll}
                        disabled={updating || unreadCount === 0}
                        className="flex shrink-0 items-center gap-1 text-[10px] text-[#587C8D] hover:text-[#2F416D] disabled:opacity-40"
                    >
                        {updating ? (
                            <LoaderCircle
                                size={12}
                                className="animate-spin"
                            />
                        ) : (
                            <CheckCheck size={12} />
                        )}
                        Đánh dấu tất cả đã đọc
                    </button>
                </div>

                <div className="mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
                    {tabs.map((tab) => {
                        const active = filter === tab.key;
                        const unread =
                            tab.key === "ALL"
                                ? unreadCount
                                : unreadByCategory[tab.key] || 0;

                        return (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setFilter(tab.key)}
                                className={`flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${active
                                    ? "border-[#2F416D] bg-[#2F416D] text-white"
                                    : "border-[#E5EAF0] bg-white text-[#587C8D] hover:bg-[#F1F5F9]"
                                    }`}
                            >
                                {tab.label}

                                {unread > 0 && (
                                    <span
                                        className={`rounded-full px-1.5 text-[9px] font-bold ${active
                                            ? "bg-white text-[#2F416D]"
                                            : "bg-red-500 text-white"
                                            }`}
                                    >
                                        {unread > 99 ? "99+" : unread}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* BODY */}
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white">
                {error && (
                    <div className="mx-4 mt-3 rounded-lg border border-red-100 bg-red-50 p-3">
                        <p className="text-[11px] text-red-600">{error}</p>

                        <button
                            type="button"
                            onClick={() => refresh?.()}
                            className="mt-1 text-[11px] text-red-600 underline"
                        >
                            Thử lại
                        </button>
                    </div>
                )}

                {showInitialLoading && (
                    <div className="flex items-center justify-center gap-2 py-16 text-[12px] text-[#8DA0B0]">
                        <LoaderCircle
                            size={17}
                            className="animate-spin"
                        />
                        Đang tải thông báo...
                    </div>
                )}

                {!showInitialLoading &&
                    !error &&
                    notifications.length === 0 && (
                        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                            <div className="mb-3 rounded-full bg-[#F1F5F9] p-4">
                                <Bell
                                    size={23}
                                    className="text-[#8DA0B0]"
                                />
                            </div>

                            <p className="text-[13px] font-medium text-[#2F416D]">
                                Chưa có thông báo
                            </p>

                            <p className="mt-1 max-w-[300px] text-[11px] leading-[18px] text-[#8DA0B0]">
                                Các thông báo mới sẽ xuất hiện tại đây.
                            </p>
                        </div>
                    )}

                {!showInitialLoading &&
                    !error &&
                    notifications.length > 0 &&
                    filtered.length === 0 && (
                        <div className="px-6 py-14 text-center text-[12px] text-[#8DA0B0]">
                            Không có thông báo nào ở mục này.
                        </div>
                    )}

                {sections.map((section) => (
                    <div key={section.title}>
                        <div className="sticky top-0 z-[1] border-y border-[#EFF2F5] bg-[#F8FAFC] px-4 py-2 text-[10px] font-medium text-[#7890A3]">
                            {section.title}
                        </div>

                        {section.notifications.map((notification, index) => (
                            <NotificationItem
                                key={notification.notificationId ?? index}
                                notification={notification}
                                onClick={handleItemClick}
                            />
                        ))}
                    </div>
                ))}

                {hasMore && (
                    <button
                        type="button"
                        onClick={loadMore}
                        disabled={loadingMore}
                        className="flex w-full items-center justify-center gap-2 py-3 text-[12px] font-semibold text-[#587C8D] hover:bg-[#F8FAFC] disabled:opacity-50"
                    >
                        {loadingMore && (
                            <LoaderCircle
                                size={14}
                                className="animate-spin"
                            />
                        )}
                        {loadingMore ? "Đang tải..." : "Xem thêm"}
                    </button>
                )}
            </div>
        </div>
    );

    return (
        <div className="relative">
            <button
                type="button"
                ref={buttonRef}
                onClick={() => setOpen((prev) => !prev)}
                title="Thông báo"
                aria-label={
                    unreadCount > 0
                        ? `Thông báo, ${unreadCount} chưa đọc`
                        : "Thông báo"
                }
                aria-expanded={open}
                className={`group relative flex h-10 w-10 items-center justify-center rounded-xl transition cursor-pointer ${open ? "bg-white shadow-sm" : "hover:bg-white/60"
                    }`}
            >
                <Bell
                    size={20}
                    className={
                        open
                            ? "fill-amber-400 text-amber-400"
                            : "text-[#2F4156]"
                    }
                />

                {unreadCount > 0 && (
                    <span className="absolute right-[2px] top-[2px] flex h-4 min-w-[16px] items-center justify-center rounded-full border border-white bg-red-500 px-1 text-[9px] font-bold text-white shadow-sm">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {/* Render ra document.body để không bị kẹt trong topbar (backdrop-blur) */}
            {createPortal(panel, document.body)}
        </div>
    );
}
