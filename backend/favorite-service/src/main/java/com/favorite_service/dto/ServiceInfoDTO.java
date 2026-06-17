package com.favorite_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class ServiceInfoDTO {
    private Long serviceId;
    private Long parentCategoryId;
    private String parentCategoryName;
    private Long categoryId;
    private Long providerId;
    private String categoryName;
    private String name;
    private String imageUrl;
    private String shortDescription;
    private String description;
}