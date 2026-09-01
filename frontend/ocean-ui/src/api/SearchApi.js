import apiClient from "./apiClient";

// =========================================================
// AUTH HEADERS
// =========================================================
const getSearchAuthHeaders = () => {
    const token = localStorage.getItem("token");
    const authId = localStorage.getItem("authId");
    const userId =
        localStorage.getItem("userId") ||
        localStorage.getItem("id");

    return {
        ...(token
            ? {
                  Authorization: `Bearer ${token}`,
              }
            : {}),

        ...(authId
            ? {
                  "X-Auth-Id": authId,
              }
            : {}),

        ...(userId
            ? {
                  "X-User-Id": userId,
              }
            : {}),
    };
};

// =========================================================
// SEARCH SERVICES - ADMIN
// =========================================================
export const searchServicesFull = async ({
    keyword = "",
    adminCategoryId = null,
    providerIds = [],
    provinceCode = null,
    communeCode = null,
    page = 0,
    size = 20,
}) => {
    const response = await apiClient.post(
        "/api/search/full",
        {
            keyword,
            adminCategoryId,
            providerIds,
            provinceCode,
            communeCode,
            page,
            size,
        },
        {
            headers: getSearchAuthHeaders(),
        }
    );

    return response.data;
};

// =========================================================
// SEARCH GUEST
// =========================================================
const GUEST_SEARCH_BASE = "/api/search";

export const searchGuestServices = async ({
    keyword = "",
    categoryId = null,
} = {}) => {
    const response = await apiClient.get(
        `${GUEST_SEARCH_BASE}/guest`,
        {
            params: {
                keyword: keyword || "",
                categoryId: categoryId || null,
            },
        }
    );

    return response.data;
};

// =========================================================
// PROVIDERS
// =========================================================

// Lấy providers theo admin category
export const getProvidersByAdminCategory = async (
    categoryId
) => {
    const response = await apiClient.get(
        `/api/providers/profile/by-service-category/${categoryId}`
    );

    return response.data;
};

// Lấy nhiều providers theo IDs
export const getProvidersByIds = async (ids) => {
    if (!Array.isArray(ids) || ids.length === 0) {
        return [];
    }

    const response = await apiClient.post(
        "/api/search/by-ids",
        ids
    );

    return response.data;
};

// =========================================================
// ADMIN CATEGORIES
// =========================================================
export const getAdminCategories = async () => {
    const response = await apiClient.get(
        "/api/service-categories"
    );

    return response.data;
};

// =========================================================
// IMAGE HELPER
// =========================================================
export const buildImageUrl = (url) => {
    if (!url) {
        return null;
    }

    if (
        url.startsWith("http") ||
        url.startsWith("blob:")
    ) {
        return url;
    }

    return `http://localhost:8080${url}`;
};

// =========================================================
// MAP SEARCH - USER
// =========================================================

// Lấy danh mục dịch vụ cho tìm kiếm trên bản đồ
export const getMapSearchCategories = async () => {
    const response = await apiClient.get(
        "/api/search/map/categories"
    );

    return response.data;
};

// =========================================================
// MAP SEARCH - PROVIDERS
// =========================================================

// Quét nhà cung cấp gần vị trí khách hàng
export const searchProvidersForMap = async (payload) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.post(
        "/api/search/map-providers",
        payload,
        {
            headers: {
                ...(token
                    ? {
                          Authorization: `Bearer ${token}`,
                      }
                    : {}),
            },
        }
    );

    return response.data;
};

// =========================================================
// SEARCH HISTORY
// =========================================================

// Lấy lịch sử tìm kiếm
export const getMySearchHistory = async ({
    page = 0,
    size = 10,
} = {}) => {
    const response = await apiClient.get(
        "/api/search/history",
        {
            params: {
                page,
                size,
            },
            headers: getSearchAuthHeaders(),
        }
    );

    return response.data;
};

// Xóa một lịch sử tìm kiếm
export const deleteSearchHistory = async (
    historyId
) => {
    await apiClient.delete(
        `/api/search/history/${historyId}`,
        {
            headers: getSearchAuthHeaders(),
        }
    );
};

// Xóa toàn bộ lịch sử
export const clearSearchHistory = async () => {
    await apiClient.delete(
        "/api/search/history",
        {
            headers: getSearchAuthHeaders(),
        }
    );
};

// =========================================================
// HOME - DISCOUNTED SERVICES
// =========================================================
export const getHomeDiscountedServices = async ({
    limit = 6,
    excludedServiceIds = [],
} = {}) => {
    const params = {
        limit,
    };

    if (
        Array.isArray(excludedServiceIds) &&
        excludedServiceIds.length > 0
    ) {
        params.excludedServiceIds =
            excludedServiceIds.join(",");
    }

    const response = await apiClient.get(
        "/api/search/home/discounted-services",
        {
            params,
        }
    );

    return Array.isArray(response.data)
        ? response.data
        : [];
};

// =========================================================
// SEARCH MAP CATEGORIES BY KEYWORD
// =========================================================
export const searchMapCategories = async (keyword) => {
    if (!keyword || !keyword.trim()) {
        return [];
    }

    const response = await apiClient.get(
        "/api/search/map/categories",
        {
            params: {
                keyword: keyword.trim(),
            },
        }
    );

    return Array.isArray(response.data)
        ? response.data
        : [];
};