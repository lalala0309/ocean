package com.service_service.dto;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ServiceCategoryResponseDTO {

    private Long categoryId;

    private String name;

    private Boolean isActive;

    private Long parentId;

    private String parentName;
}