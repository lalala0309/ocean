package com.service_service.dto;

import lombok.Data;

@Data
public class ServiceRequestDTO {
    private Long categoryId; // FK → service_categories.category_id
    private String name;
    private String shortDescription;
    private String description;
    private String steps;
    private String notes;
    private String policy;
    private String condition;
    private Boolean isActive;
}
