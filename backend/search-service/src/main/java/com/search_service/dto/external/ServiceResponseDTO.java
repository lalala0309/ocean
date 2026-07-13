package com.search_service.dto.external;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class ServiceResponseDTO {

    private Long serviceId;
    private Long providerId;

    private Long categoryId;
    private String categoryName;

    private String name;
    private String imageUrl;

    private String shortDescription;
    private String description;

    /*
     * Thống kê của chính dịch vụ.
     */
    private Long bookingCount;
    private Long ratingCount;
    private BigDecimal ratingAvg;

    private Boolean isActive;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
