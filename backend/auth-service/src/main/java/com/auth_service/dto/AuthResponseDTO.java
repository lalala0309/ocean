package com.auth_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class AuthResponseDTO {
    private Long authId;
    private String fullName;
    private String email;
    private String role;
    private String roleName;
    private String roleDisplay;
    private String accessToken;
    private String tokenType;
    private String token;
    private String avatarUrl;
}
