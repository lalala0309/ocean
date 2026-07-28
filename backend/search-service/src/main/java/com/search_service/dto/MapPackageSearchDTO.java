package com.search_service.dto;

import java.math.BigDecimal;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class MapPackageSearchDTO {

    private Long packageId;
    private Long serviceId;
    private Long providerId;

    private String packageName;
    private String serviceName;
    private String serviceImageUrl;
    private Long serviceCategoryId;

    private BigDecimal basePrice;
    private Long categoryId;
}