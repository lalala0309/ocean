package com.payment_service.dto;

import java.math.BigDecimal;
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
public class OceanWalletResponseDTO {

    private Long walletId;

    private BigDecimal balance;

    private WalletStatus status;

    private Boolean activated;

    private String fullName;

    private LocalDateTime activatedAt;
}