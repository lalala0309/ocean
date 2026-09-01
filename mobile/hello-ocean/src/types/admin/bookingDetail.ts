import type {
    AdminBookingStatus,
    AdminPaymentMethod,
    AdminPaymentStatus,
} from "./booking";

export type AdminBookingTimelineStatus =
    | "COMPLETED"
    | "CURRENT"
    | "PENDING"
    | "FAILED";

export type AdminBookingTimelineItem = {
    timelineId: number;

    title: string;
    description?: string | null;

    timestamp?: string | null;

    status: AdminBookingTimelineStatus;
};

export type AdminBookingProviderType =
    | "INDIVIDUAL"
    | "ORGANIZATION";

export type AdminBookingAcceptanceImageType =
    | "BEFORE"
    | "AFTER";

export type AdminBookingAcceptanceRole =
    | "CUSTOMER"
    | "PROVIDER"
    | "STAFF"
    | "ADMIN";

export type AdminBookingAcceptanceImage = {
    imageId: number;

    type: AdminBookingAcceptanceImageType;

    imageUrl: string;
};

export type AdminBookingReview = {
    reviewId: number;

    customerName: string;

    rating: number;
    comment: string;

    createdAt: string;

    imageUrls: string[];

    helpfulCount: number;
    helpfulByCurrentUser?: boolean;

    providerReply?: string | null;
    providerReplyAt?: string | null;
};

export type AdminBookingAcceptance = {
    acceptanceId: number;

    completedAt: string;
    confirmedAt?: string | null;

    confirmedByName?: string | null;

    confirmedByRole?:
    | AdminBookingAcceptanceRole
    | null;

    completionNote?: string | null;

    images: AdminBookingAcceptanceImage[];

    review?: AdminBookingReview | null;
};

/**
 * Loại sự cố chính của Booking.
 *
 * CALL_EVIDENCE và LOCATION_EVIDENCE vẫn được giữ
 * để tương thích với dữ liệu cũ. Với dữ liệu mới,
 * nên đưa chúng vào AdminBookingEvidence.
 */
export type AdminBookingIncidentType =
    | "CANCELLATION"
    | "BOOM"
    | "LATE_ARRIVAL"
    | "COMPLAINT"
    | "CALL_EVIDENCE"
    | "LOCATION_EVIDENCE";

export type AdminBookingIncidentStatus =
    | "PENDING"
    | "VERIFYING"
    | "WAITING_CUSTOMER"
    | "WAITING_PROVIDER"
    | "RESOLVED"
    | "REJECTED";

export type AdminBookingIncidentReporterRole =
    | "CUSTOMER"
    | "PROVIDER"
    | "STAFF"
    | "SYSTEM"
    | "ADMIN";

export type AdminBookingEvidenceType =
    | "IMAGE"
    | "VIDEO"
    | "CALL"
    | "LOCATION"
    | "MESSAGE"
    | "DOCUMENT";

export type AdminBookingEvidence = {
    evidenceId: number;

    type: AdminBookingEvidenceType;

    title: string;
    description?: string | null;

    fileUrl?: string | null;
    thumbnailUrl?: string | null;

    createdAt: string;
};

export type AdminBookingIncident = {
    incidentId: number;

    /**
     * Mã hồ sơ dùng khi sự cố trở thành
     * khiếu nại hoặc tranh chấp chính thức.
     */
    incidentCode?: string | null;

    type: AdminBookingIncidentType;

    /**
     * Có thể chưa có trong mock cũ.
     * Component sẽ suy ra từ resolved.
     */
    status?: AdminBookingIncidentStatus;

    title: string;
    description: string;

    reporterId?: number | null;
    reporterName?: string | null;
    reporterRole?:
    | AdminBookingIncidentReporterRole
    | null;

    customerResponse?: string | null;
    providerResponse?: string | null;

    adminConclusion?: string | null;

    resolvedByName?: string | null;
    resolvedAt?: string | null;

    refundAmount?: number | null;
    providerPayoutAmount?: number | null;

    evidences?: AdminBookingEvidence[];

    createdAt: string;

    /**
     * Giữ lại để tương thích mock cũ.
     * Sau khi nối backend có thể bỏ và dùng status.
     */
    resolved: boolean;
};

export type AdminBookingDetail = {
    bookingId: number;
    bookingCode: string;

    status: AdminBookingStatus;

    customerId: number;
    customerName: string;
    customerPhone: string;
    customerAvatarUrl?: string | null;

    providerId: number;
    providerName: string;
    providerPhone: string;
    providerAvatarUrl?: string | null;
    providerType: AdminBookingProviderType;

    staffUserId?: number | null;
    staffName?: string | null;
    staffPhone?: string | null;
    staffAvatarUrl?: string | null;

    serviceId: number;
    serviceName: string;
    serviceImageUrl?: string | null;

    packageId: number;
    packageName: string;
    packageDescription?: string | null;

    durationMinutes?: number | null;
    scheduledTime?: string | null;

    address: string;
    ward: string;
    province: string;

    note?: string | null;

    paymentMethod: AdminPaymentMethod;
    paymentStatus: AdminPaymentStatus;

    originalAmount: number;
    discountAmount: number;
    finalServiceAmount: number;

    travelFee: number;
    surchargeAmount: number;

    totalAmount: number;

    paymentCode?: string | null;
    bankTransactionId?: string | null;
    paidAt?: string | null;

    createdAt: string;
    updatedAt: string;

    timeline: AdminBookingTimelineItem[];

    incidents: AdminBookingIncident[];

    acceptance?: AdminBookingAcceptance | null;
};
