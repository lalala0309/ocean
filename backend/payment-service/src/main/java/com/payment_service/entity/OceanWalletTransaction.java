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

    /*
     * =========================================================
     * ID
     * =========================================================
     */
    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    @Column(
            name = "transaction_id"
    )
    private Long transactionId;

    /*
     * =========================================================
     * WALLET
     * =========================================================
     */
    @Column(
            name = "wallet_id",
            nullable = false
    )
    private Long walletId;

    /*
     * =========================================================
     * LOẠI GIAO DỊCH
     * =========================================================
     *
     * TOP_UP
     * WITHDRAW
     * PAYMENT
     * REFUND
     * RECEIVE
     * ADJUSTMENT
     */
    @Enumerated(
            EnumType.STRING
    )
    @Column(
            name = "transaction_type",
            nullable = false,
            length = 30
    )
    private WalletTransactionType transactionType;

    /*
     * =========================================================
     * NGUỒN GIAO DỊCH
     * =========================================================
     */
    @Enumerated(
            EnumType.STRING
    )
    @Column(
            name = "source",
            nullable = false,
            length = 30
    )
    private WalletTransactionSource source;

    /*
     * =========================================================
     * TRẠNG THÁI
     * =========================================================
     */
    @Enumerated(
            EnumType.STRING
    )
    @Column(
            name = "status",
            nullable = false,
            length = 20
    )
    private WalletTransactionStatus status;

    /*
     * =========================================================
     * SỐ TIỀN
     * =========================================================
     */
    @Column(
            name = "amount",
            nullable = false,
            precision = 19,
            scale = 2
    )
    private BigDecimal amount;

    /*
     * =========================================================
     * BALANCE TRƯỚC GIAO DỊCH
     * =========================================================
     */
    @Column(
            name = "balance_before",
            precision = 19,
            scale = 2
    )
    private BigDecimal balanceBefore;

    /*
     * =========================================================
     * BALANCE SAU GIAO DỊCH
     * =========================================================
     */
    @Column(
            name = "balance_after",
            precision = 19,
            scale = 2
    )
    private BigDecimal balanceAfter;

    /*
     * =========================================================
     * REFERENCE CODE
     * =========================================================
     *
     * Ví dụ:
     *
     * TOP UP:
     * OTPA1E06A7196
     *
     * WITHDRAW:
     * OWD7A45BC123A
     */
    @Column(
            name = "reference_code",
            length = 150
    )
    private String referenceCode;

    /*
     * =========================================================
     * EXTERNAL TRANSACTION ID
     * =========================================================
     *
     * ID giao dịch bên hệ thống ngoài.
     *
     * UNIQUE để chống xử lý webhook/IPN trùng.
     */
    @Column(
            name = "external_transaction_id",
            length = 150
    )
    private String externalTransactionId;

    /*
     * =========================================================
     * SNAPSHOT TÀI KHOẢN NGÂN HÀNG
     * =========================================================
     *
     * Chủ yếu dùng cho WITHDRAW.
     *
     * Không chỉ lưu bankAccountId vì sau này user có thể
     * hủy liên kết ngân hàng nhưng lịch sử giao dịch
     * vẫn phải hiển thị đúng thông tin lúc giao dịch xảy ra.
     */

    @Column(
            name = "bank_account_id"
    )
    private Long bankAccountId;

    @Column(
            name = "bank_code",
            length = 50
    )
    private String bankCode;

    @Column(
            name = "bank_name",
            length = 150
    )
    private String bankName;

    @Column(
            name = "account_number",
            length = 50
    )
    private String accountNumber;

    @Column(
            name = "account_holder_name",
            length = 150
    )
    private String accountHolderName;

    /*
     * =========================================================
     * DESCRIPTION
     * =========================================================
     */
    @Column(
            name = "description",
            length = 500
    )
    private String description;

    /*
     * =========================================================
     * CREATED AT
     * =========================================================
     */
    @Column(
            name = "created_at",
            nullable = false
    )
    private LocalDateTime createdAt;

    /*
     * =========================================================
     * COMPLETED AT
     * =========================================================
     */
    @Column(
            name = "completed_at"
    )
    private LocalDateTime completedAt;

    /*
     * =========================================================
     * PRE PERSIST
     * =========================================================
     */
    @PrePersist
    public void onCreate() {

        if (
                createdAt == null
        ) {
            createdAt =
                    LocalDateTime.now();
        }
    }
    @Column(
        name = "bank_account_xid",
        length = 100
        )
        private String bankAccountXid;
}