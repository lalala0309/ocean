import apiClient, { authHeaders } from "./apiClient";

const USER_BASE = "/api/users";

export const getProfile = async (token) => {
  const response = await apiClient.get(`${USER_BASE}/profile`, {
    headers: authHeaders(token),
  });
  return response.data;
};

export const updateProfile = async (token, payload) => {
  const response = await apiClient.put(`${USER_BASE}/profile`, payload, {
    headers: authHeaders(token),
  });
  return response.data;
};

export const uploadAvatar = async (token, file) => {
  const formData = new FormData();
  formData.append("avatar", file);

  const response = await apiClient.post(
    `${USER_BASE}/profile/avatar`,
    formData,
    {
      headers: {
        ...authHeaders(token),
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

export const uploadCover = async (token, file) => {
  const formData = new FormData();
  formData.append("cover", file);

  const response = await apiClient.post(
    `${USER_BASE}/profile/cover`,
    formData,
    {
      headers: {
        ...authHeaders(token),
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

export const getUserInfoById = async (authId) => {
  const response = await apiClient.get(
    `${USER_BASE}/internal/${authId}`
  );

  return response.data;
};

export const getRefundAccount = async (token, authId) => {
  const response = await apiClient.get(
    `${USER_BASE}/internal/${authId}/refund-account`,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

export const updateRefundAccount = async (token, payload) => {
  const response = await apiClient.put(
    `${USER_BASE}/refund-account`,
    payload,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

export const getUsers = async () => {
  const response = await apiClient.get(USER_BASE);
  return response.data;
};

export const changeMyPassword = async (token, payload) => {
  const response = await apiClient.put(
    "/api/users/me/password",
    payload,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};