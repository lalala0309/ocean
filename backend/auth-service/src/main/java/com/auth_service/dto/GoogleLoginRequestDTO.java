package com.auth_service.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class GoogleLoginRequestDTO {

    private String idToken;

    // Vị trí người dùng gửi từ frontend
    private Double latitude;
    private Double longitude;
}