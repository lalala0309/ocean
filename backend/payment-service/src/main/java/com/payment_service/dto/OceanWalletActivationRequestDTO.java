package com.payment_service.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OceanWalletActivationRequestDTO {

    @NotBlank(message = "Họ tên không được để trống")
    @Size(
            max = 150,
            message = "Họ tên không được vượt quá 150 ký tự"
    )
    private String fullName;

    @NotBlank(message = "Số CCCD không được để trống")
    @Pattern(
            regexp = "^\\d{12}$",
            message = "CCCD phải gồm đúng 12 chữ số"
    )
    private String identificationNumber;

    @NotNull(message = "Ngày sinh không được để trống")
    @Past(message = "Ngày sinh không hợp lệ")
    private LocalDate dateOfBirth;

    @NotBlank(message = "PIN không được để trống")
    @Pattern(
            regexp = "^\\d{6}$",
            message = "PIN phải gồm đúng 6 chữ số"
    )
    private String pin;

    @NotBlank(message = "Xác nhận PIN không được để trống")
    @Pattern(
            regexp = "^\\d{6}$",
            message = "Xác nhận PIN phải gồm đúng 6 chữ số"
    )
    private String confirmPin;
}