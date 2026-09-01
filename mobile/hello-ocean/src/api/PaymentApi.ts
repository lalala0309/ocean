import apiClient from "./apiClient";

/**
 * Khách hàng yêu cầu thanh toán lại
 * cho một booking có Payment đã EXPIRED.
 */
export const repayPayment =
    async (
        bookingId: number,
    ) => {
        const response =
            await apiClient.post(
                `/api/payments/booking/${bookingId}/repay`,
                {},
            );

        return response.data;
    };