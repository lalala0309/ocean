package com.payment_service.service.impl;

import com.payment_service.entity.Payment;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.stereotype.Service;

import com.payment_service.client.BookingClient;

import com.payment_service.dto.SepayWebhookRequestDTO;
import com.payment_service.entity.PaymentWebhookEvent;
import com.payment_service.entity.PaymentStatusLog;
import com.payment_service.enums.WebhookProcessingStatus;
import com.payment_service.enums.PaymentStatus;
import com.payment_service.repository.PaymentRepository;
import com.payment_service.repository.PaymentWebhookEventRepository;
import com.payment_service.repository.PaymentStatusLogRepository;
import com.payment_service.service.SepayWebhookService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class SepayWebhookServiceImpl implements SepayWebhookService {

    private static final Pattern PAYMENT_CODE_PATTERN =
                Pattern.compile(
                        "OCEAN-?([A-Z0-9]+)",
                        Pattern.CASE_INSENSITIVE
                );

    private final PaymentWebhookEventRepository paymentWebhookEventRepository;
    private final PaymentRepository paymentRepository;
    private final PaymentStatusLogRepository paymentStatusLogRepository;
    private final BookingClient bookingClient;

    @Override
    public void processWebhook(
            SepayWebhookRequestDTO request,
            String rawPayload
    ) {

        log.info("========== SEPAY WEBHOOK ==========");
        log.info("Webhook data: {}", request);

        String bankTransactionId = request.getReferenceCode();

        boolean alreadyProcessed =
                bankTransactionId != null
                && !bankTransactionId.isBlank()
                && paymentWebhookEventRepository
                        .existsByBankTransactionIdAndProcessingStatus(
                                bankTransactionId,
                                WebhookProcessingStatus.PROCESSED
                        );

        if (alreadyProcessed) {

        PaymentWebhookEvent duplicateEvent =
                PaymentWebhookEvent.builder()
                        .gatewayName(request.getGateway())
                        .gatewayEventId(
                                request.getId() != null
                                        ? request.getId().toString()
                                        : null
                        )
                        .bankTransactionId(bankTransactionId)
                        .transferContent(request.getContent())
                        .transferAmount(
                                request.getTransferAmount() != null
                                        ? BigDecimal.valueOf(
                                                request.getTransferAmount()
                                        )
                                        : null
                        )
                        .payload(rawPayload)
                        .processingStatus(
                                WebhookProcessingStatus.DUPLICATE
                        )
                        .errorMessage(
                                "Giao dịch đã được xử lý trước đó"
                        )
                        .receivedAt(LocalDateTime.now())
                        .processedAt(LocalDateTime.now())
                        .build();

        paymentWebhookEventRepository.save(duplicateEvent);

        log.warn(
                "Duplicate webhook ignored. bankTransactionId={}",
                bankTransactionId
        );

        return;
    }

        PaymentWebhookEvent event = PaymentWebhookEvent.builder()
                .gatewayName(request.getGateway())
                .gatewayEventId(
                        request.getId() != null
                                ? request.getId().toString()
                                : null
                )
                .bankTransactionId(request.getReferenceCode())
                .transferContent(request.getContent())
                .transferAmount(
                        request.getTransferAmount() != null
                                ? BigDecimal.valueOf(
                                        request.getTransferAmount()
                                )
                                : null
                )
                .payload(rawPayload)
                .processingStatus(
                        WebhookProcessingStatus.RECEIVED
                )
                .receivedAt(LocalDateTime.now())
                .build();

        paymentWebhookEventRepository.save(event);

        String paymentCode =
                extractPaymentCode(request.getContent());

        log.info(
                "Extracted payment code: {}",
                paymentCode
        );

        if (paymentCode == null) {

            event.setProcessingStatus(
                    WebhookProcessingStatus.UNMATCHED
            );

            event.setErrorMessage(
                    "Không tìm thấy mã thanh toán trong nội dung chuyển khoản"
            );

            event.setProcessedAt(LocalDateTime.now());

            paymentWebhookEventRepository.save(event);

            log.warn(
                    "Webhook unmatched: payment code was not found in transfer content"
            );

            return;
        }

        Optional<Payment> paymentOptional =
                paymentRepository.findByPaymentCode(paymentCode);

        if (paymentOptional.isEmpty()) {

            event.setProcessingStatus(
                    WebhookProcessingStatus.UNMATCHED
            );

            event.setErrorMessage(
                    "Không tìm thấy Payment với mã: " + paymentCode
            );

            event.setProcessedAt(LocalDateTime.now());

            paymentWebhookEventRepository.save(event);

            log.warn(
                    "Webhook unmatched: Payment not found for code {}",
                    paymentCode
            );

            return;
        }

        Payment payment = paymentOptional.get();

        log.info(
                "Payment found: {}",
                payment.getPaymentCode()
        );

        if (payment.getAmount().compareTo(event.getTransferAmount()) != 0) {

            event.setProcessingStatus(
                    WebhookProcessingStatus.FAILED
            );

            event.setErrorMessage(
                    "Số tiền thanh toán không khớp"
            );

            event.setProcessedAt(LocalDateTime.now());

            paymentWebhookEventRepository.save(event);

            log.warn(
                    "Amount mismatch. Expected: {}, Actual: {}",
                    payment.getAmount(),
                    event.getTransferAmount()
            );

            return;
        }

        log.info("Payment amount verified successfully.");

        PaymentStatus oldStatus = payment.getStatus();

        payment.setStatus(PaymentStatus.PAID);
        payment.setBankTransactionId( request.getReferenceCode() );
        payment.setPaidAt(LocalDateTime.now());
        payment.setUpdatedAt(LocalDateTime.now());

        paymentRepository.save(payment);

        try {
                bookingClient.markPaymentPaid(
                        payment.getBookingId()
                );
                } catch (Exception e) {
                System.err.println(
                        "Không thể đồng bộ PaymentStatus sang Booking Service: "
                                + e.getMessage()
                );
        }

        PaymentStatusLog statusLog = PaymentStatusLog.builder()
            .payment(payment)
            .oldStatus(oldStatus)
            .newStatus(PaymentStatus.PAID)
            .changedBy("SEPAY_WEBHOOK")
            .note("Thanh toán thành công qua SePay")
            .build();

        paymentStatusLogRepository.save(statusLog);

        event.setPayment(payment);

        event.setProcessingStatus(
                WebhookProcessingStatus.PROCESSED
        );

        event.setProcessedAt(LocalDateTime.now());

        event.setErrorMessage(null);

        paymentWebhookEventRepository.save(event);

        log.info("Webhook processed successfully.");

        log.info("Payment status log created.");

        log.info(
                "Payment [{}] marked as PAID.",
                payment.getPaymentCode()
        );

        log.info("Webhook event saved successfully.");
    }

    private String extractPaymentCode(
            String transferContent
    ) {

        if (
                transferContent == null
                || transferContent.isBlank()
        ) {
            return null;
        }

        Matcher matcher =
                PAYMENT_CODE_PATTERN.matcher(
                        transferContent
                );

        if (!matcher.find()) {
            return null;
        }

        return "OCEAN-" + matcher.group(1).toUpperCase();
    }
}