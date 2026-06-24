import apiClient from "./apiClient";

/**
 * Tạo booking mới
 */
export const createBooking = async (payload) => {
    const response = await apiClient.post(
        "/api/bookings",
        payload
    );

    return response.data;
};

/**
 * Lấy lịch sử booking của khách hàng
 */
export const getCustomerBookings = async (
    customerId
) => {
    const response = await apiClient.get(
        `/api/bookings/customer/${customerId}`
    );

    return response.data;
};

/**
 * Lấy danh sách booking của provider
 */
export const getProviderBookings = async (providerId) => {
    const response = await apiClient.get(
        `/api/bookings/provider/${providerId}`
    );

    return response.data;
};

/**
 * Provider xác nhận booking
 */
export const confirmBooking = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/confirm`
    );

    return response.data;
};

/**
 * Provider từ chối booking
 */
export const rejectBooking = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/reject`
    );

    return response.data;
};

/**
 * Provider đang đến địa điểm
 */
export const markArriving = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/arriving`
    );

    return response.data;
};

/**
 * Provider đã đến địa điểm
 */
export const markArrived = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/arrived`
    );

    return response.data;
};

/**
 * Bắt đầu thực hiện dịch vụ
 */
export const startBooking = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/start`
    );

    return response.data;
};

/**
 * Upload ảnh hoàn thành dịch vụ
 */
export const uploadCompletionImage = async (bookingId, file) => {
    const formData = new FormData();

    formData.append("image", file);

    const response = await apiClient.post(
        `/api/bookings/${bookingId}/completion-image`,
        formData,
        {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        }
    );

    return response.data;
};

/**
 * Provider gửi yêu cầu khách hàng xác nhận hoàn thành
 */
export const requestCompletion = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/request-completion`
    );

    return response.data;
};

/**
 * Khách hàng xác nhận hoàn thành dịch vụ
 */
export const confirmCompletion = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/confirm-completion`
    );

    return response.data;
};

/**
 * Khách hàng hủy booking
 */
export const cancelBooking = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/cancel`
    );

    return response.data;
};