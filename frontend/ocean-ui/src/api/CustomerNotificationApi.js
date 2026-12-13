
import {
    parseApiTimestamp,
} from "../utils/dateTime";

import apiClient, {
    authHeaders,
} from "./apiClient";


// =========================================================
// NOTIFICATION CATEGORIES
// =========================================================

export const NOTIFICATION_CATEGORY = {
    BOOKING: "BOOKING",

    PAYMENT_REFUND: "PAYMENT_REFUND",

    WALLET: "WALLET",

    COMPLAINT: "COMPLAINT",

    CHAT: "CHAT",

    SYSTEM: "SYSTEM",
};


// =========================================================
// PAYMENT & REFUND EVENT TYPES
// =========================================================

export const PAYMENT_NOTIFICATION_TYPES = {
    PAYMENT_PENDING: "PAYMENT_PENDING",

    PAYMENT_SUCCESS: "PAYMENT_SUCCESS",

    PAYMENT_EXPIRED: "PAYMENT_EXPIRED",

    REFUND_PENDING: "REFUND_PENDING",

    REFUND_COMPLETED: "REFUND_COMPLETED",

    REFUND_FAILED: "REFUND_FAILED",

    REFUND_REVIEW_REQUIRED: "REFUND_REVIEW_REQUIRED",
};


// =========================================================
// TOKEN
// =========================================================

// Tạo Authorization headers từ token của Ocean Web.
const getNotificationHeaders = () => {
    const token = localStorage.getItem("token");

    const cleanToken = String(token || "")
        .trim()
        .replace(/^Bearer\s+/i, "");

    if (
        !cleanToken ||
        cleanToken === "[object Object]" ||
        cleanToken === "undefined" ||
        cleanToken === "null"
    ) {
        throw new Error(
            "Bạn cần đăng nhập để xem thông báo."
        );
    }

    return authHeaders(cleanToken);
};


// =========================================================
// ERROR HANDLING
// =========================================================

// Chuẩn hóa thông báo lỗi từ Axios.
const handleNotificationError = (error) => {
    const message =
        error?.response?.data?.message ||
        error?.response?.data?.detail ||
        error?.response?.data?.error ||
        error?.message ||
        "Không thể kết nối đến Notification Service.";

    throw new Error(message);
};


// =========================================================
// HELPERS
// =========================================================

// Chuẩn hóa danh mục thông báo.
// Không truyền category thì backend trả tất cả thông báo.
const normalizeCategory = (category) => {
    if (
        category == null ||
        String(category).trim() === ""
    ) {
        return null;
    }

    return String(category)
        .trim()
        .toUpperCase();
};

// Chuẩn hóa loại thông báo.
const normalizeNotificationType = (type) => {
    return String(type || "")
        .trim()
        .toUpperCase();
};

// Chuẩn hóa ID đơn dịch vụ.
const normalizeBookingId = (bookingId) => {
    if (
        bookingId === null ||
        bookingId === undefined ||
        String(bookingId).trim() === ""
    ) {
        return null;
    }

    const id = Number(bookingId);

    if (
        !Number.isSafeInteger(id) ||
        id <= 0
    ) {
        return null;
    }

    return id;
};

// Lấy metadata từ thông báo, hỗ trợ object và JSON string.
const getNotificationMetadata = (notification) => {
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

            if (
                parsed &&
                typeof parsed === "object" &&
                !Array.isArray(parsed)
            ) {
                return parsed;
            }
        } catch (error) {
            console.error(
                "PARSE NOTIFICATION METADATA ERROR:",
                error
            );
        }
    }

    return {};
};

// Lấy ID đơn dịch vụ từ reference hoặc metadata.
export const getNotificationBookingId = (
    notification
) => {
    if (!notification) {
        return null;
    }

    const metadata =
        getNotificationMetadata(notification);

    const referenceType = String(
        notification.referenceType || ""
    ).toUpperCase();

    const rawBookingId =
        referenceType === "BOOKING"
            ? notification.referenceId ??
            metadata.bookingId ??
            notification.bookingId
            : metadata.bookingId ??
            notification.bookingId;

    return normalizeBookingId(rawBookingId);
};

// Kiểm tra thông báo thuộc nhóm thanh toán và hoàn tiền.
export const isPaymentRefundNotification = (
    notification
) => {
    if (!notification) {
        return false;
    }

    const category = normalizeCategory(
        notification.category
    );

    if (
        category ===
        NOTIFICATION_CATEGORY.PAYMENT_REFUND
    ) {
        return true;
    }

    const type = normalizeNotificationType(
        notification.type
    );

    return (
        type.startsWith("PAYMENT_") ||
        type.startsWith("REFUND_")
    );
};


// =========================================================
// XỬ LÝ THỜI GIAN THÔNG BÁO
// =========================================================

// Chuẩn hóa timestamp từ backend theo cấu hình múi giờ API.
// Ưu tiên thời điểm phát sinh sự kiện, sau đó đến thời điểm tạo.
const getNotificationTimestamp = (
    notification
) => {
    const value =
        notification?.eventOccurredAt ||
        notification?.createdAt;

    if (!value) {
        return 0;
    }

    const timestamp =
        parseApiTimestamp(value);

    return Number.isFinite(timestamp)
        ? timestamp
        : 0;
};

// Sắp xếp thông báo mới nhất lên trước.
// Dùng notificationId để phân biệt các thông báo cùng thời điểm.
export const sortCustomerNotificationsNewestFirst = (
    notifications = []
) => {
    if (!Array.isArray(notifications)) {
        return [];
    }

    return [...notifications].sort((a, b) => {
        const timeDifference =
            getNotificationTimestamp(b) -
            getNotificationTimestamp(a);

        if (timeDifference !== 0) {
            return timeDifference;
        }

        return (
            Number(b?.notificationId || 0) -
            Number(a?.notificationId || 0)
        );
    });
};


// =========================================================
// DANH SÁCH THÔNG BÁO
// =========================================================

// Lấy danh sách thông báo theo trang, danh mục và trạng thái đọc.
export const getCustomerNotifications = async ({
    page = 0,
    size = 30,
    category = null,
    isRead = null,
} = {}) => {
    try {
        const params = {
            page,
            size,
        };

        const normalizedCategory =
            normalizeCategory(category);

        if (normalizedCategory) {
            params.category =
                normalizedCategory;
        }

        if (typeof isRead === "boolean") {
            params.isRead = isRead;
        }

        const response = await apiClient.get(
            "/api/notifications",
            {
                params,
                headers: getNotificationHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        handleNotificationError(error);
    }
};


// =========================================================
// THÔNG BÁO THANH TOÁN VÀ HOÀN TIỀN
// =========================================================

// Lấy một trang thông báo thanh toán và hoàn tiền.
export const getCustomerPaymentRefundNotifications = async ({
    page = 0,
    size = 30,
    isRead = null,
} = {}) => {
    return getCustomerNotifications({
        page,

        size,

        category:
            NOTIFICATION_CATEGORY.PAYMENT_REFUND,

        isRead,
    });
};

// Lấy toàn bộ lịch sử thông báo thanh toán và hoàn tiền
// bằng cơ chế phân trang hiện tại của backend.
export const getAllCustomerPaymentRefundNotifications =
    async () => {
        const allNotifications = [];

        let page = 0;
        let hasNext = true;

        const size = 100;

        while (hasNext) {
            const response =
                await getCustomerPaymentRefundNotifications({
                    page,
                    size,
                });

            const items = Array.isArray(
                response?.content
            )
                ? response.content
                : [];

            allNotifications.push(
                ...items
            );

            hasNext =
                response?.hasNext === true;

            page += 1;
        }

        return sortCustomerNotificationsNewestFirst(
            allNotifications
        );
    };


// =========================================================
// LỊCH SỬ THANH TOÁN THEO ĐƠN DỊCH VỤ
// =========================================================

// Lấy lịch sử thông báo thanh toán của một đơn cụ thể.
// Trạng thái thanh toán chính thức vẫn do Payment Service quản lý.
export const getCustomerBookingPaymentNotifications =
    async (bookingId) => {
        const normalizedBookingId =
            normalizeBookingId(bookingId);

        if (normalizedBookingId === null) {
            throw new Error(
                "Booking ID không hợp lệ."
            );
        }

        // Chỉ tải thông báo của đơn đang xem.
        let allNotifications = [];

        try {
            const response =
                await apiClient.get(
                    `/api/notifications/by-booking/${normalizedBookingId}`,
                    {
                        headers:
                            getNotificationHeaders(),
                    }
                );

            allNotifications = Array.isArray(
                response.data
            )
                ? response.data
                : [];
        } catch (error) {
            handleNotificationError(error);
        }

        const bookingNotifications =
            allNotifications.filter(
                (notification) => {
                    if (
                        !isPaymentRefundNotification(
                            notification
                        )
                    ) {
                        return false;
                    }

                    const notificationBookingId =
                        getNotificationBookingId(
                            notification
                        );

                    return (
                        notificationBookingId ===
                        normalizedBookingId
                    );
                }
            );

        // Sắp xếp timeline từ sự kiện cũ đến mới.
        return bookingNotifications.sort(
            (a, b) => {
                const timeDifference =
                    getNotificationTimestamp(a) -
                    getNotificationTimestamp(b);

                if (timeDifference !== 0) {
                    return timeDifference;
                }

                return (
                    Number(a?.notificationId || 0) -
                    Number(b?.notificationId || 0)
                );
            }
        );
    };


// =========================================================
// GOM NHÓM THÔNG BÁO THANH TOÁN THEO ĐƠN
// =========================================================

// Mỗi đơn dịch vụ có một nhóm thông báo đại diện.
// Giữ lại các sự kiện gốc để hiển thị lịch sử thanh toán.
export const groupPaymentRefundNotificationsByBooking = (
    notifications = []
) => {
    if (!Array.isArray(notifications)) {
        return [];
    }

    const groups = new Map();

    const ungrouped = [];

    notifications.forEach((notification) => {
        if (!notification) {
            return;
        }

        if (
            !isPaymentRefundNotification(
                notification
            )
        ) {
            return;
        }

        const bookingId =
            getNotificationBookingId(
                notification
            );

        if (bookingId === null) {
            ungrouped.push(notification);

            return;
        }

        const key = String(bookingId);

        if (!groups.has(key)) {
            groups.set(key, []);
        }

        groups.get(key).push(
            notification
        );
    });

    const groupedNotifications = [];

    groups.forEach((items, key) => {
        // Sự kiện mới nhất đại diện cho nhóm thông báo.
        const sortedItems =
            sortCustomerNotificationsNewestFirst(
                items
            );

        const latest =
            sortedItems[0];

        const unreadItems =
            sortedItems.filter(
                (item) =>
                    item.isRead === false
            );

        // Bổ sung thông tin dịch vụ từ các sự kiện cùng đơn.
        const detailItem =
            sortedItems.find((item) => {
                const metadata =
                    getNotificationMetadata(
                        item
                    );

                return (
                    metadata.serviceName ||
                    metadata.packageName ||
                    metadata.serviceImage
                );
            }) || latest;

        const mergedMetadata = {
            ...getNotificationMetadata(
                detailItem
            ),

            ...getNotificationMetadata(
                latest
            ),

            bookingId: Number(key),
        };

        groupedNotifications.push({
            ...latest,

            bookingId: Number(key),

            referenceType: "BOOKING",

            referenceId: Number(key),

            category:
                NOTIFICATION_CATEGORY.PAYMENT_REFUND,

            metadata: mergedMetadata,

            groupCount:
                sortedItems.length,

            groupNotificationIds:
                sortedItems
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

            isRead:
                unreadItems.length === 0,

            // Timeline được hiển thị theo thứ tự cũ đến mới.
            paymentEvents:
                [...sortedItems].reverse(),
        });
    });

    return sortCustomerNotificationsNewestFirst([
        ...groupedNotifications,

        ...ungrouped,
    ]);
};


// =========================================================
// CHI TIẾT THÔNG BÁO
// =========================================================

// Lấy chi tiết thông báo theo ID.
export const getCustomerNotificationDetail = async (
    notificationId
) => {
    if (notificationId == null) {
        throw new Error(
            "Thiếu ID thông báo."
        );
    }

    try {
        const response = await apiClient.get(
            `/api/notifications/${encodeURIComponent(notificationId)}`,
            {
                headers:
                    getNotificationHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        handleNotificationError(error);
    }
};


// =========================================================
// SỐ LƯỢNG THÔNG BÁO CHƯA ĐỌC
// =========================================================

// Lấy tổng số thông báo chưa đọc của người dùng hiện tại.
export const getCustomerUnreadCount = async () => {
    try {
        const response = await apiClient.get(
            "/api/notifications/unread-count",
            {
                headers:
                    getNotificationHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        handleNotificationError(error);
    }
};


// =========================================================
// ĐÁNH DẤU THÔNG BÁO ĐÃ ĐỌC
// =========================================================

// Đánh dấu một thông báo đã đọc.
export const markCustomerNotificationRead = async (
    notificationId
) => {
    if (notificationId == null) {
        throw new Error(
            "Thiếu ID thông báo cần đánh dấu đã đọc."
        );
    }

    try {
        const response = await apiClient.patch(
            `/api/notifications/${encodeURIComponent(notificationId)}/read`,

            null,

            {
                headers:
                    getNotificationHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        handleNotificationError(error);
    }
};

// Đánh dấu các thông báo thanh toán cùng nhóm đã đọc.
// Tách các ID thành công và thất bại để giao diện đồng bộ.
export const markPaymentNotificationGroupRead = async (
    notificationIds = []
) => {
    if (!Array.isArray(notificationIds)) {
        return {
            successfulIds: [],

            failedIds: [],
        };
    }

    const uniqueIds = [
        ...new Set(
            notificationIds.filter(
                (id) => id != null
            )
        ),
    ];

    if (uniqueIds.length === 0) {
        return {
            successfulIds: [],

            failedIds: [],
        };
    }

    const results = await Promise.allSettled(
        uniqueIds.map(
            (notificationId) =>
                markCustomerNotificationRead(
                    notificationId
                )
        )
    );

    const successfulIds = [];

    const failedIds = [];

    results.forEach((result, index) => {
        if (result.status === "fulfilled") {
            successfulIds.push(
                uniqueIds[index]
            );
        } else {
            failedIds.push(
                uniqueIds[index]
            );
        }
    });

    return {
        successfulIds,

        failedIds,
    };
};

// Đánh dấu toàn bộ thông báo của người dùng đã đọc.
export const markAllCustomerNotificationsRead = async () => {
    try {
        const response = await apiClient.patch(
            "/api/notifications/read-all",

            null,

            {
                headers:
                    getNotificationHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        handleNotificationError(error);
    }
};
