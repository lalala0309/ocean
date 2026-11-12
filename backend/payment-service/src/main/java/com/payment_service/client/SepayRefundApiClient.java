
package com.payment_service.client;

import com.fasterxml.jackson.databind.JsonNode;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Slf4j
@Component
@RequiredArgsConstructor
public class SepayRefundApiClient {

    private final RestClient.Builder restClientBuilder;

    @Value("${payment.refund.base-url}")
    private String baseUrl;

    @Value("${payment.refund.api-token}")
    private String apiToken;

    @Value("${payment.refund.bank-account-xid}")
    private String bankAccountXid;

    private static final int PAGE_SIZE = 100;

    // =========================================================
    // RESPONSE RECORDS
    // =========================================================

    public record OriginalTransaction(
            String transactionId,
            String bankAccountId,
            long amount
    ) {
    }

    public record RefundResult(
            String refundId,
            String transactionId,
            String status,
            long amount
    ) {
    }

    // =========================================================
    // REST CLIENT
    // =========================================================

    private RestClient client() {

        if (apiToken == null || apiToken.isBlank()) {
            throw new IllegalStateException(
                    "Chưa cấu hình SePay Refund API Token"
            );
        }

        if (baseUrl == null || baseUrl.isBlank()) {
            throw new IllegalStateException(
                    "Chưa cấu hình SePay Refund Base URL"
            );
        }

        if (bankAccountXid == null
                || bankAccountXid.isBlank()) {

            throw new IllegalStateException(
                    "Chưa cấu hình SePay Bank Account XID"
            );
        }

        return restClientBuilder
                .baseUrl(normalizedBaseUrl())
                .defaultHeader(
                        "Authorization",
                        "Bearer " + apiToken.trim()
                )
                .defaultHeader(
                        "Accept",
                        MediaType.APPLICATION_JSON_VALUE
                )
                .build();
    }

    private String normalizedBaseUrl() {

        String normalized = baseUrl.trim();

        while (normalized.endsWith("/")) {
            normalized = normalized.substring(
                    0,
                    normalized.length() - 1
            );
        }

        return normalized;
    }

    // =========================================================
    // VALIDATE API RESPONSE
    // =========================================================

    private JsonNode data(JsonNode response) {

        if (response == null) {
            throw new IllegalStateException(
                    "SePay trả response NULL"
            );
        }

        String status = response
                .path("status")
                .asText("");

        if (!"success".equalsIgnoreCase(status)) {

            throw new IllegalStateException(
                    "SePay API không thành công: "
                            + response.path("message").asText(
                                    "Không có thông báo"
                            )
            );
        }

        JsonNode result = response.path("data");

        if (result.isMissingNode() || result.isNull()) {
            throw new IllegalStateException(
                    "SePay response thiếu data"
            );
        }

        return result;
    }

    // =========================================================
    // VALIDATE VND AMOUNT
    // =========================================================

    private long toVnd(BigDecimal amount) {

        if (amount == null || amount.signum() <= 0) {
            throw new IllegalArgumentException(
                    "Số tiền hoàn không hợp lệ"
            );
        }

        return amount
                .setScale(0, RoundingMode.UNNECESSARY)
                .longValueExact();
    }

    // =========================================================
    // NORMALIZE PAYMENT CODE
    // =========================================================

    private String normalizeCode(String value) {

        if (value == null) {
            return "";
        }

        return value
                .replaceAll("[^A-Za-z0-9]", "")
                .toUpperCase(Locale.ROOT);
    }

    // =========================================================
    // BUILD TRANSACTION SEARCH URI
    // =========================================================

    private URI buildTransactionSearchUri(long amount) {

        return UriComponentsBuilder
                .fromUriString(
                        normalizedBaseUrl()
                                + "/transactions"
                )
                .queryParam(
                        "bank_account_id",
                        bankAccountXid.trim()
                )
                .queryParam(
                        "amount_in_min",
                        amount
                )
                .queryParam(
                        "amount_in_max",
                        amount
                )
                .queryParam(
                        "per_page",
                        PAGE_SIZE
                )
                .build()
                .encode()
                .toUri();
    }

    // =========================================================
    // FIND ORIGINAL PAYMENT TRANSACTION
    // =========================================================

    public OriginalTransaction findOriginalTransaction(
            String paymentCode,
            BigDecimal amount
    ) {

        if (paymentCode == null || paymentCode.isBlank()) {
            throw new IllegalArgumentException(
                    "Thiếu mã thanh toán gốc"
            );
        }

        String normalizedPaymentCode =
                normalizeCode(paymentCode);

        if (normalizedPaymentCode.isBlank()) {
            throw new IllegalArgumentException(
                    "Mã thanh toán không hợp lệ"
            );
        }

        long expectedAmount = toVnd(amount);

        // -----------------------------------------------------
        // STEP 1: BUILD EXACT SANDBOX SEARCH REQUEST
        // -----------------------------------------------------

        URI uri = buildTransactionSearchUri(
                expectedAmount
        );

        log.info(
                "SePay original transaction search: uri={}, paymentCode={}, amount={}",
                uri,
                normalizedPaymentCode,
                expectedAmount
        );

        // -----------------------------------------------------
        // STEP 2: CALL SEPAY
        // -----------------------------------------------------

        JsonNode response = client()
                .get()
                .uri(uri)
                .retrieve()
                .body(JsonNode.class);

        JsonNode transactions = data(response);

        if (!transactions.isArray()) {
            throw new IllegalStateException(
                    "SePay không trả danh sách giao dịch hợp lệ"
            );
        }

        int total = transactions.size();

        log.info(
                "SePay transaction API returned {} records",
                total
        );

        // -----------------------------------------------------
        // STEP 3: FILTER BY ALL REQUIRED CONDITIONS
        // -----------------------------------------------------

        int incomingCount = 0;
        int accountCount = 0;
        int amountCount = 0;
        int codeCount = 0;

        List<OriginalTransaction> matches =
                new ArrayList<>();

        for (JsonNode tx : transactions) {

            // 3.1: Incoming transaction

            String transferType = tx
                    .path("transfer_type")
                    .asText("");

            if (!"in".equalsIgnoreCase(transferType)) {
                continue;
            }

            incomingCount++;

            // 3.2: Correct bank account

            String transactionBankAccountId = tx
                    .path("bank_account_id")
                    .asText("");

            if (!bankAccountXid.trim().equalsIgnoreCase(
                    transactionBankAccountId
            )) {
                continue;
            }

            accountCount++;

            // 3.3: Correct incoming amount

            long incomingAmount = tx
                    .path("amount_in")
                    .asLong(-1);

            if (incomingAmount != expectedAmount) {
                continue;
            }

            amountCount++;

            // 3.4: Correct payment code

            String normalizedContent = normalizeCode(
                    tx.path("transaction_content")
                            .asText("")
            );

            String transactionCode = normalizeCode(
                    tx.path("code")
                            .asText("")
            );

            boolean matchContent =
                    normalizedContent.contains(
                            normalizedPaymentCode
                    );

            boolean matchCode =
                    normalizedPaymentCode.equals(
                            transactionCode
                    );

            if (!matchContent && !matchCode) {
                continue;
            }

            codeCount++;

            // 3.5: Valid transaction UUID

            String transactionId = tx
                    .path("id")
                    .asText("");

            try {
                UUID.fromString(transactionId);
            } catch (IllegalArgumentException ex) {

                throw new IllegalStateException(
                        "SePay transaction UUID không hợp lệ",
                        ex
                );
            }

            matches.add(
                    new OriginalTransaction(
                            transactionId,
                            transactionBankAccountId,
                            incomingAmount
                    )
            );
        }

        // -----------------------------------------------------
        // STEP 4: DIAGNOSTIC LOG
        // -----------------------------------------------------

        log.info(
                "SePay transaction match: paymentCode={}, total={}, incoming={}, account={}, amount={}, code={}, matches={}",
                normalizedPaymentCode,
                total,
                incomingCount,
                accountCount,
                amountCount,
                codeCount,
                matches.size()
        );

        // -----------------------------------------------------
        // STEP 5: PREVENT INCOMPLETE SEARCH
        // -----------------------------------------------------

        // If the page is full, additional matches may be
        // hidden on subsequent pages. Do not send a refund.
        if (total >= PAGE_SIZE) {

            throw new IllegalStateException(
                    "SePay trả đủ 100 giao dịch. "
                            + "Cần phân trang đầy đủ "
                            + "trước khi tạo Refund."
            );
        }

        // -----------------------------------------------------
        // STEP 6: REQUIRE EXACTLY ONE MATCH
        // -----------------------------------------------------

        if (matches.size() != 1) {

            throw new IllegalStateException(
                    "Không tìm thấy duy nhất một giao dịch SePay. "
                            + "paymentCode="
                            + normalizedPaymentCode
                            + ", total=" + total
                            + ", incoming=" + incomingCount
                            + ", account=" + accountCount
                            + ", amount=" + amountCount
                            + ", code=" + codeCount
                            + ", matches=" + matches.size()
            );
        }

        OriginalTransaction original =
                matches.get(0);

        log.info(
                "SePay original transaction verified: paymentCode={}, transactionId={}, amount={}",
                normalizedPaymentCode,
                original.transactionId(),
                original.amount()
        );

        return original;
    }

    // =========================================================
    // CREATE REFUND
    // =========================================================

    public RefundResult createRefund(
            String transactionId,
            BigDecimal amount,
            String idempotencyKey
    ) {

        if (transactionId == null
                || transactionId.isBlank()) {

            throw new IllegalArgumentException(
                    "Thiếu SePay transaction ID"
            );
        }

        try {
            UUID.fromString(transactionId);
        } catch (IllegalArgumentException ex) {

            throw new IllegalArgumentException(
                    "SePay transaction ID không hợp lệ",
                    ex
            );
        }

        if (idempotencyKey == null
                || idempotencyKey.isBlank()
                || idempotencyKey.length() > 100) {

            throw new IllegalArgumentException(
                    "Idempotency key không hợp lệ"
            );
        }

        long refundAmount = toVnd(amount);

        log.info(
                "Submitting SePay refund: transactionId={}, amount={}",
                transactionId,
                refundAmount
        );

        JsonNode response = client()
                .post()
                .uri(
                        "/transactions/{transactionId}/refund",
                        transactionId
                )
                .header(
                        "X-Idempotency-Key",
                        idempotencyKey
                )
                .contentType(MediaType.APPLICATION_JSON)
                .body(
                        java.util.Map.of(
                                "refund_amount",
                                refundAmount
                        )
                )
                .retrieve()
                .body(JsonNode.class);

        RefundResult result =
                parseRefundResult(data(response));

        log.info(
                "SePay refund response: refundId={}, transactionId={}, status={}",
                result.refundId(),
                result.transactionId(),
                result.status()
        );

        return result;
    }

    // =========================================================
    // GET REFUND STATUS
    // =========================================================

    public RefundResult getRefund(String refundId) {

        if (refundId == null || refundId.isBlank()) {
            throw new IllegalArgumentException(
                    "Thiếu SePay refund ID"
            );
        }

        JsonNode response = client()
                .get()
                .uri(
                        "/bank-accounts/{baXid}/refunds/{refundId}",
                        bankAccountXid.trim(),
                        refundId
                )
                .retrieve()
                .body(JsonNode.class);

        return parseRefundResult(
                data(response)
        );
    }

    // =========================================================
    // PARSE REFUND RESULT
    // =========================================================

    private RefundResult parseRefundResult(
            JsonNode node
    ) {

        if (node == null || !node.isObject()) {
            throw new IllegalStateException(
                    "Dữ liệu Refund SePay không hợp lệ"
            );
        }

        String refundId = node
                .path("refund_id")
                .asText("");

        String transactionId = node
                .path("transaction_id")
                .asText("");

        String status = node
                .path("status")
                .asText("")
                .toLowerCase(Locale.ROOT);

        long amount = node
                .path("amount")
                .asLong(-1);

        if (refundId.isBlank()
                || transactionId.isBlank()
                || status.isBlank()
                || amount <= 0) {

            throw new IllegalStateException(
                    "SePay response thiếu thông tin Refund"
            );
        }

        return new RefundResult(
                refundId,
                transactionId,
                status,
                amount
        );
    }
}
