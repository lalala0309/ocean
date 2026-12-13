import apiClient, {
    getAuthHeaders,
} from "./apiClient";

const FAVORITE_BASE = "/api/favorites/services";

function validServiceId(serviceId: number): number {
    const id = Number(serviceId);
    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error("Mã dịch vụ không hợp lệ.");
    }
    return id;
}

export const getFavoriteServices = async () => {
    const response = await apiClient.get(
        FAVORITE_BASE,
        { headers: await getAuthHeaders() },
    );
    return response.data;
};

export const addFavoriteService = async (
    serviceId: number,
) => {
    const id = validServiceId(serviceId);
    const response = await apiClient.post(
        `${FAVORITE_BASE}/${id}`,
        null,
        { headers: await getAuthHeaders() },
    );
    return response.data;
};

export const removeFavoriteService = async (
    serviceId: number,
) => {
    const id = validServiceId(serviceId);
    const response = await apiClient.delete(
        `${FAVORITE_BASE}/${id}`,
        { headers: await getAuthHeaders() },
    );
    return response.data;
};
