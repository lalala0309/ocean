import apiClient, { authHeaders } from "./apiClient";

// Đường dẫn API quản lý người dùng.
const USER_BASE = "/api/users";

// =====================================================
// HỒ SƠ CÁ NHÂN
// =====================================================

/**
 * Lấy hồ sơ của người dùng đang đăng nhập.
 *
 * FE09 - Request Cancellation.
 * Hỗ trợ AbortSignal để tích hợp TanStack Query.
 */
export const getProfile = async (
    token,
    { signal } = {}
) => {
    const response = await apiClient.get(
        `${USER_BASE}/profile`,
        {
            headers: authHeaders(token),
            signal,
        }
    );

    return response.data;
};

/**
 * Cập nhật thông tin hồ sơ cá nhân.
 * Giữ nguyên request và response hiện tại.
 */
export const updateProfile = async (
    token,
    payload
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

// =====================================================
// ẢNH ĐẠI DIỆN VÀ ẢNH BÌA
// =====================================================

/**
 * Cập nhật ảnh đại diện.
 * Sử dụng multipart/form-data như API hiện tại.
 */
export const uploadAvatar = async (
    token,
    file
) => {
    const formData = new FormData();

    formData.append("avatar", file);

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

/**
 * Cập nhật ảnh bìa.
 */
export const uploadCover = async (
    token,
    file
) => {
    const formData = new FormData();

    formData.append("cover", file);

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

// =====================================================
// THÔNG TIN NGƯỜI DÙNG
// =====================================================

/**
 * Lấy thông tin người dùng theo authId.
 *
 * Hỗ trợ hủy request khi thay đổi người dùng
 * hoặc khi component bị unmount.
 */
export const getUserInfoById = async (
    authId,
    { signal } = {}
) => {
    const response = await apiClient.get(
        `${USER_BASE}/internal/${authId}`,
        {
            signal,
        }
    );

    return response.data;
};

/**
 * Lấy danh sách người dùng.
 *
 * Hỗ trợ Request Cancellation.
 * Giữ nguyên API cũ để đảm bảo tương thích.
 */
export const getUsers = async (
    { signal } = {}
) => {
    const response = await apiClient.get(
        USER_BASE,
        {
            signal,
        }
    );

    return response.data;
};

// =====================================================
// TÀI KHOẢN NHẬN HOÀN TIỀN
// =====================================================

/**
 * Lấy thông tin tài khoản nhận hoàn tiền.
 *
 * Hỗ trợ AbortSignal.
 * Không tự động lưu cache dữ liệu ngân hàng.
 */
export const getRefundAccount = async (
    token,
    authId,
    { signal } = {}
) => {
    const response = await apiClient.get(
        `${USER_BASE}/internal/${authId}/refund-account`,
        {
            headers: authHeaders(token),
            signal,
        }
    );

    return response.data;
};

/**
 * Cập nhật tài khoản nhận hoàn tiền.
 * Giữ nguyên nghiệp vụ và cơ chế xác thực.
 */
export const updateRefundAccount = async (
    token,
    payload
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
// BẢO MẬT VÀ MẬT KHẨU
// =====================================================

/**
 * Thay đổi mật khẩu của người dùng đang đăng nhập.
 *
 * Không cache hoặc tự động retry request
 * để tránh thực hiện mutation nhiều lần.
 */
export const changeMyPassword = async (
    token,
    payload
) => {
    const response = await apiClient.put(
        `${USER_BASE}/me/password`,
        payload,
        {
            headers: authHeaders(token),
        }
    );

    return response.data;
};

/** Danh sách người dùng phân trang (chỉ admin). */
export const getAdminUsersPage = async ({
    roles,
    status,
    keyword,
    extraIds = [],
    page = 0,
    size = 10,
}) => {
    const response = await apiClient.get(`${USER_BASE}/admin/page`, {
        headers: authHeaders(localStorage.getItem("token")),
        params: {
            roles: roles.join(","),
            status: status || undefined,
            keyword: keyword || undefined,
            extraIds: extraIds.length > 0 ? extraIds.join(",") : undefined,
            page,
            size,
        },
    });

    return response.data;
};
