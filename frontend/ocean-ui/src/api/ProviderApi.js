import apiClient, { authHeaders } from "./apiClient";

const PROVIDER_BASE = "/api/providers";

export const registerProvider = async (formData) => {
    const response = await apiClient.post(`${PROVIDER_BASE}/register`, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });

    return response.data;
};

export const getPendingProviderRequests = async () => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/registration-requests/pending`
    );
    return response.data;
};

export const getAllProviderRequests = async () => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/registration-requests`
    );
    return response.data;
};

export const getProviderRequestsPage = async ({
    status,
    keyword,
    page = 0,
    size = 20,
} = {}) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/registration-requests/page`,
        {
            params: {
                status: status || undefined,
                keyword: keyword || undefined,
                page,
                size,
            },
        }
    );
    return response.data;
};

export const getProviderRequestDetail = async (requestId) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/registration-requests/${requestId}`
    );
    return response.data;
};

export const approveProviderRequest = async (requestId) => {
    const response = await apiClient.put(
        `${PROVIDER_BASE}/registration-requests/${requestId}/approve`
    );
    return response.data;
};

export const rejectProviderRequest = async (requestId, reason) => {
    const response = await apiClient.put(
        `${PROVIDER_BASE}/registration-requests/${requestId}/reject`,
        { reason }
    );
    return response.data;
};

export const getProviderProfile = async (userId) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/profile/${userId}`
    );
    return response.data;
};

export const getPublicProviderProfile = async (profileId) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/profile/public/${profileId}`
    );
    return response.data;
};

export const updateProviderProfile = async (userId, payload) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.put(
        `${PROVIDER_BASE}/profile/${userId}`,
        payload,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

export const updateOwnerInfo = async (authId, payload) => {
    const response = await apiClient.put(
        `/api/users/internal/${authId}`,
        payload
    );
    return response.data;
};

/* =========================
   AVATAR / COVER (HEAD)
========================= */

export const uploadProviderAvatar = async (userId, avatarFile) => {
    const formData = new FormData();
    formData.append("avatar", avatarFile);

    const response = await apiClient.post(
        `${PROVIDER_BASE}/profile/${userId}/avatar`,
        formData,
        {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        }
    );

    return response.data;
};

export const uploadProviderCover = async (userId, coverFile) => {
    const formData = new FormData();
    formData.append("cover", coverFile);

    const response = await apiClient.post(
        `${PROVIDER_BASE}/profile/${userId}/cover`,
        formData,
        {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        }
    );

    return response.data;
};

export const getProvidersByServiceCategory = async (categoryId) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/profile/by-service-category/${categoryId}`
    );
    return response.data;
};

export const getProvidersByServiceCategoryPage = async (
    categoryId,
    { type, keyword, page = 0, size = 10 } = {}
) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/profile/by-service-category/${categoryId}/page`,
        {
            params: {
                type: type && type !== "ALL" ? type : undefined,
                keyword: keyword || undefined,
                page,
                size,
            },
        }
    );
    return response.data;
};

/* =========================
   EMPLOYEES MODULE (vy)
========================= */

export const getProviderEmployees = async (providerUserId) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/${providerUserId}/employees`
    );
    return response.data;
};


export const getEmployeeScheduledAvailability = async (
    providerId,
    employeeId,
    scheduledTime,
    durationMinutes
) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/internal/${providerId}/employees/${employeeId}/scheduled-availability`,
        {
            params: {
                scheduledTime,
                durationMinutes,
            },
        }
    );

    return response.data;
};


export const createProviderEmployee = async (providerUserId, payload) => {
    const response = await apiClient.post(
        `${PROVIDER_BASE}/${providerUserId}/employees`,
        payload
    );
    return response.data;
};

export const updateProviderEmployee = async (employeeId, payload) => {
    const response = await apiClient.put(
        `${PROVIDER_BASE}/employees/${employeeId}`,
        payload
    );
    return response.data;
};

export const toggleProviderEmployeeStatus = async (employeeId) => {
    const response = await apiClient.put(
        `${PROVIDER_BASE}/employees/${employeeId}/toggle-status`
    );
    return response.data;
};

export const deleteProviderEmployee = async (employeeId) => {
    const response = await apiClient.delete(
        `${PROVIDER_BASE}/employees/${employeeId}`
    );
    return response.data;
};

/* =========================
   USER INTERNAL (vy)
========================= */

export const uploadEmployeeAvatar = async (authId, file) => {
    const formData = new FormData();
    formData.append("avatar", file);

    const response = await apiClient.post(
        `/api/users/internal/${authId}/avatar`,
        formData,
        {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        }
    );

    return response.data;
};

export const getStaffProfileByAuthId = async (authId) => {
    const response = await apiClient.get(
        `/api/users/internal/${authId}`
    );
    return response.data;
};

export const updateStaffProfileByAuthId = async (authId, payload) => {
    const response = await apiClient.put(
        `/api/users/internal/${authId}`,
        payload
    );
    return response.data;
};

export const uploadStaffAvatarByAuthId = async (authId, file) => {
    const formData = new FormData();
    formData.append("avatar", file);

    const response = await apiClient.post(
        `/api/users/internal/${authId}/avatar`,
        formData,
        {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        }
    );

    return response.data;
};

export const uploadStaffCoverByAuthId = async (authId, file) => {
    const formData = new FormData();
    formData.append("cover", file);

    const response = await apiClient.post(
        `/api/users/internal/${authId}/cover`,
        formData,
        {
            headers: {
                "Content-Type": "multipart/form-data",
            },
        }
    );

    return response.data;
};


export const getMyEmployeeProfile = async (userId) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.get(
        `${PROVIDER_BASE}/employees/me/${userId}`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

export const changeStaffPasswordByAuthId = async (authId, payload) => {
    const response = await apiClient.put(
        `/api/users/internal/${authId}/password`,
        payload
    );
    return response.data;
};


//Hàm cập nhật location vào provider_addresses cho nhà cung cấp dịch vụ tập thể
export const updateProviderAddressLocation = async (userId) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.put(
        `/api/providers/profile/${userId}/address/location`,
        {},
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

export const getProviderDashboardLocation = async (userId) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.get(
        `/api/providers/profile/${userId}/dashboard-location`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};
const getProviderApiOrigin = () => {
    try {
        const baseURL =
            apiClient.defaults?.baseURL ||
            "/";

        return new URL(
            baseURL,
            window.location.origin
        ).origin;
    } catch {
        return window.location.origin;
    }
};

export const resolveProviderFileUrl = (value) => {
    if (!value) {
        return "";
    }

    if (
        /^(https?:\/\/|blob:|data:)/i.test(value)
    ) {
        return value;
    }

    try {
        const origin =
            getProviderApiOrigin();

        const path =
            value.startsWith("/")
                ? value
                : `/${value}`;

        return new URL(
            path,
            `${origin}/`
        ).toString();
    } catch {
        return value;
    }
};

export const resolveApiAssetUrl = resolveProviderFileUrl;

export const updateProviderAvailability = async (
    userId,
    isOpen
) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.put(
        `${PROVIDER_BASE}/profile/${userId}/availability`,
        {
            isOpen,
        },
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};
export const getUsers = async () => {
    const token = localStorage.getItem("token");

    const response = await apiClient.get(
        "/api/users",
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/* =========================
   PROVIDER WORKING HOURS
========================= */

/**
 * Lấy lịch hoạt động hằng tuần của provider tập thể.
 */
export const getProviderWorkingHours = async (userId) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.get(
        `${PROVIDER_BASE}/working-hours/${userId}`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/**
 * Cập nhật toàn bộ lịch hoạt động hằng tuần.
 */
export const updateProviderWorkingHours = async (
    userId,
    workingHours
) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.put(
        `${PROVIDER_BASE}/working-hours/${userId}`,
        {
            workingHours,
        },
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/* =========================
   PROVIDER CURRENT OPEN STATUS
========================= */

export const getProviderCurrentOpenStatus = async (userId) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.get(
        `${PROVIDER_BASE}/working-hours/${userId}/currently-open`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/* =========================
   EMPLOYEE LEAVE REQUESTS
========================= */

/**
 * Nhân viên tạo yêu cầu nghỉ.
 */
export const createEmployeeLeaveRequest = async (
    userId,
    payload
) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.post(
        `${PROVIDER_BASE}/employees/me/${userId}/leave-requests`,
        payload,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/**
 * Nhân viên xem danh sách yêu cầu nghỉ của mình.
 */
export const getMyEmployeeLeaveRequests = async (
    userId
) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.get(
        `${PROVIDER_BASE}/employees/me/${userId}/leave-requests`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/**
 * Nhân viên hủy yêu cầu nghỉ đang chờ duyệt.
 */
export const cancelEmployeeLeaveRequest = async (
    userId,
    leaveRequestId
) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.put(
        `${PROVIDER_BASE}/employees/me/${userId}/leave-requests/${leaveRequestId}/cancel`,
        {},
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/**
 * Provider xem danh sách yêu cầu nghỉ của nhân viên.
 */
export const getProviderEmployeeLeaveRequests = async (
    providerUserId
) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.get(
        `${PROVIDER_BASE}/${providerUserId}/employee-leave-requests`,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};


/**
 * Provider duyệt hoặc từ chối yêu cầu nghỉ.
 */
export const reviewEmployeeLeaveRequest = async (
    providerUserId,
    leaveRequestId,
    payload
) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.put(
        `${PROVIDER_BASE}/${providerUserId}/employee-leave-requests/${leaveRequestId}/review`,
        payload,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// ======================================================
// PROVIDER SERVICE AREAS
// ======================================================

// Lấy khu vực hoạt động của provider đang đăng nhập
export const getMyProviderServiceAreas = async () => {
    const token = localStorage.getItem("token");

    const response = await apiClient.get(
        "/api/providers/service-areas/me",
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// Cập nhật toàn bộ khu vực hoạt động
export const updateMyProviderServiceAreas = async (areas) => {
    const token = localStorage.getItem("token");

    const response = await apiClient.put(
        "/api/providers/service-areas/me",
        {
            areas,
        },
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

// =====================================================
// BẢNG LƯƠNG HOA HỒNG
// from (bao gồm) đến to (không bao gồm), dạng "2026-11-01T00:00:00"
// =====================================================

const getPayrollToken = () => {
    const token = localStorage.getItem("token");

    if (!token) {
        throw new Error("Bạn chưa đăng nhập. Vui lòng đăng nhập lại.");
    }

    return token;
};

// Chủ shop: bảng lương cả shop trong kỳ
export const getProviderPayroll = async (providerId, from, to) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/${providerId}/payroll`,
        {
            params: { from, to },
            headers: authHeaders(getPayrollToken()),
        }
    );

    return response.data;
};

// Chủ shop: chi tiết từng đơn của một nhân viên
export const getProviderPayrollEmployeeDetail = async (
    providerId,
    employeeId,
    from,
    to
) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/${providerId}/payroll/employees/${employeeId}`,
        {
            params: { from, to },
            headers: authHeaders(getPayrollToken()),
        }
    );

    return response.data;
};

// Chủ shop: đánh dấu đã trả hoa hồng của một nhân viên trong kỳ
export const payProviderEmployeeCommission = async (
    providerId,
    employeeId,
    from,
    to
) => {
    const response = await apiClient.put(
        `${PROVIDER_BASE}/${providerId}/payroll/employees/${employeeId}/pay`,
        null,
        {
            params: { from, to },
            headers: authHeaders(getPayrollToken()),
        }
    );

    return response.data;
};

// Chủ shop: xem / đổi tỷ lệ mặc định (áp dụng cho nhân viên thêm sau)
export const getProviderDefaultCommissionRate = async (providerId) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/${providerId}/payroll/default-rate`,
        {
            headers: authHeaders(getPayrollToken()),
        }
    );

    return response.data;
};

export const updateProviderDefaultCommissionRate = async (
    providerId,
    defaultCommissionRate
) => {
    const response = await apiClient.put(
        `${PROVIDER_BASE}/${providerId}/payroll/default-rate`,
        { defaultCommissionRate },
        {
            headers: authHeaders(getPayrollToken()),
        }
    );

    return response.data;
};

// Nhân viên: xem hoa hồng của chính mình trong kỳ
export const getMyPayroll = async (from, to) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/payroll/me`,
        {
            params: { from, to },
            headers: authHeaders(getPayrollToken()),
        }
    );

    return response.data;
};

/** Tìm chủ nhà cung cấp theo tên hoặc số điện thoại cửa hàng. */
export const getProviderUserIdsByShop = async (keyword) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/profile/batch/user-ids-by-shop`,
        { params: { keyword } }
    );
    return response.data;
};

/** Thông tin cửa hàng của nhiều tài khoản trong một lần gọi. */
export const getProviderSummariesByUserIds = async (userIds) => {
    const response = await apiClient.post(
        `${PROVIDER_BASE}/profile/batch/by-user-ids`,
        userIds
    );
    return response.data;
};
