package com.auth_service.dto;

import lombok.Data;

@Data
public class ChangePasswordRequestDTO {
    //mk hện tại
    private String currentPassword;
    //mk mới
    private String newPassword;
    //xác nhận lại mk
    private String confirmPassword;
}