package com.payment_service.entity;

import com.payment_service.enums.ProviderPayoutStatus;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "provider_payouts",
    uniqueConstraints = {
        // Mỗi đơn chỉ được trả tiền cho provider đúng 1 lần.
        @UniqueConstraint(
            name = "uk_provider_payouts_booking_id",
            columnNames = {"booking_id"}
        )
    },
    indexes = {
        @Index(
            name = "idx_provider_payouts_provider_id",
            columnList = "provider_id"
        ),
        @Index(
            name = "idx_provider_payouts_status",
            columnList = "status"
        ),
        @Index(
            name = "idx_provider_payouts_payout_code",
            columnList = "payout_code"
        )
    }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProviderPayout {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "payout_id")
    private Long payoutId;

    @Column(name = "payment_id", nullable = false)
    private Long paymentId;

    @Column(name = "booking_id", nullable = false)
    private Long bookingId;

    // provider_id ở đây là profileId của provider (giống bảng payments).
    @Column(name = "provider_id", nullable = false)
    private Long providerId;

    @Column(
        name = "payout_code",
        nullable = false,
        unique = true,
        length = 50
    )
    private String payoutCode;

    // Số tiền khách đã thanh toán cho đơn.
    @Column(
        name = "gross_amount",
        nullable = false,
        precision = 38,
        scale = 2
    )
    private BigDecimal grossAmount;

    // Phí nền tảng. Hiện tại luôn là 0.
    @Builder.Default
    @Column(
        name = "platform_fee",
        nullable = false,
        precision = 38,
        scale = 2
    )
    private BigDecimal platformFee = BigDecimal.ZERO;

    // Số tiền provider thực nhận = gross_amount - platform_fee.
    @Column(
        name = "net_amount",
        nullable = false,
        precision = 38,
        scale = 2
    )
    private BigDecimal netAmount;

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
    private ProviderPayoutStatus status;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @Column(name = "failure_reason", length = 500)
    private String failureReason;
    
    // Hình thức thanh toán của đơn: SEPAY hoặc CASH.
    // Dữ liệu cũ để null (hiểu là SEPAY).
    @Column(name = "payment_method", length = 20)
    private String paymentMethod;

    // Tỷ lệ phí sàn áp dụng lúc tạo khoản (ví dụ 0.1000 = 10%).
    // Lưu lại để đổi phí sau này không làm sai đơn cũ.
    @Column(name = "fee_rate", precision = 7, scale = 4)
    private BigDecimal feeRate;

    @Column(
        name = "created_at",
        nullable = false,
        updatable = false
    )
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}