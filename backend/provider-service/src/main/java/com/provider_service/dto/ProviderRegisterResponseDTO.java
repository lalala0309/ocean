package com.provider_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class ProviderRegisterResponseDTO {
    private Long requestId;
    private Long ownerAuthId;
    private String status;
    private String message;
}