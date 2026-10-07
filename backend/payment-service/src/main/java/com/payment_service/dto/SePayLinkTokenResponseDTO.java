package com.payment_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SePayLinkTokenResponseDTO {

    private String xid;

    @JsonProperty("hosted_link_url")
    private String hostedLinkUrl;

    @JsonProperty("link_token")
    private String linkToken;

    @JsonProperty("expires_at")
    private String expiresAt;
}