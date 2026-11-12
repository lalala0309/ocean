
package com.payment_service.scheduler;

import com.payment_service.entity.Payment;
import com.payment_service.enums.PaymentMethod;
import com.payment_service.enums.PaymentStatus;
import com.payment_service.repository.PaymentRepository;
import com.payment_service.service.PaymentService;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentExpireScheduler {

    private final PaymentRepository paymentRepository;

    private final PaymentService paymentService;

    // =====================================================
    // EXPIRE SEPAY PAYMENTS
    // =====================================================

    @Scheduled(
            fixedDelayString =
                    "${payment.expiration.check-delay-ms:60000}"
    )
    public void findExpiredPayments() {

        LocalDateTime now = LocalDateTime.now();

        List<Payment> expiredPayments =
                paymentRepository
                        .findByPaymentMethodAndStatusAndExpiredAtLessThanEqual(
                                PaymentMethod.SEPAY,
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

            } catch (Exception exception) {

                failedCount++;

                log.error(
                        "Unable to expire SePay Payment: "
                                + "paymentId={}, bookingId={}",
                        payment.getPaymentId(),
                        payment.getBookingId(),
                        exception
                );
            }
        }

        log.info(
                "SePay expiration finished: "
                        + "found={}, success={}, failed={}",
                expiredPayments.size(),
                successCount,
                failedCount
        );
    }
}
