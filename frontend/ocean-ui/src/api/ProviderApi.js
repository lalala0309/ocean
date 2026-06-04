import apiClient from "./apiClient";

const PROVIDER_BASE = "/api/providers";

export const registerProvider = async (payload) => {
  const response = await apiClient.post(`${PROVIDER_BASE}/register`, payload);
  return response.data;
};

export const getPendingProviderRequests = async () => {
  const response = await apiClient.get(
    `${PROVIDER_BASE}/registration-requests/pending`
  );
  return response.data;
};

export const getAllProviderRequests = async () => {
  const response = await apiClient.get(
    `${PROVIDER_BASE}/registration-requests`
  );
  return response.data;
};

export const getProviderRequestDetail = async (requestId) => {
  const response = await apiClient.get(
    `${PROVIDER_BASE}/registration-requests/${requestId}`
  );
  return response.data;
};

export const approveProviderRequest = async (requestId) => {
  const response = await apiClient.put(
    `${PROVIDER_BASE}/registration-requests/${requestId}/approve`
  );
  return response.data;
};

export const rejectProviderRequest = async (requestId, reason) => {
  const response = await apiClient.put(
    `${PROVIDER_BASE}/registration-requests/${requestId}/reject`,
    { reason }
  );
  return response.data;
};

export const getProviderProfile = async (userId) => {
  const response = await apiClient.get(
    `${PROVIDER_BASE}/profile/${userId}`
  );

  return response.data;
};

export const updateProviderProfile = async (
  userId,
  payload
) => {
  const response = await apiClient.put(
    `${PROVIDER_BASE}/profile/${userId}`,
    payload
  );

  return response.data;
};

export const updateOwnerInfo = async (authId, payload) => {
  const response = await apiClient.put(
    `/api/users/internal/${authId}`,
    payload
  );

  return response.data;
};
