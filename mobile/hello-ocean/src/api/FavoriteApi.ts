import apiClient from "./apiClient";

export const getFavoriteServices =
    async () => {
        const response =
            await apiClient.get(
                "/api/favorites/services",
            );

        return response.data;
    };

export const addFavoriteService =
    async (
        serviceId: number,
    ) => {
        const response =
            await apiClient.post(
                `/api/favorites/services/${serviceId}`,
                null,
            );

        return response.data;
    };

export const removeFavoriteService =
    async (
        serviceId: number,
    ) => {
        const response =
            await apiClient.delete(
                `/api/favorites/services/${serviceId}`,
            );

        return response.data;
    };