package com.auth_service.dto;

import java.time.LocalDate;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RegisterRequestDTO {
    private String fullName;
    private String email;
    private String phone;
    private String password;
    private LocalDate dateOfBirth;
    private String gender;
}