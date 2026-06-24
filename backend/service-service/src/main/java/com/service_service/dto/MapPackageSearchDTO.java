package com.service_service.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
public class MapPackageSearchDTO {

    private Long packageId;
    private Long serviceId;
    private Long providerId;

    private String packageName;
    private String serviceName;
    private String serviceImageUrl;

    private BigDecimal basePrice;
    private Long categoryId;
}