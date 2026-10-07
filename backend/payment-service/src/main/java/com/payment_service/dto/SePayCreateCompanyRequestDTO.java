package com.payment_service.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import lombok.Builder;
import lombok.Getter;

@Getter
@Builder
public class SePayCreateCompanyRequestDTO {

    @JsonProperty("full_name")
    private String fullName;

    private String status;
}