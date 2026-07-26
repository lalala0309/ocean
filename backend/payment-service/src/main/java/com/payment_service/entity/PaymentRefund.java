package com.payment_service.entity;

import com.payment_service.enums.RefundStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
        name = "payment_refunds",
        indexes = {
                @Index(
                        name = "idx_payment_refunds_payment_id",
                        columnList = "payment_id"
                ),
                @Index(
                        name = "idx_payment_refunds_booking_id",
                        columnList = "booking_id"
                ),
                @Index(
                        name = "idx_payment_refunds_customer_id",
                        columnList = "customer_id"
                ),
                @Index(
                        name = "idx_payment_refunds_status",
                        columnList = "status"
                ),
                @Index(
                        name = "idx_payment_refunds_refund_code",
                        columnList = "refund_code"
                ),
                @Index(
                        name = "idx_payment_refunds_reference_code",
                        columnList = "bank_reference_code"
                )
        }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentRefund {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "refund_id")
    private Long refundId;

    @Column(
            name = "payment_id",
            nullable = false
    )
    private Long paymentId;

    @Column(
            name = "booking_id",
            nullable = false
    )
    private Long bookingId;

    @Column(
            name = "customer_id",
            nullable = false
    )
    private Long customerId;

    @Column(
            name = "refund_code",
            nullable = false,
            unique = true,
            length = 50
    )
    private String refundCode;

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
            name = "status",
            nullable = false,
            length = 30
    )
    private RefundStatus status;

    /**
     * Có thể null khi khách chưa thiết lập
     * tài khoản nhận hoàn tiền trong hồ sơ cá nhân.
     */
    @Column(
            name = "customer_bank_code",
            length = 50
    )
    private String customerBankCode;

    /**
     * Có thể null khi refund đang ở trạng thái
     * WAITING_BANK_INFO.
     */
    @Column(
            name = "customer_account_number",
            length = 50
    )
    private String customerAccountNumber;

    /**
     * Có thể null khi refund đang ở trạng thái
     * WAITING_BANK_INFO.
     */
    @Column(
            name = "customer_account_name",
            length = 150
    )
    private String customerAccountName;

    @Column(
            name = "bank_transaction_id",
            length = 100
    )
    private String bankTransactionId;

    @Column(
            name = "bank_reference_code",
            length = 100
    )
    private String bankReferenceCode;

    @Column(
            name = "processed_at"
    )
    private LocalDateTime processedAt;

    @Column(
            name = "completed_at"
    )
    private LocalDateTime completedAt;

    @Column(
            name = "failure_reason",
            length = 500
    )
    private String failureReason;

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
}