import apiClient from "./ApiClient";

export const getAllProvinces = async () => {
    const response = await apiClient.get("/api/areas/provinces");
    return response.data;
};

export const getCommunesByProvince = async (provinceCode) => {
    const response = await apiClient.get(
        `/api/areas/provinces/${provinceCode}/communes`
    );
    return response.data;
};
