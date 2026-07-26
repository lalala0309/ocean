package com.payment_service.repository;

import com.payment_service.entity.PaymentStatusLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PaymentStatusLogRepository
        extends JpaRepository<PaymentStatusLog, Long> {

    List<PaymentStatusLog> findByPaymentPaymentIdOrderByChangedAtAsc(
            Long paymentId
    );
}