package com.payment_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.payment_service.enums.WalletTransactionStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OceanWalletWithdrawResponseDTO {

    private Long transactionId;

    private BigDecimal amount;

    private WalletTransactionStatus status;

    private String referenceCode;

    private Long bankAccountId;

    private String bankCode;

    private String bankName;

    private String accountNumber;

    private String accountHolderName;

    private BigDecimal balanceBefore;

    private BigDecimal balanceAfter;

    private LocalDateTime createdAt;

    private LocalDateTime completedAt;
}