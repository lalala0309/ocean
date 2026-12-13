import apiClient from "./apiClient";

const PROVIDER_BASE = "/api/providers";

export type EmployeeLeaveRequest = {
    leaveRequestId: number;
    employeeId?: number;
    employeeUserId?: number;
    employeeName?: string | null;
    employeeAvatarUrl?: string | null;
    providerId?: number;

    leaveType: "FULL_DAY" | "HOURLY" | string;

    startDateTime: string;
    endDateTime: string;

    reason: string;

    status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED" | string;

    reviewNote?: string | null;
    reviewedAt?: string | null;

    createdAt?: string | null;
    updatedAt?: string | null;
};

export type CreateEmployeeLeaveRequestPayload =
    | {
          leaveType: "FULL_DAY";
          startDate: string;
          endDate: string;
          reason: string;
      }
    | {
          leaveType: "HOURLY";
          leaveDate: string;
          startTime: string;
          endTime: string;
          reason: string;
      };

/**
 * Nhân viên xem danh sách đơn xin nghỉ của mình.
 */
export const getMyEmployeeLeaveRequests = async (
    userId: number,
): Promise<EmployeeLeaveRequest[]> => {
    const response = await apiClient.get<EmployeeLeaveRequest[]>(
        `${PROVIDER_BASE}/employees/me/${userId}/leave-requests`,
    );

    return response.data;
};

/**
 * Nhân viên tạo đơn xin nghỉ.
 */
export const createEmployeeLeaveRequest = async (
    userId: number,
    payload: CreateEmployeeLeaveRequestPayload,
): Promise<EmployeeLeaveRequest> => {
    const response = await apiClient.post<EmployeeLeaveRequest>(
        `${PROVIDER_BASE}/employees/me/${userId}/leave-requests`,
        payload,
    );

    return response.data;
};

/**
 * Nhân viên hủy yêu cầu nghỉ đang chờ duyệt (chỉ PENDING).
 */
export const cancelEmployeeLeaveRequest = async (
    userId: number,
    leaveRequestId: number,
): Promise<EmployeeLeaveRequest> => {
    const response = await apiClient.put<EmployeeLeaveRequest>(
        `${PROVIDER_BASE}/employees/me/${userId}/leave-requests/${leaveRequestId}/cancel`,
        {},
    );

    return response.data;
};