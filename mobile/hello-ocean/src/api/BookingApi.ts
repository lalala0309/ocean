import apiClient from "./apiClient";

export type ProviderBooking = {
    bookingId: number;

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

export async function getProviderBookings(
    providerId: number,
): Promise<ProviderBooking[]> {
    const response =
        await apiClient.get<ProviderBooking[]>(
            `/api/bookings/provider/${providerId}`,
        );

    return response.data;
}

export async function getStaffBookings(
    staffUserId: number,
): Promise<ProviderBooking[]> {
    const response =
        await apiClient.get<ProviderBooking[]>(
            `/api/bookings/staff/${staffUserId}`,
        );

    return response.data;
}

export async function getBookingDetail(
    bookingId: number,
): Promise<ProviderBooking> {
    const response =
        await apiClient.get<ProviderBooking>(
            `/api/bookings/${bookingId}`,
        );

    return response.data;
}

export async function confirmBooking(
    bookingId: number,
): Promise<ProviderBooking> {
    const response =
        await apiClient.put<ProviderBooking>(
            `/api/bookings/${bookingId}/confirm`,
        );

    return response.data;
}

export async function rejectBooking(
    bookingId: number,
): Promise<ProviderBooking> {
    const response =
        await apiClient.put<ProviderBooking>(
            `/api/bookings/${bookingId}/reject`,
        );

    return response.data;
}

export async function markArriving(
    bookingId: number,
): Promise<ProviderBooking> {
    const response =
        await apiClient.put<ProviderBooking>(
            `/api/bookings/${bookingId}/arriving`,
        );

    return response.data;
}

export async function confirmArrival(
    bookingId: number,
): Promise<ProviderBooking> {
    const response =
        await apiClient.put<ProviderBooking>(
            `/api/bookings/${bookingId}/confirm-arrival`,
        );

    return response.data;
}

export async function startBooking(
    bookingId: number,
): Promise<ProviderBooking> {
    const response =
        await apiClient.put<ProviderBooking>(
            `/api/bookings/${bookingId}/start`,
        );

    return response.data;
}

export async function reportCustomerNotMet(
    bookingId: number,
): Promise<ProviderBooking> {
    const response =
        await apiClient.put<ProviderBooking>(
            `/api/bookings/${bookingId}/arrival/report-not-met`,
        );

    return response.data;
}

export async function requestCompleteBooking(
    bookingId: number,
    images: {
        uri: string;
        name?: string;
        type?: string;
    }[],
    staffId?: number,
): Promise<ProviderBooking> {
    const formData = new FormData();

    if (staffId) {
        formData.append(
            "staffId",
            String(staffId),
        );
    }

    images.forEach(
        (image, index) => {
            formData.append(
                "images",
                {
                    uri: image.uri,
                    name:
                        image.name ??
                        `completion-${index}.jpg`,
                    type:
                        image.type ??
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
}

export type AssignStaffPayload = {
    employeeId: number;
    staffUserId: number;
    staffName: string;
    staffPhone: string;
};

export async function assignStaffToBooking(
    bookingId: number,
    payload: AssignStaffPayload,
): Promise<ProviderBooking> {
    const response =
        await apiClient.put<ProviderBooking>(
            `/api/bookings/${bookingId}/assign-staff`,
            payload,
        );

    return response.data;
}