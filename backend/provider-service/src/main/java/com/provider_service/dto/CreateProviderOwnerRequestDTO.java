package com.provider_service.dto;

import java.time.LocalDate;

import lombok.Data;

@Data
public class CreateProviderOwnerRequestDTO {
    private String fullName;
    private String email;
    private String phone;
    private String password;
    private Boolean passwordEncoded;
    private LocalDate dateOfBirth;
    private String gender;
    private String providerType;
}