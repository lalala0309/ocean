import apiClient from "./apiClient";

// =====================================================
// THU NHẬP PROVIDER (payment-service)
// Giống api/ProviderPayoutApi.js trên web.
// Token tự gắn qua apiClient.
// =====================================================

export type ProviderPayout = {
    payoutId: number;
    payoutCode?: string | null;
    bookingId: number;
    grossAmount?: number | null;
    platformFee?: number | null;
    netAmount?: number | null;
    currency?: string | null;
    // COMPLETED, PENDING, WAITING_BANK_INFO, FAILED, REVIEW_REQUIRED, CANCELLED
    status?: string | null;
    completedAt?: string | null;
    createdAt?: string | null;
    // "CASH" hoặc "SEPAY" (online)
    paymentMethod?: string | null;
    // 0.1 = 10%
    feeRate?: number | null;
};

export type ProviderPayoutPage = {
    content: ProviderPayout[];
    totalPages: number;
    totalElements: number;
    number?: number;
    size?: number;
};

export type ProviderPayoutSummary = {
    providerId?: number;
    totalReceived?: number | null;
    onlineFee?: number | null;
    cashCollected?: number | null;
    cashFee?: number | null;
    totalFee?: number | null;
    currency?: string;
};

type RangeParams = {
    from?: string | null;
    to?: string | null;
};

// Danh sách khoản thu nhập của provider đang đăng nhập.
// from/to (tùy chọn) dạng "2026-11-01T00:00:00", khoảng lọc là [from, to).
export const getMyProviderPayouts = async ({
    page = 0,
    size = 10,
    from = null,
    to = null,
}: RangeParams & { page?: number; size?: number } = {}): Promise<ProviderPayoutPage> => {
    const response = await apiClient.get<ProviderPayoutPage>(
        "/api/payments/provider-payouts/me",
        {
            params: { page, size, from, to },
        },
    );

    return response.data;
};

// Tổng tiền provider đã nhận trong khoảng thời gian.
export const getMyProviderPayoutSummary = async ({
    from = null,
    to = null,
}: RangeParams = {}): Promise<ProviderPayoutSummary> => {
    const response = await apiClient.get<ProviderPayoutSummary>(
        "/api/payments/provider-payouts/me/summary",
        {
            params: { from, to },
        },
    );

    return response.data;
};
