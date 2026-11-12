package com.payment_service.service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.payment_service.entity.PaymentRefund;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.payment_service.entity.Payment;
import com.payment_service.entity.PaymentNotificationOutbox;
import com.payment_service.enums.PaymentMethod;
import com.payment_service.repository.PaymentNotificationOutboxRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class PaymentNotificationOutboxService {

    private final PaymentNotificationOutboxRepository repository;
    private final ObjectMapper objectMapper;

    @Transactional
    public void enqueuePaymentEvent(
            Payment payment,
            String eventType
    ) {
        if (payment == null || payment.getPaymentId() == null) {
            throw new IllegalArgumentException(
                    "Payment chưa được lưu."
            );
        }

        if (payment.getPaymentMethod() != PaymentMethod.SEPAY) {
            return;
        }

        if (payment.getCustomerId() == null ||
                payment.getBookingId() == null) {
            throw new IllegalArgumentException(
                    "Payment thiếu customerId hoặc bookingId."
            );
        }

        String dedupKey =
                "PAYMENT:" + payment.getPaymentId() + ":" + eventType;

        if (repository.existsByDedupKey(dedupKey)) {
            return;
        }

        LocalDateTime now = LocalDateTime.now();

        Map<String, Object> data = new HashMap<>();

        data.put("bookingId", payment.getBookingId());
        data.put("paymentId", payment.getPaymentId());
        data.put("amount", payment.getAmount());
        data.put("paymentMethod", "SEPAY");
        data.put("paymentStatus", payment.getStatus().name());

        if (payment.getExpiredAt() != null) {
            data.put(
                    "expiredAt",
                    payment.getExpiredAt().toString()
            );
        }

        Map<String, Object> event = new HashMap<>();

        event.put("eventId", UUID.randomUUID().toString());
        event.put("sourceService", "PAYMENT_SERVICE");
        event.put("recipientUserId", payment.getCustomerId());
        event.put("eventType", eventType);
        event.put("referenceType", "BOOKING");
        event.put("referenceId", payment.getBookingId());
        event.put("occurredAt", now.toString());
        event.put("data", data);

        String payload;

        try {
            payload = objectMapper.writeValueAsString(event);
        } catch (JsonProcessingException exception) {
            throw new IllegalStateException(
                    "Không thể tạo payload thông báo thanh toán.",
                    exception
            );
        }

        PaymentNotificationOutbox outbox =
                PaymentNotificationOutbox.builder()
                        .eventId((String) event.get("eventId"))
                        .dedupKey(dedupKey)
                        .recipientUserId(payment.getCustomerId())
                        .eventType(eventType)
                        .referenceType("BOOKING")
                        .referenceId(payment.getBookingId())
                        .payload(payload)
                        .status("PENDING")
                        .retryCount(0)
                        .nextRetryAt(now)
                        .createdAt(now)
                        .build();

        repository.save(outbox);
    }

    @Transactional
        public void enqueueRefundEvent(
                PaymentRefund refund,
                Payment payment,
                String eventType
        ) {
            if (refund == null || refund.getRefundId() == null) {
                throw new IllegalArgumentException("Refund chưa được lưu.");
            }

            if (payment == null || payment.getPaymentId() == null) {
                throw new IllegalArgumentException("Payment không hợp lệ.");
            }

            if (payment.getPaymentMethod() != PaymentMethod.SEPAY) {
                return;
            }

            if (refund.getCustomerId() == null || refund.getBookingId() == null) {
                throw new IllegalArgumentException(
                        "Refund thiếu customerId hoặc bookingId."
                );
            }

            if (!refund.getPaymentId().equals(payment.getPaymentId())
                    || !refund.getBookingId().equals(payment.getBookingId())
                    || !refund.getCustomerId().equals(payment.getCustomerId())) {
                throw new IllegalArgumentException(
                        "Thông tin Refund không khớp Payment."
                );
            }

            String dedupKey =
                    "REFUND:" + refund.getRefundId() + ":" + eventType;

            if (repository.existsByDedupKey(dedupKey)) {
                return;
            }

            LocalDateTime now = LocalDateTime.now();

            Map<String, Object> data = new HashMap<>();

            data.put("bookingId", refund.getBookingId());
            data.put("paymentId", payment.getPaymentId());
            data.put("refundId", refund.getRefundId());
            data.put("refundCode", refund.getRefundCode());
            data.put("amount", refund.getAmount());
            data.put("paymentMethod", "SEPAY");
            data.put("paymentStatus", payment.getStatus().name());
            data.put("refundStatus", refund.getStatus().name());

            if (refund.getSepayRefundId() != null) {
                data.put("sepayRefundId", refund.getSepayRefundId());
            }

            Map<String, Object> event = new HashMap<>();

            String eventId = UUID.randomUUID().toString();

            event.put("eventId", eventId);
            event.put("sourceService", "PAYMENT_SERVICE");
            event.put("recipientUserId", refund.getCustomerId());
            event.put("eventType", eventType);
            event.put("referenceType", "BOOKING");
            event.put("referenceId", refund.getBookingId());
            event.put("occurredAt", now.toString());
            event.put("data", data);

            String payload;

            try {
                payload = objectMapper.writeValueAsString(event);
            } catch (JsonProcessingException exception) {
                throw new IllegalStateException(
                        "Không thể tạo payload thông báo hoàn tiền.",
                        exception
                );
            }

            PaymentNotificationOutbox outbox =
                    PaymentNotificationOutbox.builder()
                            .eventId(eventId)
                            .dedupKey(dedupKey)
                            .recipientUserId(refund.getCustomerId())
                            .eventType(eventType)
                            .referenceType("BOOKING")
                            .referenceId(refund.getBookingId())
                            .payload(payload)
                            .status("PENDING")
                            .retryCount(0)
                            .nextRetryAt(now)
                            .createdAt(now)
                            .build();

            repository.save(outbox);
        }
}