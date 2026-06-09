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


// Nhân viên
export const getProviderEmployees = async (providerUserId) => {
  const response = await apiClient.get(
    `${PROVIDER_BASE}/${providerUserId}/employees`
  );

  return response.data;
};

export const createProviderEmployee = async (providerUserId, payload) => {
  const response = await apiClient.post(
    `${PROVIDER_BASE}/${providerUserId}/employees`,
    payload
  );

  return response.data;
};

export const updateProviderEmployee = async (employeeId, payload) => {
  const response = await apiClient.put(
    `${PROVIDER_BASE}/employees/${employeeId}`,
    payload
  );

  return response.data;
};

export const toggleProviderEmployeeStatus = async (employeeId) => {
  const response = await apiClient.put(
    `${PROVIDER_BASE}/employees/${employeeId}/toggle-status`
  );

  return response.data;
};

export const deleteProviderEmployee = async (employeeId) => {
  const response = await apiClient.delete(
    `${PROVIDER_BASE}/employees/${employeeId}`
  );

  return response.data;
};

export const uploadEmployeeAvatar = async (authId, file) => {
  const formData = new FormData();
  formData.append("avatar", file);

  const response = await apiClient.post(
    `/api/users/internal/${authId}/avatar`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

//nhân viên chỉnh sửa thông tin profile
export const getStaffProfileByAuthId = async (authId) => {
  const response = await apiClient.get(`/api/users/internal/${authId}`);
  return response.data;
};

export const updateStaffProfileByAuthId = async (authId, payload) => {
  const response = await apiClient.put(`/api/users/internal/${authId}`, payload);
  return response.data;
};

export const uploadStaffAvatarByAuthId = async (authId, file) => {
  const formData = new FormData();
  formData.append("avatar", file);

  const response = await apiClient.post(
    `/api/users/internal/${authId}/avatar`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

export const uploadStaffCoverByAuthId = async (authId, file) => {
  const formData = new FormData();
  formData.append("cover", file);

  const response = await apiClient.post(
    `/api/users/internal/${authId}/cover`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

export const getMyEmployeeProfile = async (userId) => {
  const response = await apiClient.get(
    `${PROVIDER_BASE}/employees/me/${userId}`
  );

  return response.data;
};