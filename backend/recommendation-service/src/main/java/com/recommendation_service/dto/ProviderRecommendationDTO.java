package com.recommendation_service.dto;

import lombok.Data;

@Data
public class ProviderRecommendationDTO {

    private Long profileId;
    private Long userId;
    private Long serviceCategoryId;

    private String shopName;
    private String description;
    private String avatarUrl;
    private String coverUrl;
    private String phone;
    private String status;
    private Boolean isOpen;

    private Double ratingAvg;
    private Integer ratingCount;

    private String provinceCode;
    private String communeCode;
    private String addressText;
}