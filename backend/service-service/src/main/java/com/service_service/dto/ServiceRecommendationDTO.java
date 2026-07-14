package com.service_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ServiceRecommendationDTO {

    private Long serviceId;
    private String serviceName;
    private String description;

    private Long categoryId;
    private String categoryName;

    private Long providerId;

    private String imageUrl;

    private Long bookingCount;
    private Long ratingCount;
    private BigDecimal ratingAvg;

    private List<PackageDTO> packages;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PackageDTO {
        private Long packageId;
        private String packageName;
        private String packageDescription;
        private BigDecimal price;
    }
}