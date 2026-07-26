package com.recommendation_service.dto;

import lombok.Data;

@Data
public class RecordViewRequestDTO {

    private Long userId;

    private Long serviceId;
}