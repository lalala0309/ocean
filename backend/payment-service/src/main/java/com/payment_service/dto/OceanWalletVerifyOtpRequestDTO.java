package com.payment_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OceanWalletVerifyOtpRequestDTO {

    @NotBlank(message = "OTP không được để trống")
    @Pattern(
            regexp = "^\\d{6}$",
            message = "OTP phải gồm đúng 6 chữ số"
    )
    private String otp;
}