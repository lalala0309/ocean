package com.payment_service.dto;

import java.time.LocalDateTime;

import com.payment_service.enums.WalletStatus;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OceanWalletActivationResponseDTO {

    private Long walletId;

    private WalletStatus status;

    private Boolean activated;

    private LocalDateTime activatedAt;

    private String message;
}