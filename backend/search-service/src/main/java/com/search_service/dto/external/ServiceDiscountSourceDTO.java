package com.search_service.dto.external;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ServiceDiscountSourceDTO {

    private Long serviceId;
    private Long providerId;
    private Long categoryId;

    private String serviceName;
    private String categoryName;

    private String imageUrl;
    private String shortDescription;

    private Long bookingCount;
    private Long ratingCount;
    private BigDecimal ratingAvg;

    private Boolean hasDiscount;

    private String discountScope;
    private String discountType;
    private BigDecimal discountValue;

    private BigDecimal originalMinPrice;
    private BigDecimal discountedMinPrice;
}
