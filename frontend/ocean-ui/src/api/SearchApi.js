import apiClient from "./apiClient";

const GUEST_SEARCH_BASE = "/api/search";

export const searchGuestServices = async (params = {}) => {
  const response = await apiClient.get(`${GUEST_SEARCH_BASE}/guest`, {
    params,
  });

  return response.data;
};


export const buildImageUrl = (url) => {
  if (!url) return null;

  if (url.startsWith("http")) {
    return url;
  }

  if (url.startsWith("/uploads/services/")) {
    return `http://localhost:8082${url}`;
  }

  return `http://localhost:8080${url}`;
};