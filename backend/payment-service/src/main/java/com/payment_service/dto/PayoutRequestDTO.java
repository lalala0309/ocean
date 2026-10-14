package com.payment_service.dto;

import java.math.BigDecimal;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PayoutRequestDTO {

    private String referenceCode;

    private BigDecimal amount;

    /*
     * XID của tài khoản ngân hàng khách
     * đã liên kết qua SePay Bank Hub.
     */
    private String bankAccountXid;

    private String bankCode;

    private String bankName;

    private String accountNumber;

    private String accountHolderName;
}