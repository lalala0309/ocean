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

/* =========================
   EMPLOYEES MODULE (vy)
========================= */

export const getProviderEmployees = async (providerUserId) => {
    const response = await apiClient.get(
        `${PROVIDER_BASE}/${providerUserId}/employees`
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


// =====================================================
// ADMIN USER MANAGEMENT
// =====================================================

const ADMIN_API_BASE_URL = "http://localhost:8080";

export const getUsers = async () => {
    const response = await fetch(
        `${ADMIN_API_BASE_URL}/api/users`
    );

    if (!response.ok) {
        throw new Error(
            `Không thể tải danh sách người dùng (${response.status})`
        );
    }

    return response.json();
};

export const resolveApiAssetUrl = (url) => {
    if (!url) {
        return "";
    }

    if (
        url.startsWith("http://") ||
        url.startsWith("https://")
    ) {
        return url;
    }

    return `${ADMIN_API_BASE_URL}${url.startsWith("/") ? url : `/${url}`
        }`;
};

/*
 * =========================================================
 * PROVIDER PUBLIC FILE URL
 * =========================================================
 *
 * Không hard-code localhost trong component/page.
 *
 * Nếu apiClient:
 * - http://localhost:8080      -> lấy origin đó
 * - https://api.ocean.vn/api  -> lấy https://api.ocean.vn
 * - /api                      -> dùng origin hiện tại
 */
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

export const resolveProviderFileUrl = (
    value
) => {
    if (!value) {
        return "";
    }

    if (
        /^(https?:\/\/|blob:|data:)/i.test(
            value
        )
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
