import apiClient, { getAuthHeaders } from "./apiClient";

type AccessToken = string | null | undefined;
type HistoryId = number | string;

export type MapCategory = {
    categoryId: number;
    name: string;
    parentId?: number | null;
    parentName?: string | null;
};

export type MapSearchPayload = {
    longitude: number;
    latitude: number;
    serviceCategoryId?: number | null;
    keyword?: string | null;
    radiusKm: number;
    minPrice?: number | null;
    maxPrice?: number | null;
    sort?: string;
};

export type MapServiceHistoryPayload = {
    keyword?: string | null;
    categoryId?: number | null;
    categoryName?: string | null;
    resultCount?: number;
};

export type MapAddressHistoryPayload = {
    formattedAddress: string;
    placeId?: string | null;
    latitude: number;
    longitude: number;
};

export type MapServiceHistory = MapServiceHistoryPayload & { historyId: HistoryId };
export type MapAddressHistory = MapAddressHistoryPayload & { historyId: HistoryId };

const HISTORY_BASE = "/api/search/map/history";

const headersFor = async (token?: AccessToken) => {
    return token
        ? { Authorization: `Bearer ${token}` }
        : await getAuthHeaders();
};

export const getMapSearchCategories = async (): Promise<MapCategory[]> => {
    const response = await apiClient.get<MapCategory[]>("/api/search/map/categories");
    return Array.isArray(response.data) ? response.data : [];
};

export const searchMapCategories = async (keyword: string): Promise<MapCategory[]> => {
    const text = keyword.trim();
    if (!text) return [];

    const response = await apiClient.get<MapCategory[]>("/api/search/map/categories", {
        params: { keyword: text },
    });
    return Array.isArray(response.data) ? response.data : [];
};

export const searchProvidersForMap = async (payload: MapSearchPayload, token?: AccessToken) => {
    const response = await apiClient.post("/api/search/map-providers", payload, {
        headers: await headersFor(token),
    });
    return response.data;
};

export const getRecentMapServiceHistory = async (token?: AccessToken): Promise<MapServiceHistory[]> => {
    const response = await apiClient.get<MapServiceHistory[]>(`${HISTORY_BASE}/services`, {
        headers: await headersFor(token),
    });
    return Array.isArray(response.data) ? response.data : [];
};

export const saveMapServiceHistory = async (payload: MapServiceHistoryPayload, token?: AccessToken) => {
    await apiClient.post(`${HISTORY_BASE}/services`, {
        keyword: payload.keyword ?? null,
        categoryId: payload.categoryId ?? null,
        categoryName: payload.categoryName ?? null,
        resultCount: payload.resultCount ?? 0,
    }, { headers: await headersFor(token) });
};

export const deleteMapServiceHistory = async (historyId: HistoryId, token?: AccessToken) => {
    await apiClient.delete(`${HISTORY_BASE}/services/${encodeURIComponent(String(historyId))}`, {
        headers: await headersFor(token),
    });
};

export const clearMapServiceHistory = async (token?: AccessToken) => {
    await apiClient.delete(`${HISTORY_BASE}/services`, { headers: await headersFor(token) });
};

export const getRecentMapAddressHistory = async (token?: AccessToken): Promise<MapAddressHistory[]> => {
    const response = await apiClient.get<MapAddressHistory[]>(`${HISTORY_BASE}/addresses`, {
        headers: await headersFor(token),
    });
    return Array.isArray(response.data) ? response.data : [];
};

export const saveMapAddressHistory = async (payload: MapAddressHistoryPayload, token?: AccessToken) => {
    await apiClient.post(`${HISTORY_BASE}/addresses`, {
        formattedAddress: payload.formattedAddress,
        placeId: payload.placeId ?? null,
        latitude: payload.latitude,
        longitude: payload.longitude,
    }, { headers: await headersFor(token) });
};

export const deleteMapAddressHistory = async (historyId: HistoryId, token?: AccessToken) => {
    await apiClient.delete(`${HISTORY_BASE}/addresses/${encodeURIComponent(String(historyId))}`, {
        headers: await headersFor(token),
    });
};

export const clearMapAddressHistory = async (token?: AccessToken) => {
    await apiClient.delete(`${HISTORY_BASE}/addresses`, { headers: await headersFor(token) });
};

// =====================================================
// SEARCH SERVICES / EXISTING MOBILE API
// =====================================================

type SearchHeaders = {
    token?: AccessToken;
    authId?: number | string | null;
    userId?: number | string | null;
};

const buildSearchHeaders = async ({ token, authId, userId }: SearchHeaders = {}) => ({
    ...await headersFor(token),
    ...(authId ? { "X-Auth-Id": String(authId) } : {}),
    ...(userId ? { "X-User-Id": String(userId) } : {}),
});

type SearchServicesPayload = SearchHeaders & {
    keyword?: string;
    adminCategoryId?: number | string | null;
    providerIds?: number[];
    provinceCode?: string | null;
    communeCode?: string | null;
    minPrice?: number | null;
    maxPrice?: number | null;
    hasDiscount?: boolean;
    sortBy?: string;
    page?: number;
    size?: number;
};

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
    token,
    authId,
    userId,
}: SearchServicesPayload) => {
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
        { headers: await buildSearchHeaders({ token, authId, userId }) },
    );
    return response.data;
};

export const searchGuestServices = async ({
    keyword = "",
    categoryId = null,
}: {
    keyword?: string;
    categoryId?: number | string | null;
} = {}) => {
    const response = await apiClient.get(
        "/api/search/guest",
        { params: { keyword, categoryId } },
    );
    return response.data;
};

export const getProvidersByAdminCategory = async (categoryId: number | string) => {
    if (!categoryId) return [];
    const response = await apiClient.get(
        `/api/providers/profile/by-service-category/${categoryId}`,
    );
    return Array.isArray(response.data) ? response.data : [];
};

export const getProvidersByIds = async (ids: number[]) => {
    if (!ids?.length) return [];
    const response = await apiClient.post("/api/search/by-ids", ids);
    return response.data;
};

export const getAdminCategories = async () => {
    const response = await apiClient.get("/api/service-categories");
    return Array.isArray(response.data) ? response.data : [];
};

// =====================================================
// GENERAL SEARCH HISTORY
// =====================================================

export const getMySearchHistory = async ({
    page = 0,
    size = 10,
    token,
    authId,
    userId,
}: SearchHeaders & { page?: number; size?: number } = {}) => {
    const response = await apiClient.get("/api/search/history", {
        params: { page, size },
        headers: await buildSearchHeaders({ token, authId, userId }),
    });
    return response.data;
};

export const deleteSearchHistory = async (
    historyId: HistoryId,
    headers: SearchHeaders = {},
) => {
    await apiClient.delete(`/api/search/history/${encodeURIComponent(String(historyId))}`, {
        headers: await buildSearchHeaders(headers),
    });
};

export const clearSearchHistory = async (headers: SearchHeaders = {}) => {
    await apiClient.delete("/api/search/history", {
        headers: await buildSearchHeaders(headers),
    });
};

// =====================================================
// HOME DISCOUNTS / SERVICE SUGGESTIONS
// =====================================================

export const getHomeDiscountedServices = async ({
    limit = 6,
    excludedServiceIds = [],
}: { limit?: number; excludedServiceIds?: number[] } = {}) => {
    const params: { limit: number; excludedServiceIds?: string } = { limit };
    if (excludedServiceIds.length > 0) {
        params.excludedServiceIds = excludedServiceIds.join(",");
    }
    const response = await apiClient.get("/api/search/home/discounted-services", { params });
    return Array.isArray(response.data) ? response.data : [];
};

export const getServiceSearchSuggestions = async (keyword: string) => {
    const text = String(keyword ?? "").trim();
    if (text.length < 2) return [];
    const response = await apiClient.get("/api/search/suggestions", {
        params: { keyword: text },
    });
    return Array.isArray(response.data) ? response.data : [];
};
