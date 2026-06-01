import apiClient from "./apiClient";

const SERVICE_BASE = "/api/admin/service-categories";

export const getServiceCategories = async () => {
  const response = await apiClient.get(SERVICE_BASE);
  return response.data;
};

export const createServiceCategory = async (payload) => {
  const response = await apiClient.post(SERVICE_BASE, payload);
  return response.data;
};

export const updateServiceCategory = async (id, payload) => {
  const response = await apiClient.put(`${SERVICE_BASE}/${id}`, payload);
  return response.data;
};

export const toggleServiceCategoryStatus = async (id) => {
  const response = await apiClient.patch(`${SERVICE_BASE}/${id}/status`);
  return response.data;
};
