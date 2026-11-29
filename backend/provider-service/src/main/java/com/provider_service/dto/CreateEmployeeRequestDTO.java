package com.provider_service.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CreateEmployeeRequestDTO {
    private String fullName;
    private String email;
    private String phone;
    private String password;
    private LocalDate dateOfBirth;
    private String gender;
    private String avatarUrl;
    private BigDecimal commissionRate;
}