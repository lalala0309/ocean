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

    // ===== STATISTICS =====

    private Long bookingCount;
    private Long ratingCount;
    private Long ratingSum;
    private BigDecimal ratingAvg;

    private Long rating1Count;
    private Long rating2Count;
    private Long rating3Count;
    private Long rating4Count;
    private Long rating5Count;

    private Boolean isActive;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
