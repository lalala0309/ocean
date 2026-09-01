import apiClient from "./apiClient";

const SERVICE_BASE =
    "/api/service-categories";

export type MobileFile = {
    uri: string;
    name: string;
    type: string;
};

// =====================================================
// ADMIN
// =====================================================

export const getServiceCategories =
    async () => {
        const response =
            await apiClient.get(
                SERVICE_BASE,
            );

        return response.data;
    };

export const getRegistrationCategories =
    async () => {
        const response =
            await apiClient.get(
                "/api/service-categories/registration/categories",
            );

        return response.data;
    };

export const createServiceCategory =
    async (
        payload: any,
    ) => {
        const response =
            await apiClient.post(
                `${SERVICE_BASE}/admin`,
                payload,
            );

        return response.data;
    };

export const updateServiceCategory =
    async (
        id: number,
        payload: any,
    ) => {
        const response =
            await apiClient.put(
                `${SERVICE_BASE}/admin/${id}`,
                payload,
            );

        return response.data;
    };

export const toggleServiceCategoryStatus =
    async (
        id: number,
    ) => {
        const response =
            await apiClient.patch(
                `${SERVICE_BASE}/${id}/status`,
            );

        return response.data;
    };

export const deleteServiceCategory =
    async (
        id: number,
    ) => {
        const response =
            await apiClient.delete(
                `${SERVICE_BASE}/${id}`,
            );

        return response.data;
    };

// =====================================================
// PROVIDER CATEGORY
// =====================================================

export const getCategoriesByProvider =
    async (
        providerId: number,
    ) => {
        const response =
            await apiClient.get(
                `${SERVICE_BASE}/provider/${providerId}`,
            );

        return response.data;
    };

export const createProviderServiceCategory =
    async (
        payload: any,
    ) => {
        const response =
            await apiClient.post(
                `${SERVICE_BASE}/provider`,
                payload,
            );

        return response.data;
    };

export const updateProviderServiceCategory =
    async (
        categoryId: number,
        payload: any,
    ) => {
        const response =
            await apiClient.put(
                `${SERVICE_BASE}/provider/${categoryId}`,
                payload,
            );

        return response.data;
    };

export const deleteProviderServiceCategory =
    async (
        categoryId: number,
    ) => {
        await apiClient.delete(
            `${SERVICE_BASE}/provider/${categoryId}`,
        );
    };

// =====================================================
// SERVICES
// =====================================================

export const getServicesByCategoryIds =
    async (
        ids: number[],
    ) => {
        if (
            !ids ||
            ids.length === 0
        ) {
            return [];
        }

        const params =
            ids.join(",");

        const response =
            await apiClient.get(
                `/api/services/by-categories?ids=${params}`,
            );

        return response.data;
    };

export const getServicesByCategory =
    async (
        categoryId: number,
    ) => {
        const response =
            await apiClient.get(
                `/api/services/category/${categoryId}`,
            );

        return response.data;
    };

export const getServiceById =
    async (
        serviceId: number,
    ) => {
        const response =
            await apiClient.get(
                `/api/services/${serviceId}`,
            );

        return response.data;
    };

export const createService =
    async (
        payload: any,
    ) => {
        const response =
            await apiClient.post(
                "/api/services",
                payload,
            );

        return response.data;
    };

export const updateService =
    async (
        serviceId: number,
        payload: any,
    ) => {
        const response =
            await apiClient.put(
                `/api/services/${serviceId}`,
                payload,
            );

        return response.data;
    };

export const deleteService =
    async (
        serviceId: number,
    ) => {
        await apiClient.delete(
            `/api/services/${serviceId}`,
        );
    };

// =====================================================
// SERVICE IMAGES
// =====================================================

export const uploadServiceThumbnail =
    async (
        serviceId: number,
        file: MobileFile,
        authId: number,
    ) => {
        const formData =
            new FormData();

        formData.append(
            "image",
            file as any,
        );

        const response =
            await apiClient.post(
                `/api/services/${serviceId}/thumbnail`,
                formData,
                {
                    headers: {
                        "X-Auth-Id":
                            String(
                                authId,
                            ),

                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const uploadServiceImages =
    async (
        serviceId: number,
        files: MobileFile[],
        authId: number,
    ) => {
        const formData =
            new FormData();

        files.forEach(
            (
                file,
            ) => {
                formData.append(
                    "images",
                    file as any,
                );
            },
        );

        const response =
            await apiClient.post(
                `/api/services/${serviceId}/images`,
                formData,
                {
                    headers: {
                        "X-Auth-Id":
                            String(
                                authId,
                            ),

                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const deleteServiceImage =
    async (
        serviceId: number,
        imageId: number,
    ) => {
        await apiClient.delete(
            `/api/services/${serviceId}/images/${imageId}`,
        );
    };

// =====================================================
// PACKAGES
// =====================================================

export const getPackagesByService =
    async (
        serviceId: number,
    ) => {
        const response =
            await apiClient.get(
                `/api/service-packages/service/${serviceId}`,
            );

        return response.data;
    };

export const createServicePackage =
    async (
        payload: any,
    ) => {
        const response =
            await apiClient.post(
                "/api/service-packages",
                payload,
            );

        return response.data;
    };

export const updateServicePackage =
    async (
        packageId: number,
        payload: any,
    ) => {
        const response =
            await apiClient.put(
                `/api/service-packages/${packageId}`,
                payload,
            );

        return response.data;
    };

export const deleteServicePackage =
    async (
        packageId: number,
    ) => {
        await apiClient.delete(
            `/api/service-packages/${packageId}`,
        );
    };

// =====================================================
// PACKAGE DISCOUNT
// =====================================================

export const getPackageDiscounts =
    async (
        packageId: number,
    ) => {
        const response =
            await apiClient.get(
                `/api/service-package-discounts/package/${packageId}`,
            );

        return response.data;
    };

export const getServiceDiscounts =
    async (
        serviceId: number,
    ) => {
        const response =
            await apiClient.get(
                `/api/service-package-discounts/service/${serviceId}`,
            );

        return response.data;
    };

export const getActivePackageDiscount =
    async (
        packageId: number,
    ) => {
        const response =
            await apiClient.get(
                `/api/service-package-discounts/package/${packageId}/active`,
            );

        return (
            response.data ??
            null
        );
    };

export const createPackageDiscount =
    async (
        payload: any,
    ) => {
        const response =
            await apiClient.post(
                "/api/service-package-discounts",
                payload,
            );

        return response.data;
    };

export const updatePackageDiscount =
    async (
        packageDiscountId: number,
        payload: any,
    ) => {
        const response =
            await apiClient.put(
                `/api/service-package-discounts/${packageDiscountId}`,
                payload,
            );

        return response.data;
    };

export const updatePackageDiscountStatus =
    async (
        packageDiscountId: number,
        isActive: boolean,
    ) => {
        const response =
            await apiClient.patch(
                `/api/service-package-discounts/${packageDiscountId}/status`,
                {
                    isActive,
                },
            );

        return response.data;
    };

export const deletePackageDiscount =
    async (
        packageDiscountId: number,
    ) => {
        await apiClient.delete(
            `/api/service-package-discounts/${packageDiscountId}`,
        );
    };