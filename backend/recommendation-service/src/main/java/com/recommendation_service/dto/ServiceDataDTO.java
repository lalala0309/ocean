package com.recommendation_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ServiceDataDTO {
    private Integer serviceId;
    private String serviceName;
    private String description;
    private String categoryName;
    private String providerName;
    private String packageText;
}