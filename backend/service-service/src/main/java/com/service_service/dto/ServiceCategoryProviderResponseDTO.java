package com.service_service.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServiceCategoryProviderResponseDTO {
    private Long categoryId;

    private Long parentId; // service_category_id (hình thức kinh doanh)

    private Long providerId; // profile_id của provider

    private String name;

    private String description;

    private Boolean isActive;

    private LocalDateTime createdAt;
}
