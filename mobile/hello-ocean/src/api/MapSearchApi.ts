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

let mapSearchCategoriesCache: any[] | null =
    null;

export const getMapSearchCategories =
    async () => {
        if (
            Array.isArray(
                mapSearchCategoriesCache,
            )
        ) {
            return mapSearchCategoriesCache;
        }

        const response =
            await apiClient.get(
                "/api/services/public-search/categories",
            );

        const data =
            Array.isArray(response.data)
                ? response.data
                : [];

        mapSearchCategoriesCache =
            data;

        return data;
    };

/**
 * Mobile dùng cùng UX với web:
 * nhập chữ -> trả về danh sách category gợi ý -> chọn categoryId.
 *
 * API hiện tại người dùng cung cấp chỉ có endpoint lấy danh sách
 * category cho map, nên lọc trên danh sách đã cache thay vì đoán thêm
 * một endpoint backend chưa được xác nhận.
 */
export const searchMapCategories =
    async (
        keyword: string,
    ) => {
        const normalizedKeyword =
            normalizeSearchText(
                keyword,
            );

        if (!normalizedKeyword) {
            return [];
        }

        const categories =
            await getMapSearchCategories();

        return categories
            .filter(
                (item: any) =>
                    item &&
                    item.parentId ==
                        null,
            )
            .filter(
                (item: any) => {
                    const name =
                        normalizeSearchText(
                            item.name ??
                                "",
                        );

                    const parentName =
                        normalizeSearchText(
                            item.parentName ??
                                "",
                        );

                    return (
                        name.includes(
                            normalizedKeyword,
                        ) ||
                        parentName.includes(
                            normalizedKeyword,
                        )
                    );
                },
            )
            .slice(
                0,
                8,
            );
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

// =====================================================
// HELPERS
// =====================================================

const normalizeSearchText = (
    value: string,
) => {
    return String(value ?? "")
        .normalize("NFD")
        .replace(
            /[\u0300-\u036f]/g,
            "",
        )
        .replace(/đ/g, "d")
        .replace(/Đ/g, "D")
        .trim()
        .toLowerCase();
};
