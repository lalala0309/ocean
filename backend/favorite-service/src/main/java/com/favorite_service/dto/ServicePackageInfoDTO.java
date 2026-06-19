package com.favorite_service.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class ServicePackageInfoDTO {
    private Long packageId;
    private String name;
    private BigDecimal basePrice;
    private Integer durationMinutes;
}