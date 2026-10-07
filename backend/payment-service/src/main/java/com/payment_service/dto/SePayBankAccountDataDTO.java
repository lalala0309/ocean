package com.payment_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SePayBankAccountDataDTO {

    private String xid;

    @JsonProperty("company_xid")
    private String companyXid;

    @JsonProperty("brand_name")
    private String brandName;

    @JsonProperty("bank_bin")
    private String bankBin;

    @JsonProperty("bank_code")
    private String bankCode;

    @JsonProperty("account_holder_name")
    private String accountHolderName;

    @JsonProperty("account_number")
    private String accountNumber;

    @JsonProperty("account_type")
    private String accountType;

    private String accumulated;

    @JsonProperty("bank_api_connected")
    private String bankApiConnected;

    private String active;

    @JsonProperty("last_transaction")
    private String lastTransaction;

    /*
     * =========================================================
     * THÔNG TIN DÙNG ĐỂ XÁC MINH CHÍNH CHỦ
     * =========================================================
     */
    @JsonProperty("identification_number")
    private String identificationNumber;

    @JsonProperty("phone_number")
    private String phoneNumber;

    @JsonProperty("created_at")
    private String createdAt;

    @JsonProperty("updated_at")
    private String updatedAt;
}