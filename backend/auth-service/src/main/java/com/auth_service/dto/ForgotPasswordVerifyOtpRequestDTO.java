package com.auth_service.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ForgotPasswordVerifyOtpRequestDTO {

    private String email;
    private String otpCode;
}