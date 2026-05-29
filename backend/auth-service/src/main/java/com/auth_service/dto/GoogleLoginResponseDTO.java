package com.auth_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class GoogleLoginResponseDTO {
    private String accessToken;  // JWT token
    private String tokenType;    // "Bearer"
    private Long   roleId;       // VD: 5
    private String roleName;     // VD: "CUSTOMER"
    private String roleDisplay;  // VD: "Khách hàng"
}