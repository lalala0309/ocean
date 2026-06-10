package com.auth_service.dto;

import java.time.LocalDate;

import lombok.Data;

@Data
public class UpdateUserInfoRequestDTO {

    private String fullName;
    private String email;
    private String phone;
    private LocalDate dateOfBirth;
    private String gender;
    private String avatarUrl;
}
