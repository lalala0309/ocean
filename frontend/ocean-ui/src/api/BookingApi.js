import apiClient, {
    authHeaders,
} from "./apiClient";


/**
 * Tạo booking mới
 */
export const createBooking = async (payload) => {
    const token = localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Phiên đăng nhập không hợp lệ. Vui lòng đăng nhập lại."
        );
    }

    const response = await apiClient.post(
        "/api/bookings",
        payload,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/**
 * Lấy chi tiết một booking
 */
export const getBookingDetail = async (bookingId) => {
    const response = await apiClient.get(
        `/api/bookings/${bookingId}`
    );

    return response.data;
};


/**
 * Lấy lịch sử booking của khách hàng
 */
export const getCustomerBookings = async (customerId) => {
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
 * Lấy danh sách booking của nhân viên
 */
export const getStaffBookings = async (staffUserId) => {
    const response = await apiClient.get(
        `/api/bookings/staff/${staffUserId}`
    );

    return response.data;
};


/**
 * Provider xác nhận booking
 * Status: PENDING -> CONFIRMED
 */
export const confirmBooking = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/confirm`
    );

    return response.data;
};


/**
 * Provider từ chối booking
 * Status: PENDING -> REJECTED
 */
export const rejectBooking = async (bookingId) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/reject`
    );

    return response.data;
};


/**
 * Khách hàng hủy Booking.
 *
 * Backend:
 * - Xác thực JWT.
 * - Kiểm tra khách hàng sở hữu Booking.
 * - Kiểm tra trạng thái cho phép hủy.
 * - Kích hoạt quy trình hoàn tiền nếu đã thanh toán.
 */
export const cancelBooking = async (bookingId) => {
    if (
        bookingId === undefined
        || bookingId === null
        || bookingId === ""
    ) {
        throw new Error(
            "bookingId không hợp lệ"
        );
    }

    const token = localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Bạn chưa đăng nhập. Vui lòng đăng nhập lại."
        );
    }

    const response = await apiClient.put(
        `/api/bookings/${Number(bookingId)}/cancel`,
        null,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/**
 * Provider phân công nhân viên cho booking
 */
export const assignStaffToBooking = async (
    bookingId,
    payload
) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/assign-staff`,
        payload
    );

    return response.data;
};


/**
 * Provider/Nhân viên báo đang đến địa điểm
 */
export const markArriving = async (bookingId) => {
    if (
        bookingId === undefined
        || bookingId === null
        || bookingId === ""
    ) {
        throw new Error(
            "bookingId không hợp lệ"
        );
    }

    const token = localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Người dùng chưa đăng nhập"
        );
    }

    const response = await apiClient.put(
        `/api/bookings/${Number(bookingId)}/arriving`,
        null,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/**
 * Người thực hiện báo đã đến nơi.
 *
 * Backend sẽ:
 * - đọc authId từ JWT;
 * - kiểm tra đúng người thực hiện;
 * - gọi Map Service kiểm tra GPS;
 * - chuyển ON_THE_WAY -> ARRIVAL_CONFIRMING.
 */
export const confirmArrival = async (
    bookingId
) => {
    if (
        bookingId === undefined
        || bookingId === null
        || bookingId === ""
    ) {
        throw new Error(
            "bookingId không hợp lệ"
        );
    }

    const token =
        localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Người dùng chưa đăng nhập"
        );
    }

    const response =
        await apiClient.put(
            `/api/bookings/${Number(
                bookingId
            )}/confirm-arrival`,
            null,
            {
                headers: authHeaders(token),
            }
        );

    return response.data;
};


/**
 * Bắt đầu thực hiện dịch vụ
 */
export const startBooking = async (
    bookingId
) => {
    const token =
        localStorage.getItem("token");

    const response =
        await apiClient.put(
            `/api/bookings/${bookingId}/start`,
            null,
            {
                headers:
                    authHeaders(token),
            }
        );

    return response.data;
};


/**
 * Upload một ảnh hoàn thành dịch vụ
 *
 * API này dùng cho flow cũ:
 * upload ảnh trước, sau đó gọi requestCompletion
 */
export const uploadCompletionImage = async (
    bookingId,
    file
) => {
    const formData = new FormData();

    formData.append(
        "image",
        file
    );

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
 *
 * Dùng sau khi đã upload ảnh qua uploadCompletionImage
 */
export const requestCompletion = async (
    bookingId
) => {
    const token =
        localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Người dùng chưa đăng nhập"
        );
    }

    const response = await apiClient.put(
        `/api/bookings/${bookingId}/request-completion`,
        null,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/**
 * Provider/Nhân viên gửi yêu cầu hoàn thành
 * kèm nhiều ảnh nghiệm thu
 */
export const requestCompleteBooking = async (
    bookingId,
    staffId,
    files = []
) => {
    const formData = new FormData();

    if (
        staffId !== undefined
        && staffId !== null
    ) {
        formData.append(
            "staffId",
            String(staffId)
        );
    }

    files.forEach((file) => {
        formData.append(
            "images",
            file
        );
    });

    const token =
        localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Người dùng chưa đăng nhập"
        );
    }

    const response = await apiClient.post(
        `/api/bookings/${bookingId}/complete-request`,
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


/**
 * Khách hàng xác nhận hoàn thành dịch vụ
 */
export const customerConfirmComplete = async (
    bookingId
) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/customer-confirm-complete`
    );

    return response.data;
};


/**
 * Alias cho frontend cũ đang gọi confirmCompletion
 */
export const confirmCompletion = async (
    bookingId
) => {
    const response = await apiClient.put(
        `/api/bookings/${bookingId}/confirm-completion`
    );

    return response.data;
};


/**
 * Kiểm tra quyền gọi theo booking.
 */
export const getBookingCallAccess = async (
    bookingId
) => {
    if (
        bookingId === undefined
        || bookingId === null
        || bookingId === ""
    ) {
        throw new Error(
            "bookingId không hợp lệ"
        );
    }

    const token =
        localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Người dùng chưa đăng nhập"
        );
    }

    const response = await apiClient.get(
        `/api/bookings/${Number(
            bookingId
        )}/call-access`,
        {
            headers:
                authHeaders(token),
        }
    );

    return response.data;
};


/**
 * Khách xác nhận đã gặp người thực hiện.
 */
export const customerConfirmMet = async (
    bookingId
) => {
    if (!bookingId) {
        throw new Error(
            "Thiếu bookingId"
        );
    }

    const token =
        localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Người dùng chưa đăng nhập"
        );
    }

    const response =
        await apiClient.put(
            `/api/bookings/${Number(
                bookingId
            )}/customer-confirm-met`,
            null,
            {
                headers:
                    authHeaders(token),
            }
        );

    return response.data;
};


/**
 * Hết 15 phút, người thực hiện chọn tình huống thực tế.
 *
 * resolutionType:
 * - CUSTOMER_UNREACHABLE
 * - CUSTOMER_CONTACTED_BUT_NOT_PRESENT
 *
 * Backend sẽ kiểm tra Call Service rồi mới quyết định BOOM.
 */
export const resolveArrivalNoShow = async (
    bookingId,
    resolutionType
) => {
    if (!bookingId) {
        throw new Error(
            "Thiếu bookingId"
        );
    }

    if (!resolutionType) {
        throw new Error(
            "Thiếu lý do xử lý"
        );
    }

    const token =
        localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Người dùng chưa đăng nhập"
        );
    }

    const response =
        await apiClient.post(
            `/api/bookings/${Number(
                bookingId
            )}/arrival/resolve`,
            {
                resolutionType,
            },
            {
                headers:
                    authHeaders(token),
            }
        );

    return response.data;
};


/**
 * Khách chủ động hủy đơn trong thời gian chờ
 * sau khi người thực hiện đã xác nhận đến nơi.
 *
 * Điều kiện backend:
 * - đúng khách của đơn;
 * - status ARRIVAL_CONFIRMING;
 * - chưa hết waitingDeadline;
 * - dịch vụ chưa bắt đầu;
 * - chưa xử lý BOOM.
 */
export const customerCancelDuringWaiting = async (
    bookingId
) => {
    if (
        bookingId === undefined
        || bookingId === null
        || bookingId === ""
    ) {
        throw new Error(
            "bookingId không hợp lệ"
        );
    }

    const token =
        localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Người dùng chưa đăng nhập"
        );
    }

    const response =
        await apiClient.put(
            `/api/bookings/${Number(
                bookingId
            )}/arrival/customer-cancel`,
            null,
            {
                headers:
                    authHeaders(token),
            }
        );

    return response.data;
};


/**
 * Lấy điểm uy tín và quyền đặt dịch vụ
 * của khách hàng.
 */
export const getCustomerReputation = async (
    customerId
) => {
    if (!customerId) {
        throw new Error(
            "Thiếu customerId"
        );
    }

    const response = await apiClient.get(
        `/api/auth/internal/customers/${Number(
            customerId
        )}/reputation`
    );

    return response.data;
};


/**
 * Lấy thông tin QR thanh toán theo booking.
 */
export const getPaymentQrByBookingId = async (
    bookingId
) => {
    if (
        bookingId === undefined
        || bookingId === null
        || bookingId === ""
    ) {
        throw new Error(
            "bookingId không hợp lệ"
        );
    }

    const response = await apiClient.get(
        `/api/bookings/${Number(
            bookingId
        )}/payment/qr`
    );

    return response.data;
};


/**
 * Kiểm tra trùng lịch của nhân viên.
 */
export const checkEmployeeScheduleConflict = async (
    employeeId,
    scheduledTime,
    durationMinutes
) => {
    const response = await apiClient.get(
        `/api/bookings/employees/${employeeId}/schedule-conflict`,
        {
            params: {
                scheduledTime,
                durationMinutes,
            },
        }
    );

    return response.data;
};


/**
 * Kiểm tra khả dụng Đặt ngay
 * theo thời lượng gói dịch vụ.
 *
 * Backend kiểm tra:
 * - Provider đang bận.
 * - Lịch SCHEDULED trùng thời gian hiện tại.
 *
 * available = true:
 * có thể nhận đơn Đặt ngay.
 *
 * available = false:
 * Provider đang bận hoặc lịch bị trùng.
 */
export const getInstantAvailability = async (
    providerId,
    durationMinutes
) => {
    if (!providerId) {
        throw new Error(
            "Thiếu thông tin nhà cung cấp"
        );
    }

    const duration =
        Number(durationMinutes);

    if (
        !Number.isInteger(duration)
        || duration <= 0
    ) {
        throw new Error(
            "Thời lượng gói dịch vụ không hợp lệ"
        );
    }

    const response = await apiClient.get(
        `/api/bookings/providers/${providerId}/instant-availability`,
        {
            params: {
                durationMinutes: duration,
            },
        }
    );

    return response.data;
};


/**
 * Lấy chi tiết thanh toán theo booking.
 */
export const getPaymentByBookingId = async (
    bookingId
) => {
    if (!bookingId) {
        throw new Error(
            "Thiếu mã đơn hàng."
        );
    }

    const token =
        localStorage.getItem("token");

    try {
        const response = await apiClient.get(
            `/api/bookings/${encodeURIComponent(
                bookingId
            )}/payment`,
            {
                headers:
                    authHeaders(token),
            }
        );

        return response.data;
    } catch (error) {
        let message =
            "Không thể kiểm tra trạng thái thanh toán.";

        const responseData =
            error?.response?.data;

        if (
            responseData
            && typeof responseData.message === "string"
            && responseData.message.trim()
        ) {
            message =
                responseData.message;
        } else if (
            responseData
            && typeof responseData.error === "string"
            && responseData.error.trim()
        ) {
            message =
                responseData.error;
        }

        throw new Error(message);
    }
};


/**
 * Lấy các khung giờ khả dụng của Provider.
 */
export const getProviderAvailableSlots = async ({
    providerUserId,
    date,
    durationMinutes,
    signal,
}) => {
    const response = await apiClient.get(
        `/api/providers/working-hours/${providerUserId}/available-slots`,
        {
            params: {
                date,
                durationMinutes,
            },
            signal,
        }
    );

    return response.data;
};


/**
 * Lấy tổng số đơn hoàn thành công khai
 * của Provider.
 */
export const getPublicProviderCompletedCount = async (
    providerId
) => {
    const response = await apiClient.get(
        `/api/bookings/public/providers/${providerId}/completed-count`
    );

    return response.data;
};

/**
 * Provider hủy lịch hẹn đã xác nhận (chưa đi).
 * Status: CONFIRMED -> CANCELLED
 */
export const providerCancelBooking = async (bookingId, reason) => {
    const token = localStorage.getItem("token");

    if (!token) {
        throw new Error(
            "Bạn chưa đăng nhập. Vui lòng đăng nhập lại."
        );
    }

    const response = await apiClient.put(
        `/api/bookings/${Number(bookingId)}/provider-cancel`,
        { reason },
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};