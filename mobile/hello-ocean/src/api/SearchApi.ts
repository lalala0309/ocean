import apiClient from "./apiClient";

type SearchHeaders = {
    authId?: number | string | null;
    userId?: number | string | null;
};

const buildSearchHeaders = ({
    authId,
    userId,
}: SearchHeaders = {}) => {
    return {
        ...(authId
            ? {
                  "X-Auth-Id": String(authId),
              }
            : {}),

        ...(userId
            ? {
                  "X-User-Id": String(userId),
              }
            : {}),
    };
};

// =====================================================
// SEARCH FULL
// =====================================================

type SearchServicesPayload = {
    keyword?: string;

    adminCategoryId?:
        | number
        | string
        | null;

    providerIds?: number[];

    provinceCode?: string | null;
    communeCode?: string | null;

    page?: number;
    size?: number;

    authId?:
        | number
        | string
        | null;

    userId?:
        | number
        | string
        | null;
};

export const searchServicesFull = async ({
    keyword = "",
    adminCategoryId = null,
    providerIds = [],
    provinceCode = null,
    communeCode = null,
    page = 0,
    size = 20,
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
            page,
            size,
        },
        {
            headers: buildSearchHeaders({
                authId,
                userId,
            }),
        },
    );

    return response.data;
};

// =====================================================
// SEARCH GUEST
// =====================================================

export const searchGuestServices = async ({
    keyword = "",
    categoryId = null,
}: {
    keyword?: string;

    categoryId?:
        | number
        | string
        | null;
} = {}) => {
    const response = await apiClient.get(
        "/api/search/guest",
        {
            params: {
                keyword,
                categoryId,
            },
        },
    );

    return response.data;
};

// =====================================================
// PROVIDERS
// =====================================================

export const getProvidersByAdminCategory =
    async (
        categoryId: number | string,
    ) => {
        if (!categoryId) {
            return [];
        }

        const response =
            await apiClient.get(
                `/api/providers/profile/by-service-category/${categoryId}`,
            );

        return Array.isArray(response.data)
            ? response.data
            : [];
    };

export const getProvidersByIds = async (
    ids: number[],
) => {
    if (!ids?.length) {
        return [];
    }

    const response =
        await apiClient.post(
            "/api/search/by-ids",
            ids,
        );

    return response.data;
};

// =====================================================
// ADMIN CATEGORY
// =====================================================

export const getAdminCategories =
    async () => {
        const response =
            await apiClient.get(
                "/api/service-categories",
            );

        return Array.isArray(response.data)
            ? response.data
            : [];
    };

// =====================================================
// MAP SEARCH
// =====================================================

export const getMapSearchCategories =
    async () => {
        const response =
            await apiClient.get(
                "/api/services/public-search/categories",
            );

        return response.data;
    };

export const searchProvidersForMap =
    async (payload: any) => {
        const response =
            await apiClient.post(
                "/api/search/map-providers",
                payload,
            );

        return response.data;
    };

// =====================================================
// SEARCH HISTORY
// =====================================================

export const getMySearchHistory =
    async ({
        page = 0,
        size = 10,
        authId,
        userId,
    }: {
        page?: number;
        size?: number;

        authId?:
            | number
            | string
            | null;

        userId?:
            | number
            | string
            | null;
    } = {}) => {
        const response =
            await apiClient.get(
                "/api/search/history",
                {
                    params: {
                        page,
                        size,
                    },

                    headers:
                        buildSearchHeaders({
                            authId,
                            userId,
                        }),
                },
            );

        return response.data;
    };

export const deleteSearchHistory =
    async (
        historyId: number,
        headers:
            SearchHeaders = {},
    ) => {
        await apiClient.delete(
            `/api/search/history/${historyId}`,
            {
                headers:
                    buildSearchHeaders(
                        headers,
                    ),
            },
        );
    };

export const clearSearchHistory =
    async (
        headers:
            SearchHeaders = {},
    ) => {
        await apiClient.delete(
            "/api/search/history",
            {
                headers:
                    buildSearchHeaders(
                        headers,
                    ),
            },
        );
    };

// =====================================================
// HOME DISCOUNT
// =====================================================

export const getHomeDiscountedServices =
    async ({
        limit = 6,
        excludedServiceIds = [],
    }: {
        limit?: number;
        excludedServiceIds?: number[];
    } = {}) => {
        const params: {
            limit: number;
            excludedServiceIds?: string;
        } = {
            limit,
        };

        if (
            excludedServiceIds.length > 0
        ) {
            params.excludedServiceIds =
                excludedServiceIds.join(",");
        }

        const response =
            await apiClient.get(
                "/api/search/home/discounted-services",
                {
                    params,
                },
            );

        return Array.isArray(response.data)
            ? response.data
            : [];
    };