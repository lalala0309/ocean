package com.chatbot_service.dto;

import java.math.BigDecimal;

import lombok.Data;

@Data
public class ServicePackageResponseDTO {
    private Long packageId;
    private Long serviceId;

    private String serviceName;
    private String packageName;
    private String name;

    private String description;

    private BigDecimal price;
    private BigDecimal basePrice;

    private Integer durationMinutes;
}