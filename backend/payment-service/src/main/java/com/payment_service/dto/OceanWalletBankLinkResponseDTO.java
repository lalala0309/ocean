package com.payment_service.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class OceanWalletBankLinkResponseDTO {

    private String linkTokenXid;
    private String hostedLinkUrl;
    private String expiresAt;
}