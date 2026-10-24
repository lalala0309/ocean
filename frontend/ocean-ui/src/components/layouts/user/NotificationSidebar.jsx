
import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { createPortal } from "react-dom";

import {
    ArrowLeft,
    ArrowRight,
    Bell,
    CheckCheck,
    ChevronRight,
    Clock3,
    Info,
    LoaderCircle,
    MessageCircle,
    MessageSquareWarning,
    Package,
    Wallet,
    X,
} from "lucide-react";

import { API_BASE_URL } from "../../../api/apiClient";

import {
    markCustomerNotificationRead,
} from "../../../api/CustomerNotificationApi";

import ComplaintDetailModal from "../../complaint/ComplaintDetailModal";

// =========================================================
// CONFIGURATION
// =========================================================

const BOOKING_PREVIEW_LIMIT = 2;

const VIEW = {
    HOME: "HOME",
    BOOKING: "BOOKING",
    COMPLAINT: "COMPLAINT",
    WALLET: "WALLET",
    CHAT: "CHAT",
    SYSTEM: "SYSTEM",
};

const VIEW_CONFIG = {
    HOME: {
        title: "Thông báo",
        description: "Cập nhật hoạt động và dịch vụ của bạn",
    },
    BOOKING: {
        title: "Thông báo trạng thái đơn",
        description: "Danh sách cập nhật trạng thái các đơn hàng",
    },
    COMPLAINT: {
        title: "Thông báo khiếu nại",
        description: "Các cập nhật về khiếu nại của bạn",
    },
    WALLET: {
        title: "Thông báo OceanPay",
        description: "Các cập nhật về ví và giao dịch",
    },
    CHAT: {
        title: "Thông báo tin nhắn",
        description: "Các cập nhật về tin nhắn của bạn",
    },
    SYSTEM: {
        title: "Thông báo hệ thống",
        description: "Các cập nhật khác từ Ocean",
    },
};

// =========================================================
// METADATA
// =========================================================

function getMetadata(notification) {
    const raw =
        notification?.metadata ??
        notification?.data ??
        {};

    if (
        raw &&
        typeof raw === "object" &&
        !Array.isArray(raw)
    ) {
        return raw;
    }

    if (typeof raw === "string") {
        try {
            const parsed = JSON.parse(raw);

            return parsed &&
                typeof parsed === "object" &&
                !Array.isArray(parsed)
                ? parsed
                : {};
        } catch {
            return {};
        }
    }

    return {};
}

// =========================================================
// NOTIFICATION TYPES
// =========================================================

function getNotificationType(notification) {
    return String(notification?.type || "")
        .trim()
        .toUpperCase();
}

function getNotificationCategory(notification) {
    const category = String(
        notification?.category || ""
    )
        .trim()
        .toUpperCase();

    if (category) return category;

    const type = getNotificationType(notification);

    if (type.startsWith("BOOKING_")) return "BOOKING";
    if (type.startsWith("COMPLAINT_")) return "COMPLAINT";
    if (type.startsWith("WALLET_")) return "WALLET";
    if (type.startsWith("CHAT_")) return "CHAT";

    return "SYSTEM";
}

function isBookingNotification(notification) {
    return (
        getNotificationCategory(notification) === "BOOKING" ||
        String(notification?.referenceType || "")
            .toUpperCase() === "BOOKING"
    );
}

function isComplaintNotification(notification) {
    return (
        getNotificationCategory(notification) === "COMPLAINT" ||
        String(notification?.referenceType || "")
            .toUpperCase() === "COMPLAINT" ||
        getNotificationType(notification).startsWith("COMPLAINT_")
    );
}

// =========================================================
// REFERENCES
// =========================================================

function getBookingId(notification) {
    if (!isBookingNotification(notification)) {
        return null;
    }

    const metadata = getMetadata(notification);

    return (
        notification?.referenceId ??
        notification?.bookingId ??
        metadata.bookingId ??
        null
    );
}

function getComplaintBookingId(notification) {
    if (!isComplaintNotification(notification)) {
        return null;
    }

    const metadata = getMetadata(notification);

    return (
        metadata.bookingId ??
        notification?.bookingId ??
        null
    );
}

function getComplaintId(notification) {
    if (!isComplaintNotification(notification)) {
        return null;
    }

    const metadata = getMetadata(notification);

    // referenceId là complaintId khi referenceType = COMPLAINT.
    return (
        notification?.referenceId ??
        notification?.complaintId ??
        metadata.complaintId ??
        null
    );
}

function getBookingCode(notification) {
    const metadata = getMetadata(notification);

    const code =
        notification?.bookingCode ||
        metadata.bookingCode;

    if (code) {
        return `#${String(code).replace(/^#/, "")}`;
    }

    const bookingId = getBookingId(notification);

    return bookingId != null
        ? `#SO${bookingId}`
        : null;
}

// =========================================================
// SERVICE DETAILS
// =========================================================

function getServiceName(notification) {
    const metadata = getMetadata(notification);

    return (
        notification?.serviceName ||
        metadata.serviceName ||
        null
    );
}

function getPackageName(notification) {
    const metadata = getMetadata(notification);

    return (
        notification?.packageName ||
        metadata.packageName ||
        null
    );
}

function getImageUrl(notification) {
    const metadata = getMetadata(notification);

    const path =
        notification?.serviceImageUrl ||
        notification?.serviceImage ||
        metadata.serviceImageUrl ||
        metadata.serviceImage;

    if (
        typeof path !== "string" ||
        !path.trim()
    ) {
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

// =========================================================
// TIME
// =========================================================

function getNotificationTime(notification) {
    const value =
        notification?.eventOccurredAt ||
        notification?.createdAt;

    const time = new Date(value || 0).getTime();

    return Number.isFinite(time) ? time : 0;
}

function sortNewestFirst(a, b) {
    const difference =
        getNotificationTime(b) -
        getNotificationTime(a);

    if (difference !== 0) return difference;

    return (
        Number(b?.notificationId || 0) -
        Number(a?.notificationId || 0)
    );
}

function formatTime(value) {
    if (!value) return "";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

function formatDate(value) {
    if (!value) return "Thông báo khác";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "Thông báo khác";
    }

    return date.toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

// =========================================================
// NOTIFICATION TITLES
// =========================================================

const BOOKING_TITLE_MAP = {
    BOOKING_COMPLETED:
        "Đơn đặt dịch vụ đã hoàn thành",
    BOOKING_CANCELLED:
        "Đơn đặt dịch vụ đã bị hủy",
};

const COMPLAINT_TITLE_MAP = {
    COMPLAINT_RECEIVED:
        "Đã tiếp nhận khiếu nại",
    COMPLAINT_RESPONDED:
        "Khiếu nại có phản hồi mới",
    COMPLAINT_RESOLVED:
        "Khiếu nại đã được xử lý",
    COMPLAINT_CLOSED:
        "Khiếu nại đã đóng",
};

function getNotificationTitle(notification) {
    const type = getNotificationType(notification);

    return (
        BOOKING_TITLE_MAP[type] ||
        COMPLAINT_TITLE_MAP[type] ||
        notification?.title ||
        "Thông báo mới"
    );
}

function getNotificationReferenceLabel(notification) {
    if (isComplaintNotification(notification)) {
        const bookingId = getComplaintBookingId(notification);
        const complaintId = getComplaintId(notification);

        if (bookingId != null) {
            return `Đơn hàng #SO${bookingId}`;
        }

        if (complaintId != null) {
            return `Khiếu nại #${complaintId}`;
        }

        return "Thông báo khiếu nại";
    }

    if (isBookingNotification(notification)) {
        const code = getBookingCode(notification);

        return code
            ? `Đơn hàng ${code}`
            : "Thông báo đơn hàng";
    }

    const category = getNotificationCategory(notification);

    if (category === "WALLET") return "Ví OceanPay";
    if (category === "CHAT") return "Tin nhắn";

    return "Thông báo Ocean";
}

// =========================================================
// GROUP BOOKING STATUS BY ORDER
// =========================================================

function isBookingStatusNotification(notification) {
    return (
        getBookingId(notification) != null &&
        getNotificationType(notification).startsWith("BOOKING_")
    );
}

function groupBookingNotifications(notifications) {
    const bookingGroups = new Map();
    const otherNotifications = [];

    notifications.forEach((notification) => {
        if (!isBookingStatusNotification(notification)) {
            otherNotifications.push(notification);
            return;
        }

        const bookingId = String(getBookingId(notification));

        if (!bookingGroups.has(bookingId)) {
            bookingGroups.set(bookingId, []);
        }

        bookingGroups.get(bookingId).push(notification);
    });

    const groupedBookingNotifications = [];

    bookingGroups.forEach((items, bookingId) => {
        const sortedItems = [...items].sort(sortNewestFirst);
        const latest = sortedItems[0];

        const unreadItems = sortedItems.filter(
            (item) => item.isRead === false
        );

        const detailItem =
            sortedItems.find(
                (item) =>
                    getImageUrl(item) ||
                    getServiceName(item) ||
                    getPackageName(item)
            ) || latest;

        const metadata = {
            ...getMetadata(detailItem),
            ...getMetadata(latest),
        };

        groupedBookingNotifications.push({
            ...latest,

            bookingId:
                latest.bookingId ??
                Number(bookingId),

            bookingCode:
                latest.bookingCode ||
                detailItem.bookingCode ||
                `SO${bookingId}`,

            metadata,

            serviceName:
                getServiceName(latest) ||
                getServiceName(detailItem),

            packageName:
                getPackageName(latest) ||
                getPackageName(detailItem),

            serviceImage:
                latest.serviceImage ||
                latest.serviceImageUrl ||
                detailItem.serviceImage ||
                detailItem.serviceImageUrl,

            title: getNotificationTitle(latest),

            isRead: unreadItems.length === 0,

            groupNotificationIds: sortedItems
                .map((item) => item.notificationId)
                .filter((id) => id != null),

            groupUnreadNotificationIds: unreadItems
                .map((item) => item.notificationId)
                .filter((id) => id != null),

            groupCount: sortedItems.length,
        });
    });

    return [
        ...groupedBookingNotifications,
        ...otherNotifications,
    ].sort(sortNewestFirst);
}
// =========================================================
// GROUP COMPLAINT NOTIFICATIONS BY COMPLAINT ID
// =========================================================

function groupComplaintNotifications(notifications) {
    if (!Array.isArray(notifications)) {
        return [];
    }

    const complaintGroups = new Map();
    const ungrouped = [];

    notifications.forEach((notification) => {
        if (!notification) return;

        const complaintId = getComplaintId(notification);

        // Không đủ complaintId thì giữ thông báo riêng,
        // tránh gộp nhầm nhiều khiếu nại khác nhau.
        if (
            complaintId == null ||
            String(complaintId).trim() === ""
        ) {
            ungrouped.push(notification);
            return;
        }

        const key = String(complaintId);

        if (!complaintGroups.has(key)) {
            complaintGroups.set(key, []);
        }

        complaintGroups.get(key).push(notification);
    });

    const grouped = [];

    complaintGroups.forEach((items, complaintId) => {
        const sortedItems = [...items].sort(sortNewestFirst);

        const latest = sortedItems[0];

        const unreadItems = sortedItems.filter(
            (item) => item.isRead === false
        );

        // Tìm thông báo có thông tin dịch vụ đầy đủ nhất.
        const detailItem =
            sortedItems.find(
                (item) =>
                    getServiceName(item) &&
                    getPackageName(item)
            ) ||
            sortedItems.find(
                (item) =>
                    getServiceName(item) ||
                    getPackageName(item)
            ) ||
            latest;

        // Giữ metadata của sự kiện mới nhất.
        const metadata = {
            ...getMetadata(detailItem),
            ...getMetadata(latest),
            complaintId,
        };

        grouped.push({
            ...latest,

            // Giữ thông báo gốc để Modal định vị
            // đúng phản hồi mới nhất.
            latestNotification: latest,

            complaintId: latest.complaintId ?? complaintId,

            metadata,

            serviceName:
                getServiceName(latest) ||
                getServiceName(detailItem),

            packageName:
                getPackageName(latest) ||
                getPackageName(detailItem),

            serviceImage:
                latest.serviceImage ||
                latest.serviceImageUrl ||
                detailItem.serviceImage ||
                detailItem.serviceImageUrl ||
                null,

            title: getNotificationTitle(latest),

            // Chỉ cần 1 sự kiện chưa đọc thì cả thẻ chưa đọc.
            isRead: unreadItems.length === 0,

            groupNotificationIds: sortedItems
                .map((item) => item.notificationId)
                .filter((id) => id != null),

            groupUnreadNotificationIds: unreadItems
                .map((item) => item.notificationId)
                .filter((id) => id != null),

            groupCount: sortedItems.length,
        });
    });

    return [...grouped, ...ungrouped].sort(
        sortNewestFirst
    );
}
// =========================================================
// GROUP NOTIFICATIONS BY DATE
// =========================================================

function groupNotificationsByDate(notifications) {
    const groups = new Map();

    notifications.forEach((notification) => {
        const date = formatDate(notification?.createdAt);

        if (!groups.has(date)) {
            groups.set(date, []);
        }

        groups.get(date).push(notification);
    });

    return [...groups.entries()].map(
        ([title, items]) => ({
            title,
            notifications: items,
        })
    );
}

// =========================================================
// FIND SERVICE NAME FOR COMPLAINT
// =========================================================

function buildBookingServiceLookup(notifications) {
    const lookup = new Map();

    [...notifications]
        .filter(isBookingNotification)
        .sort(sortNewestFirst)
        .forEach((notification) => {
            const bookingId = getBookingId(notification);

            if (bookingId == null) return;

            const key = String(bookingId);
            const existing = lookup.get(key) || {};

            lookup.set(key, {
                serviceName:
                    existing.serviceName ||
                    getServiceName(notification),

                packageName:
                    existing.packageName ||
                    getPackageName(notification),
            });
        });

    return lookup;
}

function enrichComplaintNotifications(
    notifications,
    bookingLookup
) {
    return notifications.map((notification) => {
        const bookingId = getComplaintBookingId(notification);

        const bookingInfo =
            bookingId != null
                ? bookingLookup.get(String(bookingId))
                : null;

        return {
            ...notification,

            serviceName:
                getServiceName(notification) ||
                bookingInfo?.serviceName ||
                null,

            packageName:
                getPackageName(notification) ||
                bookingInfo?.packageName ||
                null,
        };
    });
}

// =========================================================
// NOTIFICATION IMAGE
// =========================================================

function NotificationImage({ notification }) {
    const category = getNotificationCategory(notification);
    const src = getImageUrl(notification);

    const [failedSrc, setFailedSrc] = useState(null);

    const baseClass = `
        flex h-[86px] w-[86px]
        shrink-0 items-center justify-center
        rounded-lg border
    `;

    if (isComplaintNotification(notification)) {
        return (
            <div
                className={`
                    ${baseClass}
                    border-orange-100
                    bg-orange-50 text-orange-500
                `}
            >
                <MessageSquareWarning
                    size={29}
                    strokeWidth={1.6}
                />
            </div>
        );
    }

    if (category === "WALLET") {
        return (
            <div
                className={`
                    ${baseClass}
                    border-blue-100
                    bg-blue-50 text-[#2F416D]
                `}
            >
                <Wallet size={29} strokeWidth={1.6} />
            </div>
        );
    }

    if (category === "CHAT") {
        return (
            <div
                className={`
                    ${baseClass}
                    border-emerald-100
                    bg-emerald-50 text-emerald-600
                `}
            >
                <MessageCircle size={29} strokeWidth={1.6} />
            </div>
        );
    }

    if (category === "SYSTEM") {
        return (
            <div
                className={`
                    ${baseClass}
                    border-[#E5EAF0]
                    bg-[#F3F6F9] text-[#8AA0B1]
                `}
            >
                <Info size={29} strokeWidth={1.6} />
            </div>
        );
    }

    if (!src || failedSrc === src) {
        return (
            <div
                className={`
                    ${baseClass}
                    border-[#E5EAF0]
                    bg-[#F3F6F9] text-[#8AA0B1]
                `}
            >
                <Package size={28} strokeWidth={1.6} />
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={
                getServiceName(notification) ||
                "Hình ảnh dịch vụ"
            }
            loading="lazy"
            onError={() => setFailedSrc(src)}
            className="
                h-[86px] w-[86px]
                shrink-0 rounded-lg
                border border-[#E5EAF0]
                object-cover
            "
        />
    );
}

// =========================================================
// NOTIFICATION ITEM
// =========================================================

function NotificationItem({
    notification,
    onClick,
}) {
    const isUnread = notification?.isRead === false;
    const isBooking = isBookingNotification(notification);
    const isComplaint = isComplaintNotification(notification);

    const serviceName = getServiceName(notification);
    const packageName = getPackageName(notification);

    const title = getNotificationTitle(notification);

    const referenceLabel =
        getNotificationReferenceLabel(notification);

    const content =
        notification?.content ||
        notification?.body ||
        notification?.message ||
        "";

    // Complaint chỉ hiện tên dịch vụ, không hiện đoạn nội dung dài.
    const showContent =
        !isBooking &&
        !isComplaint &&
        Boolean(content);

    const handleItemClick = (event) => {
        event.preventDefault();
        event.stopPropagation();

        onClick?.(notification);
    };

    return (
        <button
            type="button"
            onClick={handleItemClick}
            className={`
                group relative w-full
                border-b-[1.5px] border-[#A8B8C9]
                px-4 py-3 text-left
                transition-colors last:border-b-0
                ${
                    isUnread
                        ? "bg-[#F2F7FF] hover:bg-[#EAF2FF]"
                        : "bg-white hover:bg-[#F9FAFC]"
                }
            `}
        >
            <div className="flex items-start gap-3">
                <NotificationImage notification={notification} />

                <div className="min-w-0 flex-1">
                    <div
                        className="
                            mb-1 flex items-center
                            justify-between gap-2
                        "
                    >
                        <span
                            className="
                                truncate text-[10px]
                                font-bold text-[#587C8D]
                            "
                        >
                            {referenceLabel}
                        </span>

                        {isUnread && (
                            <span
                                className="
                                    h-2 w-2 shrink-0
                                    rounded-full bg-red-500
                                "
                                title="Chưa đọc"
                            />
                        )}
                    </div>

                    <div className="flex items-start gap-1">
                        <h4
                            className={`
                                min-w-0 flex-1
                                text-[13px] leading-[19px]
                                text-[#2F416D]
                                ${
                                    isUnread
                                        ? "font-medium"
                                        : "font-normal"
                                }
                            `}
                        >
                            {title}
                        </h4>

                        <ChevronRight
                            size={15}
                            className="
                                mt-0.5 shrink-0
                                text-[#B1BEC9]
                                group-hover:text-[#587C8D]
                            "
                        />
                    </div>

                    {(serviceName || packageName) && (
                        <p
                            className="
                                mt-0.5 truncate
                                text-[11px] font-normal
                                text-[#0D9488]
                            "
                            title={
                                [serviceName, packageName]
                                    .filter(Boolean)
                                    .join(" · ")
                            }
                        >
                            {serviceName}

                            {serviceName && packageName
                                ? " · "
                                : ""}

                            {packageName}
                        </p>
                    )}

                    {isComplaint && !serviceName && (
                        <p
                            className="
                                mt-0.5 truncate
                                text-[11px] text-[#7890A3]
                            "
                        >
                            {getComplaintBookingId(notification) != null
                                ? `Dịch vụ của đơn #SO${getComplaintBookingId(notification)}`
                                : "Thông tin dịch vụ đang cập nhật"}
                        </p>
                    )}

                    {showContent && (
                        <p
                            className="
                                mt-1 line-clamp-2
                                text-[11px] leading-[17px]
                                text-[#7890A3]
                            "
                        >
                            {content}
                        </p>
                    )}

                    <div
                        className="
                            mt-1.5 flex items-center gap-1
                            text-[10px] text-[#9AAABA]
                        "
                    >
                        <Clock3 size={11} />

                        <span>
                            {formatTime(notification?.createdAt)}
                        </span>
                    </div>
                </div>
            </div>
        </button>
    );
}

// =========================================================
// CATEGORY ITEM
// =========================================================

function CategoryEntry({
    icon: Icon,
    title,
    description,
    unreadCount = 0,
    onClick,
    iconClassName = "",
}) {
    const handleClick = (event) => {
        event.preventDefault();
        event.stopPropagation();

        onClick?.();
    };

    return (
        <button
            type="button"
            onClick={handleClick}
            className="
                group w-full
                border-b border-[#E5EAF0]
                px-4 py-3
                text-left transition-colors
                hover:bg-[#F8FAFC]
                last:border-b-0
            "
        >
            <div className="flex items-center gap-3">
                <div
                    className={`
                        flex h-[70px] w-[70px]
                        shrink-0 items-center justify-center
                        rounded-lg border
                        ${iconClassName}
                    `}
                >
                    <Icon size={27} strokeWidth={1.6} />
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <h4
                            className="
                                text-[13px] font-medium
                                text-[#2F416D]
                            "
                        >
                            {title}
                        </h4>

                        {unreadCount > 0 && (
                            <span
                                className="
                                    rounded-full bg-red-500
                                    px-1.5 py-0.5
                                    text-[10px] font-bold
                                    leading-none text-white
                                "
                            >
                                {unreadCount > 99
                                    ? "99+"
                                    : unreadCount}
                            </span>
                        )}
                    </div>

                    <p
                        className="
                            mt-1 text-[11px]
                            leading-[17px] text-[#7890A3]
                        "
                    >
                        {description}
                    </p>
                </div>

                <ChevronRight
                    size={16}
                    className="
                        shrink-0 text-[#B1BEC9]
                        group-hover:text-[#587C8D]
                    "
                />
            </div>
        </button>
    );
}

// =========================================================
// SECTION TITLE
// =========================================================

function SectionHeading({ title, subtitle }) {
    return (
        <div
            className="
                flex items-center justify-between gap-2
                border-y border-[#EFF2F5]
                bg-[#F8FAFC]
                px-4 py-2.5
            "
        >
            <span
                className="
                    text-[12px] font-semibold
                    text-[#2F416D]
                "
            >
                {title}
            </span>

            {subtitle && (
                <span
                    className="
                        text-[10px] font-normal
                        text-[#8DA0B0]
                    "
                >
                    {subtitle}
                </span>
            )}
        </div>
    );
}

// =========================================================
// EMPTY STATE
// =========================================================

function EmptyNotifications({
    title = "Chưa có thông báo",
    description = "Các thông báo mới sẽ xuất hiện tại đây.",
}) {
    return (
        <div
            className="
                flex flex-col items-center
                justify-center
                px-6 py-16 text-center
            "
        >
            <div
                className="
                    mb-3 rounded-full
                    bg-[#F1F5F9] p-4
                "
            >
                <Bell
                    size={23}
                    className="text-[#8DA0B0]"
                />
            </div>

            <p
                className="
                    text-[13px] font-medium
                    text-[#2F416D]
                "
            >
                {title}
            </p>

            <p
                className="
                    mt-1 max-w-[300px]
                    text-[11px] leading-[18px]
                    text-[#8DA0B0]
                "
            >
                {description}
            </p>
        </div>
    );
}

// =========================================================
// GROUPED DATE LIST
// =========================================================

function NotificationDateList({
    notifications,
    onNotificationClick,
}) {
    const sections = useMemo(
        () => groupNotificationsByDate(notifications),
        [notifications]
    );

    return (
        <>
            {sections.map((section) => (
                <div key={section.title}>
                    <div
                        className="
                            sticky top-0 z-[1]
                            border-y border-[#EFF2F5]
                            bg-[#F8FAFC]
                            px-4 py-2
                            text-[10px] font-medium
                            text-[#7890A3]
                        "
                    >
                        {section.title}
                    </div>

                    {section.notifications.map((notification) => (
                        <NotificationItem
                            key={notification.notificationId}
                            notification={notification}
                            onClick={onNotificationClick}
                        />
                    ))}
                </div>
            ))}
        </>
    );
}

// =========================================================
// MAIN NOTIFICATION SIDEBAR
// =========================================================

export default function NotificationSidebar({
    sidebarRef,
    isOpen,
    onClose,

    notifications = [],
    unreadCount = 0,

    loading = false,
    loadingMore = false,
    updating = false,
    hasMore = false,

    error = "",

    onMarkAllRead,
    onNotificationClick,
    onLoadMore,
    onRefresh,
}) {
    // =====================================================
    // STATE
    // =====================================================

    const [activeView, setActiveView] = useState(VIEW.HOME);

    const [selectedComplaintId, setSelectedComplaintId] =
        useState(null);

    // Lưu thông báo khiếu nại mà khách vừa nhấn
    const [
        selectedComplaintNotification,
        setSelectedComplaintNotification,
    ] = useState(null);

    const [complaintOpenError, setComplaintOpenError] =
        useState("");

    const [locallyReadIds, setLocallyReadIds] =
        useState(() => new Set());

    const scrollContainerRef = useRef(null);
    const previousIsOpenRef = useRef(isOpen);

    // =====================================================
    // RESET VIEW WHEN SIDEBAR REOPENS
    // =====================================================

    useEffect(() => {
        if (
            isOpen &&
            !previousIsOpenRef.current
        ) {
            setActiveView(VIEW.HOME);
            setComplaintOpenError("");
        }

        previousIsOpenRef.current = isOpen;
    }, [isOpen]);

    // =====================================================
    // RESET SCROLL WHEN VIEW CHANGES
    // =====================================================

    useEffect(() => {
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = 0;
        }
    }, [activeView]);

    // =====================================================
    // APPLY LOCALLY READ STATE
    // =====================================================

    const visibleNotifications = useMemo(
        () =>
            notifications.map((notification) =>
                locallyReadIds.has(
                    String(notification.notificationId)
                )
                    ? { ...notification, isRead: true }
                    : notification
            ),
        [notifications, locallyReadIds]
    );

    // =====================================================
    // CLASSIFY NOTIFICATIONS
    // =====================================================

    const bookingRawNotifications = useMemo(
        () =>
            visibleNotifications.filter(isBookingNotification),
        [visibleNotifications]
    );

    const complaintRawNotifications = useMemo(
        () =>
            visibleNotifications.filter(isComplaintNotification),
        [visibleNotifications]
    );

    const walletNotifications = useMemo(
        () =>
            visibleNotifications
                .filter(
                    (item) =>
                        getNotificationCategory(item) === "WALLET"
                )
                .sort(sortNewestFirst),
        [visibleNotifications]
    );

    const chatNotifications = useMemo(
        () =>
            visibleNotifications
                .filter(
                    (item) =>
                        getNotificationCategory(item) === "CHAT"
                )
                .sort(sortNewestFirst),
        [visibleNotifications]
    );

    const systemNotifications = useMemo(
        () =>
            visibleNotifications
                .filter((item) => {
                    const category =
                        getNotificationCategory(item);

                    return ![
                        "BOOKING",
                        "COMPLAINT",
                        "WALLET",
                        "CHAT",
                    ].includes(category);
                })
                .sort(sortNewestFirst),
        [visibleNotifications]
    );

    // =====================================================
    // BOOKING GROUPS
    // =====================================================

    const bookingNotifications = useMemo(
        () => groupBookingNotifications(
            bookingRawNotifications
        ),
        [bookingRawNotifications]
    );

    const recentBookingNotifications = useMemo(
        () =>
            bookingNotifications.slice(
                0,
                BOOKING_PREVIEW_LIMIT
            ),
        [bookingNotifications]
    );

    // =====================================================
    // COMPLAINT SERVICE DETAILS
    // =====================================================

    const bookingLookup = useMemo(
        () =>
            buildBookingServiceLookup(
                bookingRawNotifications
            ),
        [bookingRawNotifications]
    );

    const complaintNotifications = useMemo(() => {
        // Bổ sung tên dịch vụ và gói dịch vụ.
        const enriched = enrichComplaintNotifications(
            complaintRawNotifications,
            bookingLookup
        );

        // Gộp các cập nhật thuộc cùng khiếu nại.
        return groupComplaintNotifications(enriched);
    }, [complaintRawNotifications, bookingLookup]);

    // =====================================================
    // UNREAD COUNTS
    // =====================================================

    const countUnread = (items) =>
        items.filter(
            (item) => item.isRead === false
        ).length;

    const complaintUnreadCount = countUnread(
        complaintRawNotifications
    );

    const walletUnreadCount = countUnread(
        walletNotifications
    );

    const chatUnreadCount = countUnread(
        chatNotifications
    );

    const systemUnreadCount = countUnread(
        systemNotifications
    );

    const currentUnreadCount = Math.max(
        0,
        unreadCount -
            notifications.filter(
                (item) =>
                    item.isRead === false &&
                    locallyReadIds.has(
                        String(item.notificationId)
                    )
            ).length
    );

    // =====================================================
    // CURRENT VIEW
    // =====================================================

    const currentView =
        VIEW_CONFIG[activeView] ||
        VIEW_CONFIG[VIEW.HOME];

    const currentNotifications = useMemo(() => {
        switch (activeView) {
            case VIEW.BOOKING:
                return bookingNotifications;

            case VIEW.COMPLAINT:
                return complaintNotifications;

            case VIEW.WALLET:
                return walletNotifications;

            case VIEW.CHAT:
                return chatNotifications;

            case VIEW.SYSTEM:
                return systemNotifications;

            default:
                return [];
        }
    }, [
        activeView,
        bookingNotifications,
        complaintNotifications,
        walletNotifications,
        chatNotifications,
        systemNotifications,
    ]);

    // =====================================================
    // INTERNAL SIDEBAR NAVIGATION
    // =====================================================

    const openView = (view) => {
        setComplaintOpenError("");
        setActiveView(view);
    };

    const goBack = (event) => {
        event?.preventDefault();
        event?.stopPropagation();

        setActiveView(VIEW.HOME);
        setComplaintOpenError("");
    };

    const handleClose = (event) => {
        event?.preventDefault();
        event?.stopPropagation();

        setActiveView(VIEW.HOME);
        setComplaintOpenError("");

        onClose?.();
    };

    const handleBookingSeeAll = (event) => {
        event.preventDefault();
        event.stopPropagation();

        // Chỉ chuyển danh sách trong Sidebar.
        setActiveView(VIEW.BOOKING);
    };

    // =====================================================
    // HANDLE NOTIFICATION CLICK
    // =====================================================


    const handleNotificationClick = (notification) => {
        if (!notification) return;

        // =====================================================
        // COMPLAINT
        // =====================================================

        if (isComplaintNotification(notification)) {
            // Nếu đã gộp thông báo thì lấy sự kiện mới nhất.
            // Nếu chưa gộp thì dùng chính thông báo vừa nhấn.
            const actualNotification =
                notification.latestNotification || notification;

            const complaintId = getComplaintId(
                actualNotification
            );

            if (
                complaintId == null ||
                String(complaintId).trim() === ""
            ) {
                setComplaintOpenError(
                    "Không xác định được khiếu nại cần xem."
                );
                return;
            }

            setComplaintOpenError("");

            // 1. Lưu thông báo để modal biết mục cần cuộn.
            setSelectedComplaintNotification(
                actualNotification
            );

            // 2. Mở modal ngay, không chờ đánh dấu đã đọc.
            setSelectedComplaintId(complaintId);

            console.log(
                "OPEN COMPLAINT NOTIFICATION:",
                {
                    complaintId,
                    notificationId:
                        actualNotification.notificationId,
                    type: getNotificationType(
                        actualNotification
                    ),
                    metadata: getMetadata(
                        actualNotification
                    ),
                    createdAt:
                        actualNotification.createdAt,
                }
            );

            // 3. Đánh dấu các thông báo thuộc nhóm đã đọc.
            const unreadIds = Array.isArray(
                notification.groupUnreadNotificationIds
            )
                ? notification.groupUnreadNotificationIds
                : notification.isRead === false &&
                    notification.notificationId != null
                    ? [notification.notificationId]
                    : [];

            if (unreadIds.length > 0) {
                // Không chờ API: modal đã được mở phía trên.
                void (async () => {
                    const results = await Promise.allSettled(
                        unreadIds.map((notificationId) =>
                            markCustomerNotificationRead(
                                notificationId
                            )
                        )
                    );

                    const successfulIds = unreadIds.filter(
                        (_, index) =>
                            results[index].status === "fulfilled"
                    );

                    if (successfulIds.length > 0) {
                        setLocallyReadIds((previous) => {
                            const next = new Set(previous);

                            successfulIds.forEach((id) => {
                                next.add(String(id));
                            });

                            return next;
                        });
                    }

                    const failedResults = results.filter(
                        (result) =>
                            result.status === "rejected"
                    );

                    if (failedResults.length > 0) {
                        console.error(
                            "Không thể đánh dấu một số thông báo đã đọc:",
                            failedResults
                        );
                    }

                    try {
                        await onRefresh?.();
                    } catch (refreshError) {
                        console.error(
                            "Không thể làm mới thông báo:",
                            refreshError
                        );
                    }
                })();
            }

            return;
        }

        // =====================================================
        // BOOKING / WALLET / OTHERS
        // =====================================================

        // Giữ nguyên điều hướng của component cha.
        onNotificationClick?.(notification);
    };


    // =====================================================
    // CLOSE COMPLAINT MODAL
    // =====================================================

    const handleCloseComplaintModal = () => {
        // Đóng modal
        setSelectedComplaintId(null);

        // Xóa thông báo đang được chọn
        setSelectedComplaintNotification(null);

        // Không reset activeView.
        // Sau khi đóng vẫn ở danh sách khiếu nại.
    };

    // =====================================================
    // FLAGS
    // =====================================================

    const hasAnyNotifications =
        visibleNotifications.length > 0;

    const showInitialLoading =
        loading && !hasAnyNotifications;

    const showEmptyHome =
        !loading &&
        !hasAnyNotifications &&
        !error;

    // =====================================================
    // RENDER
    // =====================================================

    return (
        <>
            <div
                ref={sidebarRef}
                role="dialog"
                aria-label={currentView.title}
                aria-hidden={!isOpen}
                inert={!isOpen}
                onClick={(event) => {
                    event.stopPropagation();
                }}
                className={`
                    fixed right-0 top-[64px]
                    z-[60]
                    flex flex-col
                    h-[calc(100dvh-64px)]
                    w-full sm:w-[520px]
                    lg:w-[560px]

                    border-l border-[#E5EAF0]
                    bg-white text-[#2F416D]

                    shadow-[-12px_14px_35px_rgba(47,65,109,0.12)]

                    transition-transform
                    duration-300 ease-in-out

                    ${
                        isOpen
                            ? "translate-x-0"
                            : "translate-x-full"
                    }
                `}
            >
                {/* ====================================== */}
                {/* HEADER */}
                {/* ====================================== */}

                <div
                    className="
                        shrink-0 border-b
                        border-[#E5EAF0]
                        bg-white px-4 py-3.5
                    "
                >
                    <div
                        className="
                            flex items-center
                            justify-between gap-3
                        "
                    >
                        <div className="flex min-w-0 items-center gap-2">
                            {activeView !== VIEW.HOME ? (
                                <button
                                    type="button"
                                    onClick={goBack}
                                    aria-label="Quay về thông báo"
                                    title="Quay về thông báo"
                                    className="
                                        -ml-1 rounded-lg p-1.5
                                        text-[#587C8D]
                                        hover:bg-[#F1F5F9]
                                    "
                                >
                                    <ArrowLeft size={18} />
                                </button>
                            ) : (
                                <Bell
                                    size={19}
                                    className="
                                        shrink-0 text-[#2F416D]
                                    "
                                />
                            )}

                            <h3
                                className="
                                    truncate text-[16px]
                                    font-medium text-[#2F416D]
                                "
                            >
                                {currentView.title}
                            </h3>

                            {activeView === VIEW.HOME &&
                                currentUnreadCount > 0 && (
                                    <span
                                        className="
                                            rounded-full bg-red-500
                                            px-2 py-0.5
                                            text-[10px] font-bold
                                            text-white
                                        "
                                    >
                                        {currentUnreadCount > 99
                                            ? "99+"
                                            : currentUnreadCount}
                                    </span>
                                )}
                        </div>

                        <button
                            type="button"
                            onClick={handleClose}
                            aria-label="Đóng thông báo"
                            className="
                                shrink-0 rounded-lg p-1.5
                                text-[#8296A7]
                                hover:bg-[#F1F5F9]
                            "
                        >
                            <X size={17} />
                        </button>
                    </div>

                    <div
                        className="
                            mt-2 flex items-center
                            justify-between gap-2
                        "
                    >
                        <span
                            className="
                                text-[10px] font-medium
                                text-[#8DA0B0]
                            "
                        >
                            {currentView.description}
                        </span>

                        <button
                            type="button"
                            onClick={(event) => {
                                event.preventDefault();
                                event.stopPropagation();

                                onMarkAllRead?.();
                            }}
                            disabled={
                                updating ||
                                currentUnreadCount === 0
                            }
                            className="
                                flex shrink-0 items-center gap-1
                                text-[10px] font-normal
                                text-[#587C8D]
                                hover:text-[#2F416D]
                                disabled:opacity-40
                            "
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
                </div>

                {/* ====================================== */}
                {/* BODY */}
                {/* ====================================== */}

                <div
                    ref={scrollContainerRef}
                    className="
                        min-h-0 flex-1
                        overflow-y-auto
                        overscroll-contain
                        bg-white
                    "
                >
                    {/* ERROR */}

                    {error && (
                        <div
                            className="
                                mx-4 mt-3 rounded-lg
                                border border-red-100
                                bg-red-50 p-3
                            "
                        >
                            <p className="text-[11px] text-red-600">
                                {error}
                            </p>

                            {onRefresh && (
                                <button
                                    type="button"
                                    onClick={(event) => {
                                        event.stopPropagation();
                                        onRefresh();
                                    }}
                                    className="
                                        mt-1 text-[11px]
                                        text-red-600 underline
                                    "
                                >
                                    Thử lại
                                </button>
                            )}
                        </div>
                    )}

                    {/* COMPLAINT OPEN ERROR */}

                    {complaintOpenError && (
                        <div
                            role="alert"
                            className="
                                mx-4 mt-3 rounded-lg
                                border border-red-100
                                bg-red-50 p-3
                                text-[11px] text-red-600
                            "
                        >
                            {complaintOpenError}
                        </div>
                    )}

                    {/* INITIAL LOADING */}

                    {showInitialLoading && (
                        <div
                            className="
                                flex items-center
                                justify-center gap-2
                                py-16 text-[12px]
                                text-[#8DA0B0]
                            "
                        >
                            <LoaderCircle
                                size={17}
                                className="animate-spin"
                            />

                            Đang tải thông báo...
                        </div>
                    )}

                    {/* ================================== */}
                    {/* HOME VIEW */}
                    {/* ================================== */}

                    {activeView === VIEW.HOME && (
                        <>
                            <SectionHeading
                                title="Trạng thái đơn hàng"
                                subtitle="2 đơn mới nhất"
                            />

                            {recentBookingNotifications.length > 0 ? (
                                <>
                                    {recentBookingNotifications.map(
                                        (notification) => (
                                            <NotificationItem
                                                key={
                                                    notification.notificationId
                                                }
                                                notification={notification}
                                                onClick={
                                                    handleNotificationClick
                                                }
                                            />
                                        )
                                    )}

                                    <button
                                        type="button"
                                        onClick={handleBookingSeeAll}
                                        className="
                                            flex w-full items-center
                                            justify-center gap-2
                                            border-b border-[#E5EAF0]
                                            bg-white px-4 py-3
                                            text-[11px] font-medium
                                            text-[#587C8D]
                                            transition-colors
                                            hover:bg-[#F8FAFC]
                                        "
                                    >
                                        Xem thêm
                                        <ArrowRight size={14} />
                                    </button>
                                </>
                            ) : (
                                !loading && (
                                    <div
                                        className="
                                            px-4 py-7 text-center
                                            text-[11px] text-[#8DA0B0]
                                        "
                                    >
                                        Chưa có cập nhật trạng thái đơn hàng.
                                    </div>
                                )
                            )}

                            {/* OTHER NOTIFICATIONS */}

                            <SectionHeading
                                title="Thông báo khác"
                            />

                            {/* COMPLAINT */}

                            <CategoryEntry
                                icon={MessageSquareWarning}
                                title="Thông báo khiếu nại"
                                description={
                                    complaintNotifications.length > 0
                                        ? `Có ${complaintNotifications.length} khiếu nại được cập nhật`
                                        : "Xem các cập nhật về khiếu nại của bạn"
                                }
                                unreadCount={complaintUnreadCount}
                                iconClassName="
                                    border-orange-100
                                    bg-orange-50 text-orange-500
                                "
                                onClick={() => {
                                    openView(VIEW.COMPLAINT);
                                }}
                            />

                            {/* WALLET */}

                            {walletNotifications.length > 0 && (
                                <CategoryEntry
                                    icon={Wallet}
                                    title="Thông báo OceanPay"
                                    description="Các cập nhật về ví và giao dịch"
                                    unreadCount={walletUnreadCount}
                                    iconClassName="
                                        border-blue-100
                                        bg-blue-50 text-[#2F416D]
                                    "
                                    onClick={() => {
                                        openView(VIEW.WALLET);
                                    }}
                                />
                            )}

                            {/* CHAT */}

                            {chatNotifications.length > 0 && (
                                <CategoryEntry
                                    icon={MessageCircle}
                                    title="Thông báo tin nhắn"
                                    description="Các cập nhật về tin nhắn"
                                    unreadCount={chatUnreadCount}
                                    iconClassName="
                                        border-emerald-100
                                        bg-emerald-50 text-emerald-600
                                    "
                                    onClick={() => {
                                        openView(VIEW.CHAT);
                                    }}
                                />
                            )}

                            {/* SYSTEM */}

                            {systemNotifications.length > 0 && (
                                <CategoryEntry
                                    icon={Info}
                                    title="Thông báo hệ thống"
                                    description="Các cập nhật khác từ Ocean"
                                    unreadCount={systemUnreadCount}
                                    iconClassName="
                                        border-[#E5EAF0]
                                        bg-[#F3F6F9] text-[#8AA0B1]
                                    "
                                    onClick={() => {
                                        openView(VIEW.SYSTEM);
                                    }}
                                />
                            )}

                            {showEmptyHome && (
                                <EmptyNotifications
                                    description="
                                        Các cập nhật về đơn hàng,
                                        ví và khiếu nại sẽ xuất hiện tại đây.
                                    "
                                />
                            )}
                        </>
                    )}

                    {/* ================================== */}
                    {/* BOOKING NOTIFICATIONS */}
                    {/* ================================== */}

                    {activeView === VIEW.BOOKING && (
                        <>
                            {bookingNotifications.length > 0 ? (
                                <NotificationDateList
                                    notifications={bookingNotifications}
                                    onNotificationClick={
                                        handleNotificationClick
                                    }
                                />
                            ) : (
                                !loading && (
                                    <EmptyNotifications
                                        title="Chưa có thông báo đơn hàng"
                                        description="Các cập nhật trạng thái đơn hàng sẽ xuất hiện tại đây."
                                    />
                                )
                            )}
                        </>
                    )}

                    {/* ================================== */}
                    {/* COMPLAINT NOTIFICATIONS */}
                    {/* ================================== */}

                    {activeView === VIEW.COMPLAINT && (
                        <>
                            {complaintNotifications.length > 0 ? (
                                <NotificationDateList
                                    notifications={complaintNotifications}
                                    onNotificationClick={
                                        handleNotificationClick
                                    }
                                />
                            ) : (
                                !loading && (
                                    <EmptyNotifications
                                        title="Chưa có thông báo khiếu nại"
                                        description="Các cập nhật về khiếu nại của bạn sẽ xuất hiện tại đây."
                                    />
                                )
                            )}
                        </>
                    )}

                    {/* ================================== */}
                    {/* OTHER NOTIFICATIONS */}
                    {/* ================================== */}

                    {[
                        VIEW.WALLET,
                        VIEW.CHAT,
                        VIEW.SYSTEM,
                    ].includes(activeView) && (
                        <>
                            {currentNotifications.length > 0 ? (
                                <NotificationDateList
                                    notifications={currentNotifications}
                                    onNotificationClick={
                                        handleNotificationClick
                                    }
                                />
                            ) : (
                                !loading && (
                                    <EmptyNotifications />
                                )
                            )}
                        </>
                    )}
                </div>
            </div>

            {/* ========================================== */}
            {/* COMPLAINT DETAIL MODAL */}
            {/* ========================================== */}

        {selectedComplaintId != null &&
            createPortal(
                <ComplaintDetailModal
                    key={selectedComplaintId}
                    complaintId={selectedComplaintId}

                    // Truyền thông báo để tự cuộn và tô sáng
                    focusNotification={
                        selectedComplaintNotification
                    }

                    onClose={handleCloseComplaintModal}
                />,
                document.body
            )}
        </>
    );
}
