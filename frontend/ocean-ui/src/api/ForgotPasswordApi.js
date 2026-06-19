import apiClient from "./apiClient";

const BASE_URL = "/api/auth/forgot-password";

export const sendOtpApi = async (email) => {
  const response = await apiClient.post(`${BASE_URL}/send-otp`, {
    email,
  });

  return response.data;
};

export const verifyOtpApi = async (email, otpCode) => {
  const response = await apiClient.post(`${BASE_URL}/verify-otp`, {
    email,
    otpCode,
  });

  return response.data;
};

export const resetPasswordApi = async (email, resetToken, newPassword) => {
  const response = await apiClient.post(`${BASE_URL}/reset`, {
    email,
    resetToken,
    newPassword,
  });

  return response.data;
};