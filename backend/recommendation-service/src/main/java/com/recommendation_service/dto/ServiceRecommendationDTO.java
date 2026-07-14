package com.recommendation_service.dto;

import lombok.Data;
import java.math.BigDecimal;
import java.util.List;

@Data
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
    public static class PackageDTO {
        private Long packageId;
        private String packageName;
        private String packageDescription;
        private BigDecimal price;
    }
}