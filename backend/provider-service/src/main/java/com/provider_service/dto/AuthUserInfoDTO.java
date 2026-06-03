package com.provider_service.dto;

import java.time.LocalDate;

import lombok.Data;

@Data
public class AuthUserInfoDTO {
    private Long authId;
    private String fullName;
    private String email;
    private String phone;
    private LocalDate dateOfBirth;
    private String gender;
}