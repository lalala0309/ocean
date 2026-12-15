import {
    apiDate,
    BUSINESS_TIMESTAMP_OFFSET,
    DISPLAY_TIME_ZONE,
} from "../../utils/dateTime";

import {
    memo,
    useContext,
    useMemo,
    useState,
} from "react";

import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    RefreshControl,
    SectionList,
    Text,
    View,
} from "react-native";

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
    MessageCircle,
    MessageSquareWarning,
    Package,
    RotateCcw,
    Star,
    Wallet,
    X,
} from "lucide-react-native";

import {
    SafeAreaProvider,
    SafeAreaView,
} from "react-native-safe-area-context";

import {
    NavigationContext,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import type {
    UserStackParamList,
} from "../../navigation/types";

import ComplaintDetailModal from "../complaint/ComplaintDetailModal";

import {
    accountAssetUrl,
} from "../profile/ProfileUi";

import {
    getNotificationBookingId,
    getNotificationCategory,
    getNotificationMetadata,
    sortCustomerNotificationsNewestFirst,
    validNotificationId,
    type CustomerNotification,
    type NotificationGroup,
} from "../../api/CustomerNotificationApi";

import useCustomerNotifications from "../../hooks/useCustomerNotifications";


// =========================================================
// CONFIGURATION
// =========================================================

const NAVY = "#2F416D";

const TEAL = "#587C8D";

const BOOKING_PREVIEW_LIMIT = 2;

const IMAGE_SIZE = 76;


// =========================================================
// TYPES
// =========================================================

export type FocusSection =
    | "PAYMENT"
    | "ARRIVAL_CONFIRMATION"
    | "COMPLETION_CONFIRMATION"
    | "REVIEW";

type Category =
    | "BOOKING"
    | "PAYMENT_REFUND"
    | "COMPLAINT"
    | "WALLET"
    | "CHAT"
    | "REVIEW"
    | "SYSTEM";

type NotificationView =
    | Category
    | "HOME";

export type NotificationTarget =
    | {
        kind: "booking";
        bookingId: number;
        focusSection?: FocusSection;
    }
    | {
        kind: "complaint";
        complaintId: number;
        bookingId?: number;
    }
    | {
        kind: "chat";
        roomId: number;
    }
    | {
        kind: "other";
        notification: CustomerNotification;
    };


// =========================================================
// CATEGORIES
// =========================================================

const CATEGORIES: {
    key: Category;
    title: string;
    description: string;
    icon: typeof Bell;
    color: string;
    background: string;
}[] = [
        {
            key: "BOOKING",
            title: "Trạng thái đơn hàng",
            description: "Các cập nhật trạng thái đơn hàng",
            icon: Package,
            color: TEAL,
            background: "#F3F6F9",
        },
        {
            key: "PAYMENT_REFUND",
            title: "Thanh toán & hoàn tiền",
            description: "Xem các cập nhật thanh toán và hoàn tiền",
            icon: CreditCard,
            color: "#059669",
            background: "#ECFDF5",
        },

        {
            key: "REVIEW",
            title: "Đánh giá & phản hồi",
            description: "Xem phản hồi đánh giá từ nhà cung cấp",
            icon: Star,
            color: "#D97706",
            background: "#FFFBEB",
        },

        {
            key: "COMPLAINT",
            title: "Thông báo khiếu nại",
            description: "Xem các cập nhật về khiếu nại của bạn",
            icon: MessageSquareWarning,
            color: "#F97316",
            background: "#FFF7ED",
        },
        {
            key: "WALLET",
            title: "Thông báo OceanPay",
            description: "Các cập nhật về ví và giao dịch",
            icon: Wallet,
            color: NAVY,
            background: "#EFF6FF",
        },
        {
            key: "CHAT",
            title: "Thông báo tin nhắn",
            description: "Các cập nhật về tin nhắn",
            icon: MessageCircle,
            color: "#059669",
            background: "#ECFDF5",
        },
        {
            key: "SYSTEM",
            title: "Thông báo hệ thống",
            description: "Các cập nhật khác từ Ocean",
            icon: Info,
            color: "#8AA0B1",
            background: "#F3F6F9",
        },
    ];


// =========================================================
// VIEW TITLES
// =========================================================

const VIEW_TITLES: Record<NotificationView, string> = {
    HOME: "Thông báo",
    BOOKING: "Thông báo trạng thái đơn",
    PAYMENT_REFUND: "Thanh toán & hoàn tiền",
    COMPLAINT: "Thông báo khiếu nại",
    WALLET: "Thông báo OceanPay",
    CHAT: "Thông báo tin nhắn",
    REVIEW: "Đánh giá & phản hồi",
    SYSTEM: "Thông báo hệ thống",
};


// =========================================================
// NOTIFICATION TITLES
// =========================================================

const BOOKING_TITLES: Record<string, string> = {
    BOOKING_COMPLETED:
        "Đơn đặt dịch vụ đã hoàn thành",

    BOOKING_CANCELLED:
        "Đơn đặt dịch vụ đã bị hủy",
};

const PAYMENT_TITLES: Record<string, string> = {
    PAYMENT_PENDING:
        "Chờ thanh toán",

    PAYMENT_SUCCESS:
        "Thanh toán thành công",

    PAYMENT_EXPIRED:
        "Hết hạn thanh toán",

    REFUND_PENDING:
        "Đang xử lý hoàn tiền",

    REFUND_COMPLETED:
        "Hoàn tiền thành công",

    REFUND_FAILED:
        "Hoàn tiền không thành công",

    REFUND_REVIEW_REQUIRED:
        "Hoàn tiền cần kiểm tra",
};

const COMPLAINT_TITLES: Record<string, string> = {
    COMPLAINT_RECEIVED:
        "Đã tiếp nhận khiếu nại",

    COMPLAINT_RESPONDED:
        "Khiếu nại có phản hồi mới",

    COMPLAINT_RESOLVED:
        "Khiếu nại đã được xử lý",

    COMPLAINT_CLOSED:
        "Khiếu nại đã đóng",
};


// =========================================================
// TYPE / CATEGORY HELPERS
// =========================================================

function typeOf(
    notification: CustomerNotification
) {
    return String(
        notification?.type || ""
    )
        .trim()
        .toUpperCase();
}

function categoryOf(
    notification: CustomerNotification
): Category {
    const category = String(
        getNotificationCategory(notification) || ""
    )
        .trim()
        .toUpperCase();

    const type = typeOf(notification);

    if (
        category === "PAYMENT_REFUND" ||
        type.startsWith("PAYMENT_") ||
        type.startsWith("REFUND_")
    ) {
        return "PAYMENT_REFUND";
    }

    if (
        category === "COMPLAINT" ||
        type.startsWith("COMPLAINT_")
    ) {
        return "COMPLAINT";
    }

    if (
        category === "BOOKING" ||
        type.startsWith("BOOKING_")
    ) {
        return "BOOKING";
    }

    if (
        category === "WALLET" ||
        type.startsWith("WALLET_")
    ) {
        return "WALLET";
    }

    if (
        category === "CHAT" ||
        type.startsWith("CHAT_")
    ) {
        return "CHAT";
    }

    if (
        category === "REVIEW" ||
        type.startsWith("REVIEW_")
    ) {
        return "REVIEW";
    }

    return "SYSTEM";
}


// =========================================================
// REFERENCE HELPERS
// =========================================================

function getComplaintId(
    notification: CustomerNotification
) {
    const metadata =
        getNotificationMetadata(notification);

    const referenceType = String(
        notification?.referenceType || ""
    ).toUpperCase();

    return validNotificationId(
        (
            referenceType === "COMPLAINT"
                ? notification.referenceId
                : null
        ) ??
        notification.complaintId ??
        metadata.complaintId
    );
}

function getBookingCode(
    notification: CustomerNotification
) {
    const metadata =
        getNotificationMetadata(notification);

    const rawCode =
        notification.bookingCode || metadata.bookingCode;

    if (rawCode) {
        return `#${String(rawCode).replace(
            /^#?(?:SO)?/i,
            ""
        )}`;
    }

    const bookingId =
        getNotificationBookingId(notification);

    return bookingId != null
        ? `#${bookingId}`
        : null;
}

function getReferenceLabel(
    notification: CustomerNotification
) {
    const category = categoryOf(notification);

    const bookingId =
        getNotificationBookingId(notification);

    if (category === "BOOKING") {
        const code =
            getBookingCode(notification);

        return code
            ? `Đơn hàng ${code}`
            : "Thông báo đơn hàng";
    }

    if (category === "PAYMENT_REFUND") {
        return bookingId != null
            ? `Đơn hàng #${bookingId}`
            : "Thanh toán & hoàn tiền";
    }

    if (category === "COMPLAINT") {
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
    if (category === "REVIEW") {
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
// SERVICE DETAILS
// =========================================================

function getServiceName(
    notification: CustomerNotification
) {
    const metadata =
        getNotificationMetadata(notification);

    const value =
        notification?.serviceName ||
        metadata.serviceName;

    return typeof value === "string"
        ? value
        : null;
}

function getPackageName(
    notification: CustomerNotification
) {
    const metadata =
        getNotificationMetadata(notification);

    const value =
        notification?.packageName ||
        metadata.packageName;

    return typeof value === "string"
        ? value
        : null;
}

function getServiceImage(
    notification: CustomerNotification
) {
    const metadata =
        getNotificationMetadata(notification);

    const raw =
        notification?.serviceImageUrl ||
        notification?.serviceImage ||
        metadata.serviceImageUrl ||
        metadata.serviceImage;

    if (
        typeof raw !== "string" ||
        !raw.trim()
    ) {
        return null;
    }

    return raw.trim();
}


// =========================================================
// TIME HELPERS
// =========================================================

function dateLabel(
    value: unknown,
    includeTime = false,
    offset?: string
) {
    if (!value) return "";

    const date =
        apiDate(value, offset);

    if (!Number.isFinite(date.getTime())) {
        return "";
    }

    if (includeTime) {
        return date.toLocaleString("vi-VN", {
            timeZone: DISPLAY_TIME_ZONE,
            hour: "2-digit",
            minute: "2-digit",
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    }

    return date.toLocaleDateString("vi-VN", {
        timeZone: DISPLAY_TIME_ZONE,
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}

function isScheduledNotification(
    notification: CustomerNotification
) {
    const metadata =
        getNotificationMetadata(notification);

    return String(
        metadata.bookingType || ""
    ).toUpperCase() === "SCHEDULED";
}

function getScheduledTime(
    notification: CustomerNotification
) {
    if (!isScheduledNotification(notification)) {
        return "";
    }

    const metadata =
        getNotificationMetadata(notification);

    return dateLabel(
        metadata.scheduledTime,
        true,
        BUSINESS_TIMESTAMP_OFFSET
    );
}


// =========================================================
// NOTIFICATION TITLE
// =========================================================

function titleOf(
    notification: CustomerNotification
) {
    const type =
        typeOf(notification);

    const category =
        categoryOf(notification);

    const metadata =
        getNotificationMetadata(notification);

    // =====================================================
    // BOOKING CANCELLED
    // =====================================================

    if (type === "BOOKING_CANCELLED") {
        const reason = String(
            metadata.cancellationReason || ""
        )
            .trim()
            .toUpperCase();

        if (reason === "PAYMENT_TIMEOUT") {
            return "Đơn tự động hủy do hết hạn thanh toán";
        }

        if (
            reason ===
            "PROVIDER_RESPONSE_TIMEOUT"
        ) {
            return "Đơn tự động hủy do nhà cung cấp không phản hồi";
        }

        const scheduled =
            isScheduledNotification(notification);

        const subject = scheduled
            ? "lịch hẹn"
            : "đơn đặt dịch vụ";

        const cancelledBy = String(
            metadata.cancelledBy || ""
        )
            .trim()
            .toUpperCase();

        const actor =
            cancelledBy.split(":")[0];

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

        if (
            reason === "CUSTOMER_CANCELLED" ||
            reason === "PROVIDER_LATE"
        ) {
            return `Bạn đã hủy ${subject}`;
        }

        return notification.title || (
            scheduled
                ? "Lịch hẹn đã bị hủy"
                : "Đơn đặt dịch vụ đã bị hủy"
        );
    }

    // =====================================================
    // BOOKING
    // =====================================================

    if (category === "BOOKING") {
        return (
            notification.title ||
            BOOKING_TITLES[type] ||
            "Thông báo đơn dịch vụ"
        );
    }

    if (type === "REVIEW_REPLIED") {
        return notification.title ||
            "Nhà cung cấp đã phản hồi đánh giá";
    }

    // =====================================================
    // OTHER CATEGORIES
    // =====================================================

    return (
        PAYMENT_TITLES[type] ||
        COMPLAINT_TITLES[type] ||
        notification.title ||
        "Thông báo mới"
    );
}


// =========================================================
// BOOKING SERVICE LOOKUP
// =========================================================

type BookingServiceInfo = {
    serviceName?: string | null;
    packageName?: string | null;
    serviceImage?: string | null;
};

function buildBookingServiceLookup(
    notifications: CustomerNotification[]
) {
    const lookup =
        new Map<number, BookingServiceInfo>();

    const bookingNotifications =
        sortCustomerNotificationsNewestFirst(
            notifications.filter(
                (item) =>
                    categoryOf(item) === "BOOKING"
            )
        );

    bookingNotifications.forEach(
        (notification) => {
            const bookingId =
                getNotificationBookingId(
                    notification
                );

            if (bookingId == null) return;

            const previous =
                lookup.get(bookingId) || {};

            lookup.set(bookingId, {
                serviceName:
                    previous.serviceName ||
                    getServiceName(notification),

                packageName:
                    previous.packageName ||
                    getPackageName(notification),

                serviceImage:
                    previous.serviceImage ||
                    getServiceImage(notification),
            });
        }
    );

    return lookup;
}

function enrichNotificationsWithBooking(
    notifications: CustomerNotification[],
    lookup: Map<number, BookingServiceInfo>
): CustomerNotification[] {
    return notifications.map(
        (notification) => {
            const bookingId =
                getNotificationBookingId(
                    notification
                );

            const info =
                bookingId != null
                    ? lookup.get(bookingId)
                    : undefined;

            return {
                ...notification,

                serviceName:
                    getServiceName(notification) ||
                    info?.serviceName ||
                    undefined,

                packageName:
                    getPackageName(notification) ||
                    info?.packageName ||
                    undefined,

                serviceImage:
                    getServiceImage(notification) ||
                    info?.serviceImage ||
                    undefined,
            };
        }
    );
}


// =========================================================
// GROUP NOTIFICATIONS
// =========================================================

function groupNotifications(
    notifications: CustomerNotification[],
    category: Category
): NotificationGroup[] {
    const selected =
        notifications.filter(
            (notification) =>
                categoryOf(notification) === category
        );

    // WALLET / CHAT / SYSTEM:
    // Hiển thị từng thông báo riêng biệt.

    if (
        ![
            "BOOKING",
            "PAYMENT_REFUND",
            "COMPLAINT",
        ].includes(category)
    ) {
        return sortCustomerNotificationsNewestFirst(
            selected
        );
    }

    const groups =
        new Map<number, CustomerNotification[]>();

    const ungrouped: NotificationGroup[] = [];

    selected.forEach((notification) => {
        const id =
            category === "COMPLAINT"
                ? getComplaintId(notification)
                : getNotificationBookingId(
                    notification
                );

        if (id == null) {
            ungrouped.push(notification);
            return;
        }

        if (!groups.has(id)) {
            groups.set(id, []);
        }

        groups.get(id)?.push(notification);
    });

    const grouped: NotificationGroup[] = [];

    groups.forEach((items, id) => {
        const sorted =
            sortCustomerNotificationsNewestFirst(
                items
            );

        const latest =
            sorted[0];

        const unreadItems =
            sorted.filter(
                (item) =>
                    item.isRead === false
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
                    getPackageName(item) ||
                    getServiceImage(item)
            ) ||
            latest;

        const metadata = {
            ...getNotificationMetadata(detail),
            ...getNotificationMetadata(latest),

            ...(
                category === "COMPLAINT"
                    ? { complaintId: id }
                    : { bookingId: id }
            ),
        };

        grouped.push({
            ...latest,

            ...(
                category === "COMPLAINT"
                    ? {
                        complaintId: id,
                    }
                    : {
                        bookingId: id,
                        referenceType: "BOOKING",
                        referenceId: id,
                    }
            ),

            metadata,

            serviceName:
                getServiceName(latest) ||
                getServiceName(detail) ||
                undefined,

            packageName:
                getPackageName(latest) ||
                getPackageName(detail) ||
                undefined,

            serviceImage:
                getServiceImage(latest) ||
                getServiceImage(detail) ||
                undefined,

            isRead:
                unreadItems.length === 0,

            groupCount:
                sorted.length,

            groupNotificationIds:
                sorted
                    .map(
                        (item) =>
                            item.notificationId
                    )
                    .filter(
                        (id) => id != null
                    ),

            groupUnreadNotificationIds:
                unreadItems
                    .map(
                        (item) =>
                            item.notificationId
                    )
                    .filter(
                        (id) => id != null
                    ),

            ...(
                category === "PAYMENT_REFUND"
                    ? {
                        paymentEvents:
                            [...sorted].reverse(),
                    }
                    : {}
            ),
        });
    });

    return sortCustomerNotificationsNewestFirst([
        ...grouped,
        ...ungrouped,
    ]);
}


// =========================================================
// SKELETON
// =========================================================

function Skeleton({
    width = "100%",
    height = 10,
}: {
    width?: number | `${number}%`;
    height?: number;
}) {
    return (
        <View
            style={{
                width,
                height,
                borderRadius: 4,
                backgroundColor: "#E2E8F0",
            }}
        />
    );
}

function SkeletonRows() {
    return (
        <View className="bg-white">
            {[0, 1, 2, 3].map((index) => (
                <View
                    key={index}
                    className="
                        flex-row
                        items-start
                        gap-3
                        border-b
                        border-[#E5EAF0]
                        px-4
                        py-3
                    "
                >
                    <Skeleton
                        width={IMAGE_SIZE}
                        height={IMAGE_SIZE}
                    />

                    <View className="flex-1 gap-2">
                        <Skeleton width="40%" />

                        <Skeleton
                            width="95%"
                            height={14}
                        />

                        <Skeleton width="75%" />

                        <Skeleton width="50%" />
                    </View>
                </View>
            ))}
        </View>
    );
}


// =========================================================
// SERVICE IMAGE
// =========================================================

function Photo({
    uri,
    fallback,
}: {
    uri: string;
    fallback: React.ReactNode;
}) {
    const [state, setState] = useState<
        "loading" | "ready" | "error"
    >("loading");

    if (state === "error") {
        return <>{fallback}</>;
    }

    return (
        <View
            style={{
                width: IMAGE_SIZE,
                height: IMAGE_SIZE,
            }}
            className="
                items-center
                justify-center
                overflow-hidden
                rounded-lg
                border
                border-[#E5EAF0]
                bg-[#E2E8F0]
            "
        >
            <Image
                source={{ uri }}
                resizeMode="cover"
                style={{
                    width: IMAGE_SIZE,
                    height: IMAGE_SIZE,
                    opacity:
                        state === "ready"
                            ? 1
                            : 0,
                }}
                onLoad={() => {
                    setState("ready");
                }}
                onError={() => {
                    setState("error");
                }}
            />
        </View>
    );
}


// =========================================================
// NOTIFICATION VISUAL
// =========================================================

function NotificationVisual({
    item,
}: {
    item: CustomerNotification;
}) {
    const category =
        categoryOf(item);

    const type =
        typeOf(item);

    const config =
        CATEGORIES.find(
            (categoryItem) =>
                categoryItem.key === category
        )!;

    let Icon = config.icon;

    let color = config.color;

    let background = config.background;

    // =====================================================
    // PAYMENT / REFUND ICON
    // =====================================================

    if (category === "PAYMENT_REFUND") {
        if (type === "PAYMENT_SUCCESS") {
            Icon = CheckCircle2;
            color = "#059669";
            background = "#ECFDF5";
        } else if (
            type === "REFUND_COMPLETED"
        ) {
            Icon = Wallet;
            color = NAVY;
            background = "#F0F5FC";
        } else if (
            [
                "PAYMENT_EXPIRED",
                "REFUND_FAILED",
                "REFUND_REVIEW_REQUIRED",
            ].includes(type)
        ) {
            Icon = AlertCircle;
            color = "#EF4444";
            background = "#FEF2F2";
        } else if (
            [
                "PAYMENT_PENDING",
                "REFUND_PENDING",
            ].includes(type)
        ) {
            Icon = Clock3;
            color = "#D97706";
            background = "#FFFBEB";
        } else {
            Icon = CreditCard;
            color = NAVY;
            background = "#EFF6FF";
        }
    }

    // =====================================================
    // BOOKING FALLBACK
    // =====================================================

    if (category === "BOOKING") {
        Icon = Package;
        color = "#8AA0B1";
        background = "#F3F6F9";
    }

    const fallback = (
        <View
            style={{
                width: IMAGE_SIZE,
                height: IMAGE_SIZE,
                backgroundColor: background,
            }}
            className="
                shrink-0
                items-center
                justify-center
                rounded-lg
                border
                border-[#E5EAF0]
            "
        >
            <Icon
                size={28}
                color={color}
                strokeWidth={1.7}
            />
        </View>
    );

    // =====================================================
    // SERVICE IMAGE
    // =====================================================

    const rawImage =
        getServiceImage(item);

    const uri =
        rawImage
            ? accountAssetUrl(rawImage)
            : null;

    if (
        category === "BOOKING" ||
        category === "PAYMENT_REFUND"
    ) {
        if (uri) {
            return (
                <Photo
                    key={uri}
                    uri={uri}
                    fallback={fallback}
                />
            );
        }

        if (item.bookingPending) {
            return (
                <Skeleton
                    width={IMAGE_SIZE}
                    height={IMAGE_SIZE}
                />
            );
        }
    }

    return fallback;
}


// =========================================================
// BOOKING ACTION
// =========================================================

function actionOf(
    notification: CustomerNotification
): {
    label: string;
    focus: FocusSection;
} | undefined {
    const metadata =
        getNotificationMetadata(notification);

    if (
        categoryOf(notification) !== "BOOKING"
    ) {
        return;
    }

    const actionStatus = String(
        notification.actionStatus ??
        metadata.actionStatus ??
        ""
    )
        .trim()
        .toUpperCase();

    if (
        notification.actionRequired !== true ||
        actionStatus !== "PENDING"
    ) {
        return;
    }

    const type =
        typeOf(notification);

    if (
        type ===
        "BOOKING_ARRIVAL_CONFIRMING"
    ) {
        return {
            label: "Đã gặp",
            focus: "ARRIVAL_CONFIRMATION",
        };
    }

    if (
        type ===
        "BOOKING_COMPLETION_CONFIRMING"
    ) {
        return {
            label: "Xác nhận",
            focus: "COMPLETION_CONFIRMATION",
        };
    }
}


// =========================================================
// NOTIFICATION ROW
// =========================================================

const NotificationRow = memo(
    function NotificationRow({
        item,
        onOpen,
    }: {
        item: NotificationGroup;
        onOpen: (
            item: NotificationGroup,
            focus?: FocusSection
        ) => void;
    }) {
        const unread =
            item.isRead === false;

        const category =
            categoryOf(item);

        const type =
            typeOf(item);

        const bookingId =
            getNotificationBookingId(item);

        const action =
            actionOf(item);

        const serviceName =
            getServiceName(item);

        const packageName =
            getPackageName(item);

        const scheduledTime =
            getScheduledTime(item);

        const content =
            item.content ||
            item.body ||
            item.message ||
            "";

        const isBooking =
            category === "BOOKING";

        const isComplaint =
            category === "COMPLAINT";

        const isPayment =
            category === "PAYMENT_REFUND";

        const showScheduledTime =
            isBooking &&
            Boolean(scheduledTime) &&
            [
                "BOOKING_CREATED",
                "BOOKING_CONFIRMED",
                "BOOKING_REMINDER_12H",
                "BOOKING_REMINDER_4H",
                "BOOKING_REMINDER_SOON",
                "BOOKING_REMINDER_TOMORROW",
            ].includes(type);

        const showReminderPolicy =
            isBooking &&
            type === "BOOKING_REMINDER_4H" &&
            Boolean(content);

        const showOtherContent =
            !isBooking &&
            !isComplaint &&
            !isPayment &&
            Boolean(content);

        const showPaymentContent =
            isPayment &&
            !serviceName &&
            !packageName &&
            Boolean(content);

        return (
            <Pressable
                accessibilityRole="button"
                onPress={() => onOpen(item)}
                className={`
                    flex-row
                    items-start
                    gap-3
                    border-b
                    border-[#CBD9E6]
                    px-4
                    py-3
                    ${unread
                        ? "bg-[#E5F0FF]"
                        : "bg-white"
                    }
                `}
            >
                {/* SERVICE IMAGE / ICON */}

                <NotificationVisual
                    item={item}
                />

                {/* CONTENT */}

                <View
                    className="
                        min-w-0
                        flex-1
                        gap-1
                    "
                >
                    {/* REFERENCE + UNREAD DOT */}

                    <View
                        className="
                            flex-row
                            items-center
                            justify-between
                            gap-2
                        "
                    >
                        <Text
                            numberOfLines={1}
                            className="
                                flex-1
                                text-[10px]
                                font-semibold
                                text-[#587C8D]
                            "
                        >
                            {getReferenceLabel(item)}
                        </Text>

                        {unread && (
                            <View
                                className="
                                    h-2
                                    w-2
                                    shrink-0
                                    rounded-full
                                    bg-red-500
                                "
                            />
                        )}
                    </View>

                    {/* TITLE */}

                    <View
                        className="
                            flex-row
                            items-start
                            gap-1
                        "
                    >
                        <Text
                            className={`
                                min-w-0
                                flex-1
                                text-[13px]
                                leading-[19px]
                                text-[#2F416D]
                                ${unread
                                    ? "font-medium"
                                    : "font-normal"
                                }
                            `}
                        >
                            {titleOf(item)}
                        </Text>

                        <ChevronRight
                            size={15}
                            color="#B1BEC9"
                            style={{
                                marginTop: 2,
                            }}
                        />
                    </View>

                    {/* SERVICE NAME + PACKAGE NAME */}

                    {serviceName || packageName ? (
                        <Text
                            numberOfLines={2}
                            className="
                                text-[11px]
                                leading-[16px]
                                text-[#0D9488]
                            "
                        >
                            {[
                                serviceName,
                                packageName,
                            ]
                                .filter(Boolean)
                                .join(" · ")}
                        </Text>
                    ) : item.bookingPending ? (
                        <Skeleton width="85%" />
                    ) : null}

                    {/* SCHEDULED TIME */}

                    {showScheduledTime && (
                        <View
                            className="
                                flex-row
                                items-center
                                gap-1
                            "
                        >
                            <CalendarClock
                                size={12}
                                color={TEAL}
                            />

                            <Text
                                className="
                                    flex-1
                                    text-[11px]
                                    font-medium
                                    text-[#587C8D]
                                "
                            >
                                Lịch hẹn: {scheduledTime}
                            </Text>
                        </View>
                    )}

                    {/* REMINDER POLICY */}

                    {showReminderPolicy && (
                        <Text
                            className="
                                text-[10px]
                                leading-[15px]
                                text-[#7890A3]
                            "
                        >
                            {content}
                        </Text>
                    )}

                    {/* COMPLAINT FALLBACK */}

                    {isComplaint &&
                        !serviceName &&
                        !item.bookingPending && (
                            <Text
                                numberOfLines={2}
                                className="
                                    text-[11px]
                                    text-[#7890A3]
                                "
                            >
                                {bookingId != null
                                    ? `Dịch vụ của đơn #SO${bookingId}`
                                    : "Thông tin dịch vụ đang cập nhật"}
                            </Text>
                        )}

                    {/* PAYMENT CONTENT */}

                    {showPaymentContent && (
                        <Text
                            numberOfLines={2}
                            className="
                                text-[11px]
                                leading-[17px]
                                text-[#7890A3]
                            "
                        >
                            {content}
                        </Text>
                    )}

                    {/* OTHER CONTENT */}

                    {showOtherContent && (
                        <Text
                            numberOfLines={2}
                            className="
                                text-[11px]
                                leading-[17px]
                                text-[#7890A3]
                            "
                        >
                            {content}
                        </Text>
                    )}

                    {/* TIME + BOOKING ACTION */}

                    <View
                        className="
                            mt-1
                            min-w-0
                            flex-row
                            items-center
                            justify-between
                            gap-2
                        "
                    >
                        <View
                            className="
                                min-w-0
                                flex-1
                                flex-row
                                items-center
                                gap-1
                            "
                        >
                            <Clock3
                                size={11}
                                color="#9AAABA"
                            />

                            <Text
                                numberOfLines={1}
                                className="
                                    flex-1
                                    text-[10px]
                                    text-[#8296A7]
                                "
                            >
                                {dateLabel(
                                    item.eventOccurredAt ||
                                    item.createdAt,
                                    true
                                )}
                            </Text>
                        </View>

                        {action && (
                            <Pressable
                                accessibilityRole="button"
                                accessibilityLabel={
                                    action.focus ===
                                        "ARRIVAL_CONFIRMATION"
                                        ? "Mở xác nhận đã gặp nhân viên"
                                        : "Mở xác nhận hoàn thành dịch vụ"
                                }
                                onPress={(event) => {
                                    event.stopPropagation();

                                    onOpen(
                                        item,
                                        action.focus
                                    );
                                }}
                                className="
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-full
                                    bg-[#2F416D]
                                    px-3
                                    py-1.5
                                "
                            >
                                <Text
                                    className="
                                        text-[10px]
                                        font-semibold
                                        text-white
                                    "
                                >
                                    {action.label}
                                </Text>
                            </Pressable>
                        )}
                    </View>
                </View>
            </Pressable>
        );
    }
);


// =========================================================
// SECTION HEADING
// =========================================================

function SectionHeading({
    title,
    subtitle,
}: {
    title: string;
    subtitle?: string;
}) {
    return (
        <View
            className="
                flex-row
                items-center
                justify-between
                gap-2
                border-y
                border-[#E5EAF0]
                bg-[#F8FAFC]
                px-4
                py-3
            "
        >
            <Text
                className="
                    text-[12px]
                    font-semibold
                    text-[#2F416D]
                "
            >
                {title}
            </Text>

            {!!subtitle && (
                <Text
                    className="
                        text-[10px]
                        text-[#8DA0B0]
                    "
                >
                    {subtitle}
                </Text>
            )}
        </View>
    );
}


// =========================================================
// CATEGORY ENTRY
// =========================================================

function CategoryEntry({
    icon: Icon,
    title,
    description,
    unreadCount = 0,
    color,
    background,
    onPress,
}: {
    icon: typeof Bell;
    title: string;
    description: string;
    unreadCount?: number;
    color: string;
    background: string;
    onPress: () => void;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            className="
                flex-row
                items-center
                gap-3
                border-b
                border-[#E5EAF0]
                bg-white
                px-4
                py-3
            "
        >
            <View
                style={{
                    backgroundColor: background,
                }}
                className="
                    h-[52px]
                    w-[52px]
                    shrink-0
                    items-center
                    justify-center
                    rounded-lg
                    border
                    border-[#E5EAF0]
                "
            >
                <Icon
                    size={24}
                    color={color}
                    strokeWidth={1.6}
                />
            </View>

            <View
                className="
                    min-w-0
                    flex-1
                    gap-1
                "
            >
                <View
                    className="
                        flex-row
                        flex-wrap
                        items-center
                        gap-2
                    "
                >
                    <Text
                        className="
                            text-[13px]
                            font-medium
                            text-[#2F416D]
                        "
                    >
                        {title}
                    </Text>

                    {unreadCount > 0 && (
                        <View
                            style={{
                                minWidth: 18,
                                height: 18,
                                paddingHorizontal: 4,
                                borderRadius: 9,
                                backgroundColor: "#EF4444",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                            }}
                        >
                            <Text
                                style={{
                                    color: "#FFFFFF",
                                    fontSize: 10,
                                    fontWeight: "700",
                                    includeFontPadding: false,
                                }}
                            >
                                {unreadCount > 99
                                    ? "99+"
                                    : unreadCount}
                            </Text>
                        </View>
                    )}
                </View>

                <Text
                    className="
                        text-[11px]
                        leading-[17px]
                        text-[#7890A3]
                    "
                >
                    {description}
                </Text>
            </View>

            <ChevronRight
                size={16}
                color="#B1BEC9"
            />
        </Pressable>
    );
}


// =========================================================
// EMPTY STATE
// =========================================================

function EmptyNotifications({
    title = "Chưa có thông báo",
    description = "Các thông báo mới sẽ xuất hiện tại đây.",
}: {
    title?: string;
    description?: string;
}) {
    return (
        <View
            className="
                items-center
                justify-center
                gap-2
                bg-white
                px-6
                py-12
            "
        >
            <View
                className="
                    mb-1
                    h-14
                    w-14
                    items-center
                    justify-center
                    rounded-full
                    bg-[#F1F5F9]
                "
            >
                <Bell
                    size={24}
                    color="#8DA0B0"
                />
            </View>

            <Text
                className="
                    text-center
                    text-[13px]
                    font-medium
                    text-[#2F416D]
                "
            >
                {title}
            </Text>

            <Text
                className="
                    max-w-[280px]
                    text-center
                    text-[11px]
                    leading-[18px]
                    text-[#8DA0B0]
                "
            >
                {description}
            </Text>
        </View>
    );
}


// =========================================================
// PANEL PROPS
// =========================================================

type PanelProps = {
    data: ReturnType<
        typeof useCustomerNotifications
    >;

    onOpenTarget: (
        target: NotificationTarget
    ) => void;

    onBack: () => void;

    view: NotificationView;

    setView: (
        view: NotificationView
    ) => void;
};


// =========================================================
// CUSTOMER NOTIFICATION PANEL
// =========================================================

function CustomerNotificationPanel({
    data,
    onOpenTarget,
    onBack,
    view,
    setView,
}: PanelProps) {
    // =====================================================
    // BOOKING SERVICE LOOKUP
    // =====================================================

    const bookingLookup = useMemo(
        () =>
            buildBookingServiceLookup(
                data.notifications
            ),
        [data.notifications]
    );

    // =====================================================
    // GROUP ALL NOTIFICATIONS
    // =====================================================

    const grouped = useMemo(() => {
        const result = {} as Record<
            Category,
            NotificationGroup[]
        >;

        CATEGORIES.forEach((category) => {
            const raw =
                data.notifications.filter(
                    (item) =>
                        categoryOf(item) ===
                        category.key
                );

            const enriched =
                category.key === "COMPLAINT" ||
                    category.key === "PAYMENT_REFUND" ||
                    category.key === "REVIEW"
                    ? enrichNotificationsWithBooking(
                        raw,
                        bookingLookup
                    )
                    : raw;

            result[category.key] =
                groupNotifications(
                    enriched,
                    category.key
                );
        });

        return result;
    }, [
        data.notifications,
        bookingLookup,
    ]);

    // =====================================================
    // CURRENT SECTIONS
    // =====================================================

    const sections = useMemo(() => {
        if (view === "HOME") {
            return [
                {
                    title: "Trạng thái đơn hàng",

                    data: grouped.BOOKING.slice(
                        0,
                        BOOKING_PREVIEW_LIMIT
                    ),
                },
            ];
        }

        const items =
            grouped[view] || [];

        const map =
            new Map<
                string,
                NotificationGroup[]
            >();

        items.forEach((notification) => {
            const date =
                dateLabel(
                    notification.eventOccurredAt ||
                    notification.createdAt
                ) ||
                "Thông báo khác";

            if (!map.has(date)) {
                map.set(date, []);
            }

            map.get(date)?.push(notification);
        });

        return [...map.entries()].map(
            ([title, notifications]) => ({
                title,
                data: notifications,
            })
        );
    }, [
        view,
        grouped,
    ]);

    // =====================================================
    // CATEGORY UNREAD COUNT
    // =====================================================

    const getCategoryUnreadCount = (
        category: Category
    ) => {
        // Thanh toán:
        // Đếm số đơn có thông báo chưa đọc.

        if (category === "PAYMENT_REFUND") {
            return grouped.PAYMENT_REFUND.filter(
                (item) =>
                    item.isRead === false
            ).length;
        }

        // Các nhóm còn lại:
        // Đếm số thông báo gốc chưa đọc.

        return data.notifications.filter(
            (item) =>
                categoryOf(item) === category &&
                item.isRead === false
        ).length;
    };

    // =====================================================
    // CATEGORY DESCRIPTION
    // =====================================================

    const getCategoryDescription = (
        category: Category
    ) => {
        const config =
            CATEGORIES.find(
                (item) =>
                    item.key === category
            );

        if (
            category === "PAYMENT_REFUND" &&
            grouped.PAYMENT_REFUND.length > 0
        ) {
            return `Có ${grouped.PAYMENT_REFUND.length} đơn có cập nhật thanh toán`;
        }

        if (
            category === "COMPLAINT" &&
            grouped.COMPLAINT.length > 0
        ) {
            return `Có ${grouped.COMPLAINT.length} khiếu nại được cập nhật`;
        }

        if (
            category === "REVIEW" &&
            grouped.REVIEW.length > 0
        ) {
            return `Có ${grouped.REVIEW.length} thông báo phản hồi`;
        }

        return config?.description || "";
    };

    // =====================================================
    // OPEN NOTIFICATION
    // =====================================================

    const openNotification = (
        notification: NotificationGroup,
        focus?: FocusSection
    ) => {
        const category =
            categoryOf(notification);

        const bookingId =
            getNotificationBookingId(
                notification
            );

        let target: NotificationTarget;

        // =================================================
        // COMPLAINT
        // =================================================

        if (category === "COMPLAINT") {
            const complaintId =
                getComplaintId(notification);

            if (complaintId == null) {
                Alert.alert(
                    "Thông báo",
                    "Không xác định được khiếu nại cần xem."
                );

                return;
            }

            target = {
                kind: "complaint",
                complaintId,
                bookingId:
                    bookingId ?? undefined,
            };
        }

        // =================================================
        // BOOKING / PAYMENT
        // =================================================

        else if (
            category === "BOOKING" ||
            category === "PAYMENT_REFUND" ||
            category === "REVIEW"
        ) {
            if (bookingId == null) {
                Alert.alert(
                    "Thông báo",
                    "Không xác định được đơn hàng cần xem."
                );

                return;
            }

            target = {
                kind: "booking",
                bookingId,

                focusSection:
                    category === "REVIEW"
                        ? "REVIEW"
                        : category === "PAYMENT_REFUND"
                            ? "PAYMENT"
                            : focus,
            };
        }

        // =================================================
        // CHAT
        // =================================================

        else if (category === "CHAT") {
            const metadata =
                getNotificationMetadata(
                    notification
                );

            const referenceType = String(
                notification.referenceType || ""
            ).toUpperCase();

            const roomId =
                validNotificationId(
                    metadata.roomId ??
                    (
                        referenceType === "CHAT_ROOM"
                            ? notification.referenceId
                            : null
                    )
                );

            target =
                roomId != null
                    ? {
                        kind: "chat",
                        roomId,
                    }
                    : {
                        kind: "other",
                        notification,
                    };
        }

        // =================================================
        // OTHER NOTIFICATIONS
        // =================================================

        else {
            target = {
                kind: "other",
                notification,
            };
        }

        // =================================================
        // MARK GROUP AS READ
        // =================================================

        const unreadIds =
            notification.groupUnreadNotificationIds ??
            (
                notification.isRead === false &&
                    notification.notificationId != null
                    ? [
                        notification.notificationId,
                    ]
                    : []
            );

        if (unreadIds.length > 0) {
            void data
                .markGroupAsRead(unreadIds)
                .catch((error) => {
                    Alert.alert(
                        "Thông báo",
                        error?.message ||
                        "Không thể cập nhật trạng thái đã đọc."
                    );
                });
        }

        // =================================================
        // OPEN TARGET
        // =================================================

        onOpenTarget(target);
    };

    // =====================================================
    // MARK ALL AS READ
    // =====================================================

    const handleMarkAllRead = () => {
        if (
            data.updating ||
            data.unreadCount === 0
        ) {
            return;
        }

        void data
            .markAllAsRead()
            .catch((error) => {
                Alert.alert(
                    "Thông báo",
                    error?.message ||
                    "Không thể đánh dấu tất cả đã đọc."
                );
            });
    };

    // =====================================================
    // LOADING
    // =====================================================

    const showInitialLoading =
        data.loading &&
        data.notifications.length === 0;

    const markAllDisabled =
        data.updating ||
        data.unreadCount === 0;

    // =====================================================
    // VISIBLE CATEGORIES
    // =====================================================

    const visibleCategories =
        CATEGORIES.filter((category) => {
            if (category.key === "BOOKING") {
                return false;
            }

            // Luôn hiển thị thanh toán
            // và khiếu nại giống Web.

            if (
                category.key === "PAYMENT_REFUND" ||
                category.key === "COMPLAINT" ||
                category.key === "REVIEW"
            ) {
                return true;
            }

            // OceanPay / Chat / System:
            // Chỉ hiển thị khi có dữ liệu.

            return (
                grouped[category.key].length > 0
            );
        });

    // =====================================================
    // HOME FOOTER
    // =====================================================

    const renderHomeFooter = () => {
        if (
            view !== "HOME" ||
            showInitialLoading
        ) {
            return null;
        }

        return (
            <View className="bg-white">
                {/* VIEW MORE BOOKING */}

                {grouped.BOOKING.length > 0 || data.hasMore ? (
                    <Pressable
                        onPress={() => {
                            setView("BOOKING");
                        }}
                        className="
                            flex-row
                            items-center
                            justify-center
                            gap-2
                            border-b
                            border-[#E5EAF0]
                            bg-white
                            px-4
                            py-3
                        "
                    >
                        <Text
                            className="
                                text-[12px]
                                font-medium
                                text-[#587C8D]
                            "
                        >
                            Xem thêm
                        </Text>

                        <ArrowRight
                            size={14}
                            color={TEAL}
                        />
                    </Pressable>
                ) : (
                    <View
                        className="
                            items-center
                            justify-center
                            px-4
                            py-7
                        "
                    >
                        <Text
                            className="
                                text-center
                                text-[11px]
                                text-[#8DA0B0]
                            "
                        >
                            Chưa có cập nhật trạng thái đơn hàng.
                        </Text>
                    </View>
                )}

                {/* OTHER NOTIFICATIONS */}

                <SectionHeading
                    title="Thông báo khác"
                />

                {visibleCategories.map((category) => (
                    <CategoryEntry
                        key={category.key}
                        icon={category.icon}
                        title={category.title}
                        description={
                            getCategoryDescription(
                                category.key
                            )
                        }
                        unreadCount={
                            getCategoryUnreadCount(
                                category.key
                            )
                        }
                        color={category.color}
                        background={
                            category.background
                        }
                        onPress={() => {
                            setView(category.key);
                        }}
                    />
                ))}

                {/* EMPTY HOME */}

                {!data.loading &&
                    !data.error &&
                    data.notifications.length === 0 && (
                        <EmptyNotifications
                            description="
                                Các cập nhật về đơn hàng,
                                thanh toán và khiếu nại
                                sẽ xuất hiện tại đây.
                            "
                        />
                    )}
            </View>
        );
    };

    // =====================================================
    // LOAD MORE
    // =====================================================

    const renderLoadMore = () => {
        if (
            view === "HOME" ||
            !data.hasMore
        ) {
            return null;
        }

        return (
            <Pressable
                disabled={data.loadingMore}
                onPress={() => {
                    void data.loadMore();
                }}
                className="
                    flex-row
                    items-center
                    justify-center
                    gap-2
                    border-t
                    border-[#E5EAF0]
                    bg-white
                    px-4
                    py-4
                "
                style={{
                    opacity:
                        data.loadingMore
                            ? 0.6
                            : 1,
                }}
            >
                {data.loadingMore ? (
                    <>
                        <ActivityIndicator
                            size="small"
                            color={TEAL}
                        />

                        <Text
                            className="
                                text-[12px]
                                text-[#587C8D]
                            "
                        >
                            Đang tải thêm...
                        </Text>
                    </>
                ) : (
                    <>
                        <RotateCcw
                            size={14}
                            color={TEAL}
                        />

                        <Text
                            className="
                                text-[12px]
                                font-medium
                                text-[#587C8D]
                            "
                        >
                            Tải thêm thông báo
                        </Text>
                    </>
                )}
            </Pressable>
        );
    };

    // =====================================================
    // RENDER
    // =====================================================

    return (
        <View
            style={{
                flex: 1,
                minHeight: 0,
                overflow: "hidden",
                backgroundColor: "#FFFFFF",
            }}
        >
            {/* =============================================
                HEADER
            ============================================= */}

            <View
                style={{
                    flexShrink: 0,
                    minWidth: 0,
                }}
                className="
                    flex-row
                    items-center
                    gap-2
                    border-b
                    border-[#E5EAF0]
                    bg-white
                    px-4
                    py-3
                "
            >
                {/* BACK / BELL */}

                {view === "HOME" ? (
                    <Bell
                        size={21}
                        color={NAVY}
                        strokeWidth={1.8}
                    />
                ) : (
                    <Pressable
                        accessibilityLabel="Quay lại thông báo"
                        hitSlop={10}
                        onPress={() => {
                            setView("HOME");
                        }}
                        className="py-1 pr-1"
                    >
                        <ArrowLeft
                            size={21}
                            color={NAVY}
                        />
                    </Pressable>
                )}

                {/* TITLE + UNREAD COUNT */}

                <View
                    className="
                        min-w-0
                        flex-1
                        flex-row
                        items-center
                        gap-1.5
                    "
                >
                    <Text
                        numberOfLines={2}
                        className="
                            shrink
                            text-[16px]
                            font-bold
                            text-[#2F416D]
                        "
                    >
                        {VIEW_TITLES[view]}
                    </Text>

                    {view === "HOME" &&
                        data.unreadCount > 0 && (
                            <View
                                className="
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-full
                                    bg-red-500
                                    px-1.5
                                    py-0.5
                                "
                            >
                                <Text
                                    className="
                                        text-[10px]
                                        font-bold
                                        text-white
                                    "
                                >
                                    {data.unreadCount > 99
                                        ? "99+"
                                        : data.unreadCount}
                                </Text>
                            </View>
                        )}
                </View>

                {/* MARK ALL READ */}

                <Pressable
                    accessibilityLabel="Đánh dấu tất cả thông báo đã đọc"
                    disabled={markAllDisabled}
                    onPress={handleMarkAllRead}
                    hitSlop={6}
                    className="
                        shrink-0
                        flex-row
                        items-center
                        gap-1
                        py-2
                    "
                    style={{
                        opacity:
                            markAllDisabled
                                ? 0.4
                                : 1,
                    }}
                >
                    {data.updating ? (
                        <ActivityIndicator
                            size="small"
                            color={TEAL}
                        />
                    ) : (
                        <CheckCheck
                            size={15}
                            color={TEAL}
                        />
                    )}

                    <Text
                        className="
                            text-[11px]
                            font-medium
                            text-[#587C8D]
                        "
                    >
                        Đọc tất cả
                    </Text>
                </Pressable>

                {/* CLOSE */}

                <Pressable
                    accessibilityLabel="Đóng thông báo"
                    onPress={onBack}
                    hitSlop={8}
                    className="
                        shrink-0
                        p-1
                    "
                >
                    <X
                        size={19}
                        color="#8296A7"
                    />
                </Pressable>
            </View>

            {/* =============================================
                INITIAL LOADING
            ============================================= */}

            {showInitialLoading ? (
                <View
                    style={{
                        flex: 1,
                        minHeight: 0,
                        overflow: "hidden",
                        backgroundColor: "#FFFFFF",
                    }}
                >
                    {view === "HOME" && (
                        <SectionHeading
                            title="Trạng thái đơn hàng"
                            subtitle="2 đơn mới nhất"
                        />
                    )}

                    <SkeletonRows />
                </View>
            ) : (
                <SectionList
                    style={{
                        flex: 1,
                        minHeight: 0,
                        backgroundColor: "#FFFFFF",
                    }}
                    contentInsetAdjustmentBehavior="never"
                    automaticallyAdjustContentInsets={false}
                    key={view}
                    sections={sections}

                    keyExtractor={(item, index) =>
                        String(
                            item.notificationId ??
                            index
                        )
                    }

                    renderItem={({ item }) => (
                        <NotificationRow
                            item={item}
                            onOpen={openNotification}
                        />
                    )}

                    renderSectionHeader={({
                        section,
                    }) => (
                        view === "HOME" ? (
                            <SectionHeading
                                title="Trạng thái đơn hàng"
                                subtitle="2 đơn mới nhất"
                            />
                        ) : (
                            <View
                                className="
                                    border-y
                                    border-[#EFF2F5]
                                    bg-[#F8FAFC]
                                    px-4
                                    py-2
                                "
                            >
                                <Text
                                    className="
                                        text-[11px]
                                        font-medium
                                        text-[#7890A3]
                                    "
                                >
                                    {section.title}
                                </Text>
                            </View>
                        )
                    )}

                    stickySectionHeadersEnabled={
                        view !== "HOME"
                    }

                    showsVerticalScrollIndicator={
                        false
                    }

                    refreshControl={
                        <RefreshControl
                            refreshing={
                                data.refreshing &&
                                !data.loading
                            }
                            onRefresh={() => {
                                void data.refresh();
                            }}
                            tintColor={NAVY}
                            colors={[NAVY]}
                        />
                    }

                    // =====================================
                    // ERROR
                    // =====================================

                    ListHeaderComponent={
                        data.error ? (
                            <View
                                className="
                                    mx-4
                                    mt-3
                                    mb-3
                                    rounded-lg
                                    border
                                    border-red-100
                                    bg-red-50
                                    p-3
                                "
                            >
                                <Text
                                    className="
                                        text-[11px]
                                        leading-[17px]
                                        text-red-600
                                    "
                                >
                                    {data.error}
                                </Text>

                                <Pressable
                                    onPress={() => {
                                        void data.refresh();
                                    }}
                                    className="
                                        mt-2
                                        self-start
                                    "
                                >
                                    <Text
                                        className="
                                            text-[11px]
                                            font-medium
                                            text-red-600
                                            underline
                                        "
                                    >
                                        Thử lại
                                    </Text>
                                </Pressable>
                            </View>
                        ) : null
                    }

                    // =====================================
                    // EMPTY CATEGORY
                    // =====================================

                    ListEmptyComponent={
                        view !== "HOME" &&
                            !data.error && !data.hasMore ? (
                            <EmptyNotifications
                                title={
                                    view === "BOOKING"
                                        ? "Chưa có thông báo đơn hàng"
                                        : view === "PAYMENT_REFUND"
                                            ? "Chưa có thông báo thanh toán"
                                            : view === "COMPLAINT"
                                                ? "Chưa có thông báo khiếu nại"
                                                : "Chưa có thông báo"
                                }
                                description={
                                    view === "BOOKING"
                                        ? "Các cập nhật trạng thái đơn hàng sẽ xuất hiện tại đây."
                                        : view === "PAYMENT_REFUND"
                                            ? "Thông báo thanh toán và hoàn tiền sẽ xuất hiện tại đây."
                                            : view === "COMPLAINT"
                                                ? "Các cập nhật về khiếu nại sẽ xuất hiện tại đây."
                                                : "Các thông báo mới sẽ xuất hiện tại đây."
                                }
                            />
                        ) : null
                    }

                    // =====================================
                    // FOOTER
                    // =====================================

                    ListFooterComponent={
                        <>
                            {renderHomeFooter()}

                            {renderLoadMore()}
                        </>
                    }

                    contentContainerStyle={{
                        flexGrow: 1,
                        paddingBottom: 16,
                    }}

                    keyboardShouldPersistTaps="handled"
                />
            )}
        </View>
    );
}


// =========================================================
// MODAL PROPS
// =========================================================

export type UserNotificationModalProps = {
    visible: boolean;

    onClose: () => void;

    navigationOverride?: NativeStackNavigationProp<UserStackParamList>;

    data?: ReturnType<
        typeof useCustomerNotifications
    >;

    onOpenBooking?: (
        bookingId: number,
        focusSection?: FocusSection
    ) => void;
};


// =========================================================
// USER NOTIFICATION MODAL
// =========================================================

export default function UserNotificationModal({
    visible,
    onClose,
    data: suppliedData,
    onOpenBooking,
    navigationOverride,
}: UserNotificationModalProps) {
    // Read the existing shared notification state, without creating a new socket.
    const sharedData = useCustomerNotifications();
    const data = suppliedData ?? sharedData;

    const contextNavigation = useContext(NavigationContext) as
        NativeStackNavigationProp<UserStackParamList> | undefined;

    const navigation = navigationOverride ?? contextNavigation;

    // =====================================================
    // STATE
    // =====================================================

    const [
        view,
        setView,
    ] = useState<NotificationView>(
        "HOME"
    );

    const [
        complaintId,
        setComplaintId,
    ] = useState<number | null>(
        null
    );

    // =====================================================
    // CLOSE MODAL
    // =====================================================

    const close = () => {
        setView("HOME");

        setComplaintId(null);

        onClose();
    };

    // =====================================================
    // CLOSE COMPLAINT
    // =====================================================

    const closeComplaint = () => {
        setComplaintId(null);

        void data?.refresh();
    };

    // =====================================================
    // BACK
    // =====================================================

    const back = () => {
        if (complaintId !== null) {
            closeComplaint();

            return;
        }

        if (view !== "HOME") {
            setView("HOME");

            return;
        }

        close();
    };

    // =====================================================
    // OPEN TARGET
    // =====================================================

    const open = (
        target: NotificationTarget
    ) => {
        // =================================================
        // COMPLAINT DETAIL
        // =================================================

        if (target.kind === "complaint") {
            setComplaintId(
                target.complaintId
            );

            return;
        }

        // =================================================
        // OTHER NOTIFICATIONS
        // =================================================

        if (target.kind === "other") {
            const notification =
                target.notification;

            Alert.alert(
                notification.title ||
                "Thông báo Ocean",

                notification.content ||
                notification.body ||
                notification.message ||
                "Không có nội dung bổ sung."
            );

            return;
        }

        // =================================================
        // CLOSE BEFORE NAVIGATION
        // =================================================

        close();

        // =================================================
        // BOOKING DETAIL
        // =================================================

        if (target.kind === "booking") {
            if (onOpenBooking) {
                onOpenBooking(
                    target.bookingId,
                    target.focusSection
                );
            } else {
                navigation?.navigate(
                    "UserBookingDetail",
                    {
                        bookingId: target.bookingId,
                        focusSection: target.focusSection,
                    }
                );
            }

            return;
        }

        // =================================================
        // CHAT ROOM
        // =================================================

        if (target.kind === "chat") {
            navigation?.navigate(
                "UserTabs",
                {
                    screen: "UserMessages",

                    params: {
                        openedRoomId:
                            target.roomId,
                    },
                }
            );
        }
    };

    // =====================================================
    // RENDER
    // =====================================================
    return (
        <Modal
            visible={visible}
            animationType="slide"
            presentationStyle="fullScreen"
            transparent={false}
            statusBarTranslucent={false}
            navigationBarTranslucent={false}
            onRequestClose={back}
        >
            <SafeAreaProvider
                style={{ flex: 1 }}
            >
                <SafeAreaView
                    edges={[
                        "top",
                        "bottom",
                        "left",
                        "right",
                    ]}
                    style={{
                        flex: 1,
                        backgroundColor: "#FFFFFF",
                    }}
                >
                    <View
                        className="flex-1 bg-[#F2F4F7]"
                        style={{
                            flex: 1,
                            minHeight: 0,
                            overflow: "hidden",
                        }}
                    >
                        {data ? (
                            <CustomerNotificationPanel
                                data={data}
                                onOpenTarget={open}
                                onBack={close}
                                view={view}
                                setView={setView}
                            />
                        ) : (
                            <View style={{ flex: 1, padding: 16 }}>
                                <Pressable onPress={close} accessibilityRole="button">
                                    <Text style={{ color: NAVY, fontWeight: "600" }}>Đóng thông báo</Text>
                                </Pressable>
                                <Text style={{ color: TEAL, marginTop: 16 }}>
                                    Dữ liệu thông báo chưa được kết nối.
                                </Text>
                            </View>
                        )}

                        {data && visible && complaintId !== null && (
                            <ComplaintDetailModal
                                complaintId={complaintId}
                                onClose={() => {
                                    setComplaintId(null);
                                    void data?.refresh();
                                }}
                            />
                        )}
                    </View>
                </SafeAreaView>
            </SafeAreaProvider>
        </Modal>
    );
}
