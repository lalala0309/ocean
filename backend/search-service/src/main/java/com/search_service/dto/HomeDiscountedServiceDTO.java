package com.search_service.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HomeDiscountedServiceDTO {

    private Long serviceId;
    private Long providerId;
    private Long categoryId;

    private String serviceName;
    private String categoryName;
    private String serviceImage;
    private String shortDescription;

    private Long serviceBookingCount;
    private Long serviceRatingCount;
    private BigDecimal serviceRatingAvg;

    private Boolean hasDiscount;
    private String discountScope;
    private String discountType;
    private BigDecimal discountValue;
    private BigDecimal originalMinPrice;
    private BigDecimal discountedMinPrice;

    private String providerName;
    private String providerAvatar;
    private String providerPhone;
    private String providerStatus;
    private Boolean providerOpen;
    private BigDecimal providerRatingAvg;
    private Integer providerRatingCount;

    private String provinceCode;
    private String communeCode;
    private String addressText;
    private OffsetDateTime discountEndAt;
}
