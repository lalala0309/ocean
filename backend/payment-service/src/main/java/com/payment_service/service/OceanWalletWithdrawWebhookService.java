package com.payment_service.service;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.payment_service.dto.SePayBankHubTransactionIpnDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OceanWalletWithdrawWebhookService {

    private static final Pattern WITHDRAW_CODE_PATTERN =
            Pattern.compile(
                    "\\bOWD[A-F0-9]{10}\\b",
                    Pattern.CASE_INSENSITIVE
            );

    private final OceanWalletWithdrawTransactionService
            withdrawTransactionService;

    /*
     * =========================================================
     * BANK HUB IPN CONFIG
     * =========================================================
     */
    @Value(
            "${sepay.bankhub.transaction-ipn-api-key:}"
    )
    private String transactionIpnApiKey;

    /*
     * Chỉ dùng Sandbox.
     * Production phải để false.
     */
    @Value(
            "${sepay.bankhub.sandbox-ipn-auth-fallback:false}"
    )
    private boolean sandboxIpnAuthFallback;

    /*
     * =========================================================
     * VALIDATE AUTHORIZATION
     * =========================================================
     */
    public boolean isValidAuthorization(
            String authorization
    ) {

        if (
                transactionIpnApiKey == null
                        || transactionIpnApiKey.isBlank()
        ) {
            return false;
        }

        if (
                authorization == null
                        || authorization.isBlank()
        ) {
            return false;
        }

        String receivedAuthorization =
                authorization.trim();

        String configuredKey =
                transactionIpnApiKey.trim();

        /*
         * Full key chuẩn.
         */
        String expectedAuthorization =
                "Apikey "
                        + configuredKey;

        if (
                constantTimeEquals(
                        expectedAuthorization,
                        receivedAuthorization
                )
        ) {
            return true;
        }

        /*
         * Sandbox fallback.
         */
        if (
                !sandboxIpnAuthFallback
        ) {
            return false;
        }

        String normalizedSandboxKey =
                configuredKey.replaceAll(
                        "[^A-Za-z0-9]",
                        ""
                );

        if (
                normalizedSandboxKey.isBlank()
        ) {
            return false;
        }

        String expectedSandboxAuthorization =
                "Apikey "
                        + normalizedSandboxKey;

        return constantTimeEquals(
                expectedSandboxAuthorization,
                receivedAuthorization
        );
    }

    /*
     * =========================================================
     * CONSTANT TIME COMPARE
     * =========================================================
     */
    private boolean constantTimeEquals(
            String expected,
            String actual
    ) {

        if (
                expected == null
                        || actual == null
        ) {
            return false;
        }

        return MessageDigest.isEqual(
                expected.getBytes(
                        StandardCharsets.UTF_8
                ),
                actual.getBytes(
                        StandardCharsets.UTF_8
                )
        );
    }

    /*
     * =========================================================
     * HANDLE BANK HUB IPN
     * =========================================================
     */
    public String handleWebhook(
            SePayBankHubTransactionIpnDTO ipnDTO
    ) {

        if (
                ipnDTO == null
        ) {
            return "IPN trống";
        }

        /*
         * Sandbox payout:
         * tiền được ghi có vào tài khoản khách
         * => transfer_type = credit.
         */
        if (
                ipnDTO.getTransferType() == null
                        || !ipnDTO
                        .getTransferType()
                        .equalsIgnoreCase(
                                "credit"
                        )
        ) {
            return "Bỏ qua giao dịch không phải credit";
        }

        /*
         * Transaction ID.
         */
        if (
                ipnDTO.getTransactionId() == null
                        || ipnDTO
                        .getTransactionId()
                        .isBlank()
        ) {
            throw new IllegalArgumentException(
                    "IPN không có transaction_id"
            );
        }

        /*
         * Destination bank account XID.
         */
        String bankAccountXid =
                ipnDTO.getBankAccountXid();

        if (
                bankAccountXid == null
                        || bankAccountXid.isBlank()
        ) {
            throw new IllegalArgumentException(
                    "IPN không có bank_account_xid"
            );
        }

        /*
         * Amount.
         */
        BigDecimal amount =
                ipnDTO.getAmount();

        if (
                amount == null
                        || amount.compareTo(
                        BigDecimal.ZERO
                ) <= 0
        ) {
            throw new IllegalArgumentException(
                    "Số tiền IPN không hợp lệ"
            );
        }

        /*
         * Reference OWD.
         */
        String referenceCode =
                resolveReferenceCode(
                        ipnDTO
                );

        if (
                referenceCode == null
        ) {
            return "Không tìm thấy mã rút tiền OceanPay";
        }

        /*
         * SePay unique transaction ID.
         */
        String externalTransactionId =
                "SEPAY_BANKHUB_"
                        + ipnDTO
                        .getTransactionId()
                        .trim();

        /*
         * PENDING -> SUCCESS.
         */
        withdrawTransactionService
                .completeWithdraw(
                        referenceCode,
                        externalTransactionId,
                        bankAccountXid,
                        amount
                );

        return "Đã xác nhận giao dịch rút tiền OceanPay";
    }

    /*
     * =========================================================
     * RESOLVE REFERENCE CODE
     * =========================================================
     */
    private String resolveReferenceCode(
            SePayBankHubTransactionIpnDTO ipnDTO
    ) {

        String referenceCode =
                extractReferenceCode(
                        ipnDTO.getContent()
                );

        if (
                referenceCode != null
        ) {
            return referenceCode;
        }

        referenceCode =
                extractReferenceCode(
                        ipnDTO.getPaymentCode()
                );

        if (
                referenceCode != null
        ) {
            return referenceCode;
        }

        return extractReferenceCode(
                ipnDTO.getReferenceCode()
        );
    }

    /*
     * =========================================================
     * EXTRACT OWD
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
                WITHDRAW_CODE_PATTERN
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