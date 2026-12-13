import apiClient, { authHeaders } from "./apiClient";

import { getAuthSession } from "../storage/authStorage";

// Xác thực tài khoản đang đăng nhập trước khi sửa hồ sơ.
const ownProfileHeaders = async (authId: number) => {
    const session = await getAuthSession();
    if (!session?.accessToken || Number(session.user.authId) !== Number(authId)) {
        throw new Error("Phiên đăng nhập hoặc tài khoản không hợp lệ.");
    }
    return authHeaders(session.accessToken);
};

const PROVIDER_BASE =
    "/api/providers";

// =====================================================
// TYPES
// =====================================================

export type ProviderProfile = {
    profileId: number;

    providerType?: string | null;

    serviceCategoryId?: number | null;
    serviceCategoryName?: string | null;

    shopName?: string | null;
    description?: string | null;
    shopPhone?: string | null;

    avatarUrl?: string | null;
    coverUrl?: string | null;

    isOpen?: boolean;
    status?: string | null;

    bookingCount?: number;
    ratingAvg?: number;

    ownerFullName?: string | null;
    ownerEmail?: string | null;
    ownerPhone?: string | null;
    ownerDateOfBirth?: string | null;
    ownerGender?: string | null;

    addressDetail?: string | null;
    provinceCode?: string | null;
    communeCode?: string | null;
};

export type UpdateProviderProfilePayload = {
    shopName?: string;
    description?: string;
    shopPhone?: string;

    avatarUrl?: string;
    coverUrl?: string;

    addressDetail?: string;
    provinceCode?: string;
    communeCode?: string;
};

export type ProviderEmployee = {
    employeeId: number;
    userId: number;

    fullName?: string | null;
    displayName?: string | null;
    name?: string | null;

    phone?: string | null;
    email?: string | null;

    gender?: string | null;
    dateOfBirth?: string | null;

    avatarUrl?: string | null;

    isActive?: boolean;
    workStatus?: string | null;

    joinedAt?: string | null;
    lastLoginAt?: string | null;
    updatedAt?: string | null;
};

export type EmployeeScheduledAvailability = {
    assignable: boolean;
    workStatus?: string | null;
    reason?: string | null;
};

export type CreateProviderEmployeePayload = {
    fullName: string;
    email: string;
    phone: string;
    password: string;

    gender: string;
    dateOfBirth: string;
};

export type UpdateProviderEmployeePayload = {
    fullName?: string;
    email?: string;
    phone?: string;

    gender?: string;
    dateOfBirth?: string;
};

export type EmployeeImageFile = {
    uri: string;
    name?: string;
    type?: string;
};

export type ProviderEmployeeLeaveRequest = {
    leaveRequestId: number;

    employeeId?: number;
    employeeUserId?: number;

    employeeName?: string | null;
    employeeAvatarUrl?: string | null;
    avatarUrl?: string | null;

    providerId?: number;

    leaveType: "FULL_DAY" | "HOURLY" | string;

    startDateTime: string;
    endDateTime: string;

    reason: string;

    status:
        | "PENDING"
        | "APPROVED"
        | "REJECTED"
        | string;

    reviewNote?: string | null;
    reviewedAt?: string | null;

    createdAt?: string | null;
    updatedAt?: string | null;
};

export type ReviewEmployeeLeaveRequestPayload = {
    status: "APPROVED" | "REJECTED";
    reviewNote?: string | null;
};

// =====================================================
// PROVIDER REGISTRATION
// =====================================================

export const registerProvider =
    async (
        formData: FormData,
    ) => {
        const response =
            await apiClient.post(
                `${PROVIDER_BASE}/register`,
                formData,
                {
                    headers: {
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const getPendingProviderRequests =
    async () => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/registration-requests/pending`,
            );

        return response.data;
    };

export const getAllProviderRequests =
    async () => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/registration-requests`,
            );

        return response.data;
    };

export const getProviderRequestDetail =
    async (
        requestId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/registration-requests/${requestId}`,
            );

        return response.data;
    };

export const approveProviderRequest =
    async (
        requestId: number,
    ) => {
        const response =
            await apiClient.put(
                `${PROVIDER_BASE}/registration-requests/${requestId}/approve`,
            );

        return response.data;
    };

export const rejectProviderRequest =
    async (
        requestId: number,
        reason: string,
    ) => {
        const response =
            await apiClient.put(
                `${PROVIDER_BASE}/registration-requests/${requestId}/reject`,
                {
                    reason,
                },
            );

        return response.data;
    };

// =====================================================
// PROVIDER PROFILE
// =====================================================

export const getProviderProfile =
    async (
        userId: number,
    ): Promise<ProviderProfile> => {
        const response =
            await apiClient.get<ProviderProfile>(
                `${PROVIDER_BASE}/profile/${userId}`,
            );

        return response.data;
    };

export const getPublicProviderProfile =
    async (
        profileId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/profile/public/${profileId}`,
            );

        return response.data;
    };

export const updateProviderProfile =
    async (
        userId: number,
        payload:
            | UpdateProviderProfilePayload
            | any,
    ): Promise<ProviderProfile> => {
        const response =
            await apiClient.put<ProviderProfile>(
                `${PROVIDER_BASE}/profile/${userId}`,
                payload,
            );

        return response.data;
    };

export const uploadProviderAvatar =
    async (
        userId: number,
        file: {
            uri: string;
            name: string;
            type: string;
        },
    ) => {
        const formData =
            new FormData();

        formData.append(
            "avatar",
            file as any,
        );

        const response =
            await apiClient.post(
                `${PROVIDER_BASE}/profile/${userId}/avatar`,
                formData,
                {
                    headers: {
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const uploadProviderCover =
    async (
        userId: number,
        file: {
            uri: string;
            name: string;
            type: string;
        },
    ) => {
        const formData =
            new FormData();

        formData.append(
            "cover",
            file as any,
        );

        const response =
            await apiClient.post(
                `${PROVIDER_BASE}/profile/${userId}/cover`,
                formData,
                {
                    headers: {
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const updateOwnerInfo =
    async (
        authId: number,
        payload: any,
    ) => {
        const response =
            await apiClient.put(
                "/api/users/profile",
                payload,
                { headers: await ownProfileHeaders(authId) },
            );

        return response.data;
    };

export const getProvidersByServiceCategory =
    async (
        categoryId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/profile/by-service-category/${categoryId}`,
            );

        return response.data;
    };

// =====================================================
// PROVIDER EMPLOYEE MANAGEMENT
// =====================================================

export const getProviderEmployees =
    async (
        providerUserId: number,
    ): Promise<ProviderEmployee[]> => {
        const response =
            await apiClient.get<
                ProviderEmployee[]
            >(
                `${PROVIDER_BASE}/${providerUserId}/employees`,
            );

        return response.data;
    };

export const getEmployeeScheduledAvailability =
    async (
        providerId: number,
        employeeId: number,
        scheduledTime: string,
        durationMinutes: number,
    ): Promise<EmployeeScheduledAvailability> => {
        const response =
            await apiClient.get<EmployeeScheduledAvailability>(
                `${PROVIDER_BASE}/internal/${providerId}/employees/${employeeId}/scheduled-availability`,
                {
                    params: {
                        scheduledTime,
                        durationMinutes,
                    },
                },
            );

        return response.data;
    };

export const createProviderEmployee =
    async (
        providerUserId: number,
        payload:
            | CreateProviderEmployeePayload
            | any,
    ): Promise<ProviderEmployee> => {
        const response =
            await apiClient.post<
                ProviderEmployee
            >(
                `${PROVIDER_BASE}/${providerUserId}/employees`,
                payload,
            );

        return response.data;
    };

export const updateProviderEmployee =
    async (
        employeeId: number,
        payload:
            | UpdateProviderEmployeePayload
            | any,
    ): Promise<ProviderEmployee> => {
        const response =
            await apiClient.put<
                ProviderEmployee
            >(
                `${PROVIDER_BASE}/employees/${employeeId}`,
                payload,
            );

        return response.data;
    };

export const toggleProviderEmployeeStatus =
    async (
        employeeId: number,
    ): Promise<ProviderEmployee> => {
        const response =
            await apiClient.put<
                ProviderEmployee
            >(
                `${PROVIDER_BASE}/employees/${employeeId}/toggle-status`,
            );

        return response.data;
    };

export const deleteProviderEmployee =
    async (
        employeeId: number,
    ) => {
        const response =
            await apiClient.delete(
                `${PROVIDER_BASE}/employees/${employeeId}`,
            );

        return response.data;
    };

// =====================================================
// PROVIDER EMPLOYEE LEAVE REQUESTS
// =====================================================

export const getProviderEmployeeLeaveRequests =
    async (
        providerUserId: number,
    ): Promise<ProviderEmployeeLeaveRequest[]> => {
        const response =
            await apiClient.get<
                ProviderEmployeeLeaveRequest[]
            >(
                `${PROVIDER_BASE}/${providerUserId}/employee-leave-requests`,
            );

        return response.data;
    };

export const reviewEmployeeLeaveRequest =
    async (
        providerUserId: number,
        leaveRequestId: number,
        payload: ReviewEmployeeLeaveRequestPayload,
    ): Promise<ProviderEmployeeLeaveRequest> => {
        const response =
            await apiClient.put<
                ProviderEmployeeLeaveRequest
            >(
                `${PROVIDER_BASE}/${providerUserId}/employee-leave-requests/${leaveRequestId}/review`,
                payload,
            );

        return response.data;
    };

export const uploadEmployeeAvatar =
    async (
        authId: number,
        file: EmployeeImageFile,
    ) => {
        const formData =
            new FormData();

        formData.append(
            "avatar",
            {
                uri: file.uri,
                name:
                    file.name ??
                    "employee-avatar.jpg",
                type:
                    file.type ??
                    "image/jpeg",
            } as any,
        );

        const response =
            await apiClient.post(
                `/api/users/internal/${authId}/avatar`,
                formData,
                {
                    headers: {
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

// =====================================================
// STAFF PROFILE
// =====================================================

export const getStaffProfileByAuthId =
    async (
        authId: number,
    ) => {
        const response =
            await apiClient.get(
                "/api/users/profile",
                { headers: await ownProfileHeaders(authId) },
            );

        return response.data;
    };

export const updateStaffProfileByAuthId =
    async (
        authId: number,
        payload: {
            fullName?: string;
            email?: string;
            phone?: string;
            dateOfBirth?: string | null;
            gender?: string | null;
        } | any,
    ) => {
        const response =
            await apiClient.put(
                "/api/users/profile",
                payload,
                { headers: await ownProfileHeaders(authId) },
            );

        return response.data;
    };

export const getMyEmployeeProfile =
    async (
        userId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/employees/me/${userId}`,
            );

        return response.data;
    };

export const uploadStaffAvatarByAuthId =
    async (
        authId: number,
        file: {
            uri: string;
            name?: string;
            type?: string;
        },
    ) => {
        const formData =
            new FormData();

        formData.append(
            "avatar",
            {
                uri: file.uri,
                name:
                    file.name ??
                    "staff-avatar.jpg",
                type:
                    file.type ??
                    "image/jpeg",
            } as any,
        );

        const response =
            await apiClient.post(
                "/api/users/profile/avatar",
                formData,
                {
                    headers: {
                        ...await ownProfileHeaders(authId),
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const uploadStaffCoverByAuthId =
    async (
        authId: number,
        file: {
            uri: string;
            name?: string;
            type?: string;
        },
    ) => {
        const formData =
            new FormData();

        formData.append(
            "cover",
            {
                uri: file.uri,
                name:
                    file.name ??
                    "staff-cover.jpg",
                type:
                    file.type ??
                    "image/jpeg",
            } as any,
        );

        const response =
            await apiClient.post(
                "/api/users/profile/cover",
                formData,
                {
                    headers: {
                        ...await ownProfileHeaders(authId),
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

export const changeStaffPasswordByAuthId =
    async (
        authId: number,
        payload: {
            currentPassword: string;
            newPassword: string;
        } | any,
    ) => {
        const response =
            await apiClient.put(
                "/api/users/me/password",
                payload,
                { headers: await ownProfileHeaders(authId) },
            );

        return response.data;
    };

// =====================================================
// PROVIDER LOCATION / DASHBOARD
// =====================================================

export const updateProviderAddressLocation =
    async (
        userId: number,
    ) => {
        const response =
            await apiClient.put(
                `${PROVIDER_BASE}/profile/${userId}/address/location`,
                {},
            );

        return response.data;
    };

export const getProviderDashboardLocation =
    async (
        userId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/profile/${userId}/dashboard-location`,
            );

        return response.data;
    };

    // =====================================================
// PROVIDER WORKING HOURS
// =====================================================

export type ProviderWorkingHour = {
    workingHourId?: number | null;
    dayOfWeek: number;
    openTime?: string | null;
    closeTime?: string | null;
    isClosed: boolean;
};

export type UpdateProviderWorkingHourPayload = {
    dayOfWeek: number;
    openTime: string | null;
    closeTime: string | null;
    isClosed: boolean;
};

/**
 * Lấy lịch hoạt động hằng tuần của provider tập thể.
 */
export const getProviderWorkingHours =
    async (
        userId: number,
    ): Promise<ProviderWorkingHour[]> => {
        const response =
            await apiClient.get<
                ProviderWorkingHour[]
            >(
                `${PROVIDER_BASE}/working-hours/${userId}`,
            );

        return response.data;
    };

/**
 * Cập nhật toàn bộ lịch hoạt động hằng tuần.
 */
export const updateProviderWorkingHours =
    async (
        userId: number,
        workingHours: UpdateProviderWorkingHourPayload[],
    ): Promise<ProviderWorkingHour[]> => {
        const response =
            await apiClient.put<
                ProviderWorkingHour[]
            >(
                `${PROVIDER_BASE}/working-hours/${userId}`,
                {
                    workingHours,
                },
            );

        return response.data;
    };

/**
 * Kiểm tra trạng thái mở cửa thực tế của provider
 * dựa trên lịch hoạt động hiện tại.
 */
export const getProviderCurrentOpenStatus =
    async (
        userId: number,
    ) => {
        const response =
            await apiClient.get(
                `${PROVIDER_BASE}/working-hours/${userId}/currently-open`,
            );

        return response.data;
    };

export const updateProviderAvailability =
    async (
        userId: number,
        isOpen: boolean,
    ) => {
        const response =
            await apiClient.put(
                `${PROVIDER_BASE}/profile/${userId}/availability`,
                {
                    isOpen,
                },
            );

        return response.data;
    };


 // =====================================================
 // PROVIDER REVENUE STATISTICS
 // =====================================================

 export type ProviderRevenueStatistics = {
     completedBookings: number;
     completedBookingValue: number;
 };

 export type ProviderRevenueChartPoint = {
     period: string;
     completedBookings: number;
     completedBookingValue: number;
 };

 export type ProviderRevenueChart = {
     groupBy: "DAY" | "MONTH";
     points: ProviderRevenueChartPoint[];
 };

 export type ProviderRevenueParams = {
     from: string;
     to: string;
 };

 // Lấy tổng quan thống kê doanh thu
 export const getProviderRevenueStatistics = async (
     profileId: number,
     params: ProviderRevenueParams,
 ): Promise<ProviderRevenueStatistics> => {
     const response =
         await apiClient.get<ProviderRevenueStatistics>(
             `${PROVIDER_BASE}/${profileId}/revenue/statistics`,
             {
                 params,
             },
         );

     return response.data;
 };

 // Lấy dữ liệu biểu đồ doanh thu
 export const getProviderRevenueChart = async (
     profileId: number,
     params: ProviderRevenueParams & {
         groupBy: "DAY" | "MONTH";
     },
 ): Promise<ProviderRevenueChart> => {
     const response =
         await apiClient.get<ProviderRevenueChart>(
             `${PROVIDER_BASE}/${profileId}/revenue/chart`,
             {
                 params,
             },
         );

     return response.data;
 };


 // =====================================================
 // PROVIDER EMPLOYEE STATISTICS
 // =====================================================

 export type ProviderEmployeeStatisticsItem = {
     employeeId: number;
     assignedBookings: number;
     completedBookings: number;
     completedBookingValue: number;
 };

 export type ProviderEmployeeStatisticsParams = {
     from: string;
     to: string;
 };

 export const getProviderEmployeeStatistics = async (
     profileId: number,
     params: ProviderEmployeeStatisticsParams,
 ): Promise<ProviderEmployeeStatisticsItem[]> => {
     const response = await apiClient.get<
         ProviderEmployeeStatisticsItem[]
     >(
         `/api/bookings/provider/${profileId}/employee-statistics`,
         { params },
     );

     return response.data;
 };

 // =====================================================
// PAYROLL (HOA HỒNG NHÂN VIÊN)
// =====================================================

export type PayrollItem = {
    commissionId: number;
    bookingId: number;
    completedAt?: string | null;
    baseAmount?: number | null;
    commissionRate?: number | null;
    commissionAmount?: number | null;
    payStatus?: "PAID" | "UNPAID" | string | null;
    paidAt?: string | null;
};

export type PayrollEmployeeDetail = {
    employeeId: number;
    employeeName?: string | null;
    commissionRate?: number | null;
    from?: string;
    to?: string;
    orderCount?: number | null;
    totalBase?: number | null;
    totalCommission?: number | null;
    unpaidAmount?: number | null;
    paidAmount?: number | null;
    items?: PayrollItem[];
};

export type PayrollOverviewRow = {
    employeeId: number;
    employeeName?: string | null;
    avatarUrl?: string | null;
    commissionRate?: number | null;
    orderCount?: number | null;
    totalBase?: number | null;
    totalCommission?: number | null;
    unpaidAmount?: number | null;
    paidAmount?: number | null;
};

export type PayrollOverview = {
    from?: string;
    to?: string;
    totalOrders?: number | null;
    totalCommission?: number | null;
    totalUnpaid?: number | null;
    totalPaid?: number | null;
    rows?: PayrollOverviewRow[];
};

// Chủ cửa hàng: bảng lương cả cửa hàng trong kỳ.
export const getProviderPayroll = async (
    providerId: number,
    from: string,
    to: string,
): Promise<PayrollOverview> => {
    const response = await apiClient.get<PayrollOverview>(
        `${PROVIDER_BASE}/${providerId}/payroll`,
        { params: { from, to } },
    );

    return response.data;
};

// Chủ cửa hàng: chi tiết từng đơn của một nhân viên.
export const getProviderPayrollEmployeeDetail = async (
    providerId: number,
    employeeId: number,
    from: string,
    to: string,
): Promise<PayrollEmployeeDetail> => {
    const response = await apiClient.get<PayrollEmployeeDetail>(
        `${PROVIDER_BASE}/${providerId}/payroll/employees/${employeeId}`,
        { params: { from, to } },
    );

    return response.data;
};

// Chủ cửa hàng: ghi nhận đã trả hết hoa hồng của nhân viên trong kỳ.
export const payProviderEmployeeCommission = async (
    providerId: number,
    employeeId: number,
    from: string,
    to: string,
) => {
    const response = await apiClient.put(
        `${PROVIDER_BASE}/${providerId}/payroll/employees/${employeeId}/pay`,
        null,
        { params: { from, to } },
    );

    return response.data as {
        employeeId: number;
        paidCount: number;
        paidAmount: number;
    };
};

// Nhân viên: xem hoa hồng của chính mình trong kỳ.
export const getMyPayroll = async (
    from: string,
    to: string,
): Promise<PayrollEmployeeDetail> => {
    const response = await apiClient.get<PayrollEmployeeDetail>(
        `${PROVIDER_BASE}/payroll/me`,
        { params: { from, to } },
    );

    return response.data;
};

// =====================================================
// KHU VỰC HOẠT ĐỘNG (SERVICE AREAS)
// =====================================================

export type ProviderServiceArea = {
    id?: number;
    providerId?: number;
    provinceCode: string;
    provinceName?: string | null;
    communeCode: string;
    communeName?: string | null;
    isActive?: boolean;
};

// Khu vực hoạt động của provider đang đăng nhập.
export const getMyProviderServiceAreas = async (): Promise<ProviderServiceArea[]> => {
    const response = await apiClient.get<ProviderServiceArea[]>(
        `${PROVIDER_BASE}/service-areas/me`,
    );

    return response.data;
};

// Ghi đè TOÀN BỘ khu vực hoạt động.
export const updateMyProviderServiceAreas = async (
    areas: { provinceCode: string; communeCode: string }[],
): Promise<ProviderServiceArea[]> => {
    const response = await apiClient.put<ProviderServiceArea[]>(
        `${PROVIDER_BASE}/service-areas/me`,
        { areas },
    );

    return response.data;
};