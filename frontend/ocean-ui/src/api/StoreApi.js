import apiClient from "./apiClient";

export const getStoreCategories = async () => {
  const response = await apiClient.get("/api/service-categories");
  return response.data;
};

export const getStoreServicesByCategory = async (categoryId) => {
  const response = await apiClient.get(`/api/services/category/${categoryId}`);
  return response.data;
};

export const getStorePackagesByService = async (serviceId) => {
  const response = await apiClient.get(`/api/service-packages/service/${serviceId}`);
  return response.data;
};

export const getStoreCategoriesByProvider = async (providerId) => {
  const response = await apiClient.get(
    `/api/service-categories/provider/${providerId}`
  );
  return response.data;
};