package com.provider_service.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ProviderMapInfoDTO {

    private Long profileId;
    private Long userId;

    private String providerType;

    private String shopName;
    private String avatarUrl;

    private BigDecimal ratingAvg;
    private Boolean isOpen;

    private String status;

    private Double longitude;
    private Double latitude;
}