package com.payment_service.dto;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonProperty;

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
public class SePayMockTransactionRequestDTO {

    /*
     * XID của tài khoản Bank Hub nhận giao dịch.
     */
    @JsonProperty("bank_account_xid")
    private String bankAccountXid;

    /*
     * Sandbox withdraw:
     *
     * credit = tiền vào tài khoản ngân hàng
     *          liên kết của khách hàng.
     */
    @JsonProperty("transfer_type")
    private String transferType;

    /*
     * Số tiền giao dịch.
     */
    @JsonProperty("amount")
    private BigDecimal amount;

    /*
     * Nội dung giao dịch.
     *
     * Ví dụ:
     * OCEAN OWD9A4CF35D28
     */
    @JsonProperty("transaction_content")
    private String transactionContent;
}