package com.payment_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.payment_service.entity.PaymentWebhookEvent;
import com.payment_service.enums.WebhookProcessingStatus;

public interface PaymentWebhookEventRepository
        extends JpaRepository<PaymentWebhookEvent, Long> {

    boolean existsByBankTransactionIdAndProcessingStatus(
            String bankTransactionId,
            WebhookProcessingStatus processingStatus
    );
}