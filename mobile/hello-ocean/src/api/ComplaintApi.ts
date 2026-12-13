import apiClient, {
    API_BASE_URL,
    getAuthHeaders,
} from "./apiClient";

// =====================================================
// ENDPOINTS
// =====================================================

const COMPLAINT_BASE = "/api/complaints";

const ADMIN_COMPLAINT_BASE = "/api/admin/complaints";

// =====================================================
// TYPESa
// =====================================================

export type MobileComplaintFile = {
    uri: string;
    name: string;
    type: string;
};

export type ComplaintImageFile = {
    uri: string;
    name?: string;
    type?: string;
};

export type ComplaintEvidence = {
    evidenceId?: number;
    fileUrl?: string | null;
    evidenceUrl?: string | null;
    url?: string | null;
    imageUrl?: string | null;
};

export type ComplaintResponseEvidence = {
    evidenceId?: number;
    fileUrl?: string | null;
};

export type ComplaintResponse = {
    responseId?: number;
    id?: number;
    complaintResponseId?: number;

    responderRole?: string | null;

    message?: string | null;
    content?: string | null;
    responseContent?: string | null;

    evidences?: ComplaintResponseEvidence[];

    createdAt?: string | null;
};

export type ProviderComplaint = {
    complaintId: number;
    bookingId: number;

    customerId?: number | null;
    customerName?: string | null;
    customerAvatarUrl?: string | null;

    providerId?: number | null;
    providerName?: string | null;
    providerAvatarUrl?: string | null;

    // Thông tin dịch vụ
    serviceId?: number | null;
    serviceName?: string | null;
    serviceImage?: string | null;

    packageId?: number | null;
    packageName?: string | null;

    title?: string | null;
    description?: string | null;

    complaintType?: string | null;
    priority?: string | null;
    status?: string | null;

    penaltyType?: string | null;
    adminNote?: string | null;

    createdAt?: string | null;

    evidences?: ComplaintEvidence[];
    responses?: ComplaintResponse[];
};

export type StaffComplaint =
    ProviderComplaint;

export type ComplaintResponsePayload = {
    message: string;
};

// =====================================================
// ASSET URL
// =====================================================

/**
 * Xử lý đường dẫn ảnh khiếu nại.
 *
 * Sử dụng baseURL chung của apiClient.
 * Không hard-code IP trong component.
 */
export const resolveComplaintAssetUrl = (
    value?: string | null,
): string => {
    if (!value?.trim()) {
        return "";
    }

    const path = value.trim();

    if (
        /^(https?:\/\/|file:|content:|data:|blob:)/i.test(
            path,
        )
    ) {
        return path;
    }

    const baseURL =
        apiClient.defaults.baseURL ??
        API_BASE_URL;

    const origin =
        baseURL.match(
            /^https?:\/\/[^/]+/i,
        )?.[0] ??
        baseURL.replace(/\/+$/, "");

    return `${origin}/${path.replace(/^\/+/, "")}`;
};

// =====================================================
// CUSTOMER
// =====================================================

/**
 * Tạo khiếu nại mới.
 */
export const createComplaint = async (
    data: any,
) => {
    const headers = await getAuthHeaders();

    return apiClient.post(
        COMPLAINT_BASE,
        data,
        {
            headers,
        },
    );
};

/**
 * Upload minh chứng cho khiếu nại.
 */
export const uploadComplaintEvidences = async (
    complaintId: number,
    files: MobileComplaintFile[],
) => {
    const headers = await getAuthHeaders();

    const formData = new FormData();

    files.forEach((file) => {
        formData.append(
            "files",
            {
                uri: file.uri,
                name: file.name,
                type: file.type,
            } as any,
        );
    });

    return apiClient.post(
        `${COMPLAINT_BASE}/${complaintId}/evidences`,
        formData,
        {
            headers: {
                ...headers,

                "Content-Type":
                    "multipart/form-data",
            },
        },
    );
};

/**
 * Lấy danh sách khiếu nại
 * của người dùng hiện tại.
 */
export const getMyComplaints = async () => {
    const headers = await getAuthHeaders();

    return apiClient.get(
        `${COMPLAINT_BASE}/my`,
        {
            headers,
        },
    );
};

/**
 * Lấy chi tiết khiếu nại.
 */
export const getComplaintDetail = async (
    complaintId: number,
) => {
    const headers = await getAuthHeaders();

    return apiClient.get(
        `${COMPLAINT_BASE}/${complaintId}`,
        {
            headers,
        },
    );
};

/**
 * Khách hàng hủy khiếu nại.
 */
export const cancelComplaint = async (
    complaintId: number,
) => {
    const headers = await getAuthHeaders();

    return apiClient.put(
        `${COMPLAINT_BASE}/${complaintId}/cancel`,
        null,
        {
            headers,
        },
    );
};

// =====================================================
// PROVIDER / STAFF
// =====================================================

/**
 * Lấy danh sách khiếu nại
 * liên quan đến Provider.
 */
export const getProviderComplaints = async (
    params?: {
        page?: number;
        size?: number;
    },
) => {
    const headers = await getAuthHeaders();

    return apiClient.get<ProviderComplaint[]>(
        `${COMPLAINT_BASE}/provider`,
        {
            headers,
            params,
        },
    );
};

/**
 * Lấy danh sách khiếu nại
 * liên quan đến Staff.
 */
export const getStaffComplaints = async (
    params?: {
        page?: number;
        size?: number;
    },
) => {
    const headers = await getAuthHeaders();

    return apiClient.get<StaffComplaint[]>(
        `${COMPLAINT_BASE}/staff`,
        {
            headers,
            params,
        },
    );
};

/**
 * Provider / Staff phản hồi
 * một khiếu nại.
 */
export const createComplaintResponse = async (
    complaintId: number,
    data: ComplaintResponsePayload | any,
) => {
    const headers = await getAuthHeaders();

    return apiClient.post(
        `${COMPLAINT_BASE}/${complaintId}/responses`,
        data,
        {
            headers,
        },
    );
};

/**
 * Upload minh chứng cho
 * phản hồi khiếu nại.
 */
export const uploadResponseEvidences = async (
    complaintId: number,
    responseId: number,
    files:
        | MobileComplaintFile[]
        | ComplaintImageFile[],
) => {
    const headers = await getAuthHeaders();

    const formData = new FormData();

    files.forEach((file, index) => {
        formData.append(
            "files",
            {
                uri: file.uri,

                name:
                    file.name ??
                    `complaint-response-${Date.now()}-${index}.jpg`,

                type:
                    file.type ??
                    "image/jpeg",
            } as any,
        );
    });

    return apiClient.post(
        `${COMPLAINT_BASE}/${complaintId}/responses/${responseId}/evidences`,
        formData,
        {
            headers: {
                ...headers,

                "Content-Type":
                    "multipart/form-data",
            },
        },
    );
};

// =====================================================
// ADMIN
// =====================================================

/**
 * Lấy danh sách khiếu nại
 * cho Admin.
 *
 * Có thể lọc theo status.
 */
export const getAdminComplaints = async (
    status?: string | null,
) => {
    const headers = await getAuthHeaders();

    const params = status
        ? { status }
        : {};

    return apiClient.get(
        ADMIN_COMPLAINT_BASE,
        {
            headers,
            params,
        },
    );
};

/**
 * Lấy chi tiết khiếu nại
 * dành cho Admin.
 */
export const getAdminComplaintDetail = async (
    complaintId: number,
) => {
    const headers = await getAuthHeaders();

    return apiClient.get(
        `${ADMIN_COMPLAINT_BASE}/${complaintId}`,
        {
            headers,
        },
    );
};

/**
 * Admin đưa ra quyết định
 * xử lý khiếu nại.
 */
export const decideAdminComplaint = async (
    complaintId: number,
    data: any,
) => {
    const headers = await getAuthHeaders();

    return apiClient.put(
        `${ADMIN_COMPLAINT_BASE}/${complaintId}/decision`,
        data,
        {
            headers,
        },
    );
};

/**
 * Provider: số lần bị ghi nhận phạt
 * (do khiếu nại được admin duyệt).
 * Backend trả { penaltyCount: number }.
 */
export const getProviderPenaltyCount = async () => {
    const headers = await getAuthHeaders();

    return apiClient.get<{ penaltyCount: number }>(
        `${COMPLAINT_BASE}/provider/penalty-count`,
        {
            headers,
        },
    );
};