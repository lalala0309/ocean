package com.search_service.dto.external;

import lombok.Data;

@Data
public class ServiceCategoryProviderDTO {
    private Long categoryId;
    private Long providerId;
    private Long parentId;
    private String name;
}
