import apiClient from "./apiClient";

// Search dịch vụ nâng cao
export const searchServicesFull = async ({
  keyword,
  adminCategoryId,
  providerIds,
  page = 0,
  size = 20
}) => {

  const token = localStorage.getItem("token");

  const response = await apiClient.post(
    "/api/search/full",
    {
      keyword,
      adminCategoryId,
      providerIds,
      page,
      size,
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};

// Lấy providers theo admin category
export const getProvidersByAdminCategory = async (categoryId) => {
    const response = await apiClient.get(`/api/providers/profile/by-service-category/${categoryId}`);
    return response.data; // List<ProviderProfileResponseDTO>
};

// Lấy thông tin nhiều providers theo IDs
export const getProvidersByIds = async (ids) => {
    if (!ids || ids.length === 0) return [];
    const response = await apiClient.post("/api/search/by-ids", ids);
    return response.data; // List<ProviderProfileResponseDTO>
};

// Lấy tất cả admin categories
export const getAdminCategories = async () => {
    const response = await apiClient.get("/api/service-categories");
    return response.data;
};
