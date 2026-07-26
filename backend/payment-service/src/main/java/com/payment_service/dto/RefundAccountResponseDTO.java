package com.payment_service.dto;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
public class RefundAccountResponseDTO {
    private boolean hasRefundAccount;
    private String bankCode;
    private String accountNumber;
    private String accountName;
}