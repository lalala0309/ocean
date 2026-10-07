package com.payment_service.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OceanWalletBankUnlinkResponseDTO {

    private Long bankAccountId;

    private String linkTokenXid;

    private String hostedLinkUrl;

    private String expiresAt;
}