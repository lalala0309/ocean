import apiClient, {
  authHeaders,
} from "./apiClient";

/**
 * Khách hàng yêu cầu thanh toán lại
 * cho một booking có Payment đã EXPIRED.
 */
export const repayPayment = async (
  bookingId,
  token
) => {
  const response = await apiClient.post(
    `/api/payments/booking/${bookingId}/repay`,
    {},
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};