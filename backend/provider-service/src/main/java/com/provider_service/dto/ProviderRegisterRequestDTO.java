package com.provider_service.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ProviderRegisterRequestDTO {

    @NotBlank(message = "Họ và tên không được để trống")
    private String fullName;

    @Email(message = "Email không hợp lệ")
    @NotBlank(message = "Email không được để trống")
    private String email;

    @NotBlank(message = "Số điện thoại cá nhân không được để trống")
    private String phone;

    private LocalDate dateOfBirth;

    @NotBlank(message = "Giới tính không được để trống")
    private String gender;

    @NotBlank(message = "Mật khẩu không được để trống")
    private String password;

    @NotBlank(message = "Xác nhận mật khẩu không được để trống")
    private String confirmPassword;

    @NotBlank(message = "Tên thương hiệu / cửa hàng không được để trống")
    private String providerName;

    @NotBlank(message = "Số điện thoại cơ sở kinh doanh không được để trống")
    private String shopPhone;

    @NotBlank(message = "Hình thức tổ chức vận hành không được để trống")
    private String providerType;

    @NotNull(message = "Lĩnh vực kinh doanh không được để trống")
    private Long serviceCategoryId;

    @NotBlank(message = "CCCD không được để trống")
    private String identityNumber;

    private Integer experienceYears;
    private String experienceDescription;

    private String taxCode;
}