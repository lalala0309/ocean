package com.payment_service.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
@JsonInclude(
        JsonInclude.Include.NON_NULL
)
public class SePayLinkTokenRequestDTO {

    @JsonProperty(
            "company_xid"
    )
    private String companyXid;

    @JsonProperty(
            "purpose"
    )
    private String purpose;

    @JsonProperty(
            "completion_redirect_uri"
    )
    private String completionRedirectUri;

    @JsonProperty(
            "is_mobile_app"
    )
    private Integer isMobileApp;

    @JsonProperty(
            "language"
    )
    private String language;

    @JsonProperty(
            "bank_account_xid"
    )
    private String bankAccountXid;
}