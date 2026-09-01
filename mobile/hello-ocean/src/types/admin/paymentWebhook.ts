export type AdminPaymentWebhookStatus =
    | "RECEIVED"
    | "PROCESSED"
    | "DUPLICATE"
    | "UNMATCHED"
    | "FAILED";

export type AdminPaymentWebhook = {
    webhookEventId: number;

    status: AdminPaymentWebhookStatus;

    bankTransactionId: string;

    referenceCode?: string | null;

    paymentCode?: string | null;

    amount: number;

    transferContent: string;

    bankName?: string | null;

    accountNumber?: string | null;

    transactionTime: string;

    receivedAt: string;

    processedAt?: string | null;

    paymentId?: number | null;

    bookingId?: number | null;

    errorMessage?: string | null;
};

export type AdminPaymentWebhookStatusFilter =
    | "ALL"
    | AdminPaymentWebhookStatus;
