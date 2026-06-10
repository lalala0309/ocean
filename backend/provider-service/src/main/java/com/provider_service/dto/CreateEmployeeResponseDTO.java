package com.provider_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class CreateEmployeeResponseDTO {
    private Long authId;
    private String message;
}