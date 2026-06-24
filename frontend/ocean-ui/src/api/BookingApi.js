import apiClient from "./apiClient";

/**
 * Tạo booking mới
 */
export const createBooking = async (payload) => {
    const response = await apiClient.post(
        "/api/bookings",
        payload
    );

    return response.data;
};

/**
 * Lấy lịch sử booking của khách hàng
 */
export const getCustomerBookings = async (
    customerId
) => {
    const response = await apiClient.get(
        `/api/bookings/customer/${customerId}`
    );

    return response.data;
};

/**
 * Lấy danh sách booking của provider
 */
export const getProviderBookings = async (providerId) => {
    const response = await apiClient.get(
        `/api/bookings/provider/${providerId}`
    );

    return response.data;
};

/**
 * Provider xác nhận booking
 */
export const confirmBooking = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/confirm`
    );

    return response.data;
};

/**
 * Provider từ chối booking
 */
export const rejectBooking = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/reject`
    );

    return response.data;
};


export const assignStaffToBooking = async (bookingId, payload) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/assign-staff`,
    payload
  );

  return response.data;
};


export const getStaffBookings = async (staffUserId) => {
  const response = await apiClient.get(
    `/api/bookings/staff/${staffUserId}`
  );

  return response.data;
};


export const getBookingDetail = async (bookingId) => {
  const response = await apiClient.get(
    `/api/bookings/${bookingId}`
  );

  return response.data;
};


export const confirmArrival = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/confirm-arrival`
  );

  return response.data;
};

export const requestCompleteBooking = async (bookingId, staffId, files) => {
  const formData = new FormData();

  formData.append("staffId", staffId);

  files.forEach((file) => {
    formData.append("images", file);
  });

  const response = await apiClient.post(
    `/api/bookings/${bookingId}/complete-request`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

export const customerConfirmComplete = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/customer-confirm-complete`
  );

  return response.data;
};
