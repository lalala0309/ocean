package com.auth_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class CreateProviderOwnerResponseDTO {
    private Long authId;
    private String email;
    private String roleName;
}