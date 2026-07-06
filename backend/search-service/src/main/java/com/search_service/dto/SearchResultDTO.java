package com.search_service.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SearchResultDTO {
    private Long serviceId;
    private String serviceName;
    private String shortDescription;
    private String thumbnail;

    private Long providerId;
    private String providerName;
    private String providerAvatar;
    private String providerAccountStatus;

    private Long adminCategoryId;
    private String adminCategoryName;

    private BigDecimal ratingAvg;
    private Integer ratingCount;

    private BigDecimal distanceKm;
    private String province;
    private String ward;

    private BigDecimal minPrice;
    private String provinceCode;
    private String communeCode;
}
