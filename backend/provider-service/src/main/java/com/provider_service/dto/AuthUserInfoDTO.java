package com.provider_service.dto;

import java.time.LocalDate;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class AuthUserInfoDTO {

    private Long authId;
    private String fullName;
    private String email;
    private String phone;
    private String status;
    private LocalDate dateOfBirth;
    private String gender;
    private String avatarUrl;
    private String coverUrl;
}
