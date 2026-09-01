export type AdminBookingStatus =
    | "PENDING_PROVIDER"
    | "ACCEPTED"
    | "MOVING"
    | "ARRIVED"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "CANCELLED"
    | "BOOM"
    | "DISPUTED";

export type AdminPaymentMethod =
    | "ONLINE"
    | "COD";

export type AdminPaymentStatus =
    | "UNPAID"
    | "PENDING"
    | "PAID"
    | "REFUNDING"
    | "REFUNDED"
    | "FAILED";

export type AdminBooking = {
    bookingId: number;
    bookingCode: string;

    status: AdminBookingStatus;

    customerId: number;
    customerName: string;
    customerAvatarUrl?: string | null;

    providerId: number;
    providerName: string;
    providerAvatarUrl?: string | null;

    serviceId: number;
    serviceName: string;
    serviceImageUrl?: string | null;

    packageId: number;
    packageName: string;

    province: string;
    ward: string;
    address: string;

    paymentMethod: AdminPaymentMethod;
    paymentStatus: AdminPaymentStatus;

    totalAmount: number;

    hasAcceptance: boolean;
    reviewRating?: number | null;

    createdAt: string;
    updatedAt: string;
};
