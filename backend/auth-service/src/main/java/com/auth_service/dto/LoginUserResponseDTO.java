package com.auth_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LoginUserResponseDTO {

    private Long authId;
    private String fullName;
    private String email;
    private String phone;

    private String role;
    private String roleName;
    private String roleDisplay;

    private String token;
    private String avatarUrl;
}
