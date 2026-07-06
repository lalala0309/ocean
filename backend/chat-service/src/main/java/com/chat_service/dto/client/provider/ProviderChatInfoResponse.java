package com.chat_service.dto.client.provider;

import java.math.BigDecimal;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ProviderChatInfoResponse {

    private Long providerId;
    private Long ownerUserId;
    private String providerType;
    private String shopName;
    private String avatarUrl;
    private String status;
    private Boolean open;
    private String phone;
    private BigDecimal ratingAvg;
    private Integer ratingCount;
    private String fullAddress;
    private String email;
    private String description;
    private Long serviceCategoryId;
    private String serviceCategoryName;
}
