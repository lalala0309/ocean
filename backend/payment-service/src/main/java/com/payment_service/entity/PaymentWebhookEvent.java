package com.payment_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.payment_service.enums.WebhookProcessingStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "payment_webhook_events")
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentWebhookEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "webhook_event_id")
    private Long webhookEventId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "payment_id")
    private Payment payment;

    @Column(
            name = "gateway_name",
            nullable = false,
            length = 30
    )
    private String gatewayName;

    @Column(
            name = "gateway_event_id",
            length = 100
    )
    private String gatewayEventId;

    @Column(
            name = "bank_transaction_id",
            length = 100
    )
    private String bankTransactionId;

    @Column(
            name = "transfer_content",
            length = 255
    )
    private String transferContent;

    @Column(
            name = "transfer_amount",
            precision = 38,
            scale = 2
    )
    private BigDecimal transferAmount;

    @Column(
            name = "payload",
            nullable = false,
            columnDefinition = "json"
    )
    private String payload;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "processing_status",
            nullable = false,
            length = 30
    )
    private WebhookProcessingStatus processingStatus;

    @Column(
            name = "error_message",
            columnDefinition = "text"
    )
    private String errorMessage;

    @Column(
            name = "received_at",
            nullable = false
    )
    private LocalDateTime receivedAt;

    @Column(name = "processed_at")
    private LocalDateTime processedAt;
}