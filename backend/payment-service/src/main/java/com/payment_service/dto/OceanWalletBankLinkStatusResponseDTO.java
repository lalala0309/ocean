package com.payment_service.dto;

import com.payment_service.enums.WalletBankLinkStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OceanWalletBankLinkStatusResponseDTO {

    private String linkTokenXid;

    private WalletBankLinkStatus status;

    private String message;
}