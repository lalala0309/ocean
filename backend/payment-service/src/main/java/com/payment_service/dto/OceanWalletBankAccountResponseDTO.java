package com.payment_service.dto;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OceanWalletBankAccountResponseDTO {

    private Long bankAccountId;

    private String bankAccountXid;

    private String bankCode;

    private String bankName;

    private String accountNumber;

    private String accountHolderName;

    private Boolean active;

    private LocalDateTime linkedAt;
}