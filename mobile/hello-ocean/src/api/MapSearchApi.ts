import apiClient, {
    authHeaders,
} from "./apiClient";

// =====================================================
// TYPES
// =====================================================

export type MapSearchPayload = {
    longitude: number;
    latitude: number;

    serviceCategoryId:
        | number
        | null;

    radiusKm: number;

    minPrice:
        | number
        | null;

    maxPrice:
        | number
        | null;
};

export type MapSearchCategory = {
    categoryId: number;

    parentId:
        | number
        | null;

    name: string;
};

// =====================================================
// MAP SEARCH CATEGORIES
// =====================================================

export const getMapSearchCategories =
    async (): Promise<
        MapSearchCategory[]
    > => {
        const response =
            await apiClient.get(
                "/api/services/public-search/categories",
            );

        return Array.isArray(
            response.data,
        )
            ? response.data
            : [];
    };

// =====================================================
// SEARCH PROVIDERS FOR MAP
// =====================================================

export const searchProvidersForMap =
    async (
        token: string,
        payload: MapSearchPayload,
    ) => {
        const response =
            await apiClient.post(
                "/api/search/map-providers",
                payload,
                {
                    headers:
                        authHeaders(
                            token,
                        ),
                },
            );

        return Array.isArray(
            response.data,
        )
            ? response.data
            : [];
    };