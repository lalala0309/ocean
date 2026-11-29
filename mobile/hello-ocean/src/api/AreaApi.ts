import apiClient from "./apiClient";

// =====================================================
// LẤY DANH SÁCH TỈNH / THÀNH PHỐ
// =====================================================

export const getAllProvinces = async () => {
    const response = await apiClient.get(
        "/api/areas/provinces"
    );

    return response.data;
};

// =====================================================
// LẤY DANH SÁCH XÃ / PHƯỜNG THEO TỈNH
// =====================================================

export const getCommunesByProvince = async (
    provinceCode: string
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

// =====================================================
// LẤY THÔNG TIN ĐỊA CHỈ THEO MÃ XÃ / PHƯỜNG
// =====================================================

/**
 * Response:
 * {
 *     province: {
 *         id,
 *         code,
 *         name
 *     },
 *     commune: {
 *         id,
 *         code,
 *         name
 *     }
 * }
 */

export const getAddressByCommuneCode = async (
    communeCode: string
) => {
    if (!communeCode) {
        return null;
    }

    const response = await apiClient.get(
        `/api/areas/address/${communeCode}`
    );

    return response.data || null;
};