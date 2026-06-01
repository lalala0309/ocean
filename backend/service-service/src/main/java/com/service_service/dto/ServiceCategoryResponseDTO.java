package com.service_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ServiceCategoryResponseDTO {
    private Long categoryId;
    private String name;

    @JsonProperty("isActive")
    private Boolean isActive;
    private Long parentId;
    private String parentName;
}