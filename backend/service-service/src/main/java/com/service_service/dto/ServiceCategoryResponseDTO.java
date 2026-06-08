package com.service_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class ServiceCategoryResponseDTO {

    private Long categoryId;
    private String name;
    private String description;

    @JsonProperty("isActive")
    private Boolean isActive;

    private Long parentId;
    private String parentName;

    private Long partnerCount; // thêm dòng này
}