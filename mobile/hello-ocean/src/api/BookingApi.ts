import apiClient, {
    authHeaders,
} from "./apiClient";

import {
    getAuthSession,
} from "../storage/authStorage";

export type MobileFile = {
    uri: string;
    name: string;
    type: string;
};

export type ProviderBooking = {
    bookingId: number;
    bookingType?: "INSTANT" | "SCHEDULED";

    customerId?: number;
    customerName?: string;
    customerPhone?: string;
    customerReputationScore?: number | null;
    customerCodAllowed?: boolean;
    customerBookingBlocked?: boolean;

    providerId?: number;
    providerName?: string;
    providerPhone?: string;
    providerAvatar?: string | null;

    serviceId?: number;
    serviceName?: string;
    serviceCategoryName?: string;
    serviceImage?: string | null;
    serviceImages?: string[] | null;

    packageId?: number;
    packageName?: string;
    durationMinutes?: number;

    scheduledTime?: string;
    createdAt?: string;
    completedAt?: string | null;

    status: string;

    note?: string;
    notes?: string | null;
    description?: string | null;
    shortDescription?: string | null;

    basePrice?: number;
    discountAmount?: number;
    discountScope?: string | null;
    discountType?: string | null;
    discountValue?: number;
    finalPrice?: number;
    extraFee?: number;
    totalPrice?: number;
    hasDiscount?: boolean;

    paymentMethod?: string;
    paymentStatus?: string;

    employeeId?: number | null;
    staffUserId?: number | null;
    staffName?: string | null;
    staffPhone?: string | null;
    staffAvatar?: string | null;

    completionImageUrl?: string | null;
    proofImageUrls?: string[];

    arrivalDistanceMeters?: number | null;
    arrivalGpsAccuracyMeters?: number | null;
    arrivalLatitude?: number | null;
    arrivalLongitude?: number | null;
    arrivalReportedAt?: string | null;
    arrivalWaitingDeadline?: string | null;

    customerMetConfirmed?: boolean;
    customerMetConfirmedAt?: string | null;

    serviceStartedAt?: string | null;

    noShowResult?: string | null;
    noShowProcessedAt?: string | null;

    customerCancelReported?: boolean;
    customerCancelReportedAt?: string | null;
    customerCancelConfirmed?: boolean;
    customerCancelConfirmedAt?: string | null;

    staffReportedNotMet?: boolean;
    staffReportedNotMetAt?: string | null;

    complaintId?: number | null;
    hasComplaint?: boolean;
};

export type AssignStaffPayload = {
    employeeId: number;
    staffUserId: number;
    staffName: string;
    staffPhone: string;
};

const requireToken =
    async () => {
        const session =
            await getAuthSession();

        if (
            !session
                ?.accessToken
        ) {
            throw new Error(
                "Người dùng chưa đăng nhập",
            );
        }

        return session.accessToken;
    };

/**
 * Tạo booking mới
 */
export const createBooking =
    async (
        payload: any,
    ): Promise<ProviderBooking> => {
        const response =
            await apiClient.post<ProviderBooking>(
                "/api/bookings",
                payload,
            );

        return response.data;
    };

/**
 * Lấy chi tiết một booking
 */
export const getBookingDetail =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        const response =
            await apiClient.get<ProviderBooking>(
                `/api/bookings/${bookingId}`,
            );

        return response.data;
    };

/**
 * Lấy lịch sử booking của khách hàng
 */
export const getCustomerBookings =
    async (
        customerId: number,
    ): Promise<ProviderBooking[]> => {
        const response =
            await apiClient.get<ProviderBooking[]>(
                `/api/bookings/customer/${customerId}`,
            );

        return response.data;
    };

/**
 * Lấy danh sách booking provider
 */
export const getProviderBookings =
    async (
        providerId: number,
    ): Promise<ProviderBooking[]> => {
        const response =
            await apiClient.get<ProviderBooking[]>(
                `/api/bookings/provider/${providerId}`,
            );

        return response.data;
    };

/**
 * Lấy booking nhân viên
 */
export const getStaffBookings =
    async (
        staffUserId: number,
    ): Promise<ProviderBooking[]> => {
        const response =
            await apiClient.get<ProviderBooking[]>(
                `/api/bookings/staff/${staffUserId}`,
            );

        return response.data;
    };

export const confirmBooking =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${bookingId}/confirm`,
            );

        return response.data;
    };

export const rejectBooking =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${bookingId}/reject`,
            );

        return response.data;
    };

export const cancelBooking =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${bookingId}/cancel`,
            );

        return response.data;
    };

export const assignStaffToBooking =
    async (
        bookingId: number,
        payload: AssignStaffPayload,
    ): Promise<ProviderBooking> => {
        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${bookingId}/assign-staff`,
                payload,
            );

        return response.data;
    };

export const markArriving = async (
    bookingId: number,
): Promise<ProviderBooking> => {
    if (!bookingId) {
        throw new Error("bookingId không hợp lệ");
    }

    const token = await requireToken();

    const response = await apiClient.put<ProviderBooking>(
        `/api/bookings/${bookingId}/arriving`,
        null,
        {
            headers: authHeaders(token),
        },
    );

    return response.data;
};

/**
 * Người thực hiện báo đã đến nơi.
 */
export const confirmArrival =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        if (
            bookingId ===
            undefined ||
            bookingId ===
            null
        ) {
            throw new Error(
                "bookingId không hợp lệ",
            );
        }

        const token =
            await requireToken();

        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${Number(
                    bookingId,
                )}/confirm-arrival`,
                null,
                {
                    headers:
                        authHeaders(
                            token,
                        ),
                },
            );

        return response.data;
    };

/**
 * Nhân viên/provider báo không gặp khách.
 * Lấy từ nhánh HoangTram.
 */
export const reportCustomerNotMet =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        if (
            bookingId ===
            undefined ||
            bookingId ===
            null
        ) {
            throw new Error(
                "bookingId không hợp lệ",
            );
        }

        const token =
            await requireToken();

        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${Number(
                    bookingId,
                )}/arrival/report-not-met`,
                null,
                {
                    headers:
                        authHeaders(
                            token,
                        ),
                },
            );

        return response.data;
    };

/**
 * Bắt đầu thực hiện dịch vụ
 */
export const startBooking =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        const token =
            await requireToken();

        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${bookingId}/start`,
                null,
                {
                    headers:
                        authHeaders(
                            token,
                        ),
                },
            );

        return response.data;
    };

/**
 * Upload một ảnh hoàn thành
 */
export const uploadCompletionImage =
    async (
        bookingId: number,
        file: MobileFile,
    ): Promise<ProviderBooking> => {
        const formData =
            new FormData();

        formData.append(
            "image",
            file as any,
        );

        const response =
            await apiClient.post<ProviderBooking>(
                `/api/bookings/${bookingId}/completion-image`,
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

export const requestCompletion =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${bookingId}/request-completion`,
            );

        return response.data;
    };

/**
 * Hoàn thành kèm nhiều ảnh.
 *
 * Giữ thứ tự tham số hiện tại của HEAD:
 * bookingId, staffId, files
 *
 * để không làm hỏng các màn hình đang gọi hàm này.
 */
export const requestCompleteBooking =
    async (
        bookingId: number,
        staffId:
            | number
            | null,
        files:
            MobileFile[] = [],
    ): Promise<ProviderBooking> => {
        const formData =
            new FormData();

        if (
            staffId !==
            undefined &&
            staffId !==
            null
        ) {
            formData.append(
                "staffId",
                String(
                    staffId,
                ),
            );
        }

        files.forEach(
            (
                file,
                index,
            ) => {
                formData.append(
                    "images",
                    {
                        uri:
                            file.uri,
                        name:
                            file.name ??
                            `completion-${index}.jpg`,
                        type:
                            file.type ??
                            "image/jpeg",
                    } as any,
                );
            },
        );

        const response =
            await apiClient.post<ProviderBooking>(
                `/api/bookings/${bookingId}/complete-request`,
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

export const customerConfirmComplete =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${bookingId}/customer-confirm-complete`,
            );

        return response.data;
    };

export const confirmCompletion =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${bookingId}/confirm-completion`,
            );

        return response.data;
    };

export const getBookingCallAccess =
    async (
        bookingId: number,
    ) => {
        if (
            bookingId ===
            undefined ||
            bookingId ===
            null
        ) {
            throw new Error(
                "bookingId không hợp lệ",
            );
        }

        const token =
            await requireToken();

        const response =
            await apiClient.get(
                `/api/bookings/${Number(
                    bookingId,
                )}/call-access`,
                {
                    headers:
                        authHeaders(
                            token,
                        ),
                },
            );

        return response.data;
    };

export const customerConfirmMet =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        if (!bookingId) {
            throw new Error(
                "Thiếu bookingId",
            );
        }

        const token =
            await requireToken();

        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${Number(
                    bookingId,
                )}/customer-confirm-met`,
                null,
                {
                    headers:
                        authHeaders(
                            token,
                        ),
                },
            );

        return response.data;
    };

export const resolveArrivalNoShow =
    async (
        bookingId: number,
        resolutionType:
            string,
    ): Promise<ProviderBooking> => {
        if (!bookingId) {
            throw new Error(
                "Thiếu bookingId",
            );
        }

        if (
            !resolutionType
        ) {
            throw new Error(
                "Thiếu lý do xử lý",
            );
        }

        const token =
            await requireToken();

        const response =
            await apiClient.post<ProviderBooking>(
                `/api/bookings/${Number(
                    bookingId,
                )}/arrival/resolve`,
                {
                    resolutionType,
                },
                {
                    headers:
                        authHeaders(
                            token,
                        ),
                },
            );

        return response.data;
    };

export const customerCancelDuringWaiting =
    async (
        bookingId: number,
    ): Promise<ProviderBooking> => {
        if (
            bookingId ===
            undefined ||
            bookingId ===
            null
        ) {
            throw new Error(
                "bookingId không hợp lệ",
            );
        }

        const token =
            await requireToken();

        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${Number(
                    bookingId,
                )}/arrival/customer-cancel`,
                null,
                {
                    headers:
                        authHeaders(
                            token,
                        ),
                },
            );

        return response.data;
    };

export const getCustomerReputation =
    async (
        customerId: number,
    ) => {
        if (!customerId) {
            throw new Error(
                "Thiếu customerId",
            );
        }

        const response =
            await apiClient.get(
                `/api/auth/internal/customers/${Number(
                    customerId,
                )}/reputation`,
            );

        return response.data;
    };

export const getPaymentQrByBookingId =
    async (
        bookingId: number,
    ) => {
        if (
            bookingId ===
            undefined ||
            bookingId ===
            null
        ) {
            throw new Error(
                "bookingId không hợp lệ",
            );
        }

        const response =
            await apiClient.get(
                `/api/bookings/${Number(
                    bookingId,
                )}/payment/qr`,
            );

        return response.data;
    };

/**
 * Kiểm tra nhân viên có bị trùng lịch
 * với đơn đặt lịch trước (SCHEDULED) không.
 */
export const checkEmployeeScheduleConflict =
    async (
        employeeId: number,
        scheduledTime: string,
        durationMinutes: number,
    ): Promise<boolean> => {
        const response =
            await apiClient.get<boolean>(
                `/api/bookings/employees/${employeeId}/schedule-conflict`,
                {
                    params: {
                        scheduledTime,
                        durationMinutes,
                    },
                },
            );

        return response.data;
    };