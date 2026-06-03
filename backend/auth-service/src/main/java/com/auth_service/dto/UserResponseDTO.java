package com.auth_service.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class UserResponseDTO {
    private Long authId;
    private String fullName;
    private String email;
    private String phone;
    private String avatarUrl;
    private String status;
    private String role;
    private LocalDateTime createdAt;
}