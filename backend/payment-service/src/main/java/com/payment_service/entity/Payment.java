
package com.payment_service.entity;

import com.payment_service.enums.PaymentMethod;
import com.payment_service.enums.PaymentStatus;

import jakarta.persistence.*;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "payments",
        indexes = {
                @Index(
                        name = "idx_payments_booking_id",
                        columnList = "booking_id"
                ),
                @Index(
                        name = "idx_payments_customer_id",
                        columnList = "customer_id"
                ),
                @Index(
                        name = "idx_payments_provider_id",
                        columnList = "provider_id"
                ),
                @Index(
                        name = "idx_payments_status",
                        columnList = "status"
                ),
                @Index(
                        name = "idx_payments_expired_at",
                        columnList = "expired_at"
                ),
                @Index(
                        name = "idx_payments_booking_sync",
                        columnList = "booking_sync_pending,status"
                )
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Payment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "payment_id")
    private Long paymentId;

    @Column(name = "booking_id", nullable = false)
    private Long bookingId;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Column(name = "provider_id", nullable = false)
    private Long providerId;

    @Column(
            name = "payment_code",
            nullable = false,
            unique = true,
            length = 50
    )
    private String paymentCode;

    @Column(
            name = "amount",
            nullable = false,
            precision = 38,
            scale = 2
    )
    private BigDecimal amount;

    @Column(
            name = "currency",
            nullable = false,
            length = 10
    )
    private String currency;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "payment_method",
            nullable = false,
            length = 20
    )
    private PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 30
    )
    private PaymentStatus status;

    @Column(
            name = "bank_transaction_id",
            length = 100
    )
    private String bankTransactionId;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "expired_at")
    private LocalDateTime expiredAt;

    @Column(
            name = "created_at",
            nullable = false,
            updatable = false
    )
    private LocalDateTime createdAt;

    @Column(
            name = "updated_at",
            nullable = false
    )
    private LocalDateTime updatedAt;

    // =====================================================
    // BOOKING SYNCHRONIZATION
    // =====================================================

    @Builder.Default
    @Column(
            name = "booking_sync_pending",
            nullable = false
    )
    private Boolean bookingSyncPending = false;

    @Column(name = "booking_synced_at")
    private LocalDateTime bookingSyncedAt;
}
