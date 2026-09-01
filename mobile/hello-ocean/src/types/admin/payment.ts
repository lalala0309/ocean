export type AdminPaymentMethod =
    | "ONLINE"
    | "COD";

export type AdminPaymentStatus =
    | "UNPAID"
    | "PENDING"
    | "PAID"
    | "FAILED"
    | "REFUNDING"
    | "REFUNDED";

export type AdminPayment = {
    paymentId: number;

    paymentCode: string;

    bookingId: number;
    bookingCode: string;

    customerId: number;
    customerName: string;
    customerAvatarUrl?: string | null;

    paymentMethod: AdminPaymentMethod;
    paymentStatus: AdminPaymentStatus;

    amount: number;

    bankTransactionId?: string | null;

    createdAt: string;
    paidAt?: string | null;
    updatedAt: string;
};

export type AdminPaymentStatusFilter =
    | "ALL"
    | AdminPaymentStatus;

export type AdminPaymentMethodFilter =
    | "ALL"
    | AdminPaymentMethod;
