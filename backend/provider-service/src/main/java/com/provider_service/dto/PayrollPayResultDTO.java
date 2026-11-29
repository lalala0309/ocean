package com.provider_service.dto;

import java.math.BigDecimal;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PayrollPayResultDTO {

    private Long employeeId;
    private Integer paidCount;
    private BigDecimal paidAmount;
}