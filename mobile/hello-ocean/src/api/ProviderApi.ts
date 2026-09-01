import apiClient from "./apiClient";

const PROVIDER_BASE =
    "/api/providers";

// =====================================================
// TYPES
// =====================================================

export type ProviderProfile = {
    profileId: number;

    providerType?: string | null;

    serviceCategoryId?: number | null;
    serviceCategoryName?: string | null;

    shopName?: string | null;
    description?: string | null;
    shopPhone?: string | null;

    avatarUrl?: string | null;
    coverUrl?: string | null;

    isOpen?: boolean;
    status?: string | null;

    bookingCount?: number;
    ratingAvg?: number;

    ownerFullName?: string | null;
    ownerEmail?: string | null;
    ownerPhone?: string | null;
    ownerDateOfBirth?: string | null;
    ownerGender?: string | null;

    addressDetail?: string | null;
    provinceCode?: string | null;
    communeCode?: string | null;
};

export type UpdateProviderProfilePayload = {
    shopName?: string;
    description?: string;
    shopPhone?: string;

    avatarUrl?: string;
    coverUrl?: string;

    addressDetail?: string;
    provinceCode?: string;
    communeCode?: string;
};

export type ProviderEmployee = {
    employeeId: number;
    userId: number;

    fullName?: string | null;
    displayName?: string | null;
    name?: string | null;

    phone?: string | null;
    email?: string | null;

    gender?: string | null;
    dateOfBirth?: string | null;

    avatarUrl?: string | null;

    isActive?: boolean;
    workStatus?: string | null;

    joinedAt?: string | null;
    lastLoginAt?: string | null;
    updatedAt?: string | null;
};

export type CreateProviderEmployeePayload = {
    fullName: string;
    email: string;
    phone: string;
    password: string;

    gender: string;
    dateOfBirth: string;
};

export type UpdateProviderEmployeePayload = {
    fullName?: string;
    email?: string;
    phone?: string;

    gender?: string;
    dateOfBirth?: string;
};

export type EmployeeImageFile = {
    uri: string;
    name?: string;
    type?: string;
};

// =====================================================
// PROVIDER REGISTRATION
// =====================================================

export const registerProvider =
    async (
        formData: FormData,
    ) => {
        const response =
            await apiClient.post(
                `${PROVIDER_BASE}/register`,
                formData,
                {
                    headers: {
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const getPendingProviderRequests =
    async () => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/registration-requests/pending`,
            );

        return response.data;
    };

export const getAllProviderRequests =
    async () => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/registration-requests`,
            );

        return response.data;
    };

export const getProviderRequestDetail =
    async (
        requestId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/registration-requests/${requestId}`,
            );

        return response.data;
    };

export const approveProviderRequest =
    async (
        requestId: number,
    ) => {
        const response =
            await apiClient.put(
                `${PROVIDER_BASE}/registration-requests/${requestId}/approve`,
            );

        return response.data;
    };

export const rejectProviderRequest =
    async (
        requestId: number,
        reason: string,
    ) => {
        const response =
            await apiClient.put(
                `${PROVIDER_BASE}/registration-requests/${requestId}/reject`,
                {
                    reason,
                },
            );

        return response.data;
    };

// =====================================================
// PROVIDER PROFILE
// =====================================================

export const getProviderProfile =
    async (
        userId: number,
    ): Promise<ProviderProfile> => {
        const response =
            await apiClient.get<ProviderProfile>(
                `${PROVIDER_BASE}/profile/${userId}`,
            );

        return response.data;
    };

export const getPublicProviderProfile =
    async (
        profileId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/profile/public/${profileId}`,
            );

        return response.data;
    };

export const updateProviderProfile =
    async (
        userId: number,
        payload:
            | UpdateProviderProfilePayload
            | any,
    ): Promise<ProviderProfile> => {
        const response =
            await apiClient.put<ProviderProfile>(
                `${PROVIDER_BASE}/profile/${userId}`,
                payload,
            );

        return response.data;
    };

export const uploadProviderAvatar =
    async (
        userId: number,
        file: {
            uri: string;
            name: string;
            type: string;
        },
    ) => {
        const formData =
            new FormData();

        formData.append(
            "avatar",
            file as any,
        );

        const response =
            await apiClient.post(
                `${PROVIDER_BASE}/profile/${userId}/avatar`,
                formData,
                {
                    headers: {
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const uploadProviderCover =
    async (
        userId: number,
        file: {
            uri: string;
            name: string;
            type: string;
        },
    ) => {
        const formData =
            new FormData();

        formData.append(
            "cover",
            file as any,
        );

        const response =
            await apiClient.post(
                `${PROVIDER_BASE}/profile/${userId}/cover`,
                formData,
                {
                    headers: {
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const updateOwnerInfo =
    async (
        authId: number,
        payload: any,
    ) => {
        const response =
            await apiClient.put(
                `/api/users/internal/${authId}`,
                payload,
            );

        return response.data;
    };

export const getProvidersByServiceCategory =
    async (
        categoryId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/profile/by-service-category/${categoryId}`,
            );

        return response.data;
    };

// =====================================================
// PROVIDER EMPLOYEE MANAGEMENT
// =====================================================

export const getProviderEmployees =
    async (
        providerUserId: number,
    ): Promise<ProviderEmployee[]> => {
        const response =
            await apiClient.get<
                ProviderEmployee[]
            >(
                `${PROVIDER_BASE}/${providerUserId}/employees`,
            );

        return response.data;
    };

export const createProviderEmployee =
    async (
        providerUserId: number,
        payload:
            | CreateProviderEmployeePayload
            | any,
    ): Promise<ProviderEmployee> => {
        const response =
            await apiClient.post<
                ProviderEmployee
            >(
                `${PROVIDER_BASE}/${providerUserId}/employees`,
                payload,
            );

        return response.data;
    };

export const updateProviderEmployee =
    async (
        employeeId: number,
        payload:
            | UpdateProviderEmployeePayload
            | any,
    ): Promise<ProviderEmployee> => {
        const response =
            await apiClient.put<
                ProviderEmployee
            >(
                `${PROVIDER_BASE}/employees/${employeeId}`,
                payload,
            );

        return response.data;
    };

export const toggleProviderEmployeeStatus =
    async (
        employeeId: number,
    ): Promise<ProviderEmployee> => {
        const response =
            await apiClient.put<
                ProviderEmployee
            >(
                `${PROVIDER_BASE}/employees/${employeeId}/toggle-status`,
            );

        return response.data;
    };

export const deleteProviderEmployee =
    async (
        employeeId: number,
    ) => {
        const response =
            await apiClient.delete(
                `${PROVIDER_BASE}/employees/${employeeId}`,
            );

        return response.data;
    };

export const uploadEmployeeAvatar =
    async (
        authId: number,
        file: EmployeeImageFile,
    ) => {
        const formData =
            new FormData();

        formData.append(
            "avatar",
            {
                uri: file.uri,
                name:
                    file.name ??
                    "employee-avatar.jpg",
                type:
                    file.type ??
                    "image/jpeg",
            } as any,
        );

        const response =
            await apiClient.post(
                `/api/users/internal/${authId}/avatar`,
                formData,
                {
                    headers: {
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

// =====================================================
// STAFF PROFILE
// =====================================================

export const getStaffProfileByAuthId =
    async (
        authId: number,
    ) => {
        const response =
            await apiClient.get(
                `/api/users/internal/${authId}`,
            );

        return response.data;
    };

export const updateStaffProfileByAuthId =
    async (
        authId: number,
        payload: {
            fullName?: string;
            email?: string;
            phone?: string;
            dateOfBirth?: string | null;
            gender?: string | null;
        } | any,
    ) => {
        const response =
            await apiClient.put(
                `/api/users/internal/${authId}`,
                payload,
            );

        return response.data;
    };

export const getMyEmployeeProfile =
    async (
        userId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/employees/me/${userId}`,
            );

        return response.data;
    };

export const uploadStaffAvatarByAuthId =
    async (
        authId: number,
        file: {
            uri: string;
            name?: string;
            type?: string;
        },
    ) => {
        const formData =
            new FormData();

        formData.append(
            "avatar",
            {
                uri: file.uri,
                name:
                    file.name ??
                    "staff-avatar.jpg",
                type:
                    file.type ??
                    "image/jpeg",
            } as any,
        );

        const response =
            await apiClient.post(
                `/api/users/internal/${authId}/avatar`,
                formData,
                {
                    headers: {
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const uploadStaffCoverByAuthId =
    async (
        authId: number,
        file: {
            uri: string;
            name?: string;
            type?: string;
        },
    ) => {
        const formData =
            new FormData();

        formData.append(
            "cover",
            {
                uri: file.uri,
                name:
                    file.name ??
                    "staff-cover.jpg",
                type:
                    file.type ??
                    "image/jpeg",
            } as any,
        );

        const response =
            await apiClient.post(
                `/api/users/internal/${authId}/cover`,
                formData,
                {
                    headers: {
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const changeStaffPasswordByAuthId =
    async (
        authId: number,
        payload: {
            currentPassword: string;
            newPassword: string;
        } | any,
    ) => {
        const response =
            await apiClient.put(
                `/api/users/internal/${authId}/password`,
                payload,
            );

        return response.data;
    };

// =====================================================
// PROVIDER LOCATION / DASHBOARD
// =====================================================

export const updateProviderAddressLocation =
    async (
        userId: number,
    ) => {
        const response =
            await apiClient.put(
                `${PROVIDER_BASE}/profile/${userId}/address/location`,
                {},
            );

        return response.data;
    };

export const getProviderDashboardLocation =
    async (
        userId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/profile/${userId}/dashboard-location`,
            );

        return response.data;
    };
