import {
    formatApiDate,
    formatApiDateTime,
    formatBookingScheduledTime,
    parseApiTimestamp,
} from "../../../utils/dateTime";

import {
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import { createPortal } from "react-dom";

import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    Bell,
    CalendarClock,
    CheckCheck,
    CheckCircle2,
    ChevronRight,
    Clock3,
    CreditCard,
    Info,
    LoaderCircle,
    MessageCircle,
    MessageSquareWarning,
    Package,
    RotateCcw,
    Star,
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
    PAYMENT_REFUND: "PAYMENT_REFUND",
    PAYMENT_BOOKING: "PAYMENT_BOOKING",
    COMPLAINT: "COMPLAINT",
    WALLET: "WALLET",
    CHAT: "CHAT",
    SYSTEM: "SYSTEM",
    REVIEW: "REVIEW",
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

    PAYMENT_REFUND: {
        title: "Thanh toán & hoàn tiền",
        description: "Các cập nhật thanh toán và hoàn tiền theo đơn",
    },

    PAYMENT_BOOKING: {
        title: "Thông báo thanh toán của đơn",
        description: "Chọn thông báo để xem phần thanh toán trong đơn",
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

    REVIEW: {
        title: "Đánh giá & phản hồi",
        description: "Phản hồi đánh giá từ nhà cung cấp",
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
// CATEGORY / TYPE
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

    if (
        type.startsWith("PAYMENT_") ||
        type.startsWith("REFUND_")
    ) {
        return "PAYMENT_REFUND";
    }

    if (type.startsWith("COMPLAINT_")) {
        return "COMPLAINT";
    }

    if (type.startsWith("BOOKING_")) {
        return "BOOKING";
    }

    if (type.startsWith("WALLET_")) {
        return "WALLET";
    }

    if (type.startsWith("CHAT_")) {
        return "CHAT";
    }

    if (type.startsWith("REVIEW_")) {
        return "REVIEW";
    }

    return "SYSTEM";
}

function isPaymentRefundNotification(notification) {
    const category = getNotificationCategory(notification);
    const type = getNotificationType(notification);

    return (
        category === "PAYMENT_REFUND" ||
        type.startsWith("PAYMENT_") ||
        type.startsWith("REFUND_")
    );
}

function isComplaintNotification(notification) {
    return (
        getNotificationCategory(notification) === "COMPLAINT" ||
        getNotificationType(notification).startsWith(
            "COMPLAINT_"
        )
    );
}

function isBookingNotification(notification) {
    if (
        isPaymentRefundNotification(notification) ||
        isComplaintNotification(notification)
    ) {
        return false;
    }

    return (
        getNotificationCategory(notification) === "BOOKING" ||
        getNotificationType(notification).startsWith(
            "BOOKING_"
        )
    );
}

// =========================================================
// REFERENCES
// =========================================================

function getBookingId(notification) {
    if (!notification) return null;

    const metadata = getMetadata(notification);

    const referenceType = String(
        notification?.referenceType || ""
    ).toUpperCase();

    if (referenceType === "BOOKING") {
        return (
            notification?.referenceId ??
            metadata.bookingId ??
            notification?.bookingId ??
            null
        );
    }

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

    const referenceType = String(
        notification?.referenceType || ""
    ).toUpperCase();

    return (
        (referenceType === "COMPLAINT"
            ? notification?.referenceId
            : null) ??
        notification?.complaintId ??
        metadata.complaintId ??
        null
    );
}

function getComplaintBookingId(notification) {
    if (!isComplaintNotification(notification)) {
        return null;
    }

    return getBookingId(notification);
}

function getBookingCode(notification) {
    const metadata = getMetadata(notification);

    const code =
        notification?.bookingCode ||
        metadata.bookingCode;

    if (code) {
        return `#${String(code).replace(/^#?(?:SO)?/i, "")}`;
    }

    const bookingId = getBookingId(notification);

    return bookingId != null
        ? `#${bookingId}`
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
function isScheduledNotification(notification) {
    const metadata = getMetadata(notification);

    return String(
        metadata.bookingType || ""
    ).toUpperCase() === "SCHEDULED";
}

// Lịch đặt trước sử dụng giờ nghiệp vụ, không đọc như timestamp UTC.
function formatScheduledTime(notification) {
    if (!isScheduledNotification(notification)) return "";

    const metadata = getMetadata(notification);
    const formatted = formatBookingScheduledTime(
        metadata.scheduledTime,
        "SCHEDULED"
    );

    return formatted === "—" ? "" : formatted;
}

// Chuẩn hóa timestamp trước khi sắp xếp sự kiện.
function getNotificationTime(notification) {
    const value =
        notification?.eventOccurredAt ||
        notification?.createdAt;

    const time = parseApiTimestamp(value);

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

const PAYMENT_TITLE_MAP = {
    PAYMENT_PENDING: "Chờ thanh toán",
    PAYMENT_SUCCESS: "Thanh toán thành công",
    PAYMENT_EXPIRED: "Hết hạn thanh toán",
    REFUND_PENDING: "Đang xử lý hoàn tiền",
    REFUND_COMPLETED: "Hoàn tiền thành công",
    REFUND_FAILED: "Hoàn tiền không thành công",
    REFUND_REVIEW_REQUIRED: "Hoàn tiền cần kiểm tra",
};


function getNotificationTitle(notification) {
    const type = getNotificationType(notification);
    const metadata = getMetadata(notification);

    if (type === "BOOKING_CANCELLED") {
        const reason = String(
            metadata.cancellationReason || ""
        ).trim().toUpperCase();

        // Giữ nguyên thông báo đặc biệt hiện tại.
        if (reason === "PAYMENT_TIMEOUT") {
            return "Đơn tự động hủy do hết hạn thanh toán";
        }

        if (reason === "PROVIDER_RESPONSE_TIMEOUT") {
            return "Đơn tự động hủy do nhà cung cấp không phản hồi";
        }

        // Phân biệt đặt lịch trước và đặt ngay.
        const scheduled = isScheduledNotification(notification);

        const subject = scheduled
            ? "lịch hẹn"
            : "đơn đặt dịch vụ";

        // Lấy thông tin người hủy từ metadata.
        // Ví dụ: CUSTOMER:123 -> CUSTOMER
        const cancelledBy = String(
            metadata.cancelledBy || ""
        ).trim().toUpperCase();

        const actor = cancelledBy.split(":", 2)[0];

        switch (actor) {
            case "CUSTOMER":
                return `Bạn đã hủy ${subject}`;

            case "PROVIDER":
                return `Nhà cung cấp đã hủy ${subject} của bạn`;

            case "ADMIN":
                return `Quản trị viên đã hủy ${subject} của bạn`;

            case "SYSTEM":
                return `Hệ thống đã hủy ${subject} của bạn`;

            default:
                break;
        }

        // Tương thích thông báo cũ chưa có cancelledBy.
        if (
            reason === "CUSTOMER_CANCELLED" ||
            reason === "PROVIDER_LATE"
        ) {
            return `Bạn đã hủy ${subject}`;
        }

        // Giữ tiêu đề backend cho các trường hợp còn lại.
        return notification?.title || (
            scheduled
                ? "Lịch hẹn đã bị hủy"
                : "Đơn đặt dịch vụ đã bị hủy"
        );
    }


    if (isBookingNotification(notification)) {
        return (
            notification?.title ||
            BOOKING_TITLE_MAP[type] ||
            "Thông báo đơn dịch vụ"
        );
    }

    return (
        PAYMENT_TITLE_MAP[type] ||
        COMPLAINT_TITLE_MAP[type] ||
        notification?.title ||
        "Thông báo mới"
    );
}


function getNotificationReferenceLabel(notification) {
    if (isPaymentRefundNotification(notification)) {
        const bookingId = getBookingId(notification);

        return bookingId != null
            ? `Đơn hàng #${bookingId}`
            : "Thanh toán & hoàn tiền";
    }

    if (isComplaintNotification(notification)) {
        const bookingId =
            getComplaintBookingId(notification);

        const complaintId =
            getComplaintId(notification);

        if (bookingId != null) {
            return `Đơn hàng #${bookingId}`;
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

    if (category === "REVIEW") {
        const bookingId = getBookingId(notification);

        return bookingId != null
            ? `Đơn hàng #${bookingId}`
            : "Đánh giá & phản hồi";
    }
    if (category === "WALLET") {
        return "Ví OceanPay";
    }

    if (category === "CHAT") {
        return "Tin nhắn";
    }

    return "Thông báo Ocean";
}

// =========================================================
// GROUP BOOKING NOTIFICATIONS
// =========================================================

function groupBookingNotifications(notifications) {
    const groups = new Map();
    const ungrouped = [];

    notifications.forEach((notification) => {
        if (!isBookingNotification(notification)) {
            return;
        }

        const bookingId = getBookingId(notification);

        if (bookingId == null) {
            ungrouped.push(notification);
            return;
        }

        const key = String(bookingId);

        if (!groups.has(key)) {
            groups.set(key, []);
        }

        groups.get(key).push(notification);
    });

    const grouped = [];

    groups.forEach((items, bookingId) => {
        const sorted = [...items].sort(sortNewestFirst);
        const latest = sorted[0];

        const unreadItems = sorted.filter(
            (item) => item.isRead === false
        );

        const detail =
            sorted.find(
                (item) =>
                    getImageUrl(item) ||
                    getServiceName(item) ||
                    getPackageName(item)
            ) || latest;

        grouped.push({
            ...latest,

            bookingId: Number(bookingId),

            bookingCode:
                latest.bookingCode ||
                detail.bookingCode ||
                `SO${bookingId}`,

            metadata: {
                ...getMetadata(detail),
                ...getMetadata(latest),
            },

            serviceName:
                getServiceName(latest) ||
                getServiceName(detail),

            packageName:
                getPackageName(latest) ||
                getPackageName(detail),

            serviceImage:
                latest.serviceImage ||
                latest.serviceImageUrl ||
                detail.serviceImage ||
                detail.serviceImageUrl,

            title: getNotificationTitle(latest),

            isRead: unreadItems.length === 0,

            groupNotificationIds: sorted
                .map((item) => item.notificationId)
                .filter((id) => id != null),

            groupUnreadNotificationIds: unreadItems
                .map((item) => item.notificationId)
                .filter((id) => id != null),

            groupCount: sorted.length,
        });
    });

    return [
        ...grouped,
        ...ungrouped,
    ].sort(sortNewestFirst);
}

// =========================================================
// GROUP COMPLAINT NOTIFICATIONS
// =========================================================

function groupComplaintNotifications(notifications) {
    const groups = new Map();
    const ungrouped = [];

    notifications.forEach((notification) => {
        if (!isComplaintNotification(notification)) {
            return;
        }

        const complaintId =
            getComplaintId(notification);

        if (
            complaintId == null ||
            String(complaintId).trim() === ""
        ) {
            ungrouped.push(notification);
            return;
        }

        const key = String(complaintId);

        if (!groups.has(key)) {
            groups.set(key, []);
        }

        groups.get(key).push(notification);
    });

    const grouped = [];

    groups.forEach((items, complaintId) => {
        const sorted = [...items].sort(sortNewestFirst);
        const latest = sorted[0];

        const unreadItems = sorted.filter(
            (item) => item.isRead === false
        );

        const detail =
            sorted.find(
                (item) =>
                    getServiceName(item) &&
                    getPackageName(item)
            ) ||
            sorted.find(
                (item) =>
                    getServiceName(item) ||
                    getPackageName(item)
            ) ||
            latest;

        grouped.push({
            ...latest,

            latestNotification: latest,

            complaintId:
                latest.complaintId ?? complaintId,

            metadata: {
                ...getMetadata(detail),
                ...getMetadata(latest),
                complaintId,
            },

            serviceName:
                getServiceName(latest) ||
                getServiceName(detail),

            packageName:
                getPackageName(latest) ||
                getPackageName(detail),

            serviceImage:
                latest.serviceImage ||
                latest.serviceImageUrl ||
                detail.serviceImage ||
                detail.serviceImageUrl ||
                null,

            title: getNotificationTitle(latest),

            isRead: unreadItems.length === 0,

            groupNotificationIds: sorted
                .map((item) => item.notificationId)
                .filter((id) => id != null),

            groupUnreadNotificationIds: unreadItems
                .map((item) => item.notificationId)
                .filter((id) => id != null),

            groupCount: sorted.length,
        });
    });

    return [
        ...grouped,
        ...ungrouped,
    ].sort(sortNewestFirst);
}

// =========================================================
// GROUP PAYMENT & REFUND BY BOOKING
// =========================================================

function groupPaymentRefundNotifications(notifications) {
    const groups = new Map();
    const ungrouped = [];

    notifications.forEach((notification) => {
        if (!isPaymentRefundNotification(notification)) {
            return;
        }

        const bookingId = getBookingId(notification);

        if (
            bookingId == null ||
            String(bookingId).trim() === ""
        ) {
            ungrouped.push(notification);
            return;
        }

        const key = String(bookingId);

        if (!groups.has(key)) {
            groups.set(key, []);
        }

        groups.get(key).push(notification);
    });

    const grouped = [];

    groups.forEach((items, bookingId) => {
        const sorted = [...items].sort(sortNewestFirst);

        const latest = sorted[0];

        const unreadItems = sorted.filter(
            (item) => item.isRead === false
        );

        const detail =
            sorted.find(
                (item) =>
                    getServiceName(item) ||
                    getPackageName(item) ||
                    getImageUrl(item)
            ) || latest;

        grouped.push({
            ...latest,

            latestNotification: latest,

            category: "PAYMENT_REFUND",

            referenceType: "BOOKING",

            referenceId: Number(bookingId),

            bookingId: Number(bookingId),

            metadata: {
                ...getMetadata(detail),
                ...getMetadata(latest),
                bookingId: Number(bookingId),
            },

            serviceName:
                getServiceName(latest) ||
                getServiceName(detail),

            packageName:
                getPackageName(latest) ||
                getPackageName(detail),

            serviceImage:
                latest.serviceImage ||
                latest.serviceImageUrl ||
                detail.serviceImage ||
                detail.serviceImageUrl ||
                null,

            title: getNotificationTitle(latest),

            isRead: unreadItems.length === 0,

            groupNotificationIds: sorted
                .map((item) => item.notificationId)
                .filter((id) => id != null),

            groupUnreadNotificationIds: unreadItems
                .map((item) => item.notificationId)
                .filter((id) => id != null),

            groupCount: sorted.length,

            paymentEvents: [...sorted].reverse(),
        });
    });

    return [
        ...grouped,
        ...ungrouped,
    ].sort(sortNewestFirst);
}

// =========================================================
// GROUP BY DATE
// =========================================================

function groupNotificationsByDate(notifications) {
    const groups = new Map();

    notifications.forEach((notification) => {
        const date = formatDate(
            notification?.eventOccurredAt || notification?.createdAt
        );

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
// BOOKING SERVICE LOOKUP
// =========================================================

function buildBookingServiceLookup(notifications) {
    const lookup = new Map();

    [...notifications]
        .filter(isBookingNotification)
        .sort(sortNewestFirst)
        .forEach((notification) => {
            const bookingId =
                getBookingId(notification);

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

                serviceImage:
                    existing.serviceImage ||
                    getImageUrl(notification),
            });
        });

    return lookup;
}

function enrichNotificationsWithBooking(
    notifications,
    bookingLookup
) {
    return notifications.map((notification) => {
        const bookingId = getBookingId(notification);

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

            serviceImage:
                getImageUrl(notification) ||
                bookingInfo?.serviceImage ||
                null,
        };
    });
}

// =========================================================
// PAYMENT ICON
// =========================================================


function PaymentNotificationIcon({ notification }) {
    const type = getNotificationType(notification);

    const baseClass = `
        flex h-[86px] w-[86px]
        shrink-0 items-center justify-center
        rounded-lg border
    `;

    // =====================================================
    // 1. HOÀN TIỀN THÀNH CÔNG - ICON WALLET
    // =====================================================

    if (type === "REFUND_COMPLETED") {
        return (
            <div
                className={`
                    ${baseClass}
                    border-[#E3ECF8]
                    bg-[#F0F5FC]
                    text-[#2F416D]
                `}
            >
                <Wallet
                    size={33}
                    strokeWidth={1.7}
                />
            </div>
        );
    }

    // =====================================================
    // 2. THANH TOÁN THÀNH CÔNG - GIỮ DẤU TÍCH XANH
    // =====================================================

    if (type === "PAYMENT_SUCCESS") {
        return (
            <div
                className={`
                    ${baseClass}
                    border-emerald-100
                    bg-emerald-50
                    text-emerald-600
                `}
            >
                <CheckCircle2
                    size={33}
                    strokeWidth={1.7}
                />
            </div>
        );
    }

    // =====================================================
    // 3. THANH TOÁN HẾT HẠN / HOÀN TIỀN LỖI
    // =====================================================

    if (
        type === "PAYMENT_EXPIRED" ||
        type === "REFUND_FAILED" ||
        type === "REFUND_REVIEW_REQUIRED"
    ) {
        return (
            <div
                className={`
                    ${baseClass}
                    border-red-100
                    bg-red-50
                    text-red-500
                `}
            >
                <AlertCircle
                    size={33}
                    strokeWidth={1.7}
                />
            </div>
        );
    }

    // =====================================================
    // 4. ĐANG CHỜ THANH TOÁN / HOÀN TIỀN
    // =====================================================

    if (
        type === "PAYMENT_PENDING" ||
        type === "REFUND_PENDING"
    ) {
        return (
            <div
                className={`
                    ${baseClass}
                    border-amber-100
                    bg-amber-50
                    text-amber-600
                `}
            >
                <Clock3
                    size={33}
                    strokeWidth={1.7}
                />
            </div>
        );
    }

    // =====================================================
    // 5. ICON MẶC ĐỊNH
    // =====================================================

    return (
        <div
            className={`
                ${baseClass}
                border-blue-100
                bg-blue-50
                text-[#2F416D]
            `}
        >
            <CreditCard
                size={31}
                strokeWidth={1.7}
            />
        </div>
    );
}


// =========================================================
// NOTIFICATION IMAGE
// =========================================================

function NotificationImage({ notification }) {
    const category =
        getNotificationCategory(notification);

    const src = getImageUrl(notification);

    const [failedSrc, setFailedSrc] =
        useState(null);

    const baseClass = `
        flex h-[86px] w-[86px]
        shrink-0 items-center justify-center
        rounded-lg border
    `;

    if (isPaymentRefundNotification(notification)) {
        if (src && failedSrc !== src) {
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

        return (
            <PaymentNotificationIcon
                notification={notification}
            />
        );
    }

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
    if (category === "REVIEW") {
        return (
            <div
                className={`
                    ${baseClass}
                    border-amber-100
                    bg-amber-50
                    text-amber-600
                `}
            >
                <Star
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
                <Wallet
                    size={29}
                    strokeWidth={1.6}
                />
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
                <MessageCircle
                    size={29}
                    strokeWidth={1.6}
                />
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
                <Info
                    size={29}
                    strokeWidth={1.6}
                />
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
                <Package
                    size={28}
                    strokeWidth={1.6}
                />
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

function getBookingAction(notification) {
    if (!isBookingNotification(notification)) {
        return null;
    }

    const type = getNotificationType(notification);

    const metadata = getMetadata(notification);

    const actionRequired =
        notification?.actionRequired === true;

    const actionStatus = String(
        notification?.actionStatus ??
        metadata?.actionStatus ??
        ""
    )
        .trim()
        .toUpperCase();

    if (
        !actionRequired ||
        actionStatus !== "PENDING"
    ) {
        return null;
    }

    if (type === "BOOKING_ARRIVAL_CONFIRMING") {
        return {
            label: "Đã gặp",
            focusSection: "ARRIVAL_CONFIRMATION",
        };
    }

    if (type === "BOOKING_COMPLETION_CONFIRMING") {
        return {
            label: "Xác nhận",
            focusSection: "COMPLETION_CONFIRMATION",
        };
    }

    return null;
}
// =========================================================
// NOTIFICATION ITEM
// =========================================================

function NotificationItem({
    notification,
    onClick,
    onActionClick,
}) {
    const isUnread =
        notification?.isRead === false;

    const bookingAction = getBookingAction(notification);

    const isBooking =
        isBookingNotification(notification);

    const isComplaint =
        isComplaintNotification(notification);

    const isPayment =
        isPaymentRefundNotification(notification);

    const serviceName =
        getServiceName(notification);

    const packageName =
        getPackageName(notification);

    const scheduledTime =
        formatScheduledTime(notification);


    const showScheduledTime =
        isBookingNotification(notification) &&
        Boolean(scheduledTime) &&
        [
            "BOOKING_CREATED",
            "BOOKING_CONFIRMED",
            "BOOKING_REMINDER_12H",
            "BOOKING_REMINDER_4H",
            "BOOKING_REMINDER_SOON",
            "BOOKING_REMINDER_TOMORROW",
        ].includes(getNotificationType(notification));


    const title =
        getNotificationTitle(notification);

    const referenceLabel =
        getNotificationReferenceLabel(notification);

    const content =
        notification?.content ||
        notification?.body ||
        notification?.message ||
        "";

    const showReminderPolicy =
        isBooking &&
        getNotificationType(notification) ===
        "BOOKING_REMINDER_4H" &&
        Boolean(content);

    // Giữ giao diện gọn giống Booking / Complaint.
    const showContent =
        !isBooking &&
        !isComplaint &&
        !isPayment &&
        Boolean(content);

    const handleItemClick = (event) => {
        event.preventDefault();
        event.stopPropagation();

        onClick?.(notification);
    };

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={handleItemClick}
            onKeyDown={(event) => {
                if (event.target !== event.currentTarget) return;
                if (event.key === "Enter" || event.key === " ") handleItemClick(event);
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
                <NotificationImage
                    notification={notification}
                />

                <div className="min-w-0 flex-1">
                    {/* REFERENCE */}

                    <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="truncate text-[10px] font-bold text-[#587C8D]">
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

                    {/* TITLE */}

                    <div className="flex items-start gap-1">
                        <h4
                            className={`
                                min-w-0 flex-1
                                text-[13px] leading-[19px]
                                text-[#2F416D]
                                ${isUnread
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

                    {/* SERVICE */}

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

                    {/* SCHEDULED BOOKING TIME */}

                    {showScheduledTime && (
                        <p
                            className="
                                mt-1 flex items-center gap-1
                                text-[11px] font-medium
                                text-[#587C8D]
                            "
                        >
                            <CalendarClock size={12} className="shrink-0" />

                            <span className="truncate">
                                Lịch hẹn: {scheduledTime}
                            </span>
                        </p>
                    )}

                    {/* REMINDER 4H - CANCELLATION POLICY */}

                    {showReminderPolicy && (
                        <p
                            className="
                                mt-1 text-[10px]
                                leading-[15px]
                                text-[#7890A3]
                            "
                        >
                            {content}
                        </p>
                    )}

                    {/* COMPLAINT FALLBACK */}

                    {isComplaint && !serviceName && (
                        <p className="mt-0.5 truncate text-[11px] text-[#7890A3]">
                            {getComplaintBookingId(notification) != null
                                ? `Dịch vụ của đơn #SO${getComplaintBookingId(notification)}`
                                : "Thông tin dịch vụ đang cập nhật"}
                        </p>
                    )}

                    {/* PAYMENT SUMMARY */}

                    {isPayment &&
                        !serviceName &&
                        !packageName &&
                        Boolean(content) && (
                            <p className="mt-1 line-clamp-2 text-[11px] leading-[17px] text-[#7890A3]">
                                {content}
                            </p>
                        )}

                    {/* OTHER CONTENT */}

                    {showContent && (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-[17px] text-[#7890A3]">
                            {content}
                        </p>
                    )}

                    {/* TIME + ACTION: on the same line, aligned to the right */}
                    <div className="mt-1.5 flex min-w-0 items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1 text-[10px] text-[#9AAABA]">
                            <Clock3 size={11} className="shrink-0" />
                            <span className="truncate">
                                {formatTime(notification?.eventOccurredAt || notification?.createdAt)}
                            </span>
                        </div>

                        {bookingAction && (
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    onActionClick?.(notification, bookingAction.focusSection);
                                }}
                                className="inline-flex h-7 shrink-0 items-center justify-center rounded-full bg-[#2F416D] px-3 text-[10px] font-semibold text-white transition-colors hover:bg-[#24365C] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2F416D]"
                                aria-label={bookingAction.focusSection === "ARRIVAL_CONFIRMATION" ? "Mở xác nhận đã gặp nhân viên" : "Mở kiểm tra và xác nhận hoàn thành dịch vụ"}
                            >
                                {bookingAction.label}
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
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
    return (
        <button
            type="button"
            onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();

                onClick?.();
            }}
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
                    <Icon
                        size={27}
                        strokeWidth={1.6}
                    />
                </div>

                <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                        <h4 className="text-[13px] font-medium text-[#2F416D]">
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

                    <p className="mt-1 text-[11px] leading-[17px] text-[#7890A3]">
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
// SECTION HEADING
// =========================================================

function SectionHeading({
    title,
    subtitle,
}) {
    return (
        <div
            className="
                flex items-center justify-between gap-2
                border-y border-[#EFF2F5]
                bg-[#F8FAFC] px-4 py-2.5
            "
        >
            <span className="text-[12px] font-semibold text-[#2F416D]">
                {title}
            </span>

            {subtitle && (
                <span className="text-[10px] text-[#8DA0B0]">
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
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-3 rounded-full bg-[#F1F5F9] p-4">
                <Bell
                    size={23}
                    className="text-[#8DA0B0]"
                />
            </div>

            <p className="text-[13px] font-medium text-[#2F416D]">
                {title}
            </p>

            <p className="mt-1 max-w-[300px] text-[11px] leading-[18px] text-[#8DA0B0]">
                {description}
            </p>
        </div>
    );
}

// =========================================================
// DATE LIST
// =========================================================

function NotificationDateList({
    notifications,
    onNotificationClick,
    onActionClick,
}) {
    const sections = useMemo(
        () => groupNotificationsByDate(notifications),
        [notifications]
    );

    return (
        <>
            {sections.map((section) => (
                <div key={section.title}>
                    <div className="sticky top-0 z-[1] border-y border-[#EFF2F5] bg-[#F8FAFC] px-4 py-2 text-[10px] font-medium text-[#7890A3]">
                        {section.title}
                    </div>

                    {section.notifications.map(
                        (notification, index) => (
                            <NotificationItem
                                key={
                                    notification.notificationId ??
                                    index
                                }
                                notification={notification}
                                onClick={onNotificationClick}
                                onActionClick={onActionClick}
                            />
                        )
                    )}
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

    const [activeView, setActiveView] =
        useState(VIEW.HOME);

    const [selectedPaymentBookingId, setSelectedPaymentBookingId] = useState(null);

    const [
        selectedComplaintId,
        setSelectedComplaintId,
    ] = useState(null);

    const [
        selectedComplaintNotification,
        setSelectedComplaintNotification,
    ] = useState(null);

    const [
        complaintOpenError,
        setComplaintOpenError,
    ] = useState("");

    const [
        paymentOpenError,
        setPaymentOpenError,
    ] = useState("");

    const [
        locallyReadIds,
        setLocallyReadIds,
    ] = useState(() => new Set());

    const scrollContainerRef = useRef(null);

    const previousIsOpenRef = useRef(isOpen);

    // =====================================================
    // RESET VIEW WHEN REOPEN
    // =====================================================

    useEffect(() => {
        if (
            isOpen &&
            !previousIsOpenRef.current
        ) {
            setActiveView(VIEW.HOME);
            setSelectedPaymentBookingId(null);

            setComplaintOpenError("");
            setPaymentOpenError("");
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
    // LOCALLY READ
    // =====================================================

    const visibleNotifications = useMemo(
        () =>
            notifications.map((notification) =>
                locallyReadIds.has(
                    String(notification.notificationId)
                )
                    ? {
                        ...notification,
                        isRead: true,
                    }
                    : notification
            ),
        [notifications, locallyReadIds]
    );

    // =====================================================
    // CLASSIFY
    // =====================================================

    const bookingRawNotifications = useMemo(
        () =>
            visibleNotifications.filter(
                isBookingNotification
            ),
        [visibleNotifications]
    );

    const paymentRawNotifications = useMemo(
        () =>
            visibleNotifications.filter(
                isPaymentRefundNotification
            ),
        [visibleNotifications]
    );

    const complaintRawNotifications = useMemo(
        () =>
            visibleNotifications.filter(
                isComplaintNotification
            ),
        [visibleNotifications]
    );

    const walletNotifications = useMemo(
        () =>
            visibleNotifications
                .filter(
                    (item) =>
                        getNotificationCategory(item) ===
                        "WALLET"
                )
                .sort(sortNewestFirst),
        [visibleNotifications]
    );

    const chatNotifications = useMemo(
        () =>
            visibleNotifications
                .filter(
                    (item) =>
                        getNotificationCategory(item) ===
                        "CHAT"
                )
                .sort(sortNewestFirst),
        [visibleNotifications]
    );

    // Danh sách thông báo phản hồi đánh giá.
    const reviewNotifications = useMemo(
        () =>
            visibleNotifications
                .filter(
                    (item) =>
                        getNotificationCategory(item) === "REVIEW"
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
                        "PAYMENT_REFUND",
                        "COMPLAINT",
                        "WALLET",
                        "CHAT",
                        "REVIEW",
                    ].includes(category);
                })
                .sort(sortNewestFirst),
        [visibleNotifications]
    );

    // =====================================================
    // BOOKING GROUPS
    // =====================================================

    const bookingNotifications = useMemo(
        () =>
            groupBookingNotifications(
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
    // SERVICE LOOKUP
    // =====================================================

    const bookingLookup = useMemo(
        () =>
            buildBookingServiceLookup(
                bookingRawNotifications
            ),
        [bookingRawNotifications]
    );

    // =====================================================
    // COMPLAINT GROUPS
    // =====================================================

    const complaintNotifications = useMemo(() => {
        const enriched =
            enrichNotificationsWithBooking(
                complaintRawNotifications,
                bookingLookup
            );

        return groupComplaintNotifications(enriched);
    }, [
        complaintRawNotifications,
        bookingLookup,
    ]);

    // =====================================================
    // PAYMENT & REFUND: GROUP BY BOOKING
    // =====================================================

    const paymentNotifications = useMemo(() => {
        const enriched = enrichNotificationsWithBooking(
            paymentRawNotifications,
            bookingLookup
        );
        return groupPaymentRefundNotifications(enriched);
    }, [paymentRawNotifications, bookingLookup]);

    const selectedPaymentEvents = useMemo(() => {
        const group = paymentNotifications.find(
            (item) => String(getBookingId(item)) === String(selectedPaymentBookingId)
        );
        return [...(group?.paymentEvents || [])].sort(sortNewestFirst);
    }, [paymentNotifications, selectedPaymentBookingId]);

    // =====================================================
    // UNREAD COUNTS
    // =====================================================

    const countUnread = (items) =>
        items.filter(
            (item) => item.isRead === false
        ).length;

    const paymentUnreadCount =
        countUnread(paymentNotifications);

    const complaintUnreadCount =
        countUnread(complaintRawNotifications);

    const walletUnreadCount =
        countUnread(walletNotifications);

    const chatUnreadCount =
        countUnread(chatNotifications);

    const reviewUnreadCount =
        countUnread(reviewNotifications);

    const systemUnreadCount =
        countUnread(systemNotifications);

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

    const currentViewTitle = activeView === VIEW.PAYMENT_BOOKING
        ? `Thanh toán & hoàn tiền · Đơn #SO${selectedPaymentBookingId}`
        : currentView.title;

    const currentNotifications = useMemo(() => {
        switch (activeView) {
            case VIEW.BOOKING:
                return bookingNotifications;

            case VIEW.PAYMENT_REFUND:
                return paymentNotifications;

            case VIEW.PAYMENT_BOOKING:
                return selectedPaymentEvents;

            case VIEW.COMPLAINT:
                return complaintNotifications;

            case VIEW.WALLET:
                return walletNotifications;

            case VIEW.CHAT:
                return chatNotifications;

            case VIEW.REVIEW:
                return reviewNotifications;

            case VIEW.SYSTEM:
                return systemNotifications;

            default:
                return [];
        }
    }, [
        activeView,
        bookingNotifications,
        paymentNotifications,
        selectedPaymentEvents,
        complaintNotifications,
        walletNotifications,
        chatNotifications,
        reviewNotifications,
        systemNotifications,
    ]);

    // =====================================================
    // NAVIGATION
    // =====================================================

    const openView = (view) => {
        setComplaintOpenError("");
        setPaymentOpenError("");
        setSelectedPaymentBookingId(null);
        setActiveView(view);
    };

    const goBack = (event) => {
        event?.preventDefault();
        event?.stopPropagation();
        if (activeView === VIEW.PAYMENT_BOOKING) {
            setActiveView(VIEW.PAYMENT_REFUND);
            setSelectedPaymentBookingId(null);
        } else {
            setActiveView(VIEW.HOME);
        }
        setComplaintOpenError("");
        setPaymentOpenError("");
    };

    const handleClose = (event) => {
        event?.preventDefault();
        event?.stopPropagation();

        setActiveView(VIEW.HOME);
        setSelectedPaymentBookingId(null);

        setComplaintOpenError("");
        setPaymentOpenError("");

        onClose?.();
    };

    // =====================================================
    // MARK GROUP AS READ
    // =====================================================

    const markGroupRead = (notification) => {
        const unreadIds = Array.isArray(
            notification.groupUnreadNotificationIds
        )
            ? notification.groupUnreadNotificationIds
            : notification.isRead === false &&
                notification.notificationId != null
                ? [notification.notificationId]
                : [];

        if (unreadIds.length === 0) {
            return;
        }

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

            const failures = results.filter(
                (result) =>
                    result.status === "rejected"
            );

            if (failures.length > 0) {
                console.error(
                    "MARK NOTIFICATION GROUP READ ERROR:",
                    failures
                );
            }

            try {
                await onRefresh?.();
            } catch (refreshError) {
                console.error(
                    "REFRESH NOTIFICATIONS ERROR:",
                    refreshError
                );
            }
        })();
    };

    // =====================================================
    // CLICK NOTIFICATION
    // =====================================================

    const handleNotificationClick = (notification) => {
        if (!notification) return;

        // =============================================
        // COMPLAINT
        // =============================================

        if (isComplaintNotification(notification)) {
            const actualNotification =
                notification.latestNotification ||
                notification;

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

            setSelectedComplaintNotification(
                actualNotification
            );

            setSelectedComplaintId(complaintId);

            markGroupRead(notification);

            return;
        }

        // =============================================
        // PAYMENT & REFUND: OPEN BOOKING PAYMENT SECTION
        // =============================================
        if (isPaymentRefundNotification(notification)) {
            const rawBookingId = getBookingId(notification);
            const bookingId = Number(rawBookingId);
            if (rawBookingId == null || String(rawBookingId).trim() === "" ||
                !Number.isSafeInteger(bookingId) || bookingId <= 0) {
                setPaymentOpenError("Không xác định được đơn hàng cần xem.");
                return;
            }
            setPaymentOpenError("");

            // Each booking shows its most recent payment/refund notification only.
            // Click the grouped item to open Booking Detail directly.
            const latestNotification = notification.latestNotification || notification;
            markGroupRead(notification);
            onNotificationClick?.({
                ...latestNotification,
                bookingId,
                referenceType: "BOOKING",
                referenceId: bookingId,
                category: "PAYMENT_REFUND",
                actionType: "OPEN_BOOKING_PAYMENT",
                focusSection: "PAYMENT",
                focusNotificationId: latestNotification.notificationId ?? null,
            });
            return;
        }

        // =============================================
        // BOOKING / WALLET / OTHERS
        // =============================================

        onNotificationClick?.(notification);
    };

    const handleBookingActionClick = (notification, focusSection) => {
        if (!notification || !isBookingNotification(notification)) return;
        const bookingId = Number(getBookingId(notification));
        if (!Number.isSafeInteger(bookingId) || bookingId <= 0) return;

        markGroupRead(notification);
        onNotificationClick?.({
            ...notification,
            bookingId,
            referenceType: "BOOKING",
            referenceId: bookingId,
            focusSection,
            fromNotification: true,
        });
    };

    // =====================================================
    // CLOSE COMPLAINT MODAL
    // =====================================================

    const handleCloseComplaintModal = () => {
        setSelectedComplaintId(null);
        setSelectedComplaintNotification(null);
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
            {/* =========================================
                SIDEBAR
            ========================================= */}

            <div
                ref={sidebarRef}
                role="dialog"
                aria-label={currentViewTitle}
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

                    ${isOpen
                        ? "translate-x-0"
                        : "translate-x-full"
                    }
                `}
            >
                {/* =====================================
                    HEADER
                ===================================== */}

                <div className="shrink-0 border-b border-[#E5EAF0] bg-white px-4 py-3.5">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2">
                            {activeView !== VIEW.HOME ? (
                                <button
                                    type="button"
                                    onClick={goBack}
                                    aria-label="Quay về thông báo"
                                    title="Quay về thông báo"
                                    className="-ml-1 rounded-lg p-1.5 text-[#587C8D] hover:bg-[#F1F5F9]"
                                >
                                    <ArrowLeft size={18} />
                                </button>
                            ) : (
                                <Bell
                                    size={19}
                                    className="shrink-0 text-[#2F416D]"
                                />
                            )}

                            <h3 className="truncate text-[16px] font-bold text-[#2F416D]">
                                {currentViewTitle}
                            </h3>

                            {activeView === VIEW.HOME &&
                                currentUnreadCount > 0 && (
                                    <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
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
                            className="shrink-0 rounded-lg p-1.5 text-[#8296A7] hover:bg-[#F1F5F9]"
                        >
                            <X size={17} />
                        </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[10px] font-medium text-[#8DA0B0]">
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
                </div>

                {/* =====================================
                    BODY
                ===================================== */}

                <div
                    ref={scrollContainerRef}
                    className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-white"
                >
                    {/* ERROR */}

                    {error && (
                        <div className="mx-4 mt-3 rounded-lg border border-red-100 bg-red-50 p-3">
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
                                    className="mt-1 text-[11px] text-red-600 underline"
                                >
                                    Thử lại
                                </button>
                            )}
                        </div>
                    )}

                    {/* COMPLAINT ERROR */}

                    {complaintOpenError && (
                        <div
                            role="alert"
                            className="mx-4 mt-3 rounded-lg border border-red-100 bg-red-50 p-3 text-[11px] text-red-600"
                        >
                            {complaintOpenError}
                        </div>
                    )}

                    {/* PAYMENT ERROR */}

                    {paymentOpenError && (
                        <div
                            role="alert"
                            className="mx-4 mt-3 rounded-lg border border-red-100 bg-red-50 p-3 text-[11px] text-red-600"
                        >
                            {paymentOpenError}
                        </div>
                    )}

                    {/* INITIAL LOADING */}

                    {showInitialLoading && (
                        <div className="flex items-center justify-center gap-2 py-16 text-[12px] text-[#8DA0B0]">
                            <LoaderCircle
                                size={17}
                                className="animate-spin"
                            />

                            Đang tải thông báo...
                        </div>
                    )}

                    {/* =================================
                        HOME
                    ================================= */}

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
                                                onActionClick={handleBookingActionClick}
                                            />
                                        )
                                    )}

                                    <button
                                        type="button"
                                        onClick={(event) => {
                                            event.preventDefault();
                                            event.stopPropagation();

                                            openView(VIEW.BOOKING);
                                        }}
                                        className="flex w-full items-center justify-center gap-2 border-b border-[#E5EAF0] bg-white px-4 py-3 text-[11px] font-medium text-[#587C8D] hover:bg-[#F8FAFC]"
                                    >
                                        Xem thêm
                                        <ArrowRight size={14} />
                                    </button>
                                </>
                            ) : (
                                !loading && (
                                    <div className="px-4 py-7 text-center text-[11px] text-[#8DA0B0]">
                                        Chưa có cập nhật trạng thái đơn hàng.
                                    </div>
                                )
                            )}

                            {/* OTHER CATEGORIES */}

                            <SectionHeading
                                title="Thông báo khác"
                            />

                            {/* PAYMENT & REFUND */}

                            <CategoryEntry
                                icon={CreditCard}
                                title="Thanh toán & hoàn tiền"
                                description={
                                    paymentNotifications.length > 0
                                        ? `Có ${paymentNotifications.length} đơn có cập nhật thanh toán`
                                        : "Xem các cập nhật thanh toán và hoàn tiền"
                                }
                                unreadCount={
                                    paymentUnreadCount
                                }
                                iconClassName="
                                    border-emerald-100
                                    bg-emerald-50 text-emerald-600
                                "
                                onClick={() =>
                                    openView(
                                        VIEW.PAYMENT_REFUND
                                    )
                                }
                            />

                            {/* REVIEW & REPLY */}

                            <CategoryEntry
                                icon={Star}
                                title="Đánh giá & phản hồi"
                                description={
                                    reviewNotifications.length > 0
                                        ? `Có ${reviewNotifications.length} thông báo phản hồi`
                                        : "Xem phản hồi đánh giá từ nhà cung cấp"
                                }
                                unreadCount={reviewUnreadCount}
                                iconClassName="
                                    border-amber-100
                                    bg-amber-50
                                    text-amber-600
                                "
                                onClick={() => openView(VIEW.REVIEW)}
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
                                unreadCount={
                                    complaintUnreadCount
                                }
                                iconClassName="
                                    border-orange-100
                                    bg-orange-50 text-orange-500
                                "
                                onClick={() =>
                                    openView(VIEW.COMPLAINT)
                                }
                            />

                            {/* WALLET */}

                            {walletNotifications.length > 0 && (
                                <CategoryEntry
                                    icon={Wallet}
                                    title="Thông báo OceanPay"
                                    description="Các cập nhật về ví và giao dịch"
                                    unreadCount={
                                        walletUnreadCount
                                    }
                                    iconClassName="
                                        border-blue-100
                                        bg-blue-50 text-[#2F416D]
                                    "
                                    onClick={() =>
                                        openView(VIEW.WALLET)
                                    }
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
                                    onClick={() =>
                                        openView(VIEW.CHAT)
                                    }
                                />
                            )}

                            {/* SYSTEM */}

                            {systemNotifications.length > 0 && (
                                <CategoryEntry
                                    icon={Info}
                                    title="Thông báo hệ thống"
                                    description="Các cập nhật khác từ Ocean"
                                    unreadCount={
                                        systemUnreadCount
                                    }
                                    iconClassName="
                                        border-[#E5EAF0]
                                        bg-[#F3F6F9] text-[#8AA0B1]
                                    "
                                    onClick={() =>
                                        openView(VIEW.SYSTEM)
                                    }
                                />
                            )}

                            {showEmptyHome && (
                                <EmptyNotifications
                                    description="Các cập nhật về đơn hàng, thanh toán và khiếu nại sẽ xuất hiện tại đây."
                                />
                            )}
                        </>
                    )}

                    {/* =================================
                        BOOKING
                    ================================= */}

                    {activeView === VIEW.BOOKING && (
                        <>
                            {bookingNotifications.length > 0 ? (
                                <NotificationDateList
                                    notifications={
                                        bookingNotifications
                                    }
                                    onNotificationClick={
                                        handleNotificationClick
                                    }
                                    onActionClick={handleBookingActionClick}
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

                    {/* =================================
                        PAYMENT & REFUND
                    ================================= */}

                    {activeView === VIEW.PAYMENT_REFUND && (
                        <>
                            {paymentNotifications.length > 0 ? (
                                <NotificationDateList
                                    notifications={
                                        paymentNotifications
                                    }
                                    onNotificationClick={
                                        handleNotificationClick
                                    }
                                    onActionClick={handleBookingActionClick}
                                />
                            ) : (
                                !loading && (
                                    <EmptyNotifications
                                        title="Chưa có thông báo thanh toán"
                                        description="Thông báo thanh toán và hoàn tiền sẽ xuất hiện tại đây."
                                    />
                                )
                            )}
                        </>
                    )}

                    {/* =================================
                        COMPLAINT
                    ================================= */}

                    {activeView === VIEW.COMPLAINT && (
                        <>
                            {complaintNotifications.length > 0 ? (
                                <NotificationDateList
                                    notifications={
                                        complaintNotifications
                                    }
                                    onNotificationClick={
                                        handleNotificationClick
                                    }
                                    onActionClick={handleBookingActionClick}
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

                    {/* =================================
                        WALLET / CHAT / SYSTEM
                    ================================= */}

                    {[
                        VIEW.WALLET,
                        VIEW.CHAT,
                        VIEW.SYSTEM,
                        VIEW.REVIEW,
                    ].includes(activeView) && (
                            <>
                                {currentNotifications.length > 0 ? (
                                    <NotificationDateList
                                        notifications={
                                            currentNotifications
                                        }
                                        onNotificationClick={
                                            handleNotificationClick
                                        }
                                        onActionClick={handleBookingActionClick}
                                    />
                                ) : (
                                    !loading && (
                                        <EmptyNotifications />
                                    )
                                )}
                            </>
                        )}

                    {/* =================================
                        LOAD MORE
                    ================================= */}

                    {activeView !== VIEW.HOME &&
                        hasMore &&
                        onLoadMore && (
                            <button
                                type="button"
                                disabled={loadingMore}
                                onClick={() =>
                                    onLoadMore?.()
                                }
                                className="flex w-full items-center justify-center gap-2 border-t border-[#E5EAF0] px-4 py-4 text-[11px] font-medium text-[#587C8D] hover:bg-[#F8FAFC] disabled:opacity-50"
                            >
                                {loadingMore ? (
                                    <>
                                        <LoaderCircle
                                            size={14}
                                            className="animate-spin"
                                        />
                                        Đang tải thêm...
                                    </>
                                ) : (
                                    <>
                                        <RotateCcw size={14} />
                                        Tải thêm thông báo
                                    </>
                                )}
                            </button>
                        )}
                </div>
            </div>

            {/* =========================================
                COMPLAINT DETAIL MODAL
            ========================================= */}

            {selectedComplaintId != null &&
                createPortal(
                    <ComplaintDetailModal
                        key={selectedComplaintId}
                        complaintId={
                            selectedComplaintId
                        }
                        focusNotification={
                            selectedComplaintNotification
                        }
                        onClose={
                            handleCloseComplaintModal
                        }
                    />,
                    document.body
                )}
        </>
    );
}
