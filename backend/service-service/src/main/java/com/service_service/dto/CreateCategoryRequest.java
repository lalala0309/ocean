package com.service_service.dto;

import lombok.Data;

@Data
public class CreateCategoryRequest {
    private Long providerId; // profile_id của provider
    private Long parentId; // service_category_id (hình thức kinh doanh)
    private String name;
    private String description;
}
