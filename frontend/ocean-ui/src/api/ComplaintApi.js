import apiClient, { authHeaders } from "./apiClient";

const COMPLAINT_BASE = "/api/complaints";
const ADMIN_COMPLAINT_BASE = "/api/admin/complaints";

/*
 * =========================================================
 * ASSET URL
 * =========================================================
 *
 * Dùng chung baseURL của apiClient.
 *
 * Ví dụ:
 * apiClient.baseURL = URL của API Gateway
 *
 * Backend trả:
 * /uploads/complaints/evidence/a.jpg
 *
 * Kết quả:
 * <API Gateway origin>/uploads/complaints/evidence/a.jpg
 *
 * Không hard-code địa chỉ API trong page/component.
 */

const getApiOrigin = () => {
    try {
        const baseURL =
            apiClient.defaults?.baseURL ||
            window.location.origin;

        return new URL(
            baseURL,
            window.location.origin
        ).origin;
    } catch {
        return window.location.origin;
    }
};

export const resolveComplaintAssetUrl = (value) => {
    if (!value) {
        return "";
    }

    if (
        /^(https?:\/\/|blob:|data:)/i.test(value)
    ) {
        return value;
    }

    try {
        const origin = getApiOrigin();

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

/*
 * =========================================================
 * CUSTOMER
 * =========================================================
 */

export const createComplaint = async (
    token,
    data
) => {
    const response = await apiClient.post(
        COMPLAINT_BASE,
        data,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

export const uploadComplaintEvidences = async (
    token,
    complaintId,
    files
) => {
    const formData = new FormData();

    files.forEach((file) => {
        formData.append("files", file);
    });

    const response = await apiClient.post(
        `${COMPLAINT_BASE}/${complaintId}/evidences`,
        formData,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

export const getMyComplaints = async (
    token
) => {
    const response = await apiClient.get(
        `${COMPLAINT_BASE}/my`,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

export const getComplaintDetail = async (
    token,
    complaintId
) => {
    const response = await apiClient.get(
        `${COMPLAINT_BASE}/${complaintId}`,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

export const cancelComplaint = async (
    token,
    complaintId
) => {
    const response = await apiClient.put(
        `${COMPLAINT_BASE}/${complaintId}/cancel`,
        null,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

/*
 * =========================================================
 * PROVIDER / STAFF
 * =========================================================
 */

export const getProviderComplaints = async (
    token
) => {
    const response = await apiClient.get(
        `${COMPLAINT_BASE}/provider`,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

export const getStaffComplaints = async (
    token
) => {
    const response = await apiClient.get(
        `${COMPLAINT_BASE}/staff`,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

export const getProviderPenaltyCount = async (
    token
) => {
    const response = await apiClient.get(
        `${COMPLAINT_BASE}/provider/penalty-count`,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

export const createComplaintResponse = async (
    token,
    complaintId,
    data
) => {
    const response = await apiClient.post(
        `${COMPLAINT_BASE}/${complaintId}/responses`,
        data,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

export const uploadResponseEvidences = async (
    token,
    complaintId,
    responseId,
    files
) => {
    const formData = new FormData();

    files.forEach((file) => {
        formData.append("files", file);
    });

    const response = await apiClient.post(
        `${COMPLAINT_BASE}/${complaintId}/responses/${responseId}/evidences`,
        formData,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

/*
 * =========================================================
 * ADMIN
 * =========================================================
 */

export const getAdminComplaints = async (
    token,
    status
) => {
    const params =
        status
            ? { status }
            : {};

    const response = await apiClient.get(
        ADMIN_COMPLAINT_BASE,
        {
            headers: authHeaders(token),
            params,
        }
    );

    return response;
};

export const getAdminComplaintDetail = async (
    token,
    complaintId
) => {
    const response = await apiClient.get(
        `${ADMIN_COMPLAINT_BASE}/${complaintId}`,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

export const decideAdminComplaint = async (
    token,
    complaintId,
    data
) => {
    const response = await apiClient.put(
        `${ADMIN_COMPLAINT_BASE}/${complaintId}/decision`,
        data,
        {
            headers: authHeaders(token),
        }
    );

    return response;
};

/** Danh sách khiếu nại phân trang cho admin. */
export const getAdminComplaintsPage = async (
    token,
    {
        statuses = [],
        keyword,
        customerIds = [],
        providerIds = [],
        page = 0,
        size = 10,
    }
) => {
    const response = await apiClient.get(`${ADMIN_COMPLAINT_BASE}/page`, {
        headers: authHeaders(token),
        params: {
            statuses: statuses.length > 0 ? statuses.join(",") : undefined,
            keyword: keyword || undefined,
            customerIds: customerIds.length > 0 ? customerIds.join(",") : undefined,
            providerIds: providerIds.length > 0 ? providerIds.join(",") : undefined,
            page,
            size,
        },
    });

    return response.data;
};