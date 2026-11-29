import apiClient, {
    getAuthHeaders,
    authHeaders,
} from "./apiClient";

export async function getBookingRefundDetail(id: number) {
    try {
        const r = await apiClient.get(`/api/payment-refunds/booking/${id}`, { headers: await getAuthHeaders() });
        return r.status === 204 || r.data === "" ? null : r.data?.data ?? r.data ?? null;
    }
    catch (e: any) {
        if (e.response?.status === 404 || e.response?.status === 204)
            return null;
        throw e;
    }
}
// =====================================================
// CUSTOMER REFUNDS
// =====================================================

const REFUND_BASE = "/api/payment-refunds";

export type RefundPage = {
    content: Record<string, any>[];
    totalElements: number;
    last?: boolean;
};

/**
 * Lấy danh sách hoàn tiền của khách hàng.
 * Phân trang giống bản Web.
 */
export const getMyRefunds = async (
    token: string,
    page: number = 0,
    size: number = 4,
    signal?: AbortSignal,
): Promise<RefundPage> => {
    const response = await apiClient.get(
        `${REFUND_BASE}/my-refunds`,
        {
            headers: authHeaders(token),

            params: {
                page,
                size,
            },

            signal,
            timeout: 12000,
        },
    );

    const data =
        response.data?.data ??
        response.data;

    if (
        !Array.isArray(data?.content) ||
        data?.totalElements == null ||
        !Number.isFinite(
            Number(data.totalElements),
        ) ||
        Number(data.totalElements) < 0
    ) {
        throw new Error(
            "Dữ liệu danh sách hoàn tiền không hợp lệ.",
        );
    }

    return {
        ...data,

        content: data.content,

        totalElements:
            Number(data.totalElements),
    };
};

/**
 * Lấy chi tiết một yêu cầu hoàn tiền.
 */
export const getRefundById = async (
    refundId: number,
) => {
    const response = await apiClient.get(
        `${REFUND_BASE}/${refundId}`,
        {
            headers: await getAuthHeaders(),
        },
    );

    return response.data;
};

/**
 * Đồng bộ thông tin nhận tiền
 * của một yêu cầu hoàn tiền.
 */
export const refreshRefundBankAccount = async (
    refundId: number,
) => {
    const response = await apiClient.put(
        `${REFUND_BASE}/${refundId}/refresh-bank-account`,
        {},
        {
            headers: await getAuthHeaders(),
        },
    );

    return response.data;
};

/**
 * Đồng bộ thông tin nhận tiền của
 * tất cả yêu cầu hoàn tiền đang chờ.
 */
export const refreshMyRefundBankAccounts = async (
    token: string,
) => {
    const response = await apiClient.put(
        `${REFUND_BASE}/my-refunds/refresh-bank-account`,
        {},
        {
            headers: authHeaders(token),
        },
    );

    return response.data;
};