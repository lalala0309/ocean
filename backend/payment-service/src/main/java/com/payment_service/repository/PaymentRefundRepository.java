package com.payment_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import jakarta.persistence.LockModeType;

import com.payment_service.entity.PaymentRefund;
import com.payment_service.enums.RefundStatus;

@Repository
public interface PaymentRefundRepository
        extends JpaRepository<PaymentRefund, Long> {

    Optional<PaymentRefund> findByRefundCode(
            String refundCode
    );

    Optional<PaymentRefund> findByPaymentId(
            Long paymentId
    );

    Optional<PaymentRefund> findByBookingId(
            Long bookingId
    );

    boolean existsByBankReferenceCode(
            String bankReferenceCode
    );

    Optional<PaymentRefund> findByRefundCodeAndStatus(
            String refundCode,
            RefundStatus status
    );

    List<PaymentRefund> findByCustomerId(
            Long customerId
    );
    Page<PaymentRefund> findByCustomerId(
                Long customerId,
                Pageable pageable
        );

    List<PaymentRefund> findByCustomerIdAndStatus(
            Long customerId,
            RefundStatus status
    );

    List<PaymentRefund> findByStatus(
            RefundStatus status
    );

    List<PaymentRefund> findByStatus(
            RefundStatus status,
            Pageable pageable
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT r
        FROM PaymentRefund r
        WHERE r.refundId = :refundId
    """)
    Optional<PaymentRefund> findByIdForUpdate(
            @Param("refundId") Long refundId
    );

    List<PaymentRefund> findByStatusAndAutoRefundTrue(
        RefundStatus status
        );

    // Trang hoàn tiền cho admin
    @Query(
            value = "SELECT r FROM PaymentRefund r WHERE r.status = :status",
            countQuery = "SELECT COUNT(r) FROM PaymentRefund r WHERE r.status = :status"
    )
    Page<PaymentRefund> searchByStatus(
            @Param("status") RefundStatus status,
            Pageable pageable
    );

    @Query("SELECT r.status, COUNT(r) FROM PaymentRefund r GROUP BY r.status")
    List<Object[]> countGroupByStatus();
}