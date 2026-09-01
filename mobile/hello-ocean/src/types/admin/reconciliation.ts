export type AdminReconciliationStatus =
    | "MATCHED"
    | "AMOUNT_MISMATCH"
    | "UNMATCHED"
    | "DUPLICATE"
    | "NEED_REVIEW";

export type AdminReconciliationStatusFilter =
    | "ALL"
    | AdminReconciliationStatus;

export type AdminReconciliation = {
    reconciliationId: number;

    reconciliationCode: string;

    status: AdminReconciliationStatus;

    paymentId?: number | null;
    paymentCode?: string | null;

    bookingId?: number | null;
    bookingCode?: string | null;

    webhookEventId?: number | null;

    bankTransactionId?: string | null;

    systemAmount?: number | null;
    bankAmount?: number | null;

    differenceAmount: number;

    description?: string | null;

    createdAt: string;
    checkedAt?: string | null;
};
