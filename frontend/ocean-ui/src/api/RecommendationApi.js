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