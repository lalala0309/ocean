package com.payment_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.payment_service.enums.WalletTransactionSource;
import com.payment_service.enums.WalletTransactionStatus;
import com.payment_service.enums.WalletTransactionType;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "ocean_wallet_transaction",
        indexes = {
                @Index(
                        name = "idx_ocean_wallet_transaction_wallet",
                        columnList = "wallet_id"
                ),
                @Index(
                        name = "idx_ocean_wallet_transaction_reference",
                        columnList = "reference_code"
                )
        },
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_ocean_wallet_external_transaction",
                        columnNames = "external_transaction_id"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OceanWalletTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "transaction_id")
    private Long transactionId;

    /**
     * Ví thực hiện giao dịch.
     */
    @Column(
            name = "wallet_id",
            nullable = false
    )
    private Long walletId;

    /**
     * Loại giao dịch:
     * TOP_UP, WITHDRAW, REFUND,...
     */
    @Enumerated(EnumType.STRING)
    @Column(
            name = "transaction_type",
            nullable = false,
            length = 30
    )
    private WalletTransactionType transactionType;

    /**
     * Nguồn phát sinh giao dịch.
     */
    @Enumerated(EnumType.STRING)
    @Column(
            name = "source",
            nullable = false,
            length = 30
    )
    private WalletTransactionSource source;

    /**
     * Trạng thái giao dịch.
     */
    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 20
    )
    private WalletTransactionStatus status;

    /**
     * Số tiền giao dịch.
     */
    @Column(
            name = "amount",
            nullable = false,
            precision = 19,
            scale = 2
    )
    private BigDecimal amount;

    /**
     * Số dư trước khi giao dịch.
     */
    @Column(
            name = "balance_before",
            precision = 19,
            scale = 2
    )
    private BigDecimal balanceBefore;

    /**
     * Số dư sau giao dịch.
     */
    @Column(
            name = "balance_after",
            precision = 19,
            scale = 2
    )
    private BigDecimal balanceAfter;

    /**
     * Mã tham chiếu do Ocean tạo.
     */
    @Column(
            name = "reference_code",
            length = 150
    )
    private String referenceCode;

    /**
     * ID giao dịch bên hệ thống ngoài,
     * ví dụ transaction_id của SePay.
     *
     * UNIQUE để chống IPN bị xử lý hai lần.
     */
    @Column(
            name = "external_transaction_id",
            length = 150
    )
    private String externalTransactionId;

    @Column(
            name = "description",
            length = 500
    )
    private String description;

    @Column(
            name = "created_at",
            nullable = false
    )
    private LocalDateTime createdAt;

    @Column(
            name = "completed_at"
    )
    private LocalDateTime completedAt;

    @PrePersist
    public void onCreate() {

        if (createdAt == null) {
            createdAt =
                    LocalDateTime.now();
        }
    }
}