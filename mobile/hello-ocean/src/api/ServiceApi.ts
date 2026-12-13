import apiClient from "./apiClient";

const SERVICE_BASE =
    "/api/service-categories";

// =====================================================
// TYPES
// =====================================================

export type MobileFile = {
    uri: string;
    name: string;
    type: string;
};

export type UploadImageFile =
    MobileFile;

export type ProviderServiceCategory = {
    categoryId: number;
    providerId: number;
    parentId?: number | null;

    name: string;
    description?: string | null;

    isActive: boolean;
    createdAt?: string;
};

export type ProviderService = {
    serviceId: number;
    providerId: number;

    categoryId: number;
    categoryName: string;

    parentCategoryId?: number | null;
    parentCategoryName?: string | null;

    name: string;
    shortDescription?: string | null;
    description?: string | null;

    imageUrl?: string | null;
    images?: string[];

    isActive: boolean;

    bookingCount?: number;

    ratingAvg?: number;
    ratingCount?: number;
    ratingSum?: number;

    rating1Count?: number;
    rating2Count?: number;
    rating3Count?: number;
    rating4Count?: number;
    rating5Count?: number;

    condition?: string | null;
    policy?: string | null;
    notes?: string | null;
    steps?: string | null;

    hasDiscount?: boolean;
    discountScope?: string | null;
    discountType?: string | null;
    discountValue?: number | null;

    originalMinPrice?: number | null;
    discountedMinPrice?: number | null;

    createdAt?: string;
    updatedAt?: string;
};

export type ProviderServicePackage = {
    packageId: number;
    serviceId: number;
    serviceName?: string;

    name: string;
    description?: string | null;

    basePrice: number;

    originalPrice?: number | null;
    discountedPrice?: number | null;

    durationMinutes: number;

    unit?: string | null;

    isActive: boolean;

    hasDiscount?: boolean;
    discountAmount?: number | null;
    discountType?: string | null;
    discountValue?: number | null;

    ratingAvg?: number | null;
    ratingCount?: number | null;
    bookingCount?: number | null;

    createdAt?: string;
    updatedAt?: string;
};

export type ServicePackagePayload = {
    serviceId: number;

    name: string;
    description?: string;

    basePrice: number;
    durationMinutes: number;

    unit?: string;

    isActive: boolean;
};

export type CreateProviderCategoryPayload = {
    providerId: number;
    parentId: number;
    name: string;
    description?: string;
};

export type UpdateProviderCategoryPayload = {
    name: string;
    description?: string;
};

export type ServicePayload = {
    categoryId: number;
    name: string;

    shortDescription?: string;
    description?: string;

    steps?: string;
    notes?: string;
    policy?: string;
    condition?: string;

    isActive: boolean;
};

// =====================================================
// BỔ SUNG: ẢNH CHI TIẾT + GIẢM GIÁ GÓI
// =====================================================

export type ServiceImage = {
    imageId: number;
    imageUrl: string;
};

export type DiscountScope = "SERVICE" | "PACKAGE";

export type DiscountType = "PERCENT" | "FIXED";

export type PackageDiscount = {
    packageDiscountId: number;
    packageId?: number | null;
    serviceId?: number | null;

    scope: DiscountScope;
    discountType: DiscountType;

    // PERCENT: số phần trăm, FIXED: số tiền
    value: number;

    // Dạng "2026-12-12T00:00:00" (giờ VN, không có Z)
    startAt: string;
    endAt: string;

    isActive: boolean;
    createdAt?: string | null;
};

export type PackageDiscountPayload = {
    packageId: number | null;
    serviceId: number | null;

    scope: DiscountScope;
    discountType: DiscountType;
    value: number;

    startAt: string;
    endAt: string;

    isActive: boolean;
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
    ): Promise<ProviderServiceCategory[]> => {
        const response =
            await apiClient.get<
                ProviderServiceCategory[]
            >(
                `${SERVICE_BASE}/provider/${providerId}`,
            );

        return response.data;
    };

export const createProviderServiceCategory =
    async (
        payload:
            | CreateProviderCategoryPayload
            | any,
    ): Promise<ProviderServiceCategory> => {
        const response =
            await apiClient.post<
                ProviderServiceCategory
            >(
                `${SERVICE_BASE}/provider`,
                payload,
            );

        return response.data;
    };

export const updateProviderServiceCategory =
    async (
        categoryId: number,
        payload:
            | UpdateProviderCategoryPayload
            | any,
    ): Promise<ProviderServiceCategory> => {
        const response =
            await apiClient.put<
                ProviderServiceCategory
            >(
                `${SERVICE_BASE}/provider/${categoryId}`,
                payload,
            );

        return response.data;
    };

export const deleteProviderServiceCategory =
    async (
        categoryId: number,
    ): Promise<void> => {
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
    ): Promise<ProviderService[]> => {
        if (
            !ids ||
            ids.length === 0
        ) {
            return [];
        }

        const params =
            ids.join(",");

        const response =
            await apiClient.get<
                ProviderService[]
            >(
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
    ): Promise<ProviderService> => {
        const response =
            await apiClient.get<
                ProviderService
            >(
                `/api/services/${serviceId}`,
            );

        return response.data;
    };

export const createService =
    async (
        payload:
            | ServicePayload
            | any,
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
        payload:
            | ServicePayload
            | any,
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
    ): Promise<void> => {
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
    ): Promise<ProviderServicePackage[]> => {
        const response =
            await apiClient.get<
                ProviderServicePackage[]
            >(
                `/api/service-packages/service/${serviceId}`,
            );

        return response.data;
    };

export const getPackageById =
    async (
        packageId: number,
    ): Promise<ProviderServicePackage> => {
        const response =
            await apiClient.get<
                ProviderServicePackage
            >(
                `/api/service-packages/${packageId}`,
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

/**
 * Alias giữ tương thích với code HoangTram.
 */
export const createPackage =
    async (
        payload: ServicePackagePayload,
    ): Promise<ProviderServicePackage> => {
        const response =
            await apiClient.post<
                ProviderServicePackage
            >(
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

/**
 * Alias giữ tương thích với code HoangTram.
 */
export const updatePackage =
    async (
        packageId: number,
        payload: ServicePackagePayload,
    ): Promise<ProviderServicePackage> => {
        const response =
            await apiClient.put<
                ProviderServicePackage
            >(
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

/**
 * Alias giữ tương thích với code HoangTram.
 */
export const deletePackage =
    async (
        packageId: number,
    ): Promise<void> => {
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
