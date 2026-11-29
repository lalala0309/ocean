import apiClient, { authHeaders } from "./apiClient";

// Danh sách khoản thu nhập của provider đang đăng nhập.
// from/to (tùy chọn) dạng "2026-11-01T00:00:00", khoảng lọc là [from, to).
export const getMyProviderPayouts = async (
    token,
    { page = 0, size = 10, from = null, to = null } = {}
) => {
    const response = await apiClient.get(
        "/api/payments/provider-payouts/me",
        {
            params: { page, size, from, to },
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Tổng tiền provider đã nhận trong khoảng thời gian.
export const getMyProviderPayoutSummary = async (
    token,
    { from = null, to = null } = {}
) => {
    const response = await apiClient.get(
        "/api/payments/provider-payouts/me/summary",
        {
            params: { from, to },
            headers: authHeaders(token),
        }
    );

    return response.data;
};