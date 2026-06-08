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

export const uploadProviderAvatar = async (userId, avatarFile) => {
  const formData = new FormData();
  formData.append("avatar", avatarFile);

  const response = await apiClient.post(
    `${PROVIDER_BASE}/profile/${userId}/avatar`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

export const uploadProviderCover = async (userId, coverFile) => {
  const formData = new FormData();
  formData.append("cover", coverFile);

  const response = await apiClient.post(
    `${PROVIDER_BASE}/profile/${userId}/cover`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

export const getProvidersByServiceCategory = async (categoryId) => {
  const response = await apiClient.get(
    `${PROVIDER_BASE}/profile/by-service-category/${categoryId}`
  );

  return response.data;
};