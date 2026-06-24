package com.search_service.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class ProviderSearchItemDTO {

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

    private String provinceCode;
    private String communeCode;
    private String addressText;
}
