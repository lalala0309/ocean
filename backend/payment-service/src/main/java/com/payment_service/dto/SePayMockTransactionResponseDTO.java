package com.payment_service.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@JsonIgnoreProperties(
        ignoreUnknown = true
)
public class SePayMockTransactionResponseDTO {

    /*
     * Mã phản hồi từ SePay.
     */
    private Integer code;

    /*
     * Nội dung phản hồi.
     */
    private String message;

    /*
     * Chi tiết transaction được tạo.
     */
    private SePayMockTransactionDataDTO data;
}