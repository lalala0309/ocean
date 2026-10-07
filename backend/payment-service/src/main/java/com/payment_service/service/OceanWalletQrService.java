package com.payment_service.service;

import java.math.BigDecimal;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class OceanWalletQrService {

    @Value("${payment.oceanpay-topup.receiver-bank-code}")
    private String bankCode;

    @Value("${payment.oceanpay-topup.receiver-bank-name}")
    private String bankName;

    @Value("${payment.oceanpay-topup.receiver-account-number}")
    private String accountNumber;

    @Value("${payment.oceanpay-topup.receiver-account-name}")
    private String accountName;

    public String buildQrCodeUrl(
            BigDecimal amount,
            String transferContent
    ) {

        validateConfig();

        if (
                amount == null
                        || amount.compareTo(
                                BigDecimal.ZERO
                        ) <= 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền tạo QR không hợp lệ"
            );
        }

        if (
                transferContent == null
                        || transferContent.isBlank()
        ) {
            throw new IllegalArgumentException(
                    "Nội dung chuyển khoản không hợp lệ"
            );
        }

        return UriComponentsBuilder
                .fromUriString(
                        "https://vietqr.app/img"
                )

                .queryParam(
                        "acc",
                        accountNumber.trim()
                )

                .queryParam(
                        "bank",
                        bankCode.trim()
                )

                .queryParam(
                        "amount",
                        amount
                                .stripTrailingZeros()
                                .toPlainString()
                )

                .queryParam(
                        "des",
                        transferContent.trim()
                )

                .queryParam(
                        "template",
                        "compact"
                )

                .queryParam(
                        "showinfo",
                        "true"
                )

                .queryParam(
                        "fullacc",
                        "true"
                )

                .queryParam(
                        "holder",
                        accountName.trim()
                )

                .queryParam(
                        "store",
                        "OCEANPAY"
                )

                .build()

                .encode()

                .toUriString();
    }

    public String getBankCode() {
        return bankCode;
    }

    public String getBankName() {
        return bankName;
    }

    public String getAccountNumber() {
        return accountNumber;
    }

    public String getAccountName() {
        return accountName;
    }

    private void validateConfig() {

        if (
                bankCode == null
                        || bankCode.isBlank()
        ) {
            throw new IllegalStateException(
                    "Chưa cấu hình ngân hàng nhận tiền OceanPay"
            );
        }

        if (
                bankName == null
                        || bankName.isBlank()
        ) {
            throw new IllegalStateException(
                    "Chưa cấu hình tên ngân hàng nhận tiền OceanPay"
            );
        }

        if (
                accountNumber == null
                        || accountNumber.isBlank()
        ) {
            throw new IllegalStateException(
                    "Chưa cấu hình số tài khoản nhận tiền OceanPay"
            );
        }

        if (
                accountName == null
                        || accountName.isBlank()
        ) {
            throw new IllegalStateException(
                    "Chưa cấu hình tên tài khoản nhận tiền OceanPay"
            );
        }
    }
}