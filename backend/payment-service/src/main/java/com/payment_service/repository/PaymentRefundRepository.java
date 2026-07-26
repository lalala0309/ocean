package com.payment_service.repository;

import java.util.Optional;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.payment_service.entity.PaymentRefund;
import com.payment_service.enums.RefundStatus;

@Repository
public interface PaymentRefundRepository
        extends JpaRepository<PaymentRefund, Long> {

    Optional<PaymentRefund> findByRefundCode(
            String refundCode);

    Optional<PaymentRefund> findByPaymentId(
            Long paymentId);

    Optional<PaymentRefund> findByBookingId(
            Long bookingId);

    boolean existsByBankReferenceCode(
            String bankReferenceCode);

    Optional<PaymentRefund> findByRefundCodeAndStatus(
            String refundCode,
            RefundStatus status);

    List<PaymentRefund> findByCustomerId(
            Long customerId);

    List<PaymentRefund> findByCustomerIdAndStatus(
            Long customerId,
            RefundStatus status);

    List<PaymentRefund> findByStatus(
            RefundStatus status);
}