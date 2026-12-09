package com.recommendation_service.dto;

import java.math.BigDecimal;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class HomeDiscoveryDTO {

    private List<ServiceItem> services;

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class ServiceItem {

        private Long serviceId;

        private String serviceName;

        private String shortDescription;

        private String thumbnail;

        private Long providerId;

        private String providerName;

        private String providerAvatar;

        private String providerAccountStatus;

        private Boolean currentOpen;

        private String adminCategoryName;

        private BigDecimal minPrice;

        private BigDecimal originalMinPrice;

        private BigDecimal ratingAvg;

        private Long ratingCount;

        private Long bookingCount;

        private String provinceCode;

        private String communeCode;
    }
}