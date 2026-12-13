import apiClient, {
    getAuthHeaders,
    authHeaders,
} from "./apiClient";

const REFUND_BASE = "/api/payment-refunds";

export type RefundPage = {
    content: Record<string, any>[];
    totalElements: number;
    last?: boolean;
};

// Existing booking refund lookup.
export async function getBookingRefundDetail(id: number) {
    try {
        const response = await apiClient.get(
            `${REFUND_BASE}/booking/${id}`,
            { headers: await getAuthHeaders() },
        );

        return response.status === 204 || response.data === ""
            ? null
            : response.data?.data ?? response.data ?? null;
    } catch (error: any) {
        if ([404, 204].includes(error?.response?.status)) {
            return null;
        }
        throw error;
    }
}

// =====================================================
// CUSTOMER REFUNDS — same page size and GET retry as Web
// =====================================================

export const getMyRefunds = async (
    token: string,
    page: number = 0,
    size: number = 4,
    signal?: AbortSignal,
): Promise<RefundPage> => {
    const request = () => apiClient.get(
        `${REFUND_BASE}/my-refunds`,
        {
            headers: authHeaders(token),
            params: { page, size },
            signal,
            timeout: 12000,
        },
    );

    let response;
    try {
        response = await request();
    } catch (error: any) {
        const status = error?.response?.status;
        if (
            signal?.aborted ||
            error?.code === "ERR_CANCELED" ||
            (status && status !== 408 && status !== 429 && status < 500)
        ) {
            throw error;
        }
        await new Promise<void>(resolve => setTimeout(resolve, 350));
        if (signal?.aborted) throw error;
        response = await request();
    }

    const data = response.data?.data ?? response.data;
    if (
        !Array.isArray(data?.content) ||
        data?.totalElements == null ||
        !Number.isFinite(Number(data.totalElements)) ||
        Number(data.totalElements) < 0
    ) {
        throw new Error("Dữ liệu danh sách hoàn tiền không hợp lệ.");
    }

    return {
        ...data,
        content: data.content,
        totalElements: Number(data.totalElements),
    };
};

// Same booking and payment GET endpoints used by Web RefundSection.
// Explicit token and cancellation prevent a pending list from fetching
// auxiliary data with another customer's session after account switching.
export async function getRefundBookingInfo(
    token: string,
    bookingId: number,
    signal?: AbortSignal,
) {
    const response = await apiClient.get(
        `/api/bookings/${encodeURIComponent(String(bookingId))}`,
        { headers: authHeaders(token), signal, timeout: 8000 },
    );
    return response.data?.data ?? response.data;
}

export async function getRefundBookingPayment(
    token: string,
    bookingId: number,
    signal?: AbortSignal,
) {
    const response = await apiClient.get(
        `/api/bookings/${encodeURIComponent(String(bookingId))}/payment`,
        { headers: authHeaders(token), signal, timeout: 8000 },
    );
    return response.data?.data ?? response.data;
}

// =====================================================
// EXISTING REFUND OPERATIONS — preserve public signatures
// =====================================================

export const getRefundById = async (refundId: number) => {
    const response = await apiClient.get(
        `${REFUND_BASE}/${refundId}`,
        { headers: await getAuthHeaders() },
    );
    return response.data;
};

export const refreshRefundBankAccount = async (refundId: number) => {
    const response = await apiClient.put(
        `${REFUND_BASE}/${refundId}/refresh-bank-account`,
        {},
        { headers: await getAuthHeaders() },
    );
    return response.data;
};

export const refreshMyRefundBankAccounts = async (token: string) => {
    const response = await apiClient.put(
        `${REFUND_BASE}/my-refunds/refresh-bank-account`,
        {},
        { headers: authHeaders(token) },
    );
    return response.data;
};
