package com.service_service.dto;

import lombok.Data;

@Data
public class ServiceCategoryRequestDTO {

    private String name;

    private Long parentId;
}