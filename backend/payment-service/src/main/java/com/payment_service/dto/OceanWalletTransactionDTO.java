package com.payment_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.payment_service.enums.WalletTransactionSource;
import com.payment_service.enums.WalletTransactionStatus;
import com.payment_service.enums.WalletTransactionType;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OceanWalletTransactionDTO {

    private Long transactionId;

    private WalletTransactionType transactionType;

    private WalletTransactionSource source;

    private BigDecimal amount;

    private WalletTransactionStatus status;

    /*
     * Balance trước/sau.
     */
    private BigDecimal balanceBefore;

    private BigDecimal balanceAfter;

    /*
     * Reference.
     */
    private String referenceCode;

    private String externalTransactionId;

    /*
     * =========================================================
     * NGÂN HÀNG
     * =========================================================
     *
     * Có dữ liệu chủ yếu với WITHDRAW.
     */
    private String bankCode;

    private String bankName;

    private String accountNumber;

    private String accountHolderName;

    /*
     * Mô tả.
     */
    private String description;

    private LocalDateTime createdAt;

    private LocalDateTime completedAt;
}