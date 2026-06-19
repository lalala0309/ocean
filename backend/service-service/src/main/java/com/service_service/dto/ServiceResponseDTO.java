package com.service_service.dto;

import java.time.LocalDateTime;
import java.util.List;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServiceResponseDTO {
    private Long serviceId;
    private Long categoryId;
    private Long providerId;


    private Long parentCategoryId;
    private String parentCategoryName;

    private String categoryName;

    private String name;

    private String imageUrl;

    private List<ServiceImageDTO> images;

    private String shortDescription;
    private String description;
    private String steps;
    private String notes;
    private String policy;
    private String condition;

    private Boolean isActive;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
