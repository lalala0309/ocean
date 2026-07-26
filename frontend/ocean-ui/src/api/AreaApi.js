import apiClient from "./ApiClient";

export const getAllProvinces = async () => {
    const response = await apiClient.get(
        "/api/areas/provinces"
    );

    return response.data;
};

export const getCommunesByProvince = async (
    provinceCode
) => {
    if (!provinceCode) {
        return [];
    }

    const response = await apiClient.get(
        `/api/areas/provinces/${provinceCode}/communes`
    );

    return Array.isArray(response.data)
        ? response.data
        : [];
};

/**
 * Lấy tên tỉnh/thành và xã/phường từ communeCode.
 *
 * Response:
 * {
 *   province: {
 *     id,
 *     code,
 *     name
 *   },
 *   commune: {
 *     id,
 *     code,
 *     name
 *   }
 * }
 */
export const getAddressByCommuneCode = async (
    communeCode
) => {
    if (!communeCode) {
        return null;
    }

    const response = await apiClient.get(
        `/api/areas/address/${communeCode}`
    );

    return response.data || null;
};
