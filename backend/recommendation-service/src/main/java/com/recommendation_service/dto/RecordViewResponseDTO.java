package com.recommendation_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class RecordViewResponseDTO {

    private boolean recorded;

    private String message;
}