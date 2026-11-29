import apiClient, { authHeaders } from "./apiClient";

const USER_BASE = "/api/users";

export const getProfile = async (token: string) => {
  const response = await apiClient.get(
    `${USER_BASE}/profile`,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

export const updateProfile = async (
  token: string,
  payload: any
) => {
  const response = await apiClient.put(
    `${USER_BASE}/profile`,
    payload,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

type MobileFile = {
  uri: string;
  name: string;
  type: string;
};

export const uploadAvatar = async (
  token: string,
  file: MobileFile
) => {
  const formData = new FormData();

  formData.append(
    "avatar",
    file as any
  );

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

export const uploadCover = async (
  token: string,
  file: MobileFile
) => {
  const formData = new FormData();

  formData.append(
    "cover",
    file as any
  );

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

export const getUserInfoById = async (
  authId: number
) => {
  const response = await apiClient.get(
    `${USER_BASE}/internal/${authId}`
  );

  return response.data;
};

export const getRefundAccount = async (
  token: string,
  authId: number
) => {
  const response = await apiClient.get(
    `${USER_BASE}/internal/${authId}/refund-account`,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

export const updateRefundAccount = async (
  token: string,
  payload: {
    bankCode: string;
    accountNumber: string;
    accountName: string;
  }
) => {
  const response = await apiClient.put(
    `${USER_BASE}/refund-account`,
    payload,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

// =====================================================
// CHANGE PASSWORD
// =====================================================

export type PasswordPayload = {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
};

/**
 * Đổi mật khẩu của tài khoản hiện tại.
 */
export const changeMyPassword = async (
    token: string,
    payload: PasswordPayload,
) => {
    const response = await apiClient.put(
        `${USER_BASE}/me/password`,
        payload,
        {
            headers: authHeaders(token),
        },
    );

    return (
        response.data?.data ??
        response.data
    );
};