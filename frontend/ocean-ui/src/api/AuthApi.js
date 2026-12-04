import apiClient, { authHeaders } from "./apiClient";

// Đường dẫn API xác thực dùng chung.
const AUTH_BASE = "/api/auth";

/**
 * Đăng nhập bằng email và mật khẩu.
 * Không ghi log payload, mật khẩu hoặc JWT.
 */
export const login = async (payload) => {
    const response = await apiClient.post(
        `${AUTH_BASE}/login`,
        payload
    );

    return response.data;
};

/**
 * Đăng nhập bằng tài khoản Google.
 * Giữ nguyên payload và response hiện tại.
 */
export const loginWithGoogle = async (payload) => {
    const response = await apiClient.post(
        `${AUTH_BASE}/google`,
        payload
    );

    return response.data;
};

/**
 * Đăng ký tài khoản mới.
 */
export const register = async (payload) => {
    const response = await apiClient.post(
        `${AUTH_BASE}/register`,
        payload
    );

    return response.data;
};

/**
 * Kiểm tra điều kiện xóa tài khoản.
 *
 * FE09 - Request Cancellation.
 * Hỗ trợ hủy request khi component không còn sử dụng.
 * Không cache kết quả kiểm tra nghiệp vụ.
 */
export const getAccountDeletionEligibility = async (
    { signal } = {}
) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.get(
        `${AUTH_BASE}/me/deletion-eligibility`,
        {
            headers: authHeaders(token),
            signal,
        }
    );

    return response.data;
};

/**
 * Gửi yêu cầu xóa tài khoản khách hàng.
 * Giữ nguyên cơ chế xác thực và xác nhận xóa.
 */
export const deleteCustomerAccount = async (password) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.post(
        `${AUTH_BASE}/me/deletion`,
        {
            password,
            confirmation: "XOA",
        },
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};
