import apiClient, { authHeaders } from "../apiClient";

const getToken = () => localStorage.getItem("token");

// Lấy danh sách booking cho admin (có phân trang).
// period: ALL | WEEK | MONTH | YEAR
export const getAdminBookings = async ({
    status,
    period,
    keyword,
    page = 0,
    size = 10,
} = {}) => {
    const params = { page, size };

    if (status) params.status = status;
    if (period && period !== "ALL") params.period = period;
    if (keyword) params.keyword = keyword;

    const response = await apiClient.get("/api/bookings/admin", {
        params,
        headers: authHeaders(getToken()),
    });

    return response.data;
};

// Lấy chi tiết một booking (dùng API có sẵn).
export const getAdminBookingDetail = async (bookingId) => {
    const response = await apiClient.get(`/api/bookings/${bookingId}`, {
        headers: authHeaders(getToken()),
    });

    return response.data;
};