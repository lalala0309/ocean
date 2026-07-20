import apiClient, { authHeaders } from "./apiClient";

/**
 * Gọi backend map-service để lấy dữ liệu khởi tạo Map Live.
 *
 * API:
 * GET /api/map/tracking/{bookingId}/init
 *
 * Backend trả về:
 * - vị trí khách hàng
 * - moverUserId
 * - moverType
 * - latestLocation trong Redis nếu có
 */
export const getTrackingInit = async (bookingId) => {
  const token = localStorage.getItem("token");

  const response = await apiClient.get(
    `/api/map/tracking/${bookingId}/init`,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

//Kiểm tra báo đến
export const checkArrivalEligibility = async (
  bookingId
) => {
  const token = localStorage.getItem("token");

  const response = await apiClient.get(
    `/api/map/tracking/${bookingId}/arrival-check`,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};