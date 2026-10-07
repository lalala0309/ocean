package com.payment_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SePayCompanyDataDTO {

    private String xid;

    @JsonProperty("full_name")
    private String fullName;
}