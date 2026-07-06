package com.provider_service.dto.chat;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class ProviderChatInfoResponseDTO {

    private Long providerId;
    private Long ownerUserId;
    private String providerType;
    private String shopName;
    private String avatarUrl;
    private String status;
    private Boolean open;
    private String description;
    private Long serviceCategoryId;
    private String serviceCategoryName;
    private String phone;
    private BigDecimal ratingAvg;
    private Integer ratingCount;
    private String fullAddress;
    private String email;
}
