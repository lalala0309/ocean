
package com.payment_service.service.impl;

import com.payment_service.dto.SepayWebhookRequestDTO;
import com.payment_service.entity.Payment;
import com.payment_service.entity.PaymentStatusLog;
import com.payment_service.entity.PaymentWebhookEvent;
import com.payment_service.enums.PaymentMethod;
import com.payment_service.enums.PaymentStatus;
import com.payment_service.enums.WebhookProcessingStatus;
import com.payment_service.repository.PaymentRepository;
import com.payment_service.repository.PaymentStatusLogRepository;
import com.payment_service.repository.PaymentWebhookEventRepository;
import com.payment_service.service.PaymentNotificationOutboxService;
import com.payment_service.service.SepayWebhookService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
@RequiredArgsConstructor
public class SepayWebhookServiceImpl implements SepayWebhookService {

    private static final String GATEWAY_NAME = "SEPAY";

    private static final String PAYMENT_SUCCESS_EVENT =
            "PAYMENT_SUCCESS";

    private static final Pattern PAYMENT_CODE_PATTERN =
            Pattern.compile(
                    "OCEAN-?([A-Z0-9]+)",
                    Pattern.CASE_INSENSITIVE
            );

    private final PaymentWebhookEventRepository
            paymentWebhookEventRepository;

    private final PaymentRepository paymentRepository;

    private final PaymentStatusLogRepository
            paymentStatusLogRepository;

    // Outbox service hiện có của PAYMENT-SERVICE.
    private final PaymentNotificationOutboxService
            paymentNotificationOutboxService;

    @Value("${payment.test-mode:true}")
    private boolean testMode;

    // =====================================================
    // PROCESS WEBHOOK
    // =====================================================

    @Override
    @Transactional
    public void processWebhook(
            SepayWebhookRequestDTO request,
            String rawPayload
    ) {

        // =================================================
        // 1. CHECK TEST MODE
        // =================================================

        if (!testMode) {
            throw new IllegalStateException(
                    "Ocean chi chap nhan SePay Test Mode"
            );
        }

        if (request == null) {
            throw new IllegalArgumentException(
                    "Webhook request khong duoc de trong"
            );
        }

        LocalDateTime now = LocalDateTime.now();

        // =================================================
        // 2. TRANSACTION ID
        // =================================================

        String gatewayEventId =
                request.getId() == null
                        ? null
                        : request.getId().toString();

        String bankTransactionId =
                gatewayEventId != null
                        ? gatewayEventId
                        : request.getReferenceCode();

        log.info(
                "Received SePay Test Mode webhook: eventId={}, bankReference={}",
                gatewayEventId,
                request.getReferenceCode()
        );

        // =================================================
        // 3. DUPLICATE CHECK
        // =================================================

        boolean alreadyProcessed =
                bankTransactionId != null
                        && !bankTransactionId.isBlank()
                        && paymentWebhookEventRepository
                        .existsByBankTransactionIdAndProcessingStatus(
                                bankTransactionId,
                                WebhookProcessingStatus.PROCESSED
                        );

        if (alreadyProcessed) {

        // Webhook nay da duoc xu ly thanh cong truoc do.
        // Khong tao them PaymentWebhookEvent vi database
        // co UNIQUE (gateway_name, gateway_event_id).
        //
        // Khong cap nhat Payment, PaymentStatusLog
        // hoac tao them PAYMENT_SUCCESS Outbox.

        log.warn(
                "Duplicate SePay webhook ignored: transactionId={}",
                bankTransactionId
        );

        return;
        }

        // =================================================
        // 4. SAVE RECEIVED WEBHOOK
        // =================================================

        PaymentWebhookEvent event =
                buildEvent(
                        request,
                        rawPayload,
                        bankTransactionId,
                        now
                );

        paymentWebhookEventRepository.save(event);

        // =================================================
        // 5. VALIDATE TRANSACTION ID
        // =================================================

        if (
                gatewayEventId == null
                        || gatewayEventId.isBlank()
        ) {

            rejectEvent(
                    event,
                    WebhookProcessingStatus.FAILED,
                    "Webhook khong co ID giao dich SePay"
            );

            return;
        }

        // =================================================
        // 6. VALIDATE AMOUNT
        // =================================================

        BigDecimal transferAmount =
                event.getTransferAmount();

        if (
                transferAmount == null
                        || transferAmount.signum() <= 0
        ) {

            rejectEvent(
                    event,
                    WebhookProcessingStatus.FAILED,
                    "So tien giao dich khong hop le"
            );

            return;
        }

        // =================================================
        // 7. EXTRACT PAYMENT CODE
        // =================================================

        String paymentCode =
                extractPaymentCode(
                        request.getContent()
                );

        if (paymentCode == null) {

            rejectEvent(
                    event,
                    WebhookProcessingStatus.UNMATCHED,
                    "Khong tim thay ma thanh toan OCEAN"
            );

            return;
        }

        log.info(
                "Extracted payment code: {}",
                paymentCode
        );

        // =================================================
        // 8. LOCK PAYMENT
        // =================================================

        Optional<Payment> paymentOptional =
                paymentRepository.findByPaymentCodeForUpdate(
                        paymentCode
                );

        if (paymentOptional.isEmpty()) {

            rejectEvent(
                    event,
                    WebhookProcessingStatus.UNMATCHED,
                    "Khong tim thay Payment: " + paymentCode
            );

            return;
        }

        Payment payment = paymentOptional.get();

        event.setPayment(payment);

        // =================================================
        // 9. CHECK PAYMENT METHOD
        // =================================================

        if (
                payment.getPaymentMethod()
                        != PaymentMethod.SEPAY
        ) {

            rejectEvent(
                    event,
                    WebhookProcessingStatus.FAILED,
                    "Payment khong su dung SEPAY"
            );

            return;
        }

        // =================================================
        // 10. CHECK PAYMENT STATUS
        // =================================================

        if (
                payment.getStatus()
                        != PaymentStatus.PENDING
        ) {

            rejectEvent(
                    event,
                    WebhookProcessingStatus.FAILED,
                    "Payment khong con PENDING. Trang thai: "
                            + payment.getStatus()
                            + ". Can doi soat neu da nhan tien."
            );

            return;
        }

        // =================================================
        // 11. CHECK PAYMENT DEADLINE
        // =================================================

        now = LocalDateTime.now();

        if (
                payment.getExpiredAt() == null
                        || !now.isBefore(
                                payment.getExpiredAt()
                        )
        ) {

            rejectEvent(
                    event,
                    WebhookProcessingStatus.FAILED,
                    "Webhook den sau han thanh toan. "
                            + "Khong tu dong xac nhan; can doi soat."
            );

            return;
        }

        // =================================================
        // 12. CHECK PAYMENT AMOUNT
        // =================================================

        if (
                payment.getAmount() == null
                        || payment.getAmount()
                        .compareTo(transferAmount) != 0
        ) {

            rejectEvent(
                    event,
                    WebhookProcessingStatus.FAILED,
                    "So tien khong khop. Expected="
                            + payment.getAmount()
                            + ", actual="
                            + transferAmount
            );

            return;
        }

        // =================================================
        // 13. MARK PAYMENT PAID
        // =================================================

        PaymentStatus oldStatus =
                payment.getStatus();

        payment.setStatus(
                PaymentStatus.PAID
        );

        payment.setBankTransactionId(
                bankTransactionId
        );

        payment.setPaidAt(now);
        payment.setUpdatedAt(now);

        // Booking sync sẽ chạy sau khi transaction commit.
        payment.setBookingSyncPending(true);
        payment.setBookingSyncedAt(null);

        Payment savedPayment =
                paymentRepository.save(payment);

        // =================================================
        // 14. SAVE PAYMENT STATUS LOG
        // =================================================

        PaymentStatusLog statusLog =
                PaymentStatusLog.builder()
                        .payment(savedPayment)
                        .oldStatus(oldStatus)
                        .newStatus(PaymentStatus.PAID)
                        .changedBy("SEPAY_TEST_WEBHOOK")
                        .note(
                                "Thanh toan gia lap thanh cong "
                                        + "qua SePay Test Mode"
                        )
                        .build();

        paymentStatusLogRepository.save(statusLog);

        // =================================================
        // 15. ENQUEUE PAYMENT_SUCCESS NOTIFICATION
        // =================================================

        // Ghi Outbox trong cùng transaction với:
        // - Payment chuyển thành PAID
        // - PaymentStatusLog
        // - Webhook event PROCESSED
        //
        // KHÔNG gọi Notification-Service trực tiếp.
        //
        // Outbox service hiện có sẽ tạo dedupKey:
        // PAYMENT:{paymentId}:PAYMENT_SUCCESS
        //
        // Worker sẽ tự gửi sau khi transaction commit.

        paymentNotificationOutboxService.enqueuePaymentEvent(
                savedPayment,
                PAYMENT_SUCCESS_EVENT
        );

        log.info(
                "PAYMENT_SUCCESS queued in Outbox: "
                        + "paymentId={}, bookingId={}, customerId={}",
                savedPayment.getPaymentId(),
                savedPayment.getBookingId(),
                savedPayment.getCustomerId()
        );

        // =================================================
        // 16. SAVE PROCESSED WEBHOOK EVENT
        // =================================================

        event.setPayment(savedPayment);

        event.setProcessingStatus(
                WebhookProcessingStatus.PROCESSED
        );

        event.setErrorMessage(null);
        event.setProcessedAt(now);

        paymentWebhookEventRepository.save(event);

        // =================================================
        // 17. LOG RESULT
        // =================================================

        log.info(
                "Payment PAID and queued for Booking sync: "
                        + "paymentId={}, bookingId={}",
                savedPayment.getPaymentId(),
                savedPayment.getBookingId()
        );

        log.info(
                "Payment marked PAID in Test Mode: "
                        + "paymentId={}, bookingId={}",
                savedPayment.getPaymentId(),
                savedPayment.getBookingId()
        );
    }

    // =====================================================
    // BUILD WEBHOOK EVENT
    // =====================================================

    private PaymentWebhookEvent buildEvent(
            SepayWebhookRequestDTO request,
            String rawPayload,
            String bankTransactionId,
            LocalDateTime now
    ) {

        BigDecimal amount = null;

        if (request.getTransferAmount() != null) {

            amount = BigDecimal.valueOf(
                    request.getTransferAmount()
            );
        }

        return PaymentWebhookEvent.builder()

                .gatewayName(GATEWAY_NAME)

                .gatewayEventId(
                        request.getId() == null
                                ? null
                                : request.getId().toString()
                )

                .bankTransactionId(
                        bankTransactionId
                )

                .transferContent(
                        request.getContent()
                )

                .transferAmount(amount)

                .payload(rawPayload)

                .processingStatus(
                        WebhookProcessingStatus.RECEIVED
                )

                .receivedAt(now)

                .build();
    }

    // =====================================================
    // REJECT WEBHOOK EVENT
    // =====================================================

    private void rejectEvent(
            PaymentWebhookEvent event,
            WebhookProcessingStatus status,
            String reason
    ) {

        event.setProcessingStatus(status);

        event.setErrorMessage(reason);

        event.setProcessedAt(
                LocalDateTime.now()
        );

        paymentWebhookEventRepository.save(event);

        log.warn(
                "SePay Test Mode webhook rejected: {}",
                reason
        );
    }

    // =====================================================
    // EXTRACT PAYMENT CODE
    // =====================================================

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

        return "OCEAN-"
                + matcher.group(1).toUpperCase();
    }
}
