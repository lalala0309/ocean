import apiClient from "./apiClient";

const PROVIDER_BASE =
    "/api/providers";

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

export async function getProviderProfile(
    userId: number,
): Promise<ProviderProfile> {
    const response =
        await apiClient.get<ProviderProfile>(
            `${PROVIDER_BASE}/profile/${userId}`,
        );

    return response.data;
}

export async function updateProviderProfile(
    userId: number,
    payload: UpdateProviderProfilePayload,
): Promise<ProviderProfile> {
    const response =
        await apiClient.put<ProviderProfile>(
            `${PROVIDER_BASE}/profile/${userId}`,
            payload,
        );

    return response.data;
}

export async function uploadProviderAvatar(
    userId: number,
    file: {
        uri: string;
        name: string;
        type: string;
    },
) {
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
}

export async function uploadProviderCover(
    userId: number,
    file: {
        uri: string;
        name: string;
        type: string;
    },
) {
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
}

// =====================================================
// PROVIDER EMPLOYEE MANAGEMENT
// =====================================================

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
// GET EMPLOYEES
// =====================================================

export async function getProviderEmployees(
    providerUserId: number,
): Promise<ProviderEmployee[]> {
    const response =
        await apiClient.get<
            ProviderEmployee[]
        >(
            `${PROVIDER_BASE}/${providerUserId}/employees`,
        );

    return response.data;
}

// =====================================================
// CREATE EMPLOYEE
// =====================================================

export async function createProviderEmployee(
    providerUserId: number,
    payload: CreateProviderEmployeePayload,
): Promise<ProviderEmployee> {
    const response =
        await apiClient.post<
            ProviderEmployee
        >(
            `${PROVIDER_BASE}/${providerUserId}/employees`,
            payload,
        );

    return response.data;
}

// =====================================================
// UPDATE EMPLOYEE
// =====================================================

export async function updateProviderEmployee(
    employeeId: number,
    payload: UpdateProviderEmployeePayload,
): Promise<ProviderEmployee> {
    const response =
        await apiClient.put<
            ProviderEmployee
        >(
            `${PROVIDER_BASE}/employees/${employeeId}`,
            payload,
        );

    return response.data;
}

// =====================================================
// TOGGLE EMPLOYEE STATUS
// =====================================================

export async function toggleProviderEmployeeStatus(
    employeeId: number,
): Promise<ProviderEmployee> {
    const response =
        await apiClient.put<
            ProviderEmployee
        >(
            `${PROVIDER_BASE}/employees/${employeeId}/toggle-status`,
        );

    return response.data;
}

// =====================================================
// DELETE EMPLOYEE
// =====================================================

export async function deleteProviderEmployee(
    employeeId: number,
) {
    const response =
        await apiClient.delete(
            `${PROVIDER_BASE}/employees/${employeeId}`,
        );

    return response.data;
}

// =====================================================
// EMPLOYEE AVATAR
// =====================================================

export async function uploadEmployeeAvatar(
    authId: number,
    file: EmployeeImageFile,
) {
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
}

// =====================================================
// STAFF PROFILE
// =====================================================

export async function getStaffProfileByAuthId(
    authId: number,
) {
    const response =
        await apiClient.get(
            `/api/users/internal/${authId}`,
        );

    return response.data;
}

export async function getMyEmployeeProfile(
    userId: number,
) {
    const response =
        await apiClient.get(
            `/api/providers/employees/me/${userId}`,
        );

    return response.data;
}

export async function updateStaffProfileByAuthId(
    authId: number,
    payload: {
        fullName?: string;
        email?: string;
        phone?: string;
        dateOfBirth?: string | null;
        gender?: string | null;
    },
) {
    const response =
        await apiClient.put(
            `/api/users/internal/${authId}`,
            payload,
        );

    return response.data;
}

export async function uploadStaffAvatarByAuthId(
    authId: number,
    file: {
        uri: string;
        name?: string;
        type?: string;
    },
) {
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
}

export async function uploadStaffCoverByAuthId(
    authId: number,
    file: {
        uri: string;
        name?: string;
        type?: string;
    },
) {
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
}

export async function changeStaffPasswordByAuthId(
    authId: number,
    payload: {
        currentPassword: string;
        newPassword: string;
    },
) {
    const response =
        await apiClient.put(
            `/api/users/internal/${authId}/password`,
            payload,
        );

    return response.data;
}