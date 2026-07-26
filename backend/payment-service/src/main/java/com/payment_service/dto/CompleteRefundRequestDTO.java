package com.payment_service.dto;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CompleteRefundRequestDTO {
    private String bankTransactionId;
    private String bankReferenceCode;
}