package com.payment_service.dto;

import java.math.BigDecimal;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OceanWalletWithdrawRequestDTO {

    @NotNull(
            message = "Số tiền rút không được để trống"
    )
    @DecimalMin(
            value = "10000",
            message = "Số tiền rút tối thiểu là 10.000 VNĐ"
    )
    @DecimalMax(
            value = "50000000",
            message = "Số tiền rút tối đa là 50.000.000 VNĐ"
    )
    private BigDecimal amount;

    @NotNull(
            message = "Vui lòng chọn tài khoản ngân hàng"
    )
    private Long bankAccountId;

    @NotBlank(
            message = "Vui lòng nhập PIN OceanPay"
    )
    @Pattern(
            regexp = "^\\d{6}$",
            message = "PIN phải gồm đúng 6 chữ số"
    )
    private String pin;
}