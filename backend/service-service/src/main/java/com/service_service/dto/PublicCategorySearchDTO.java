package com.service_service.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PublicCategorySearchDTO {

    private Long categoryId;
    private String name;
    private String description;
    private Boolean isActive;

    private Long parentId;
    private String parentName;

    private Long providerId;
}