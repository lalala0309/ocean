package com.provider_service.dto;

import lombok.Data;

@Data
public class CreateProviderOwnerResponseDTO {
    private Long authId;
    private String email;
    private String roleName;
}