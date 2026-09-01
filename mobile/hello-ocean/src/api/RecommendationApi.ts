import apiClient from "./apiClient";

export const getSimilarServices =
    async (
        serviceId: number,
        page = 0,
        size = 6,
    ) => {
        if (!serviceId) {
            return [];
        }

        const response =
            await apiClient.get(
                `/api/recommendations/services/${serviceId}`,
                {
                    params: {
                        page,
                        size,
                    },
                },
            );

        return response.data;
    };

export const getPersonalizedRecommendations =
    async (
        userId: number,
        page = 0,
        size = 6,
    ) => {
        if (!userId) {
            return {
                content: [],
                page,
                size,
                hasNext:
                    false,
            };
        }

        const response =
            await apiClient.get(
                `/api/recommendations/users/${userId}`,
                {
                    params: {
                        page,
                        size,
                    },
                },
            );

        return response.data;
    };

export const recordServiceView =
    async (
        userId: number,
        serviceId: number,
    ) => {
        if (
            !userId ||
            !serviceId
        ) {
            return {
                recorded:
                    false,

                message:
                    "Thiếu userId hoặc serviceId",
            };
        }

        const response =
            await apiClient.post(
                "/api/recommendations/views",
                {
                    userId:
                        Number(
                            userId,
                        ),

                    serviceId:
                        Number(
                            serviceId,
                        ),
                },
            );

        return response.data;
    };