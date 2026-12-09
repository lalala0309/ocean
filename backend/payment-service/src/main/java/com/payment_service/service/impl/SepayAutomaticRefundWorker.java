
package com.payment_service.service.impl;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.payment_service.client.SepayRefundApiClient;
import com.payment_service.entity.Payment;
import com.payment_service.entity.PaymentRefund;
import com.payment_service.enums.PaymentMethod;
import com.payment_service.enums.PaymentStatus;
import com.payment_service.enums.RefundStatus;
import com.payment_service.repository.PaymentRepository;
import com.payment_service.repository.PaymentRefundRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.client.RestClientResponseException;
import com.payment_service.service.PaymentNotificationOutboxService;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;

@Slf4j
@Component
@RequiredArgsConstructor
public class SepayAutomaticRefundWorker {

    private final PaymentRefundRepository refundRepository;
    private final PaymentRepository paymentRepository;
    private final SepayRefundApiClient sepayClient;
    private final TransactionTemplate transactionTemplate;
    private final PaymentNotificationOutboxService notificationOutboxService;
    private static final ObjectMapper OBJECT_MAPPER =
            new ObjectMapper();

    @Value("${payment.refund.enabled:false}")
    private boolean enabled;

    @Value("${payment.refund.mode:SANDBOX}")
    private String mode;

    @Value("${payment.test-mode:true}")
    private boolean paymentTestMode;

    @Value("${payment.refund.base-url:}")
    private String refundBaseUrl;

    // =========================================================
    // REFUND SNAPSHOT
    // =========================================================

    private record Snapshot(
            Long refundId,
            String paymentCode,
            BigDecimal amount,
            String transactionId,
            String sepayRefundId,
            String idempotencyKey
    ) {
    }

    private record SepayError(
            String code,
            String message
    ) {
    }

    // =========================================================
    // SCHEDULED REFUND PROCESSING
    // =========================================================

    @Scheduled(
            fixedDelayString = "${payment.refund.poll-ms:10000}"
    )
    public synchronized void processRefunds() {

        if (!enabled) {
            return;
        }

        if (!isSandbox()) {
            log.error(
                    "Automatic refund blocked outside Sandbox"
            );
            return;
        }

        Set<Long> ids = new LinkedHashSet<>();

        refundRepository
                .findByStatusAndAutoRefundTrue(
                        RefundStatus.PENDING
                )
                .forEach(refund ->
                        ids.add(refund.getRefundId())
                );

        refundRepository
                .findByStatusAndAutoRefundTrue(
                        RefundStatus.PROCESSING
                )
                .forEach(refund ->
                        ids.add(refund.getRefundId())
                );

        if (ids.isEmpty()) {
            return;
        }

        log.info(
                "SePay automatic refund: {} pending/processing requests",
                ids.size()
        );

        for (Long refundId : ids) {

            try {

                log.info(
                        "Processing SePay refund: refundId={}",
                        refundId
                );

                processOne(refundId);

                log.info(
                        "SePay refund cycle completed: refundId={}",
                        refundId
                );

            } catch (Exception ex) {

                log.error(
                        "SePay refund processing failed: refundId={}",
                        refundId,
                        ex
                );
            }
        }
    }

    // =========================================================
    // SANDBOX VALIDATION
    // =========================================================

    private boolean isSandbox() {

        return paymentTestMode
                && "SANDBOX".equalsIgnoreCase(mode)
                && refundBaseUrl != null
                && refundBaseUrl.trim().matches(
                        "https://userapi-sandbox\\.sepay\\.vn/v2/?"
                );
    }

    // =========================================================
    // PROCESS ONE REFUND
    // =========================================================

    private void processOne(Long refundId) {

        Snapshot snapshot = loadAndPrepare(refundId);

        if (snapshot == null) {
            return;
        }

        String transactionId = snapshot.transactionId();

        // -----------------------------------------------------
        // 1. FIND ORIGINAL TRANSACTION
        // -----------------------------------------------------

        if (transactionId == null
                || transactionId.isBlank()) {

            var original =
                    sepayClient.findOriginalTransaction(
                            snapshot.paymentCode(),
                            snapshot.amount()
                    );

            transactionId = original.transactionId();

            if (transactionId == null
                    || transactionId.isBlank()) {

                throw new IllegalStateException(
                        "Không tìm thấy transaction UUID hợp lệ"
                );
            }

            saveOriginalTransaction(
                    refundId,
                    transactionId
            );
        }

        // -----------------------------------------------------
        // 2. CREATE REFUND OR RECONCILE EXISTING REFUND
        // -----------------------------------------------------

        SepayRefundApiClient.RefundResult result;

        try {

            if (snapshot.sepayRefundId() != null
                    && !snapshot.sepayRefundId().isBlank()) {

                log.info(
                        "Reconciling existing SePay refund: refundId={}",
                        refundId
                );

                result = sepayClient.getRefund(
                        snapshot.sepayRefundId()
                );

            } else {

                log.info(
                        "Submitting SePay refund: refundId={}, transactionId={}",
                        refundId,
                        transactionId
                );

                result = sepayClient.createRefund(
                        transactionId,
                        snapshot.amount(),
                        snapshot.idempotencyKey()
                );
            }

        } catch (RestClientResponseException ex) {

            handleSepayHttpFailure(
                    refundId,
                    ex
            );

            return;
        }

        // -----------------------------------------------------
        // 3. VERIFY RESPONSE
        // -----------------------------------------------------

        verifyResult(
                snapshot,
                transactionId,
                result
        );

        // -----------------------------------------------------
        // 4. SAVE SEPAY RESULT
        // -----------------------------------------------------

        saveResult(refundId, result);
    }

    // =========================================================
    // LOAD AND PREPARE REFUND
    // =========================================================

    private Snapshot loadAndPrepare(Long refundId) {

        return transactionTemplate.execute(tx -> {

            PaymentRefund refund = refundRepository
                    .findByIdForUpdate(refundId)
                    .orElse(null);

            if (refund == null) {
                return null;
            }

            if (!Boolean.TRUE.equals(
                    refund.getAutoRefund())) {
                return null;
            }

            if (refund.getStatus() != RefundStatus.PENDING
                    && refund.getStatus()
                    != RefundStatus.PROCESSING) {

                return null;
            }

            Payment payment = paymentRepository
                    .findById(refund.getPaymentId())
                    .orElseThrow();

            // -------------------------------------------------
            // VALIDATE PAYMENT METHOD
            // -------------------------------------------------

            if (payment.getPaymentMethod()
                    != PaymentMethod.SEPAY) {

                throw new IllegalStateException(
                        "Payment không sử dụng SePay"
                );
            }

            // -------------------------------------------------
            // VALIDATE PAYMENT STATUS
            // -------------------------------------------------

            if (payment.getStatus()
                    != PaymentStatus.REFUND_PENDING) {

                throw new IllegalStateException(
                        "Payment không ở trạng thái REFUND_PENDING"
                );
            }

            // -------------------------------------------------
            // VALIDATE REFUND AMOUNT
            // -------------------------------------------------

            if (refund.getAmount() == null
                    || refund.getAmount().signum() <= 0
                    || payment.getAmount() == null
                    || payment.getAmount()
                    .compareTo(refund.getAmount()) != 0) {

                throw new IllegalStateException(
                        "Số tiền Refund không khớp Payment"
                );
            }

            // -------------------------------------------------
            // VALIDATE IDEMPOTENCY KEY
            // -------------------------------------------------

            if (refund.getIdempotencyKey() == null
                    || refund.getIdempotencyKey().isBlank()) {

                throw new IllegalStateException(
                        "Refund chưa có idempotency key"
                );
            }

            // -------------------------------------------------
            // MARK PROCESSING
            // -------------------------------------------------

            if (refund.getStatus() == RefundStatus.PENDING) {

                refund.setStatus(
                        RefundStatus.PROCESSING
                );

                refund.setProcessedAt(
                        LocalDateTime.now()
                );

                refund.setUpdatedAt(
                        LocalDateTime.now()
                );

                refundRepository.save(refund);
            }

            return new Snapshot(
                    refund.getRefundId(),
                    payment.getPaymentCode(),
                    refund.getAmount(),
                    refund.getSepayTransactionId(),
                    refund.getSepayRefundId(),
                    refund.getIdempotencyKey()
            );
        });
    }

    // =========================================================
    // SAVE ORIGINAL TRANSACTION UUID
    // =========================================================

    private void saveOriginalTransaction(
            Long refundId,
            String transactionId
    ) {

        transactionTemplate.executeWithoutResult(tx -> {

            PaymentRefund refund = refundRepository
                    .findByIdForUpdate(refundId)
                    .orElseThrow();

            if (refund.getSepayTransactionId() != null
                    && !refund.getSepayTransactionId()
                    .equals(transactionId)) {

                throw new IllegalStateException(
                        "Original transaction đã thay đổi"
                );
            }

            refund.setSepayTransactionId(transactionId);

            refund.setUpdatedAt(
                    LocalDateTime.now()
            );

            refundRepository.save(refund);
        });
    }

    // =========================================================
    // VERIFY SEPAY REFUND RESPONSE
    // =========================================================

    private void verifyResult(
            Snapshot snapshot,
            String transactionId,
            SepayRefundApiClient.RefundResult result
    ) {

        if (result == null
                || result.refundId() == null
                || result.refundId().isBlank()
                || !transactionId.equals(
                result.transactionId()
        )) {

            throw new IllegalStateException(
                    "SePay Refund response không hợp lệ"
            );
        }

        long expectedAmount = snapshot.amount()
                .longValueExact();

        if (result.amount() != expectedAmount) {

            throw new IllegalStateException(
                    "Số tiền Refund từ SePay không khớp"
            );
        }

        if (snapshot.sepayRefundId() != null
                && !snapshot.sepayRefundId()
                .equals(result.refundId())) {

            throw new IllegalStateException(
                    "SePay trả về Refund ID khác"
            );
        }
    }

    // =========================================================
    // SAVE REFUND RESULT
    // =========================================================

    private void saveResult(
            Long refundId,
            SepayRefundApiClient.RefundResult result
    ) {

        transactionTemplate.executeWithoutResult(tx -> {

            PaymentRefund refund = refundRepository
                    .findByIdForUpdate(refundId)
                    .orElseThrow();

            if (refund.getStatus()
                    == RefundStatus.COMPLETED) {

                return;
            }

            if (refund.getStatus()
                    != RefundStatus.PROCESSING) {

                return;
            }

            if (refund.getSepayRefundId() != null
                    && !refund.getSepayRefundId()
                    .equals(result.refundId())) {

                throw new IllegalStateException(
                        "SePay Refund ID không nhất quán"
                );
            }

            refund.setSepayRefundId(
                    result.refundId()
            );

            refund.setSepayRefundStatus(
                    result.status()
            );

            refund.setUpdatedAt(
                    LocalDateTime.now()
            );

            switch (result.status()
                    .toLowerCase(Locale.ROOT)) {

                // ---------------------------------------------
                // SEPAY PENDING
                // ---------------------------------------------

                case "pending" -> {
                    log.info(
                            "SePay refund pending: refundId={}, sepayRefundId={}",
                            refundId,
                            result.refundId()
                    );
                }

                // ---------------------------------------------
                // SEPAY SUCCEEDED
                // ---------------------------------------------

                case "succeeded" -> {

                    Payment payment = paymentRepository
                            .findByIdForUpdate(
                                    refund.getPaymentId()
                            )
                            .orElseThrow();

                    if (payment.getStatus()
                            != PaymentStatus.REFUND_PENDING) {

                        throw new IllegalStateException(
                                "Payment không còn REFUND_PENDING"
                        );
                    }

                    refund.setStatus(
                            RefundStatus.COMPLETED
                    );

                    refund.setCompletedAt(
                            LocalDateTime.now()
                    );

                    refund.setFailureReason(null);

                    payment.setStatus(
                            PaymentStatus.REFUNDED
                    );

                    payment.setUpdatedAt(
                            LocalDateTime.now()
                    );

                    paymentRepository.save(payment);

                    log.info(
                            "SePay refund completed: refundId={}, sepayRefundId={}",
                            refundId,
                            result.refundId()
                    );
                }

                // ---------------------------------------------
                // SEPAY FAILED / REJECTED
                // ---------------------------------------------

                case "failed", "rejected" -> {

                    refund.setStatus(
                            RefundStatus.FAILED
                    );

                    refund.setFailureReason(
                            "SePay: " + result.status()
                    );

                    log.warn(
                            "SePay refund unsuccessful: refundId={}, status={}",
                            refundId,
                            result.status()
                    );
                }

                // ---------------------------------------------
                // UNKNOWN STATUS
                // ---------------------------------------------

                default -> {

                    throw new IllegalStateException(
                            "Trạng thái SePay chưa hỗ trợ: "
                                    + result.status()
                    );
                }
            }

            refundRepository.save(refund);

                if (refund.getStatus() == RefundStatus.COMPLETED
                        || refund.getStatus() == RefundStatus.FAILED) {

                Payment payment = paymentRepository
                        .findById(refund.getPaymentId())
                        .orElseThrow();

                String eventType =
                        refund.getStatus() == RefundStatus.COMPLETED
                                ? "REFUND_COMPLETED"
                                : "REFUND_FAILED";

                notificationOutboxService.enqueueRefundEvent(
                        refund,
                        payment,
                        eventType
                );
                }
        });
    }

    // =========================================================
    // PARSE SEPAY ERROR RESPONSE
    // =========================================================

    private SepayError parseSepayError(
            String responseBody
    ) {

        String errorCode = "UNKNOWN";
        String errorMessage = "SePay không cung cấp chi tiết lỗi";

        if (responseBody == null
                || responseBody.isBlank()) {

            return new SepayError(
                    errorCode,
                    errorMessage
            );
        }

        try {

            JsonNode json = OBJECT_MAPPER.readTree(
                    responseBody
            );

            JsonNode nestedError = json.path("error");

            String parsedCode = json.path("error_code")
                    .asText("");

            if (parsedCode.isBlank()) {
                parsedCode = nestedError
                        .path("error_code")
                        .asText("");
            }

            if (parsedCode.isBlank()) {
                parsedCode = nestedError
                        .path("code")
                        .asText("");
            }

            String parsedMessage = json.path("message")
                    .asText("");

            if (parsedMessage.isBlank()) {
                parsedMessage = nestedError
                        .path("message")
                        .asText("");
            }

            if (!parsedCode.isBlank()) {
                errorCode = parsedCode;
            }

            if (!parsedMessage.isBlank()) {
                errorMessage = parsedMessage;
            }

        } catch (Exception ex) {

            log.warn(
                    "Unable to parse SePay error response"
            );
        }

        // Chỉ lưu một đoạn thông báo để tránh ghi quá dài.
        // Không lưu raw HTTP response hoặc token.
        errorCode = sanitizeErrorText(errorCode, 80);
        errorMessage = sanitizeErrorText(errorMessage, 300);

        return new SepayError(
                errorCode,
                errorMessage
        );
    }

    // =========================================================
    // SANITIZE ERROR TEXT FOR LOGS / DATABASE
    // =========================================================

    private String sanitizeErrorText(
            String value,
            int maxLength
    ) {

        if (value == null) {
            return "";
        }

        String normalized = value
                .replaceAll("[\\r\\n\\t]", " ")
                .trim();

        if (normalized.length() > maxLength) {

            return normalized.substring(
                    0,
                    maxLength
            );
        }

        return normalized;
    }

    // =========================================================
    // HANDLE HTTP ERRORS FROM SEPAY
    // =========================================================

    private void handleSepayHttpFailure(
            Long refundId,
            RestClientResponseException ex
    ) {

        int httpStatus = ex.getStatusCode().value();

        SepayError error = parseSepayError(
                ex.getResponseBodyAsString()
        );

        String errorCode = error.code();
        String errorMessage = error.message();

        // Không ghi raw response hoặc Authorization vào log.

        log.error(
                "SePay Refund HTTP failure: refundId={}, http={}, errorCode={}, message={}",
                refundId,
                httpStatus,
                errorCode,
                errorMessage
        );

        // -----------------------------------------------------
        // HTTP 4XX: REQUIRE MANUAL REVIEW
        // -----------------------------------------------------

        if (httpStatus == 408 || httpStatus == 429) {
            // Retry with the same persisted key; never create a second refund.
            return;
        }

        if (httpStatus >= 400 && httpStatus < 500) {

            String detail = String.format(
                    "SePay HTTP %d [%s]: %s",
                    httpStatus,
                    errorCode,
                    errorMessage
            );

            final String failureReason =
                    sanitizeErrorText(detail, 500);

            transactionTemplate.executeWithoutResult(tx -> {

                PaymentRefund refund = refundRepository
                        .findByIdForUpdate(refundId)
                        .orElseThrow();

                if (refund.getStatus()
                        != RefundStatus.PROCESSING) {

                    return;
                }

                refund.setStatus(RefundStatus.REVIEW_REQUIRED);

                refund.setFailureReason(failureReason);

                refund.setUpdatedAt(LocalDateTime.now());

                refundRepository.save(refund);

                Payment payment = paymentRepository
                        .findById(refund.getPaymentId())
                        .orElseThrow();

                notificationOutboxService.enqueueRefundEvent(
                        refund,
                        payment,
                        "REFUND_REVIEW_REQUIRED"
                );
            });

            log.warn(
                    "SePay refund moved to REVIEW_REQUIRED: refundId={}, errorCode={}",
                    refundId,
                    errorCode
            );

            return;
        }

        // -----------------------------------------------------
        // HTTP 5XX: RESULT MAY BE UNKNOWN
        // -----------------------------------------------------

        // SePay có thể đã nhận request nhưng response thất bại.
        // Không thay idempotency key.
        // Giữ PROCESSING để có thể đối soát.

        log.warn(
                "SePay refund requires reconciliation: refundId={}, http={}",
                refundId,
                httpStatus
        );
    }
}
