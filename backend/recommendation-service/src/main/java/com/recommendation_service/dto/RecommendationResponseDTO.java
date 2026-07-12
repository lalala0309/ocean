package com.recommendation_service.dto;

import lombok.Data;
import java.math.BigDecimal;

@Data
public class RecommendationResponseDTO {
    private Long serviceId;
    private String serviceName;
    private String description;
    private String categoryName;
    private Long providerId;
    private String providerName;
    private String providerAvatarUrl;
    private String providerStatus;
    private Boolean providerOpen;
    private String imageUrl;
    private BigDecimal lowestPrice;
    private Double score;
    private String reasonType;
}