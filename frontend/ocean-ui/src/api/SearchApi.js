import apiClient, {
    resolveApiUrl,
} from "./apiClient";

// =========================================================
// IN-FLIGHT GET REQUEST MANAGEMENT
// =========================================================

const pendingSearchRequests = new Map();


const executeSharedSearchGet = (
    endpoint
) => {

    const token =
        localStorage.getItem("token");

    const requestKey =
        JSON.stringify([
            endpoint,
            token,
        ]);

    const existingRequest =
        pendingSearchRequests.get(
            requestKey
        );

    if (existingRequest) {
        return existingRequest;
    }

    const request = apiClient.get(
        endpoint
    )
        .then((response) => {

            return response.data;
        })
        .finally(() => {

            if (
                pendingSearchRequests.get(
                    requestKey
                ) === request
            ) {

                pendingSearchRequests.delete(
                    requestKey
                );
            }
        });

    pendingSearchRequests.set(
        requestKey,
        request
    );

    return request;
};

// =========================================================
// SEARCH SUGGESTION CACHE
// =========================================================
const SEARCH_SUGGESTION_CACHE_TTL = 5 * 60 * 1000;

const SEARCH_SUGGESTION_CACHE_MAX_SIZE = 300;

const searchSuggestionCache = new Map();

const getCachedSuggestion = (key) => {
    const cached = searchSuggestionCache.get(key);

    if (!cached) {
        return null;
    }

    if (cached.expiresAt <= Date.now()) {
        searchSuggestionCache.delete(key);

        return null;
    }

    return cached.data;
};

const setCachedSuggestion = (key, data) => {
    // Xóa dữ liệu đã hết hạn.

    const now = Date.now();

    for (const [cacheKey, cached] of searchSuggestionCache) {
        if (cached.expiresAt <= now) {
            searchSuggestionCache.delete(cacheKey);
        }
    }

    // Giới hạn kích thước cache.

    if (searchSuggestionCache.has(key)) {
        searchSuggestionCache.delete(key);
    }

    while (
        searchSuggestionCache.size >=
        SEARCH_SUGGESTION_CACHE_MAX_SIZE
    ) {
        const oldestKey =
            searchSuggestionCache.keys().next().value;

        searchSuggestionCache.delete(oldestKey);
    }

    searchSuggestionCache.set(key, {
        data,
        expiresAt:
            now + SEARCH_SUGGESTION_CACHE_TTL,
    });
};

export const clearSearchSuggestionCache = () => {
    searchSuggestionCache.clear();
};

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

export const searchServicesFull = async (
    {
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
    },

    { signal } = {}
) => {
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

            signal,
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

export const getProvidersByAdminCategory = async (
    categoryId
) => {

    return executeSharedSearchGet(
        `/api/providers/profile/by-service-category/${categoryId}`
    );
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

    return executeSharedSearchGet(
        "/api/service-categories"
    );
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

export const getMapSearchCategories = async () => {

    return executeSharedSearchGet(
        "/api/search/map/categories"
    );
};
// =========================================================
// MAP SEARCH - PROVIDERS
// =========================================================

export const searchProvidersForMap = async (
    payload,
    { signal } = {}
) => {
    const response = await apiClient.post(
        "/api/search/map-providers",
        payload,
        {
            headers: getSearchAuthHeaders(),

            signal,
        }
    );

    return response.data;
};


// =========================================================
// SEARCH HISTORY
// =========================================================

export const getMySearchHistory = async ({
    page = 0,
    size = 10,
    signal,
} = {}) => {
    const response = await apiClient.get(
        "/api/search/history",
        {
            params: {
                page,
                size,
            },

            headers: getSearchAuthHeaders(),

            signal,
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

export const searchMapCategories = async (
    keyword,
    { signal } = {}
) => {
    const text =
        String(keyword ?? "").trim();

    if (!text) {
        return [];
    }

    signal?.throwIfAborted();

    const cacheKey =
        `map-category:${text}`;

    const cached =
        getCachedSuggestion(cacheKey);

    if (cached !== null) {
        return [...cached];
    }

    const response = await apiClient.get(
        "/api/search/map/categories",
        {
            params: {
                keyword: text,
            },

            signal,
        }
    );

    signal?.throwIfAborted();

    const data =
        Array.isArray(response.data)
            ? response.data
            : [];

    setCachedSuggestion(
        cacheKey,
        [...data]
    );

    return data;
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


export const getRecentMapServiceHistory = async (
    { signal } = {}
) => {
    const response = await apiClient.get(
        `${MAP_HISTORY_BASE}/services`,
        {
            headers: getMapHistoryHeaders(),

            signal,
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


export const getRecentMapAddressHistory = async (
    { signal } = {}
) => {
    const response = await apiClient.get(
        `${MAP_HISTORY_BASE}/addresses`,
        {
            headers: getMapHistoryHeaders(),

            signal,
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

// =========================================================
// SERVICE SEARCH SUGGESTIONS
// =========================================================

export const getServiceSearchSuggestions = async (
    keyword,
    { signal } = {}
) => {
    const text =
        String(keyword ?? "").trim();

    if (text.length < 2) {
        return [];
    }

    signal?.throwIfAborted();

    const cacheKey =
        `service:${text}`;

    const cached =
        getCachedSuggestion(cacheKey);

    if (cached !== null) {
        return [...cached];
    }

    const response = await apiClient.get(
        "/api/search/suggestions",
        {
            params: {
                keyword: text,
            },

            signal,
        }
    );

    signal?.throwIfAborted();

    const data =
        Array.isArray(response.data)
            ? response.data
            : [];

    setCachedSuggestion(
        cacheKey,
        [...data]
    );

    return data;
};

// Map search pagination; legacy API remains available for other clients.
export const startPagedMapSearch = async (payload, { signal } = {}) => {
    const response = await apiClient.post("/api/search/map-providers/paged", payload, {
        headers: getSearchAuthHeaders(), signal,
    });
    return response.data;
};
export const getPagedMapResults = async (searchId, type, page, { signal } = {}) => {
    const response = await apiClient.get(`/api/search/map-providers/paged/${encodeURIComponent(searchId)}`, {
        params: { type, page }, headers: getSearchAuthHeaders(), signal,
    });
    return response.data;
};

export const getPagedMapProvider = async (searchId, providerId, { signal } = {}) => {
    const response = await apiClient.get(`/api/search/map-providers/paged/${encodeURIComponent(searchId)}/provider/${encodeURIComponent(providerId)}`, {
        headers: getSearchAuthHeaders(), signal,
    });
    return response.data;
};

// =========================================================
// HOME - KHÁM PHÁ DỊCH VỤ VÀ NHÀ CUNG CẤP
// =========================================================

export const getHomeDiscovery = async (
    { signal } = {}
) => {
    const response = await apiClient.get(
        "/api/search/home/discovery",
        {
            headers: getSearchAuthHeaders(),
            signal,
        }
    );

    return response.data;
};

// =========================================================
// HOME - DỊCH VỤ ĐANG GIẢM GIÁ
// =========================================================

export const getHomePromotions = async (
    { signal } = {}
) => {
    const response = await apiClient.get(
        "/api/search/home/promotions",
        {
            headers: getSearchAuthHeaders(),
            signal,
        }
    );

    return response.data;
};

// =====================================================
// HOME - DANH MỤC DỊCH VỤ
// =====================================================

export const getHomeCategories = async (
    { signal } = {}
) => {

    const response = await apiClient.get(

        "/api/service-categories/home",

        {
            headers: getSearchAuthHeaders(),

            signal,

            timeout: 10000,
        }
    );

    return response.data;
};



// =========================================================
// HOME - XEM TẤT CẢ DỊCH VỤ THEO NHÓM
// =========================================================

export const getHomeServicePage = async (

    {
        group = "discovery",

        cursor = null,

        size = 20,
    } = {},

    { signal } = {}

) => {

    const response = await apiClient.get(

        "/api/search/home/services",

        {
            params: {
                group,
                cursor,
                size,
            },

            headers: getSearchAuthHeaders(),

            signal,

            timeout: 15000,
        }
    );

    return response.data;
};
