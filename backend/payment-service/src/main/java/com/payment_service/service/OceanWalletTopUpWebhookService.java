package com.payment_service.service;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.payment_service.dto.SePayTransactionWebhookDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletTopUpWebhookService {

    /*
     * =========================================================
     * ĐỊNH DẠNG REFERENCE CODE OCEANPAY
     * =========================================================
     *
     * OTP + 10 ký tự HEX
     *
     * Ví dụ:
     *
     * OTPA1E06A7196
     */
    private static final Pattern REFERENCE_PATTERN =
            Pattern.compile(
                    "\\bOTP[A-F0-9]{10}\\b",
                    Pattern.CASE_INSENSITIVE
            );

    /*
     * =========================================================
     * API KEY WEBHOOK
     * =========================================================
     */
    @Value(
            "${sepay.transaction-webhook.api-key:}"
    )
    private String webhookApiKey;

    /*
     * =========================================================
     * TÀI KHOẢN NHẬN OCEANPAY
     * =========================================================
     */
    @Value(
            "${payment.oceanpay-topup.receiver-bank-code:}"
    )
    private String receiverBankCode;

    @Value(
            "${payment.oceanpay-topup.receiver-account-number:}"
    )
    private String receiverAccountNumber;

    private final OceanWalletTopUpService
            topUpService;

    /*
     * =========================================================
     * XÁC THỰC API KEY WEBHOOK
     * =========================================================
     */
    public boolean isValidAuthorization(
            String authorization
    ) {

        if (
                webhookApiKey == null
                        || webhookApiKey.isBlank()
        ) {
            return false;
        }

        if (
                authorization == null
                        || authorization.isBlank()
        ) {
            return false;
        }

        String prefix =
                "Apikey ";

        if (
                authorization.length()
                        <= prefix.length()
        ) {
            return false;
        }

        if (
                !authorization.regionMatches(
                        true,
                        0,
                        prefix,
                        0,
                        prefix.length()
                )
        ) {
            return false;
        }

        String receivedKey =
                authorization
                        .substring(
                                prefix.length()
                        )
                        .trim();

        if (
                receivedKey.isBlank()
        ) {
            return false;
        }

        return MessageDigest.isEqual(
                webhookApiKey
                        .getBytes(
                                StandardCharsets.UTF_8
                        ),
                receivedKey
                        .getBytes(
                                StandardCharsets.UTF_8
                        )
        );
    }

    /*
     * =========================================================
     * XỬ LÝ WEBHOOK SEPAY
     * =========================================================
     */
    public String handleWebhook(
            SePayTransactionWebhookDTO webhook
    ) {

        /*
         * =====================================================
         * 1. PAYLOAD
         * =====================================================
         */
        if (
                webhook == null
        ) {
            return "Payload webhook trống";
        }

        /*
         * =====================================================
         * 2. SEPAY TRANSACTION ID
         * =====================================================
         */
        if (
                webhook.getId() == null
                        || webhook.getId() <= 0
        ) {
            return "Webhook không có SePay transaction ID hợp lệ";
        }

        /*
         * =====================================================
         * 3. CHỈ XỬ LÝ TIỀN VÀO
         * =====================================================
         */
        if (
                webhook.getTransferType() == null
                        || !webhook
                        .getTransferType()
                        .equalsIgnoreCase(
                                "in"
                        )
        ) {
            return "Bỏ qua giao dịch không phải tiền vào";
        }

        /*
         * =====================================================
         * 4. SỐ TIỀN
         * =====================================================
         */
        BigDecimal amount =
                webhook.getTransferAmount();

        if (
                amount == null
                        || amount.compareTo(
                                BigDecimal.ZERO
                        ) <= 0
        ) {
            return "Bỏ qua giao dịch có số tiền không hợp lệ";
        }

        /*
         * =====================================================
         * 5. KIỂM TRA TÀI KHOẢN NHẬN
         * =====================================================
         *
         * Webhook phải thuộc đúng tài khoản
         * OceanPay đã cấu hình.
         */
        String receiverError =
                validateReceiver(
                        webhook
                );

        if (
                receiverError != null
        ) {
            return receiverError;
        }

        /*
         * =====================================================
         * 6. REFERENCE CODE
         * =====================================================
         */
        String referenceCode =
                resolveOceanReferenceCode(
                        webhook
                );

        if (
                referenceCode == null
        ) {
            return "Không tìm thấy mã giao dịch OceanPay";
        }

        /*
         * =====================================================
         * 7. EXTERNAL TRANSACTION ID
         * =====================================================
         */
        String externalTransactionId =
                "SEPAY_"
                        + webhook.getId();

        /*
         * =====================================================
         * 8. COMPLETE TOP UP
         * =====================================================
         */
        topUpService.completeTopUp(
                referenceCode,
                externalTransactionId,
                amount
        );

        return "Đã xử lý giao dịch nạp tiền OceanPay";
    }

    /*
     * =========================================================
     * VALIDATE TÀI KHOẢN NHẬN
     * =========================================================
     */
    private String validateReceiver(
            SePayTransactionWebhookDTO webhook
    ) {

        /*
         * =====================================================
         * ACCOUNT NUMBER CONFIG
         * =====================================================
         */
        String expectedAccount =
                normalizeAccountNumber(
                        receiverAccountNumber
                );

        if (
                expectedAccount.isBlank()
        ) {
            return "OceanPay chưa cấu hình tài khoản nhận tiền";
        }

        /*
         * =====================================================
         * ACCOUNT NUMBER WEBHOOK
         * =====================================================
         */
        String actualAccount =
                normalizeAccountNumber(
                        webhook.getAccountNumber()
                );

        if (
                actualAccount.isBlank()
        ) {
            return "Webhook không có tài khoản nhận tiền";
        }

        if (
                !expectedAccount.equals(
                        actualAccount
                )
        ) {
            return "Bỏ qua giao dịch không thuộc tài khoản nhận OceanPay";
        }

        /*
         * =====================================================
         * GATEWAY
         * =====================================================
         *
         * Nếu SePay có gửi gateway thì kiểm tra thêm.
         *
         * Ví dụ:
         *
         * MB
         * MBBank
         * MBBANK
         *
         * đều normalize về MB.
         */
        if (
                receiverBankCode != null
                        && !receiverBankCode.isBlank()
                        && webhook.getGateway() != null
                        && !webhook.getGateway().isBlank()
        ) {

            String expectedBank =
                    normalizeBankCode(
                            receiverBankCode
                    );

            String actualBank =
                    normalizeBankCode(
                            webhook.getGateway()
                    );

            if (
                    !expectedBank.equals(
                            actualBank
                    )
            ) {
                return "Bỏ qua giao dịch không thuộc ngân hàng nhận OceanPay";
            }
        }

        return null;
    }

    /*
     * =========================================================
     * NORMALIZE ACCOUNT NUMBER
     * =========================================================
     */
    private String normalizeAccountNumber(
            String value
    ) {

        if (
                value == null
        ) {
            return "";
        }

        return value
                .trim()
                .replaceAll(
                        "\\s+",
                        ""
                );
    }

    /*
     * =========================================================
     * NORMALIZE BANK CODE
     * =========================================================
     */
    private String normalizeBankCode(
            String value
    ) {

        if (
                value == null
        ) {
            return "";
        }

        String normalized =
                value
                        .trim()
                        .toUpperCase(
                                Locale.ROOT
                        )
                        .replaceAll(
                                "[^A-Z0-9]",
                                ""
                        );

        /*
         * SePay có thể trả:
         *
         * MB
         * MBBANK
         */
        if (
                normalized.equals(
                        "MBBANK"
                )
        ) {
            return "MB";
        }

        /*
         * Có thể bổ sung alias ngân hàng
         * khác sau này tại đây.
         */
        return normalized;
    }

    /*
     * =========================================================
     * TÌM REFERENCE CODE
     * =========================================================
     */
    private String resolveOceanReferenceCode(
            SePayTransactionWebhookDTO webhook
    ) {

        /*
         * Ưu tiên field code.
         */
        String fromCode =
                extractReferenceCode(
                        webhook.getCode()
                );

        if (
                fromCode != null
        ) {
            return fromCode;
        }

        /*
         * Fallback content.
         */
        String fromContent =
                extractReferenceCode(
                        webhook.getContent()
                );

        if (
                fromContent != null
        ) {
            return fromContent;
        }

        /*
         * Fallback description.
         */
        return extractReferenceCode(
                webhook.getDescription()
        );
    }

    /*
     * =========================================================
     * PARSE REFERENCE CODE
     * =========================================================
     */
    private String extractReferenceCode(
            String value
    ) {

        if (
                value == null
                        || value.isBlank()
        ) {
            return null;
        }

        Matcher matcher =
                REFERENCE_PATTERN
                        .matcher(
                                value
                        );

        if (
                !matcher.find()
        ) {
            return null;
        }

        return matcher
                .group()
                .toUpperCase(
                        Locale.ROOT
                );
    }
}