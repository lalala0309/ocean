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

export const approveProviderRequest = async (requestId) => {
  const response = await apiClient.put(
    `${PROVIDER_BASE}/registration-requests/${requestId}/approve`
  );
  return response.data;
};

export const rejectProviderRequest = async (requestId) => {
  const response = await apiClient.put(
    `${PROVIDER_BASE}/registration-requests/${requestId}/reject`
  );
  return response.data;
};