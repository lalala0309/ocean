import apiClient from "./apiClient";

const AUTH_BASE = "/api/auth";

export const login = async (payload) => {
  const response = await apiClient.post(`${AUTH_BASE}/login`, payload);
  return response.data;
};

export const loginWithGoogle = async (payload) => {
  const response = await apiClient.post(`${AUTH_BASE}/google`, payload);
  return response.data;
};

export const register = async (payload) => {
  const response = await apiClient.post(`${AUTH_BASE}/register`, payload);
  return response.data;
};
