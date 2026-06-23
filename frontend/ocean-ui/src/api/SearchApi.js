import apiClient from "./apiClient";

// ======================
// SEARCH SERVICES (ADMIN)
// ======================
export const searchServicesFull = async ({
  keyword,
  adminCategoryId,
  providerIds,
  page = 0,
  size = 20,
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

// ======================
// SEARCH GUEST
// ======================
const GUEST_SEARCH_BASE = "/api/search";

export const searchGuestServices = async ({ keyword, categoryId } = {}) => {
  const response = await apiClient.get(`${GUEST_SEARCH_BASE}/guest`, {
    params: {
      keyword: keyword || "",
      categoryId: categoryId || null,
    },
  });

  return response.data;
};

// ======================
// PROVIDERS
// ======================

// Lấy providers theo admin category
export const getProvidersByAdminCategory = async (categoryId) => {
  const response = await apiClient.get(
    `/api/providers/profile/by-service-category/${categoryId}`
  );
  return response.data;
};

// Lấy nhiều providers theo IDs
export const getProvidersByIds = async (ids) => {
  if (!ids || ids.length === 0) return [];

  const response = await apiClient.post("/api/search/by-ids", ids);

  return response.data;
};

// ======================
// ADMIN CATEGORIES
// ======================
export const getAdminCategories = async () => {
  const response = await apiClient.get("/api/service-categories");
  return response.data;
};

// ======================
// IMAGE HELPER
// ======================
export const buildImageUrl = (url) => {
  if (!url) return null;

  if (url.startsWith("http") || url.startsWith("blob:")) {
    return url;
  }

  return `http://localhost:8080${url}`;
};


// ======================
// MAP SEARCH - USER
// ======================

// Lấy danh mục dịch vụ tự động cho dropdown bản đồ
export const getMapSearchCategories = async () => {
  const response = await apiClient.get(
    "/api/services/public-search/categories"
  );

  return response.data;
};

// Quét nhà cung cấp gần vị trí khách hàng
export const searchProvidersForMap = async (payload) => {
  const token = localStorage.getItem("token");
  const response = await apiClient.post(
    "/api/search/map-providers",
    payload,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  return response.data;
};
