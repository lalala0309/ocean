package com.payment_service.dto;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@JsonIgnoreProperties(
        ignoreUnknown = true
)
public class SePayMockTransactionDataDTO {

    /*
     * ID transaction từ SePay Bank Hub.
     */
    @JsonProperty("transaction_id")
    private String transactionId;

    /*
     * Reference number phía SePay.
     */
    @JsonProperty("reference_number")
    private String referenceNumber;

    /*
     * Thời gian transaction phía SePay.
     */
    @JsonProperty("transaction_date")
    private String transactionDate;

    /*
     * Số tiền.
     */
    @JsonProperty("amount")
    private BigDecimal amount;

    /*
     * credit / debit.
     */
    @JsonProperty("transfer_type")
    private String transferType;

    /*
     * Số dư tích lũy SePay trả về.
     */
    @JsonProperty("accumulated")
    private BigDecimal accumulated;
}