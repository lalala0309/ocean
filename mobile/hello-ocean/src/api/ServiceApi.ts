import apiClient from "./apiClient";

const SERVICE_BASE =
    "/api/service-categories";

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

export async function getCategoriesByProvider(
    providerId: number,
): Promise<ProviderServiceCategory[]> {
    const response =
        await apiClient.get<
            ProviderServiceCategory[]
        >(
            `${SERVICE_BASE}/provider/${providerId}`,
        );

    return response.data;
}

export async function getServicesByCategoryIds(
    ids: number[],
): Promise<ProviderService[]> {
    if (!ids.length) {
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
}

export async function getServiceById(
    serviceId: number,
): Promise<ProviderService> {
    const response =
        await apiClient.get<ProviderService>(
            `/api/services/${serviceId}`,
        );

    return response.data;
}

export async function getPackagesByService(
    serviceId: number,
): Promise<ProviderServicePackage[]> {
    const response =
        await apiClient.get<
            ProviderServicePackage[]
        >(
            `/api/service-packages/service/${serviceId}`,
        );

    return response.data;
}

export async function getPackageById(
    packageId: number,
): Promise<ProviderServicePackage> {
    const response =
        await apiClient.get<
            ProviderServicePackage
        >(
            `/api/service-packages/${packageId}`,
        );

    return response.data;
}

export async function createPackage(
    payload: ServicePackagePayload,
): Promise<ProviderServicePackage> {
    const response =
        await apiClient.post<
            ProviderServicePackage
        >(
            "/api/service-packages",
            payload,
        );

    return response.data;
}

export async function updatePackage(
    packageId: number,
    payload: ServicePackagePayload,
): Promise<ProviderServicePackage> {
    const response =
        await apiClient.put<
            ProviderServicePackage
        >(
            `/api/service-packages/${packageId}`,
            payload,
        );

    return response.data;
}

export async function deletePackage(
    packageId: number,
): Promise<void> {
    await apiClient.delete(
        `/api/service-packages/${packageId}`,
    );
}

export async function updateService(
    serviceId: number,
    payload: {
        categoryId: number;
        name: string;
        shortDescription?: string;
        description?: string;
        steps?: string;
        notes?: string;
        policy?: string;
        condition?: string;
        isActive: boolean;
    },
) {
    const response =
        await apiClient.put(
            `/api/services/${serviceId}`,
            payload,
        );

    return response.data;
}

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

export async function createProviderServiceCategory(
    payload: CreateProviderCategoryPayload,
): Promise<ProviderServiceCategory> {
    const response =
        await apiClient.post<
            ProviderServiceCategory
        >(
            `${SERVICE_BASE}/provider`,
            payload,
        );

    return response.data;
}

export async function updateProviderServiceCategory(
    categoryId: number,
    payload: UpdateProviderCategoryPayload,
): Promise<ProviderServiceCategory> {
    const response =
        await apiClient.put<
            ProviderServiceCategory
        >(
            `${SERVICE_BASE}/provider/${categoryId}`,
            payload,
        );

    return response.data;
}

export async function deleteProviderServiceCategory(
    categoryId: number,
): Promise<void> {
    await apiClient.delete(
        `${SERVICE_BASE}/provider/${categoryId}`,
    );
}

export async function createService(
    payload: {
        categoryId: number;
        name: string;
        shortDescription?: string;
        description?: string;
        steps?: string;
        notes?: string;
        policy?: string;
        condition?: string;
        isActive: boolean;
    },
) {
    const response =
        await apiClient.post(
            "/api/services",
            payload,
        );

    return response.data;
}

export type UploadImageFile = {
    uri: string;
    name: string;
    type: string;
};

export async function uploadServiceThumbnail(
    serviceId: number,
    authId: number,
    file: UploadImageFile,
) {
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
                    "Content-Type":
                        "multipart/form-data",

                    "X-Auth-Id":
                        String(authId),
                },
            },
        );

    return response.data;
}

export async function uploadServiceImages(
    serviceId: number,
    authId: number,
    files: UploadImageFile[],
) {
    const formData =
        new FormData();

    files.forEach(
        (file) => {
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
                    "Content-Type":
                        "multipart/form-data",

                    "X-Auth-Id":
                        String(authId),
                },
            },
        );

    return response.data;
}

export async function deleteServiceImage(
    serviceId: number,
    imageId: number,
): Promise<void> {
    await apiClient.delete(
        `/api/services/${serviceId}/images/${imageId}`,
    );
}