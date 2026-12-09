package com.service_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ServiceSearchDetailDTO {

    private Long serviceId;
    private Long categoryId;
    private Long providerId;

    private String categoryName;
    private String name;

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

    private LocalDateTime discountEndAt;

    private Boolean isActive;
}