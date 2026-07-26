package com.payment_service.enums;

public enum WebhookProcessingStatus {
    RECEIVED,
    PROCESSED,
    FAILED,
    DUPLICATE,
    UNMATCHED,
    IGNORED
}