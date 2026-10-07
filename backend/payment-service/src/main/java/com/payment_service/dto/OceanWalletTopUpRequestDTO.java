package com.payment_service.dto;

import java.math.BigDecimal;

import com.payment_service.enums.OceanWalletTopUpMethod;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class OceanWalletTopUpRequestDTO {

    /*
     * =========================================================
     * SỐ TIỀN NẠP
     * =========================================================
     */

    @NotNull(
            message = "Số tiền nạp không được để trống"
    )
    @DecimalMin(
            value = "10000",
            message = "Số tiền nạp tối thiểu là 10.000 VNĐ"
    )
    @DecimalMax(
            value = "50000000",
            message = "Số tiền nạp tối đa là 50.000.000 VNĐ"
    )
    private BigDecimal amount;

    /*
     * =========================================================
     * PHƯƠNG THỨC NẠP
     * =========================================================
     *
     * QR
     * LINKED_BANK
     */
    @NotNull(
            message = "Vui lòng chọn phương thức nạp tiền"
    )
    private OceanWalletTopUpMethod method;

    /*
     * =========================================================
     * BANK ACCOUNT ID
     * =========================================================
     *
     * Chỉ cần khi:
     *
     * method = LINKED_BANK
     */
    private Long bankAccountId;
}