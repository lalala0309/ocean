package com.chatbot_service.dto;

import java.math.BigDecimal;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ProviderPublicSearchDTO {

    private Long profileId;
    private Long userId;
    private Long serviceCategoryId;

    private String shopName;
    private String description;
    private String avatarUrl;
    private String coverUrl;
    private String phone;

    private Boolean isOpen;
    private BigDecimal ratingAvg;
    private Integer ratingCount;
}