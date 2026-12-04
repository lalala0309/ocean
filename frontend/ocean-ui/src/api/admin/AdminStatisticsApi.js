import apiClient, { authHeaders } from "../apiClient";

const getToken = () => localStorage.getItem("token");

// Thống kê số lượng booking (biểu đồ + thẻ Booking mới, Đơn hoàn tất, Tỷ lệ hủy).
// period: WEEK | MONTH | YEAR
export const getBookingStatistics = async (period = "WEEK") => {
    const response = await apiClient.get("/api/bookings/admin/statistics", {
        params: { period },
        headers: authHeaders(getToken()),
    });

    return response.data;
};

// Thống kê doanh thu (biểu đồ doanh thu + thẻ Doanh thu sàn).
// period: WEEK | MONTH | YEAR
export const getRevenueStatistics = async (period = "WEEK") => {
    const response = await apiClient.get(
        "/api/payments/admin/statistics/revenue",
        {
            params: { period },
            headers: authHeaders(getToken()),
        }
    );

    return response.data;
};

// Số khách hàng đang hoạt động. Trả về { count }.
export const getActiveCustomerCount = async () => {
    const response = await apiClient.get(
        "/api/users/admin/statistics/customers/count",
        {
            headers: authHeaders(getToken()),
        }
    );

    return response.data;
};

// Số nhà cung cấp đang hoạt động. Trả về { count }.
export const getActiveProviderCount = async () => {
    const response = await apiClient.get(
        "/api/providers/admin/statistics/count",
        {
            headers: authHeaders(getToken()),
        }
    );

    return response.data;
};

// Tổng quan dịch vụ và đánh giá.
// Trả về { serviceCount, ratingCount, ratingAvg }.
export const getServiceOverview = async () => {
    const response = await apiClient.get(
        "/api/services/admin/statistics/overview",
        {
            headers: authHeaders(getToken()),
        }
    );

    return response.data;
};