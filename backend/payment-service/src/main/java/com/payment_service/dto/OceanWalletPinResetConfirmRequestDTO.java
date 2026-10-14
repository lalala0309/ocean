package com.payment_service.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OceanWalletPinResetConfirmRequestDTO {

    /*
     * =========================================================
     * OTP
     * =========================================================
     */
    @NotBlank(
            message = "OTP không được để trống"
    )
    @Pattern(
            regexp = "^\\d{6}$",
            message = "OTP phải gồm đúng 6 chữ số"
    )
    private String otp;

    /*
     * =========================================================
     * PIN MỚI
     * =========================================================
     */
    @NotBlank(
            message = "PIN mới không được để trống"
    )
    @Pattern(
            regexp = "^\\d{6}$",
            message = "PIN mới phải gồm đúng 6 chữ số"
    )
    private String newPin;

    /*
     * =========================================================
     * XÁC NHẬN PIN
     * =========================================================
     */
    @NotBlank(
            message = "Vui lòng xác nhận PIN mới"
    )
    @Pattern(
            regexp = "^\\d{6}$",
            message = "PIN xác nhận phải gồm đúng 6 chữ số"
    )
    private String confirmPin;
}