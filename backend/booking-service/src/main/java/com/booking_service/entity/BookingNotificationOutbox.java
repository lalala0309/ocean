package com.booking_service.entity;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;


@Entity
@Table(
        name = "booking_notification_outbox"
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingNotificationOutbox {

    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    @Column(
            name = "outbox_id"
    )
    private Long outboxId;


    @Column(
            name = "event_id",
            nullable = false,
            unique = true,
            length = 36
    )
    private String eventId;


    @Column(
            name = "dedup_key",
            nullable = false,
            unique = true,
            length = 255
    )
    private String dedupKey;


    @Column(
            name = "booking_id",
            nullable = false
    )
    private Long bookingId;


    @Column(
            name = "recipient_user_id",
            nullable = false
    )
    private Long recipientUserId;


    @Column(
            name = "event_type",
            nullable = false,
            length = 80
    )
    private String eventType;


    @Column(
            name = "occurred_at",
            nullable = false
    )
    private LocalDateTime occurredAt;


    @Column(
            name = "available_at",
            nullable = false
    )
    private LocalDateTime availableAt;


    @JdbcTypeCode(
            SqlTypes.JSON
    )
    @Column(
            name = "payload",
            columnDefinition = "json"
    )
    @Builder.Default
    private Map<String, Object> payload =
            new HashMap<>();


    @Enumerated(
            EnumType.STRING
    )
    @Column(
            name = "status",
            nullable = false,
            length = 20
    )
    @Builder.Default
    private OutboxStatus status =
            OutboxStatus.PENDING;


    @Column(
            name = "attempt_count",
            nullable = false
    )
    @Builder.Default
    private Integer attemptCount = 0;


    @Column(
            name = "next_retry_at"
    )
    private LocalDateTime nextRetryAt;


    @Column(
            name = "locked_at"
    )
    private LocalDateTime lockedAt;


    @Column(
            name = "processed_at"
    )
    private LocalDateTime processedAt;


    @Column(
            name = "last_error",
            length = 1000
    )
    private String lastError;


    @Column(
            name = "created_at",
            nullable = false
    )
    private LocalDateTime createdAt;


    @PrePersist
    public void prePersist() {

        LocalDateTime now =
                LocalDateTime.now();

        if (createdAt == null) {
            createdAt = now;
        }

        if (occurredAt == null) {
            occurredAt = now;
        }

        if (availableAt == null) {
            availableAt = now;
        }

        if (status == null) {
            status =
                    OutboxStatus.PENDING;
        }

        if (attemptCount == null) {
            attemptCount = 0;
        }

        if (payload == null) {
            payload =
                    new HashMap<>();
        }
    }
}