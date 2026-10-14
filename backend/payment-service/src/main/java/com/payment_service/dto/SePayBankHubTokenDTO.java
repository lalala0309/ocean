package com.payment_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SePayBankHubTokenDTO {

    private Integer code;

    @JsonProperty("access_token")
    private String accessToken;

    private Long ttl;
}