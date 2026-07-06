package com.search_service.dto.external;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class ProviderProfileResponseDTO {
    private Long profileId;
    private Long userId;
    private String providerType;
    private String shopName;
    private String description;
    private String avatarUrl;
    private String coverUrl;
    private String shopPhone;
    private String status;
    private String accountStatus;
    private Boolean isOpen;
    private BigDecimal ratingAvg;
    private Integer ratingCount;
    private Long serviceCategoryId;
}
