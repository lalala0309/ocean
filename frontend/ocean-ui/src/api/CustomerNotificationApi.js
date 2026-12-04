import apiClient, { authHeaders } from "./apiClient";

/**
 * =========================================================
 * CUSTOMER NOTIFICATION API - OCEAN MOBILE
 * =========================================================
 *
 * Sử dụng Axios instance chung của Ocean.
 *
 * API:
 *
 * GET   /api/notifications
 * GET   /api/notifications/unread-count
 * GET   /api/notifications/{notificationId}
 *
 * PATCH /api/notifications/{notificationId}/read
 * PATCH /api/notifications/read-all
 *
 * =========================================================
 */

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

/**
 * Tạo Authorization headers từ token của Mobile.
 */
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

/**
 * Chuẩn hóa thông báo lỗi từ Axios.
 */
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

/**
 * Chuẩn hóa category.
 *
 * Không truyền category:
 * Backend trả về tất cả thông báo.
 */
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

/**
 * Chuẩn hóa notification type.
 */
const normalizeNotificationType = (type) => {
    return String(type || "")
        .trim()
        .toUpperCase();
};

/**
 * Chuẩn hóa ID Booking.
 */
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

/**
 * Lấy metadata của notification.
 */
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

/**
 * Lấy Booking ID từ thông báo.
 *
 * PAYMENT_REFUND:
 * referenceType = BOOKING
 * referenceId = bookingId
 *
 * Có thể dùng metadata.bookingId làm fallback.
 */
export const getNotificationBookingId = (notification) => {
    if (!notification) {
        return null;
    }

    const metadata = getNotificationMetadata(notification);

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

/**
 * Kiểm tra thông báo thuộc nhóm thanh toán & hoàn tiền.
 */
export const isPaymentRefundNotification = (
    notification
) => {
    if (!notification) {
        return false;
    }

    const category = normalizeCategory(
        notification.category
    );

    if (category === NOTIFICATION_CATEGORY.PAYMENT_REFUND) {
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

/**
 * Lấy thời điểm xảy ra sự kiện.
 */
const getNotificationTimestamp = (notification) => {
    const value =
        notification?.eventOccurredAt ||
        notification?.createdAt;

    if (!value) {
        return 0;
    }

    const timestamp = new Date(value).getTime();

    return Number.isFinite(timestamp)
        ? timestamp
        : 0;
};

/**
 * Sắp xếp thông báo mới nhất lên trước.
 */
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
// 1. GET CUSTOMER NOTIFICATIONS
// =========================================================

/**
 * GET /api/notifications
 *
 * Hỗ trợ:
 *
 * page
 * size
 * category
 * isRead
 *
 * Ví dụ:
 *
 * getCustomerNotifications(token)
 *
 * getCustomerNotifications(token, {
 *     category: "PAYMENT_REFUND"
 * })
 *
 * getCustomerNotifications(token, {
 *     category: "COMPLAINT",
 *     page: 0,
 *     size: 30
 * })
 *
 * =========================================================
 */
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
            params.category = normalizedCategory;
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
// 2. GET PAYMENT & REFUND NOTIFICATIONS
// =========================================================

/**
 * Lấy thông báo thuộc category PAYMENT_REFUND.
 *
 * Chỉ lấy một trang.
 *
 * Khi cần tải toàn bộ lịch sử, sử dụng hàm
 * getAllCustomerPaymentRefundNotifications(token).
 */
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

// =========================================================
// 3. GET ALL PAYMENT & REFUND NOTIFICATIONS
// =========================================================

/**
 * Lấy toàn bộ thông báo thanh toán & hoàn tiền
 * bằng cách phân trang qua API hiện tại.
 *
 * Dùng để tổng hợp timeline theo Booking.
 *
 * Lưu ý:
 * Với hệ thống có nhiều dữ liệu, sau này nên tạo
 * backend API chuyên lấy lịch sử theo Booking.
 */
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

            allNotifications.push(...items);

            hasNext = response?.hasNext === true;

            page += 1;
        }

        return sortCustomerNotificationsNewestFirst(
            allNotifications
        );
    };

// =========================================================
// 4. GET PAYMENT HISTORY BY BOOKING ID
// =========================================================

/**
 * Lấy lịch sử thông báo thanh toán của một Booking.
 *
 * Ví dụ:
 *
 * Booking #18:
 *
 * PAYMENT_PENDING
 * PAYMENT_SUCCESS
 *
 * Hàm này chỉ lấy lịch sử NOTIFICATION.
 *
 * Trạng thái thanh toán chính thức vẫn phải
 * được xác định từ PAYMENT-SERVICE.
 */
export const getCustomerBookingPaymentNotifications =
    async (bookingId) => {
        const normalizedBookingId =
            normalizeBookingId(bookingId);

        if (normalizedBookingId === null) {
            throw new Error(
                "Booking ID không hợp lệ."
            );
        }

        // Chỉ lấy thông báo thanh toán của đúng đơn đang xem,
        // không tải toàn bộ lịch sử của khách ở mỗi lần cập nhật.
        let allNotifications = [];

        try {
            const response = await apiClient.get(
                `/api/notifications/by-booking/${normalizedBookingId}`,
                {
                    headers: getNotificationHeaders(),
                }
            );

            allNotifications = Array.isArray(response.data)
                ? response.data
                : [];
        } catch (error) {
            handleNotificationError(error);
        }

        const bookingNotifications =
            allNotifications.filter((notification) => {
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
            });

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
// 5. GROUP PAYMENT & REFUND NOTIFICATIONS BY BOOKING
// =========================================================

/**
 * Gom thông báo thanh toán theo bookingId.
 *
 * Mỗi Booking chỉ có một nhóm.
 *
 * Không xóa các sự kiện gốc.
 *
 * Ví dụ:
 *
 * Booking #18:
 * - PAYMENT_PENDING
 * - PAYMENT_SUCCESS
 *
 * Danh sách chỉ hiển thị một nhóm đại diện,
 * lấy sự kiện mới nhất làm tiêu đề.
 *
 * =========================================================
 */
export const groupPaymentRefundNotificationsByBooking = (
    notifications = []
) => {
    if (!Array.isArray(notifications)) {
        return [];
    }

    const groups = new Map();

    const ungrouped = [];

    notifications.forEach((notification) => {
        if (!notification) return;

        if (
            !isPaymentRefundNotification(
                notification
            )
        ) {
            return;
        }

        const bookingId =
            getNotificationBookingId(notification);

        if (bookingId === null) {
            ungrouped.push(notification);
            return;
        }

        const key = String(bookingId);

        if (!groups.has(key)) {
            groups.set(key, []);
        }

        groups.get(key).push(notification);
    });

    const groupedNotifications = [];

    groups.forEach((items, key) => {
        const sortedItems =
            sortCustomerNotificationsNewestFirst(
                items
            );

        const latest = sortedItems[0];

        const unreadItems = sortedItems.filter(
            (item) => item.isRead === false
        );

        const detailItem =
            sortedItems.find((item) => {
                const metadata =
                    getNotificationMetadata(item);

                return (
                    metadata.serviceName ||
                    metadata.packageName ||
                    metadata.serviceImage
                );
            }) || latest;

        const mergedMetadata = {
            ...getNotificationMetadata(detailItem),
            ...getNotificationMetadata(latest),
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

            groupCount: sortedItems.length,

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

            isRead: unreadItems.length === 0,

            // Giữ các sự kiện để hiển thị timeline.
            paymentEvents: [...sortedItems].reverse(),
        });
    });

    return sortCustomerNotificationsNewestFirst([
        ...groupedNotifications,
        ...ungrouped,
    ]);
};

// =========================================================
// 6. GET CUSTOMER NOTIFICATION DETAIL
// =========================================================

/**
 * GET /api/notifications/{notificationId}
 */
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
                headers: getNotificationHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        handleNotificationError(error);
    }
};

// =========================================================
// 7. GET UNREAD COUNT
// =========================================================

/**
 * GET /api/notifications/unread-count
 *
 * Response:
 * {
 *     unreadCount: 5
 * }
 */
export const getCustomerUnreadCount = async () => {
    try {
        const response = await apiClient.get(
            "/api/notifications/unread-count",
            {
                headers: getNotificationHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        handleNotificationError(error);
    }
};

// =========================================================
// 8. MARK ONE NOTIFICATION AS READ
// =========================================================

/**
 * PATCH /api/notifications/{notificationId}/read
 */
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
                headers: getNotificationHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        handleNotificationError(error);
    }
};
// =========================================================
// 9. MARK GROUP AS READ
// =========================================================

/**
 * Đánh dấu các thông báo thuộc một Booking
 * đã đọc.
 *
 * Không làm mất lịch sử.
 *
 * Sử dụng khi khách mở thông báo
 * thanh toán được gộp theo đơn.
 */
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
        uniqueIds.map((notificationId) =>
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

// =========================================================
// 10. MARK ALL AS READ
// =========================================================

/**
 * PATCH /api/notifications/read-all
 */
export const markAllCustomerNotificationsRead = async () => {
    try {
        const response = await apiClient.patch(
            "/api/notifications/read-all",
            null,
            {
                headers: getNotificationHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        handleNotificationError(error);
    }
};