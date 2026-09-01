import apiClient from "./apiClient";

export const getAllProvinces = async () => {
    const response = await apiClient.get(
        "/api/areas/provinces",
    );

    return Array.isArray(response.data)
        ? response.data
        : [];
};

export const getCommunesByProvince = async (
    provinceCode: string,
) => {
    if (!provinceCode) {
        return [];
    }

    const response = await apiClient.get(
        `/api/areas/provinces/${provinceCode}/communes`,
    );

    return Array.isArray(response.data)
        ? response.data
        : [];
};

export const getAddressByCommuneCode = async (
    communeCode: string,
) => {
    if (!communeCode) {
        return null;
    }

    const response = await apiClient.get(
        `/api/areas/address/${communeCode}`,
    );

    return response.data ?? null;
};