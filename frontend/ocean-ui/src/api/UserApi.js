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
