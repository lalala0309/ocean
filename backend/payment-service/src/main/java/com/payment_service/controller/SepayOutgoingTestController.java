package com.payment_service.controller;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment_service.dto.SepayWebhookRequestDTO;
import com.payment_service.entity.PaymentRefund;
import com.payment_service.service.PaymentRefundService;

@RestController
@RequestMapping("/api/payments/webhook")
public class SepayOutgoingTestController {

    private static final Logger log =
            LoggerFactory.getLogger(
                    SepayOutgoingTestController.class
            );

    private static final ObjectMapper objectMapper =
            new ObjectMapper();

    /*
     * Hỗ trợ cả hai dạng:
     *
     * OCEAN-REF-5949E100BC
     * OCEANREF5949E100BC
     *
     * Một số ngân hàng có thể tự loại bỏ dấu "-"
     * trong nội dung chuyển khoản.
     */
    private static final Pattern REFUND_CODE_PATTERN =
            Pattern.compile(
                    "OCEAN-?REF-?([A-Z0-9]+)",
                    Pattern.CASE_INSENSITIVE
            );

    private final PaymentRefundService paymentRefundService;

    public SepayOutgoingTestController(
            PaymentRefundService paymentRefundService
    ) {
        this.paymentRefundService =
                paymentRefundService;
    }

    @PostMapping("/sepay/outgoing-test")
    public ResponseEntity<Map<String, Object>>
    receiveOutgoingTestWebhook(
            @RequestBody SepayWebhookRequestDTO request
    ) {

        log.info("==============================================");
        log.info("RECEIVED SEPAY OUTGOING TEST WEBHOOK");

        try {
            log.info(
                    "FULL JSON:\n{}",
                    objectMapper
                            .writerWithDefaultPrettyPrinter()
                            .writeValueAsString(request)
            );
        } catch (Exception e) {
            log.error(
                    "Cannot print webhook JSON",
                    e
            );
        }

        log.info(
                "Transfer type: {}",
                request.getTransferType()
        );

        log.info(
                "Transfer amount: {}",
                request.getTransferAmount()
        );

        log.info(
                "Content: {}",
                request.getContent()
        );

        log.info(
                "Description: {}",
                request.getDescription()
        );

        log.info(
                "Reference code: {}",
                request.getReferenceCode()
        );

        log.info(
                "Webhook id: {}",
                request.getId()
        );

        log.info(
                "Transaction date: {}",
                request.getTransactionDate()
        );

        if (request.getTransferType() == null
                || !"out".equalsIgnoreCase(
                        request.getTransferType()
                )) {

            log.warn(
                    "Bỏ qua webhook vì không phải giao dịch tiền ra."
            );

            return ResponseEntity.ok(
                    Map.of(
                            "success",
                            true,
                            "ignored",
                            true,
                            "message",
                            "Không phải giao dịch tiền ra"
                    )
            );
        }

        String refundCode =
                extractRefundCode(
                        request.getContent(),
                        request.getDescription()
                );

        if (refundCode == null) {
            log.warn(
                    "Không tìm thấy refundCode trong webhook tiền ra."
            );

            return ResponseEntity
                    .badRequest()
                    .body(
                            Map.of(
                                    "success",
                                    false,
                                    "message",
                                    "Không tìm thấy refundCode"
                            )
                    );
        }

        String bankTransactionId =
                request.getId() != null
                        ? String.valueOf(
                                request.getId()
                        )
                        : null;

        String bankReferenceCode =
                request.getReferenceCode();

        PaymentRefund completedRefund =
                paymentRefundService.completeRefund(
                        refundCode,
                        bankTransactionId,
                        bankReferenceCode
                );

        log.info(
                "Refund {} đã được xác nhận COMPLETED",
                completedRefund.getRefundCode()
        );

        log.info("==============================================");

        return ResponseEntity.ok(
                Map.of(
                        "success",
                        true,
                        "refundCode",
                        completedRefund.getRefundCode(),
                        "status",
                        completedRefund.getStatus().name()
                )
        );
    }

    private String extractRefundCode(
            String content,
            String description
    ) {

        String source =
                (content != null ? content : "")
                        + " "
                        + (description != null
                        ? description
                        : "");

        Matcher matcher =
                REFUND_CODE_PATTERN.matcher(
                        source.toUpperCase()
                );

        if (!matcher.find()) {
            return null;
        }

        /*
         * Luôn chuẩn hóa lại theo đúng format đang lưu trong database:
         * OCEAN-REF-XXXXXXXXXX
         */
        return "OCEAN-REF-"
                + matcher.group(1).toUpperCase();
    }
}