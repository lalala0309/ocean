package com.payment_service.repository;

import com.payment_service.entity.Payment;
import com.payment_service.enums.PaymentStatus;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.time.LocalDateTime;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findByBookingId(Long bookingId);

    boolean existsByBookingId(Long bookingId);

    Optional<Payment> findByPaymentCode(String paymentCode);

    boolean existsByPaymentCode(String paymentCode);

    Optional<Payment> findByBankTransactionId(String bankTransactionId);

    boolean existsByBankTransactionId(String bankTransactionId);

    long countByStatus(PaymentStatus status);

    List<Payment> findByStatusAndExpiredAtLessThanEqual(
            PaymentStatus status,
            LocalDateTime expiredAt
    );
}