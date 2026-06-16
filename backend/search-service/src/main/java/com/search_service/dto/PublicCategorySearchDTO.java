package com.search_service.dto;

import lombok.Data;

@Data
public class PublicCategorySearchDTO {

    private Long categoryId;
    private String name;
    private String description;
    private Boolean isActive;

    private Long parentId;
    private String parentName;

    private Long providerId;
}