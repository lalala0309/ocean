export type AdminRefundStatus =
    | "WAITING_BANK_INFO"
    | "PENDING"
    | "PROCESSING"
    | "COMPLETED"
    | "FAILED";

export type AdminRefundReason =
    | "BOOKING_CANCELLED"
    | "SERVICE_FAILED"
    | "DISPUTE_ACCEPTED"
    | "DUPLICATE_PAYMENT"
    | "OTHER";

export type AdminRefundStatusFilter =
    | "ALL"
    | AdminRefundStatus;

export type AdminRefund = {
    refundId: number;

    refundCode: string;

    paymentId: number;
    paymentCode: string;

    bookingId: number;
    bookingCode: string;

    customerId: number;
    customerName: string;
    customerAvatarUrl?: string | null;

    amount: number;

    reason: AdminRefundReason;
    reasonDetail?: string | null;

    status: AdminRefundStatus;

    bankName?: string | null;
    bankAccountNumber?: string | null;
    bankAccountName?: string | null;

    transferReference?: string | null;

    adminNote?: string | null;

    createdAt: string;
    updatedAt: string;

    processingAt?: string | null;
    completedAt?: string | null;
    failedAt?: string | null;

    failureReason?: string | null;
};
