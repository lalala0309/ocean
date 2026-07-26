import apiClient, { authHeaders } from "./apiClient";

export const getSimilarServices = async (
  serviceId,
  page = 0,
  size = 6
) => {
  if (!serviceId) {
    return [];
  }

  const token = localStorage.getItem("token");

  const response = await apiClient.get(
    `/api/recommendations/services/${serviceId}`,
    {
      params: {
        page,
        size,
      },
      headers: authHeaders(token),
    }
  );

  return response.data;
};

/**
 * Lấy danh sách dịch vụ dành riêng cho người dùng.
 */
export const getPersonalizedRecommendations = async (
  userId,
  page = 0,
  size = 6
) => {
  if (!userId) {
    return {
      content: [],
      page,
      size,
      hasNext: false,
    };
  }

  const token = localStorage.getItem("token");

  const response = await apiClient.get(
    `/api/recommendations/users/${userId}`,
    {
      params: {
        page,
        size,
      },
      headers: authHeaders(token),
    }
  );

  return response.data;
};

/**
 * Ghi nhận hành vi người dùng mở trang chi tiết dịch vụ.
 *
 * Backend sẽ:
 * - chống trùng cùng user + service trong 30 phút;
 * - lưu View nếu hợp lệ;
 * - tăng pendingInteractions.
 */
export const recordServiceView = async (
  userId,
  serviceId
) => {
  if (!userId || !serviceId) {
    return {
      recorded: false,
      message: "Thiếu userId hoặc serviceId",
    };
  }

  const token =
    localStorage.getItem("token");

  const response = await apiClient.post(
    "/api/recommendations/views",
    {
      userId: Number(userId),
      serviceId: Number(serviceId),
    },
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};