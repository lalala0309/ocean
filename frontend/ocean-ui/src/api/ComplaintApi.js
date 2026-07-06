import apiClient, { authHeaders } from "./apiClient";

// =========================
// Customer
// =========================

export const createComplaint = (token, data) => {
  return apiClient.post("/api/complaints", data, {
    headers: authHeaders(token),
  });
};

export const uploadComplaintEvidences = (token, complaintId, files) => {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append("files", file);
  });

  return apiClient.post(`/api/complaints/${complaintId}/evidences`, formData, {
    headers: {
      ...authHeaders(token),
      "Content-Type": "multipart/form-data",
    },
  });
};

export const getMyComplaints = (token) => {
  return apiClient.get("/api/complaints/my", {
    headers: authHeaders(token),
  });
};

export const getComplaintDetail = (token, complaintId) => {
  return apiClient.get(`/api/complaints/${complaintId}`, {
    headers: authHeaders(token),
  });
};

export const cancelComplaint = (token, complaintId) => {
  return apiClient.put(`/api/complaints/${complaintId}/cancel`, null, {
    headers: authHeaders(token),
  });
};

// =========================
// Provider / Staff
// =========================

export const getProviderComplaints = (token) => {
  return apiClient.get("/api/complaints/provider", {
    headers: authHeaders(token),
  });
};

export const getStaffComplaints = (token) => {
  return apiClient.get("/api/complaints/staff", {
    headers: authHeaders(token),
  });
};

export const createComplaintResponse = (token, complaintId, data) => {
  return apiClient.post(`/api/complaints/${complaintId}/responses`, data, {
    headers: authHeaders(token),
  });
};

export const uploadResponseEvidences = (token, complaintId, responseId, files) => {
  const formData = new FormData();

  files.forEach((file) => {
    formData.append("files", file);
  });

  return apiClient.post(
    `/api/complaints/${complaintId}/responses/${responseId}/evidences`,
    formData,
    {
      headers: {
        ...authHeaders(token),
        "Content-Type": "multipart/form-data",
      },
    }
  );
};

// =========================
// Admin
// =========================

export const getAdminComplaints = (token, status) => {
  const params = status ? { status } : {};

  return apiClient.get("/api/admin/complaints", {
    headers: authHeaders(token),
    params,
  });
};

export const getAdminComplaintDetail = (token, complaintId) => {
  return apiClient.get(`/api/admin/complaints/${complaintId}`, {
    headers: authHeaders(token),
  });
};

export const decideAdminComplaint = (token, complaintId, data) => {
  return apiClient.put(`/api/admin/complaints/${complaintId}/decision`, data, {
    headers: authHeaders(token),
  });
};