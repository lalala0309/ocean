package com.payment_service.dto;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@JsonIgnoreProperties(ignoreUnknown = true)
public class SePayBankHubTransactionIpnDTO {

    private String gateway;

    @JsonProperty("transaction_date")
    private String transactionDate;

    @JsonProperty("account_number")
    private String accountNumber;

    @JsonProperty("bank_account_xid")
    private String bankAccountXid;

    private String va;

    @JsonProperty("payment_code")
    private String paymentCode;

    private String content;

    /*
     * credit = tiền vào
     * debit = tiền ra
     */
    @JsonProperty("transfer_type")
    private String transferType;

    private BigDecimal amount;

    @JsonProperty("reference_code")
    private String referenceCode;

    private BigDecimal accumulated;

    @JsonProperty("transaction_id")
    private String transactionId;
}