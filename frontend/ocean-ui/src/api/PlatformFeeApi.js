import apiClient, { authHeaders } from "./apiClient";

const getToken = () => localStorage.getItem("token");

// Xem tỷ lệ phí sàn đang áp dụng. Trả về { rate: 0.10, percent: 10 }.
export const getPlatformFee = async () => {
    const response = await apiClient.get(
        "/api/payments/admin/platform-fee",
        { headers: authHeaders(getToken()) }
    );

    return response.data;
};

// Admin đổi phí sàn. percent là số phần trăm, ví dụ 12 = 12%.
export const updatePlatformFee = async (percent) => {
    const response = await apiClient.put(
        "/api/payments/admin/platform-fee",
        { percent },
        { headers: authHeaders(getToken()) }
    );

    return response.data;
};