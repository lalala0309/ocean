package com.chatbot_service.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class ProviderResponseDTO {
    private Long profileId;
    private Long userId;
    private String shopName;
    private String description;
    private String avatarUrl;
    private String coverUrl;
    private String shopPhone;
    private Boolean isOpen;
    private BigDecimal ratingAvg;
    private Integer ratingCount;
    private String serviceCategoryName;
}