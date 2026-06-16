import apiClient, { authHeaders } from "./apiClient";

const getToken = () => {
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("authToken")
  );
};

export const getFavoriteServices = async () => {
  const token = getToken();

  const response = await apiClient.get("/api/favorites/services", {
    headers: authHeaders(token),
  });

  return response.data;
};

export const addFavoriteService = async (serviceId) => {
  const token = getToken();

  return apiClient.post(`/api/favorites/services/${serviceId}`, null, {
    headers: authHeaders(token),
  });
};

export const removeFavoriteService = async (serviceId) => {
  const token = getToken();

  return apiClient.delete(`/api/favorites/services/${serviceId}`, {
    headers: authHeaders(token),
  });
};