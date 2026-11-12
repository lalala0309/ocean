import apiClient, {
    resolveApiUrl,
} from "./apiClient";


// =========================================================
// AUTH HEADERS
// =========================================================

const getSearchAuthHeaders = () => {
    const token = localStorage.getItem("token");

    return token
        ? {
            Authorization: `Bearer ${token}`,
        }
        : {};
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

    minPrice = null,
    maxPrice = null,
    hasDiscount = false,
    sortBy = "POPULAR",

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
            minPrice,
            maxPrice,
            hasDiscount,
            sortBy,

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
    if (
        !Array.isArray(ids)
        || ids.length === 0
    ) {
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

    return resolveApiUrl(url);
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
        Array.isArray(excludedServiceIds)
        && excludedServiceIds.length > 0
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
    if (
        !keyword
        || !keyword.trim()
    ) {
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


// =========================================================
// MAP SEARCH HISTORY
// Lịch sử tìm kiếm dịch vụ và địa chỉ trên bản đồ
// =========================================================

const MAP_HISTORY_BASE =
    "/api/search/map/history";

const getMapHistoryHeaders = () => {
    const token =
        localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Vui lòng đăng nhập để sử dụng lịch sử tìm kiếm."
        );
    }

    return {
        Authorization: `Bearer ${token}`,
    };
};


// =========================================================
// SERVICE SEARCH HISTORY
// =========================================================

// Lấy 5 lịch sử tìm kiếm dịch vụ gần nhất
export const getRecentMapServiceHistory = async () => {
    const response = await apiClient.get(
        `${MAP_HISTORY_BASE}/services`,
        {
            headers: getMapHistoryHeaders(),
        }
    );

    return Array.isArray(response.data)
        ? response.data
        : [];
};


// Lưu lịch sử tìm kiếm dịch vụ
export const saveMapServiceHistory = async ({
    keyword = null,
    categoryId = null,
    categoryName = null,
    resultCount = 0,
}) => {
    await apiClient.post(
        `${MAP_HISTORY_BASE}/services`,
        {
            keyword,
            categoryId,
            categoryName,
            resultCount,
        },
        {
            headers: getMapHistoryHeaders(),
        }
    );
};


// Xóa một lịch sử tìm kiếm dịch vụ
export const deleteMapServiceHistory = async (
    historyId
) => {
    await apiClient.delete(
        `${MAP_HISTORY_BASE}/services/${historyId}`,
        {
            headers: getMapHistoryHeaders(),
        }
    );
};


// Xóa tất cả lịch sử tìm kiếm dịch vụ
export const clearMapServiceHistory = async () => {
    await apiClient.delete(
        `${MAP_HISTORY_BASE}/services`,
        {
            headers: getMapHistoryHeaders(),
        }
    );
};


// =========================================================
// ADDRESS SEARCH HISTORY
// =========================================================

// Lấy 3 địa chỉ gần nhất
export const getRecentMapAddressHistory = async () => {
    const response = await apiClient.get(
        `${MAP_HISTORY_BASE}/addresses`,
        {
            headers: getMapHistoryHeaders(),
        }
    );

    return Array.isArray(response.data)
        ? response.data
        : [];
};


// Lưu địa chỉ sau khi khách xác nhận vị trí
export const saveMapAddressHistory = async ({
    formattedAddress,
    placeId = null,
    latitude,
    longitude,
}) => {
    await apiClient.post(
        `${MAP_HISTORY_BASE}/addresses`,
        {
            formattedAddress,
            placeId,
            latitude,
            longitude,
        },
        {
            headers: getMapHistoryHeaders(),
        }
    );
};


// Xóa một địa chỉ khỏi lịch sử
export const deleteMapAddressHistory = async (
    historyId
) => {
    await apiClient.delete(
        `${MAP_HISTORY_BASE}/addresses/${historyId}`,
        {
            headers: getMapHistoryHeaders(),
        }
    );
};


// Xóa tất cả lịch sử địa chỉ
export const clearMapAddressHistory = async () => {
    await apiClient.delete(
        `${MAP_HISTORY_BASE}/addresses`,
        {
            headers: getMapHistoryHeaders(),
        }
    );
};


// =========================================================
// SERVICE SEARCH SUGGESTIONS
// =========================================================

export const getServiceSearchSuggestions = async (
    keyword
) => {
    const text =
        String(keyword ?? "").trim();

    if (text.length < 2) {
        return [];
    }

    const response = await apiClient.get(
        "/api/search/suggestions",
        {
            params: {
                keyword: text,
            },
        }
    );

    return Array.isArray(response.data)
        ? response.data
        : [];
};
