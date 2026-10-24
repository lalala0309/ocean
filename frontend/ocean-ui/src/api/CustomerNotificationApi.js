
import apiClient, { authHeaders } from "./apiClient";

/**
 * =========================================================
 * CUSTOMER NOTIFICATION API
 * =========================================================
 *
 * Sử dụng Axios instance chung của Ocean.
 *
 * Base URL:
 * VITE_API_BASE_URL
 *
 * Các API:
 * GET   /api/notifications
 * GET   /api/notifications/unread-count
 * PATCH /api/notifications/{notificationId}/read
 * PATCH /api/notifications/read-all
 *
 * =========================================================
 */

/**
 * Lấy JWT của Customer đang đăng nhập.
 */
const getCustomerToken = () => {
    return localStorage.getItem("token");
};

/**
 * Kiểm tra token và tạo Authorization headers.
 */
const getNotificationHeaders = () => {
    const token = getCustomerToken();

    if (!token) {
        throw new Error(
            "Bạn cần đăng nhập để xem thông báo."
        );
    }

    return authHeaders(token);
};

/**
 * Chuẩn hóa thông báo lỗi từ Axios.
 */
const handleNotificationError = (error) => {
    const message =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        "Không thể kết nối đến Notification Service.";

    throw new Error(message);
};

/**
 * =========================================================
 * 1. LẤY DANH SÁCH THÔNG BÁO CUSTOMER
 * =========================================================
 *
 * GET /api/notifications?page=0&size=30
 *
 * Response:
 * {
 *     content: [...],
 *     totalElements: ...,
 *     totalPages: ...,
 *     hasNext: ...
 * }
 */
export const getCustomerNotifications = async ({
    page = 0,
    size = 30,
} = {}) => {
    try {
        const response = await apiClient.get(
            "/api/notifications",
            {
                params: {
                    page,
                    size,
                },
                headers: getNotificationHeaders(),
            }
        );

        return response.data;
    } catch (error) {
        handleNotificationError(error);
    }
};

/**
 * =========================================================
 * 2. ĐẾM SỐ THÔNG BÁO CHƯA ĐỌC
 * =========================================================
 *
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

/**
 * =========================================================
 * 3. ĐÁNH DẤU MỘT THÔNG BÁO ĐÃ ĐỌC
 * =========================================================
 *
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

/**
 * =========================================================
 * 4. ĐÁNH DẤU TẤT CẢ THÔNG BÁO ĐÃ ĐỌC
 * =========================================================
 *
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
