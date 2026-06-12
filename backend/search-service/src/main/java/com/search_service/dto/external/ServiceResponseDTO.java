package com.search_service.dto.external;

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
    private Boolean isActive;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
