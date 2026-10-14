package com.payment_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PayoutResultDTO {

    /*
     * accepted = true:
     *
     * SePay Sandbox đã tạo transaction giả lập.
     *
     * KHÔNG có nghĩa WITHDRAW đã SUCCESS.
     *
     * WITHDRAW vẫn PENDING cho đến khi
     * IPN transaction về.
     */
    private boolean accepted;

    /*
     * transaction_id phía SePay.
     */
    private String providerTransactionId;

    private String message;
}