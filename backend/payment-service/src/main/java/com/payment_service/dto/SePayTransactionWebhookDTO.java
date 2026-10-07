package com.payment_service.dto;

import java.math.BigDecimal;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(
        ignoreUnknown = true
)
public class SePayTransactionWebhookDTO {

    /*
     * ID giao dịch do SePay cung cấp.
     *
     * Dùng để chống xử lý webhook trùng.
     */
    private Long id;

    /*
     * Ngân hàng.
     *
     * Ví dụ:
     * MBBank
     */
    private String gateway;

    /*
     * Thời gian giao dịch.
     */
    private String transactionDate;

    /*
     * Số tài khoản nhận tiền.
     */
    private String accountNumber;

    /*
     * Tài khoản phụ / VA nếu có.
     */
    private String subAccount;

    /*
     * Mã thanh toán SePay nhận diện được.
     */
    private String code;

    /*
     * Nội dung chuyển khoản.
     *
     * Ví dụ:
     *
     * OCEAN OTPA1E06A7196
     */
    private String content;

    /*
     * in  = tiền vào
     * out = tiền ra
     */
    private String transferType;

    /*
     * Mô tả giao dịch.
     */
    private String description;

    /*
     * Số tiền giao dịch.
     */
    private BigDecimal transferAmount;

    /*
     * Số dư tài khoản ngân hàng sau giao dịch.
     */
    private BigDecimal accumulated;

    /*
     * Mã tham chiếu giao dịch ngân hàng.
     */
    private String referenceCode;
}