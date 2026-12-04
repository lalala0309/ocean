import apiClient, {
    authHeaders,
} from "./apiClient";

const getToken = () => localStorage.getItem("token");

/**
 * Lấy toàn bộ danh sách hoàn tiền
 */
export const getAllRefunds = async () => {

    const response = await apiClient.get(
        "/api/payment-refunds",
        {
            headers: authHeaders(getToken()),
        }
    );

    return response.data;
};

/**
 * Lấy chi tiết một yêu cầu hoàn tiền
 */
export const getRefundById = async (refundId) => {

    const response = await apiClient.get(
        `/api/payment-refunds/${refundId}`,
        {
            headers: authHeaders(getToken()),
        }
    );

    return response.data;
};

/**
 * Admin bắt đầu xử lý hoàn tiền
 */
export const markRefundProcessing = async (refundId) => {

    const response = await apiClient.put(
        `/api/payment-refunds/${refundId}/processing`,
        {},
        {
            headers: authHeaders(getToken()),
        }
    );

    return response.data;
};

/**
 * Đồng bộ tài khoản nhận hoàn tiền từ Auth Service
 */
export const refreshRefundBankAccount = async (
    refundId
) => {

    const response = await apiClient.put(
        `/api/payment-refunds/${refundId}/refresh-bank-account`,
        {},
        {
            headers: authHeaders(getToken()),
        }
    );

    return response.data;
};

/**
 * Khách hàng đồng bộ tất cả yêu cầu hoàn tiền
 * đang chờ thông tin tài khoản.
 */
export const refreshMyRefundBankAccounts = async () => {

    const response = await apiClient.put(
        "/api/payment-refunds/my-refunds/refresh-bank-account",
        {},
        {
            headers: authHeaders(getToken()),
        }
    );

    return response.data;
};

/**
 * Danh sách hoàn tiền phân trang (chỉ admin)
 */
export const getRefundsPage = async ({
    status,
    page = 0,
    size = 10,
} = {}) => {
    const response = await apiClient.get(
        "/api/payment-refunds/page",
        {
            headers: authHeaders(getToken()),
            params: {
                status: status || undefined,
                page,
                size,
            },
        }
    );

    return response.data;
};