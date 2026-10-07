package com.payment_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SePayWebhookMetadataDTO {

    private String purpose;

    private String state;

    @JsonProperty("brand_name")
    private String brandName;

    @JsonProperty("account_type")
    private String accountType;

    @JsonProperty("account_number")
    private String accountNumber;

    @JsonProperty("account_holder_name")
    private String accountHolderName;

    @JsonProperty("bank_account_xid")
    private String bankAccountXid;

    @JsonProperty("link_token_xid")
    private String linkTokenXid;

    @JsonProperty("link_session_xid")
    private String linkSessionXid;
}