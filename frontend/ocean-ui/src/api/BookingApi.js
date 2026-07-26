import apiClient from "./apiClient";

/**
 * Tạo booking mới
 **/
export const createBooking = async (payload) => {
  const response = await apiClient.post(
    "/api/bookings",
    payload
  );

  return response.data;
};

/**
 * Lấy chi tiết một booking
 **/
export const getBookingDetail = async (bookingId) => {
  const response = await apiClient.get(
    `/api/bookings/${bookingId}`
  );

  return response.data;
};

/**
 * Lấy lịch sử booking của khách hàng
 **/
export const getCustomerBookings = async (customerId) => {
  const response = await apiClient.get(
    `/api/bookings/customer/${customerId}`
  );

  return response.data;
};

/**
 * Lấy danh sách booking của provider
 **/
export const getProviderBookings = async (providerId) => {
  const response = await apiClient.get(
    `/api/bookings/provider/${providerId}`
  );

  return response.data;
};

/**
 * Lấy danh sách booking của nhân viên
 **/
export const getStaffBookings = async (staffUserId) => {
  const response = await apiClient.get(
    `/api/bookings/staff/${staffUserId}`
  );

  return response.data;
};

/**
 * Provider xác nhận booking
 * Status: PENDING -> CONFIRMED
 **/
export const confirmBooking = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/confirm`
  );

  return response.data;
};

/**
 * Provider từ chối booking
 * Status: PENDING -> REJECTED
 **/
export const rejectBooking = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/reject`
  );

  return response.data;
};

/**
 * Khách hàng hủy booking
 * Status: PENDING -> CANCELLED
 **/
export const cancelBooking = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/cancel`
  );

  return response.data;
};

/**
 * Provider phân công nhân viên cho booking
 **/
export const assignStaffToBooking = async (bookingId, payload) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/assign-staff`,
    payload
  );

  return response.data;
};

/**
 * Provider/Nhân viên báo đang đến địa điểm
 **/
export const markArriving = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/arriving`
  );

  return response.data;
};

/**
 * Provider/Nhân viên báo đã đến địa điểm
 **/
export const markArrived = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/arrived`
  );

  return response.data;
};

/**
 * Provider/Nhân viên xác nhận đã đến nơi
 **/
export const confirmArrival = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/confirm-arrival`
  );

  return response.data;
};

/**
 * Bắt đầu thực hiện dịch vụ
 **/
export const startBooking = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/start`
  );

  return response.data;
};

/**
 * Upload một ảnh hoàn thành dịch vụ
 * API này dùng cho flow cũ: upload ảnh trước, sau đó gọi requestCompletion
 **/
export const uploadCompletionImage = async (bookingId, file) => {
  const formData = new FormData();

  formData.append("image", file);

  const response = await apiClient.post(
    `/api/bookings/${bookingId}/completion-image`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

/**
 * Provider gửi yêu cầu khách hàng xác nhận hoàn thành
 * Dùng sau khi đã upload ảnh qua uploadCompletionImage
 **/
export const requestCompletion = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/request-completion`
  );

  return response.data;
};

/**
 * Provider/Nhân viên gửi yêu cầu hoàn thành kèm nhiều ảnh nghiệm thu
 **/
export const requestCompleteBooking = async (
  bookingId,
  staffId,
  files = []
) => {
  const formData = new FormData();

  if (staffId !== undefined && staffId !== null) {
    formData.append("staffId", String(staffId));
  }

  files.forEach((file) => {
    formData.append("images", file);
  });

  return (
    await apiClient.post(
      `/api/bookings/${bookingId}/complete-request`,
      formData
    )
  ).data;
};

/**
 * Khách hàng xác nhận hoàn thành dịch vụ
 **/
export const customerConfirmComplete = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/customer-confirm-complete`
  );

  return response.data;
};

/**
 * Alias cho frontend cũ đang gọi confirmCompletion
 **/
export const confirmCompletion = async (bookingId) => {
  const response = await apiClient.put(
    `/api/bookings/${bookingId}/confirm-completion`
  );

  return response.data;
};

/**
 * Lấy thông tin QR thanh toán theo booking
 **/
export const getPaymentQrByBookingId = async (bookingId) => {
  const response = await apiClient.get(
    `/api/bookings/${bookingId}/payment/qr`
  );

  return response.data;
};