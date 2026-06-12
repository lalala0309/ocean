package com.search_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class ProviderProfileDTO {

    private Long profileId;
    private Long userId;

    private String providerType;
    private String shopName;
    private String description;

    private String avatarUrl;
    private String coverUrl;
    private String shopPhone;

    private String status;
    private Boolean isOpen;

    private BigDecimal ratingAvg;
    private Integer ratingCount;

    private Long serviceCategoryId;
    private Long registrationRequestId;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}