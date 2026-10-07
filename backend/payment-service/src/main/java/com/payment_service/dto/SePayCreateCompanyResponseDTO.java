package com.payment_service.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SePayCreateCompanyResponseDTO {

    private Integer code;
    private String message;
    private SePayCompanyDataDTO data;
}