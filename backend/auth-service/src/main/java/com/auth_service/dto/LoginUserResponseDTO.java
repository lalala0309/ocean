package com.auth_service.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@AllArgsConstructor
public class LoginUserResponseDTO {
    private Long authId;
    private String fullName;
    private String email;
    private String role;
    private String token;
}