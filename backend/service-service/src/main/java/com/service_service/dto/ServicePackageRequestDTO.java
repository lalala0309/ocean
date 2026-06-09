package com.service_service.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class ServicePackageRequestDTO {
    private Long serviceId;
    private String name;
    private String description;
    private BigDecimal basePrice;
    private Integer durationMinutes;
    private String unit;
    private Boolean isActive;
}
