import apiClient from "./apiClient";

// =====================================================
// TYPES
// =====================================================

export type MobileComplaintFile = {
    uri: string;
    name: string;
    type: string;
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
                        uri:
                            file.uri,

                        name:
                            file.name,

                        type:
                            file.type,
                    } as any,
                );
            },
        );

        return apiClient.post(
            `/api/complaints/${complaintId}/evidences`,
            formData,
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
        return apiClient.get(
            "/api/complaints/provider",
        );
    };

/**
 * Lấy danh sách khiếu nại
 * liên quan đến Staff.
 */
export const getStaffComplaints =
    async () => {
        return apiClient.get(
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
        data: any,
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
                        uri:
                            file.uri,

                        name:
                            file.name,

                        type:
                            file.type,
                    } as any,
                );
            },
        );

        return apiClient.post(
            `/api/complaints/${complaintId}/responses/${responseId}/evidences`,
            formData,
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