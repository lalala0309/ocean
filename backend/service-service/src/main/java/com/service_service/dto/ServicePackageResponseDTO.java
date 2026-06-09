package com.service_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ServicePackageResponseDTO {
    private Long packageId;
    private Long serviceId;
    private String serviceName;
    private String name;
    private String description;
    private BigDecimal basePrice;
    private Integer durationMinutes;
    private String unit;
    private Boolean isActive;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
