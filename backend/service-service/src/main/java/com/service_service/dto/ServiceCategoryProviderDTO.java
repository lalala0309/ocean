package com.service_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServiceCategoryProviderDTO {
    private Long categoryId;
    private Long providerId;
    private Long parentId;
    private String name;
}
