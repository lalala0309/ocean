package com.auth_service.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ForgotPasswordResetRequestDTO {

    private String email;
    private String resetToken;
    private String newPassword;
}