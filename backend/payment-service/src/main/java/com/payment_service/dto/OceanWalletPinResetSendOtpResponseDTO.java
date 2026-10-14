package com.payment_service.dto;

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
public class OceanWalletPinResetSendOtpResponseDTO {

    private String email;

    private Integer expiresInSeconds;

    private String message;
}