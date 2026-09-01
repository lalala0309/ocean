export type AdminModerationContentType =
    | "TEXT"
    | "IMAGE";

export type AdminModerationSource =
    | "CHAT"
    | "REVIEW"
    | "SERVICE"
    | "PROFILE";

export type AdminModerationStatus =
    | "PENDING"
    | "NEED_REVIEW"
    | "APPROVED"
    | "BLOCKED";

export type AdminModerationSeverity =
    | "LOW"
    | "MEDIUM"
    | "HIGH";

export type AdminModerationDetectionType =
    | "AI"
    | "RULE"
    | "REPORT";

export type AdminModerationStatusFilter =
    | "ALL"
    | AdminModerationStatus;

export type AdminModerationContentTypeFilter =
    | "ALL"
    | AdminModerationContentType;

export type AdminModerationItem = {
    moderationId: number;

    contentType: AdminModerationContentType;
    source: AdminModerationSource;

    status: AdminModerationStatus;
    severity: AdminModerationSeverity;

    detectionType: AdminModerationDetectionType;

    contentText?: string | null;
    imageUrl?: string | null;

    reason: string;

    detectedKeywords?: string[];

    confidence?: number | null;

    userId?: number | null;
    userName?: string | null;

    providerId?: number | null;
    providerName?: string | null;

    sourceId?: number | null;

    createdAt: string;
    reviewedAt?: string | null;

    reviewedBy?: string | null;

    adminNote?: string | null;
};
