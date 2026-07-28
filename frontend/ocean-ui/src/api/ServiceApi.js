import apiClient, { authHeaders } from "./apiClient";
const SERVICE_BASE = "/api/service-categories";

// ── ADMIN ─────────────────────────────────────────────────────────────────────

export const getServiceCategories = async () => {
    const response = await apiClient.get(SERVICE_BASE);
    return response.data;
};

export const getRegistrationCategories = async () => {
    const response = await apiClient.get(
        "/api/service-categories/registration/categories"
    );
    return response.data;
};

export const createServiceCategory = async (payload) => {
    const response = await apiClient.post(`${SERVICE_BASE}/admin`, payload);
    return response.data;
};

export const updateServiceCategory = async (id, payload) => {
    const response = await apiClient.put(`${SERVICE_BASE}/admin/${id}`, payload);
    return response.data;
};

export const toggleServiceCategoryStatus = async (id) => {
    const response = await apiClient.patch(`${SERVICE_BASE}/${id}/status`);
    return response.data;
};


// ── PROVIDER ──────────────────────────────────────────────────────────────────

export const getCategoriesByProvider = async (providerId) => {
    const response = await apiClient.get(
        `${SERVICE_BASE}/provider/${providerId}`
    );
    return response.data;
};

export const createProviderServiceCategory = async (payload) => {
    const response = await apiClient.post(
        `${SERVICE_BASE}/provider`,
        payload
    );
    return response.data;
};

export const updateProviderServiceCategory = async (
    categoryId,
    payload
) => {
    const response = await apiClient.put(
        `${SERVICE_BASE}/provider/${categoryId}`,
        payload
    );
    return response.data;
};

export const deleteProviderServiceCategory = async (
    categoryId
) => {
    await apiClient.delete(
        `${SERVICE_BASE}/provider/${categoryId}`
    );
};

export const deleteServiceCategory = async (id) => {
    const response = await apiClient.delete(`${SERVICE_BASE}/${id}`);
    return response.data;
};

// ── SERVICES ──────────────────────────────────────────────────────────────────

// Lấy tất cả dịch vụ theo danh sách categoryIds
export const getServicesByCategoryIds = async (ids) => {
    if (!ids || ids.length === 0) return [];

    const params = ids.join(",");

    const response = await apiClient.get(
        `/api/services/by-categories?ids=${params}`
    );

    return response.data;
};

// Lấy dịch vụ theo category
export const getServicesByCategory = async (categoryId) => {
    const response = await apiClient.get(
        `/api/services/category/${categoryId}`
    );

    return response.data;
};

// Lấy chi tiết dịch vụ
export const getServiceById = async (serviceId) => {
    const response = await apiClient.get(
        `/api/services/${serviceId}`
    );

    return response.data;
};

// Tạo dịch vụ
export const createService = async (payload) => {
    const response = await apiClient.post(
        "/api/services",
        payload
    );

    return response.data;
};

// Cập nhật dịch vụ
export const updateService = async (
    serviceId,
    payload
) => {
    const response = await apiClient.put(
        `/api/services/${serviceId}`,
        payload
    );

    return response.data;
};

// Xóa dịch vụ
export const deleteService = async (serviceId) => {
    await apiClient.delete(
        `/api/services/${serviceId}`
    );
};

// ── SERVICE IMAGES ───────────────────────────────────────────────────────────

// Upload ảnh đại diện
export const uploadServiceThumbnail = async (
    serviceId,
    file,
    authId
) => {
    const formData = new FormData();
    formData.append("image", file);

    const response = await apiClient.post(
        `/api/services/${serviceId}/thumbnail`,
        formData,
        {
            headers: {
                "X-Auth-Id": authId
            }
        }
    );

    return response.data;
};

export const uploadServiceImages = async (serviceId, files, authId) => {
    const formData = new FormData();

    files.forEach((file) => {
        formData.append("images", file);
    });

    return apiClient.post(
        `/api/services/${serviceId}/images`,
        formData,
        {
            headers: {
                "X-Auth-Id": authId,
            },
        }
    );
};

// Xóa một ảnh chi tiết
export const deleteServiceImage = async (serviceId, imageId) => {
    await apiClient.delete(`/api/services/${serviceId}/images/${imageId}`);
};


// ── SERVICE PACKAGES ─────────────────────────────────────────────────────────
export const getPackagesByService = async (serviceId) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.get(
        `/api/service-packages/service/${serviceId}`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

export const createServicePackage = async (payload) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.post(
        "/api/service-packages",
        payload,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

export const updateServicePackage = async (packageId, payload) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.put(
        `/api/service-packages/${packageId}`,
        payload,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

export const deleteServicePackage = async (packageId) => {
    const token = localStorage.getItem("token");

    await apiClient.delete(
        `/api/service-packages/${packageId}`,
        {
            headers: authHeaders(token),
        }
    );
};
// ── SERVICE PACKAGE DISCOUNTS ────────────────────────────────────────────────

// Lấy tất cả giảm giá liên quan đến một package
export const getPackageDiscounts = async (
    packageId
) => {
    const token =
        localStorage.getItem("token");

    const response = await apiClient.get(
        `/api/service-package-discounts/package/${packageId}`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Lấy tất cả giảm giá thuộc một service
export const getServiceDiscounts = async (
    serviceId
) => {
    const token =
        localStorage.getItem("token");

    const response = await apiClient.get(
        `/api/service-package-discounts/service/${serviceId}`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Lấy giảm giá đang áp dụng cho package
export const getActivePackageDiscount = async (
    packageId
) => {
    const token =
        localStorage.getItem("token");

    const response = await apiClient.get(
        `/api/service-package-discounts/package/${packageId}/active`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data || null;
};

// Tạo giảm giá
export const createPackageDiscount = async (
    payload
) => {
    const token =
        localStorage.getItem("token");

    const response = await apiClient.post(
        "/api/service-package-discounts",
        payload,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Cập nhật giảm giá
export const updatePackageDiscount = async (
    packageDiscountId,
    payload
) => {
    const token =
        localStorage.getItem("token");

    const response = await apiClient.put(
        `/api/service-package-discounts/${packageDiscountId}`,
        payload,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Bật hoặc tắt giảm giá
export const updatePackageDiscountStatus = async (
    packageDiscountId,
    isActive
) => {
    const token =
        localStorage.getItem("token");

    const response = await apiClient.patch(
        `/api/service-package-discounts/${packageDiscountId}/status`,
        {
            isActive,
        },
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Xóa giảm giá
export const deletePackageDiscount = async (
    packageDiscountId
) => {
    const token =
        localStorage.getItem("token");

    await apiClient.delete(
        `/api/service-package-discounts/${packageDiscountId}`,
        {
            headers: authHeaders(token),
        }
    );
};
