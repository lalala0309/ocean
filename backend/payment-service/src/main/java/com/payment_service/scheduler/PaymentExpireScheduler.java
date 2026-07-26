package com.payment_service.scheduler;

import java.time.LocalDateTime;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.payment_service.entity.Payment;
import com.payment_service.enums.PaymentStatus;
import com.payment_service.repository.PaymentRepository;
import com.payment_service.service.PaymentService;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class PaymentExpireScheduler {

    private static final Logger log =
            LoggerFactory.getLogger(PaymentExpireScheduler.class);

    private final PaymentRepository paymentRepository;
    private final PaymentService paymentService;

    @Scheduled(fixedDelay = 60000)
    public void findExpiredPayments() {

        LocalDateTime now = LocalDateTime.now();

        List<Payment> expiredPayments =
                paymentRepository.findByStatusAndExpiredAtLessThanEqual(
                        PaymentStatus.PENDING,
                        now
                );

        if (expiredPayments.isEmpty()) {
            return;
        }

        int successCount = 0;
        int failedCount = 0;

        for (Payment payment : expiredPayments) {
            try {
                paymentService.expirePayment(payment);

                successCount++;

                log.info(
                        "Payment expired successfully: paymentCode={}, bookingId={}",
                        payment.getPaymentCode(),
                        payment.getBookingId()
                );

            } catch (Exception exception) {
                failedCount++;

                log.error(
                        "Failed to expire payment: paymentCode={}, bookingId={}",
                        payment.getPaymentCode(),
                        payment.getBookingId(),
                        exception
                );
            }
        }

        log.info(
                "Payment expiration completed: found={}, success={}, failed={}",
                expiredPayments.size(),
                successCount,
                failedCount
        );
    }
}