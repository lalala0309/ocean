package com.service_service.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PublicPackageSearchDTO {

    private Long packageId;
    private String name;
    private String description;
    private BigDecimal basePrice;
    private Integer durationMinutes;
    private String unit;

    private Long providerId;

    private Long serviceId;
    private String serviceName;
    private String serviceDescription;
    private String serviceImageUrl;

    private Long categoryId;
    private String categoryName;
    private Long categoryProviderId;

    private Long parentCategoryId;
    private String parentCategoryName;

    private String imageUrl;

    /*
     * Thống kê của service.
     */
    private Long serviceBookingCount;
    private Long serviceRatingCount;
    private BigDecimal serviceRatingAvg;
}
