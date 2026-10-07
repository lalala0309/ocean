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

    private String referenceCode;

    private String externalTransactionId;

    private LocalDateTime createdAt;
}