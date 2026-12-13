import apiClient, {
    authHeaders,
    getAuthHeaders,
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
    updatedAt?: string | null;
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
                { headers: await getAuthHeaders() },
            );

        return response.data;
    };

/**
 * Lấy chi tiết một booking
 */
export type BookingDetail = ProviderBooking & {
    customerLatitude?: number | null;
    customerLongitude?: number | null;
    serviceAddress?: string;
    addressNote?: string;
    cancellationReason?: string;
    providerType?: string;
    ownerName?: string;
    providerOwnerName?: string;
    ownerAvatar?: string;
    providerOwnerAvatar?: string;
    ownerRating?: number;
    ownerReviewCount?: number;
    staffRating?: number;
    staffReviewCount?: number;
    providerAvatarUrl?: string;
    statusHistory?: {
        id?: number;
        logId?: number;
        eventType?: string;
        oldStatus?: string;
        newStatus?: string;
        changedAt?: string;
        changed_at?: string;
    }[];
};

export const getBookingDetail = async (bookingId: number): Promise<BookingDetail> => {
    const response = await apiClient.get<BookingDetail>(`/api/bookings/${bookingId}`, { headers: await getAuthHeaders() });
    return response.data;
};

/** Customer detail with explicit authentication and response validation. */
export async function loadBookingDetail(id: number): Promise<BookingDetail> {
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Mã đơn không hợp lệ.');
    const data = await getBookingDetail(id);
    if (Number(data?.bookingId) !== id) throw new Error('Dữ liệu đơn không hợp lệ.');
    return data;
}

/**
 * Lấy lịch sử booking của khách hàng
 */
export const getCustomerBookings =
    async (
        customerId: number,
        signal?: AbortSignal,
    ): Promise<ProviderBooking[]> => {
        const response =
            await apiClient.get<ProviderBooking[]>(
                `/api/bookings/customer/${customerId}`,
                {
                    headers: await getAuthHeaders(),
                    signal,
                },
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
                null,
                { headers: await getAuthHeaders() },
            );

        return response.data;
    };

export const providerCancelBooking =
    async (
        bookingId: number,
        reason: string,
    ): Promise<ProviderBooking> => {
        const response =
            await apiClient.put<ProviderBooking>(
                `/api/bookings/${bookingId}/provider-cancel`,
                { reason },
                { headers: await getAuthHeaders() },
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
                null,
                { headers: await getAuthHeaders() },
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
                        ...await getAuthHeaders(),
                        "Content-Type":
                            "multipart/form-data",
                    },
                },
            );

        return response.data;
    };

// Customer confirmation: use the same endpoint as Web.
export const customerConfirmComplete = async (
    bookingId: number,
): Promise<ProviderBooking> => {
    const id = Number(bookingId);
    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error("bookingId không hợp lệ");
    }
    const response = await apiClient.put<ProviderBooking>(
        `/api/bookings/${id}/customer-confirm-complete`,
        null,
        { headers: await getAuthHeaders() },
    );
    return response.data;
};

// Keep the old exported name for existing callers.
export const confirmCompletion = async (
    bookingId: number,
): Promise<ProviderBooking> => customerConfirmComplete(bookingId);

export type BookingCallAccess = {
    bookingId: number;
    customerId: number;
    executorId: number;
    executorType: "STAFF" | "PROVIDER";
    bookingStatus: string;
    participant: boolean;
    canCreateCall: boolean;
};

export const getBookingCallAccess = async (
    bookingId: number,
): Promise<BookingCallAccess> => {
    const id = Number(bookingId);
    if (!Number.isSafeInteger(id) || id <= 0) {
        throw new Error("Mã đơn không hợp lệ.");
    }

    const token = await requireToken();

    const response = await apiClient.get<BookingCallAccess>(
        `/api/bookings/${id}/call-access`,
        {
            headers: authHeaders(token),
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

/**
 * Kết quả POST /api/bookings/{id}/arrival/resolve
 */
export type ArrivalResolutionResult = {
    bookingId: number;
    bookingStatus: string;
    resolutionType: string;
    noShowResult?: string | null;
    totalCallCount?: number;
    validCallCount?: number;
    missedCount?: number;
    rejectedCount?: number;
    answeredCount?: number;
    callerCancelledCount?: number;
    reportedAt?: string | null;
    waitingDeadline?: string | null;
    processedAt?: string | null;
    message?: string | null;
};

/**
 * Hết thời gian chờ, người thực hiện kết thúc đơn vì khách vắng mặt.
 * Backend chỉ nhận resolutionType = "AUTO".
 */
export const resolveArrivalNoShow =
    async (
        bookingId: number,
        resolutionType: "AUTO" = "AUTO",
    ): Promise<ArrivalResolutionResult> => {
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
            await apiClient.post<ArrivalResolutionResult>(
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

// Kiểm tra quyền đặt dịch vụ qua hồ sơ chính chủ, không gọi API nội bộ.
export const getCustomerReputation = async (customerId: number) => {
    const session = await getAuthSession();
    if (!session?.accessToken || Number(session.user.authId) !== Number(customerId)) {
        throw new Error("Phiên đăng nhập không hợp lệ.");
    }
    const response = await apiClient.get("/api/users/profile", {
        headers: authHeaders(session.accessToken),
    });
    const profile = response.data;
    if (typeof profile?.codAllowed !== "boolean" || typeof profile?.bookingBlocked !== "boolean") {
        throw new Error("Không thể xác định quyền đặt dịch vụ.");
    }
    return {
        reputationScore: profile.reputationScore,
        codAllowed: profile.codAllowed && !profile.bookingBlocked,
        bookingBlocked: profile.bookingBlocked,
        bookingBlockedUntil: profile.bookingBlockedUntil,
    };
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

// =====================================================
// API BỔ SUNG TỪ WEB
// =====================================================

export const getInstantAvailability = async (
    providerId: number,
    durationMinutes: number,
) => {
    const duration = Number(durationMinutes);
    if (!providerId) throw new Error("Thiếu thông tin nhà cung cấp");
    if (!Number.isInteger(duration) || duration <= 0) {
        throw new Error("Thời lượng gói dịch vụ không hợp lệ");
    }
    const response = await apiClient.get(
        `/api/bookings/providers/${providerId}/instant-availability`,
        { params: { durationMinutes: duration } },
    );
    return response.data;
};

export const getPaymentByBookingId = async (bookingId: number | string) => {
    if (!bookingId) throw new Error("Thiếu mã đơn hàng.");
    const headers = await getAuthHeaders();
    const response = await apiClient.get(
        `/api/bookings/${encodeURIComponent(String(bookingId))}/payment`,
        { headers },
    );
    return response.data;
};

export const getProviderAvailableSlots = async ({
    providerUserId, date, durationMinutes, signal,
}: {
    providerUserId: number;
    date: string;
    durationMinutes: number;
    signal?: AbortSignal;
}) => {
    const response = await apiClient.get(
        `/api/providers/working-hours/${providerUserId}/available-slots`,
        { params: { date, durationMinutes }, signal },
    );
    return response.data;
};

export const getPublicProviderCompletedCount = async (providerId: number) => {
    const response = await apiClient.get(
        `/api/bookings/public/providers/${providerId}/completed-count`,
    );
    return response.data;
};

export const getIndividualScheduledAvailability = async ({
    providerId, scheduledTime, durationMinutes, signal,
}: {
    providerId: number;
    scheduledTime: string;
    durationMinutes: number;
    signal?: AbortSignal;
}) => {
    const duration = Number(durationMinutes);
    if (!providerId || !scheduledTime || !Number.isInteger(duration) || duration <= 0) {
        throw new Error("Thông tin kiểm tra lịch không hợp lệ.");
    }
    const response = await apiClient.get(
        `/api/bookings/providers/${providerId}/scheduled-availability`,
        { params: { scheduledTime, durationMinutes: duration }, signal },
    );
    return response.data;
};

export const checkProviderServiceArea = async ({
    providerId, latitude, longitude, signal,
}: {
    providerId: number;
    latitude: number;
    longitude: number;
    signal?: AbortSignal;
}) => {
    if (!Number.isInteger(Number(providerId)) || Number(providerId) <= 0 ||
        !Number.isFinite(Number(latitude)) || !Number.isFinite(Number(longitude))) {
        throw new Error("Thông tin nhà cung cấp hoặc tọa độ không hợp lệ.");
    }
    const response = await apiClient.get(
        `/api/bookings/providers/${providerId}/service-area-eligibility`,
        { params: { latitude: Number(latitude), longitude: Number(longitude) }, signal },
    );
    return response.data;
};

export const getProviderServiceAreas = async (providerId: number, signal?: AbortSignal) => {
    const response = await apiClient.get(
        `/api/providers/public/${providerId}/service-areas`, { signal },
    );
    if (!Array.isArray(response.data)) {
        throw new Error("Dữ liệu khu vực phục vụ không hợp lệ.");
    }
    return response.data;
};

export const checkProviderLateCancelEligibility = async (bookingId: number) => {
    const id = Number(bookingId);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error("bookingId không hợp lệ");
    const response = await apiClient.get(
        `/api/bookings/${id}/provider-late-cancel-eligibility`,
        { headers: await getAuthHeaders() },
    );
    return response.data;
};

export const cancelBookingBecauseProviderLate = async (bookingId: number) => {
    const id = Number(bookingId);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error("bookingId không hợp lệ");
    const response = await apiClient.post(
        `/api/bookings/${id}/cancel-provider-late`, null,
        { headers: await getAuthHeaders() },
    );
    return response.data;
};

export const getCustomerActivityStatistics = async () => {
    const response = await apiClient.get(
        "/api/bookings/customer/me/statistics",
        { headers: await getAuthHeaders() },
    );
    return response.data;
};

// =====================================================
// KIỂM TRA LỊCH KHẢ DỤNG - PROVIDER TẬP THỂ
// =====================================================

export const getOrganizationScheduledAvailability =
    async ({
        providerUserId,
        scheduledTime,
        durationMinutes,
        signal,
    }: {
        providerUserId: number;
        scheduledTime: string;
        durationMinutes: number;
        signal?: AbortSignal;
    }): Promise<boolean> => {
        const userId = Number(providerUserId);
        const duration = Number(durationMinutes);

        if (
            !Number.isInteger(userId) ||
            userId <= 0
        ) {
            throw new Error(
                "Không xác định được tài khoản nhà cung cấp.",
            );
        }

        if (
            !Number.isInteger(duration) ||
            duration <= 0
        ) {
            throw new Error(
                "Thời lượng gói dịch vụ không hợp lệ.",
            );
        }

        if (!scheduledTime?.trim()) {
            throw new Error(
                "Thời gian đặt lịch không hợp lệ.",
            );
        }

        const response = await apiClient.get<
            boolean | string
        >(
            `/api/providers/working-hours/${userId}/scheduled-availability`,
            {
                params: {
                    scheduledTime,
                    durationMinutes: duration,
                },
                headers: await getAuthHeaders(),
                signal,
            },
        );

        return (
            response.data === true ||
            response.data === "true"
        );
    };
