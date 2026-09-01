import apiClient from "./apiClient";

const PROVIDER_BASE =
    "/api/providers";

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

export const getProviderProfile =
    async (
        userId: number,
    ) => {
        const response =
            await apiClient.get(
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
        payload: any,
    ) => {
        const response =
            await apiClient.put(
                `${PROVIDER_BASE}/profile/${userId}`,
                payload,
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

export const getProviderEmployees =
    async (
        providerUserId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/${providerUserId}/employees`,
            );

        return response.data;
    };

export const createProviderEmployee =
    async (
        providerUserId: number,
        payload: any,
    ) => {
        const response =
            await apiClient.post(
                `${PROVIDER_BASE}/${providerUserId}/employees`,
                payload,
            );

        return response.data;
    };

export const updateProviderEmployee =
    async (
        employeeId: number,
        payload: any,
    ) => {
        const response =
            await apiClient.put(
                `${PROVIDER_BASE}/employees/${employeeId}`,
                payload,
            );

        return response.data;
    };

export const toggleProviderEmployeeStatus =
    async (
        employeeId: number,
    ) => {
        const response =
            await apiClient.put(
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
        payload: any,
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

export const changeStaffPasswordByAuthId =
    async (
        authId: number,
        payload: any,
    ) => {
        const response =
            await apiClient.put(
                `/api/users/internal/${authId}/password`,
                payload,
            );

        return response.data;
    };

export const updateProviderAddressLocation =
    async (
        userId: number,
    ) => {
        const response =
            await apiClient.put(
                `/api/providers/profile/${userId}/address/location`,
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
                `/api/providers/profile/${userId}/dashboard-location`,
            );

        return response.data;
    };