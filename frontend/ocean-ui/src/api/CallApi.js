import apiClient, {
  authHeaders,
} from "./apiClient";

const getToken = () => {
  return localStorage.getItem("token");
};

/**
 * Tạo một phiên gọi mới.
 */
export const createCallSession = async (
  bookingId,
  callType = "AUDIO"
) => {
  if (!bookingId) {
    throw new Error("Thiếu bookingId");
  }

  const token = getToken();

  if (!token) {
    throw new Error(
      "Không tìm thấy token đăng nhập"
    );
  }

  const response = await apiClient.post(
    "/api/calls",
    {
      bookingId,
      callType,
    },
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

/**
 * Lấy chi tiết một phiên gọi.
 */
export const getCallSession = async (
  callSessionId
) => {
  if (!callSessionId) {
    throw new Error(
      "Thiếu callSessionId"
    );
  }

  const token = getToken();

  if (!token) {
    throw new Error(
      "Không tìm thấy token đăng nhập"
    );
  }

  const response = await apiClient.get(
    `/api/calls/${callSessionId}`,
    {
      headers: authHeaders(token),
    }
  );

  return response.data;
};

/**
 * Lấy toàn bộ lịch sử cuộc gọi
 * thuộc một booking.
 */
export const getBookingCallHistory =
  async (bookingId) => {
    if (!bookingId) {
      throw new Error(
        "Thiếu bookingId"
      );
    }

    const token = getToken();

    if (!token) {
      throw new Error(
        "Không tìm thấy token đăng nhập"
      );
    }

    const response = await apiClient.get(
      `/api/calls/booking/${bookingId}`,
      {
        headers: authHeaders(token),
      }
    );

    return Array.isArray(response.data)
      ? response.data
      : [];
  };

/**
 * Lấy cuộc gọi đang hoạt động
 * của người dùng hiện tại.
 *
 * Backend có thể trả về HTTP 204
 * khi không có cuộc gọi đang hoạt động.
 */
export const getMyActiveCall = async () => {
  const token = getToken();

  if (!token) {
    return null;
  }

  const response = await apiClient.get(
    "/api/calls/active",
    {
      headers: authHeaders(token),
    }
  );

  return response.data || null;
};