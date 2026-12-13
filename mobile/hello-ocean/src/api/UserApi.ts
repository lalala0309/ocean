import apiClient, { authHeaders } from "./apiClient";

const USER_BASE = "/api/users";

type RequestOptions = {
    signal?: AbortSignal;
};

type MobileFile = {
    uri: string;
    name: string;
    type: string;
};

// =====================================================
// PROFILE
// =====================================================

export const getProfile = async (
    token: string,
    { signal }: RequestOptions = {},
) => {
    const response = await apiClient.get(`${USER_BASE}/profile`, {
        headers: authHeaders(token),
        signal,
    });
    return response.data;
};

export const updateProfile = async (
    token: string,
    payload: any,
) => {
    const response = await apiClient.put(`${USER_BASE}/profile`, payload, {
        headers: authHeaders(token),
    });
    return response.data;
};

// =====================================================
// PROFILE IMAGES
// =====================================================

export const uploadAvatar = async (token: string, file: MobileFile) => {
    const formData = new FormData();
    formData.append("avatar", file as any);
    const response = await apiClient.post(`${USER_BASE}/profile/avatar`, formData, {
        headers: {
            ...authHeaders(token),
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};

export const uploadCover = async (token: string, file: MobileFile) => {
    const formData = new FormData();
    formData.append("cover", file as any);
    const response = await apiClient.post(`${USER_BASE}/profile/cover`, formData, {
        headers: {
            ...authHeaders(token),
            "Content-Type": "multipart/form-data",
        },
    });
    return response.data;
};

// =====================================================
// USER INFORMATION
// =====================================================

export const getUserInfoById = async (
    authId: number,
    { signal }: RequestOptions = {},
) => {
    const response = await apiClient.get(`${USER_BASE}/internal/${authId}`, {
        signal,
    });
    return response.data;
};

// =====================================================
// REFUND BANK ACCOUNT
// =====================================================

export const getRefundAccount = async (
    token: string,
    authId: number,
    { signal }: RequestOptions = {},
) => {
    const response = await apiClient.get(`${USER_BASE}/internal/${authId}/refund-account`, {
        headers: authHeaders(token),
        signal,
    });
    return response.data;
};

export const updateRefundAccount = async (
    token: string,
    payload: {
        bankCode: string;
        accountNumber: string;
        accountName: string;
    },
) => {
    const response = await apiClient.put(`${USER_BASE}/refund-account`, payload, {
        headers: authHeaders(token),
    });
    return response.data;
};

// =====================================================
// CHANGE PASSWORD
// =====================================================

export type PasswordPayload = {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
};

export const changeMyPassword = async (
    token: string,
    payload: PasswordPayload,
) => {
    const response = await apiClient.put(`${USER_BASE}/me/password`, payload, {
        headers: authHeaders(token),
    });
    return response.data?.data ?? response.data;
};
