import apiClient from "./apiClient";

// =====================================================
// TYPES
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
// CUSTOMER
// =====================================================

/**
 * Tạo khiếu nại mới.
 */
export const createComplaint =
    async (
        data: any,
    ) => {
        return apiClient.post(
            "/api/complaints",
            data,
        );
    };

/**
 * Upload minh chứng cho khiếu nại.
 */
export const uploadComplaintEvidences =
    async (
        complaintId: number,
        files: MobileComplaintFile[],
    ) => {
        const formData =
            new FormData();

        files.forEach(
            (
                file,
            ) => {
                formData.append(
                    "files",
                    {
                        uri: file.uri,
                        name: file.name,
                        type: file.type,
                    } as any,
                );
            },
        );

        return apiClient.post(
            `/api/complaints/${complaintId}/evidences`,
            formData,
            {
                headers: {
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
export const getMyComplaints =
    async () => {
        return apiClient.get(
            "/api/complaints/my",
        );
    };

/**
 * Lấy chi tiết khiếu nại.
 */
export const getComplaintDetail =
    async (
        complaintId: number,
    ) => {
        return apiClient.get(
            `/api/complaints/${complaintId}`,
        );
    };

/**
 * Khách hàng hủy khiếu nại.
 */
export const cancelComplaint =
    async (
        complaintId: number,
    ) => {
        return apiClient.put(
            `/api/complaints/${complaintId}/cancel`,
            null,
        );
    };

// =====================================================
// PROVIDER / STAFF
// =====================================================

/**
 * Lấy danh sách khiếu nại
 * liên quan đến Provider.
 */
export const getProviderComplaints =
    async () => {
        return apiClient.get<
            ProviderComplaint[]
        >(
            "/api/complaints/provider",
        );
    };

/**
 * Lấy danh sách khiếu nại
 * liên quan đến Staff.
 */
export const getStaffComplaints =
    async () => {
        return apiClient.get<
            StaffComplaint[]
        >(
            "/api/complaints/staff",
        );
    };

/**
 * Provider / Staff phản hồi
 * một khiếu nại.
 */
export const createComplaintResponse =
    async (
        complaintId: number,
        data:
            | ComplaintResponsePayload
            | any,
    ) => {
        return apiClient.post(
            `/api/complaints/${complaintId}/responses`,
            data,
        );
    };

/**
 * Upload minh chứng cho
 * phản hồi khiếu nại.
 */
export const uploadResponseEvidences =
    async (
        complaintId: number,
        responseId: number,
        files:
            | MobileComplaintFile[]
            | ComplaintImageFile[],
    ) => {
        const formData =
            new FormData();

        files.forEach(
            (
                file,
                index,
            ) => {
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
            },
        );

        return apiClient.post(
            `/api/complaints/${complaintId}/responses/${responseId}/evidences`,
            formData,
            {
                headers: {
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
export const getAdminComplaints =
    async (
        status?: string | null,
    ) => {
        const params =
            status
                ? {
                    status,
                }
                : {};

        return apiClient.get(
            "/api/admin/complaints",
            {
                params,
            },
        );
    };

/**
 * Lấy chi tiết khiếu nại
 * dành cho Admin.
 */
export const getAdminComplaintDetail =
    async (
        complaintId: number,
    ) => {
        return apiClient.get(
            `/api/admin/complaints/${complaintId}`,
        );
    };

/**
 * Admin đưa ra quyết định
 * xử lý khiếu nại.
 */
export const decideAdminComplaint =
    async (
        complaintId: number,
        data: any,
    ) => {
        return apiClient.put(
            `/api/admin/complaints/${complaintId}/decision`,
            data,
        );
    };
