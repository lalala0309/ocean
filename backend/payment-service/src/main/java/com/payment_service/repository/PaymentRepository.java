
package com.payment_service.repository;

import com.payment_service.entity.Payment;
import com.payment_service.enums.PaymentMethod;
import com.payment_service.enums.PaymentStatus;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository
        extends JpaRepository<Payment, Long> {

    Optional<Payment> findByBookingId(Long bookingId);

    boolean existsByBookingId(Long bookingId);

    Optional<Payment> findByPaymentCode(String paymentCode);

    boolean existsByPaymentCode(String paymentCode);

    Optional<Payment> findByBankTransactionId(
            String bankTransactionId
    );

    boolean existsByBankTransactionId(
            String bankTransactionId
    );

    long countByStatus(PaymentStatus status);

    // =====================================================
    // PAYMENT EXPIRATION
    // =====================================================

    List<Payment> findByStatusAndExpiredAtLessThanEqual(
            PaymentStatus status,
            LocalDateTime expiredAt
    );

    // =====================================================
    // LOCK PAYMENT BY ID
    // =====================================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT p
            FROM Payment p
            WHERE p.paymentId = :paymentId
            """)
    Optional<Payment> findByIdForUpdate(
            @Param("paymentId") Long paymentId
    );

    // =====================================================
    // LOCK PAYMENT BY PAYMENT CODE
    // =====================================================

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT p
            FROM Payment p
            WHERE p.paymentCode = :paymentCode
            """)
    Optional<Payment> findByPaymentCodeForUpdate(
            @Param("paymentCode") String paymentCode
    );

    // =====================================================
    // LOAD PENDING BOOKING SYNCHRONIZATION
    // =====================================================

    @Query("""
            SELECT p
            FROM Payment p
            WHERE p.bookingSyncPending = true
              AND p.paymentMethod = :paymentMethod
              AND p.status IN :statuses
              AND p.paymentId > :lastPaymentId
            ORDER BY p.paymentId ASC
            """)
    List<Payment> findPendingBookingSyncAfterId(
            @Param("paymentMethod")
            PaymentMethod paymentMethod,

            @Param("statuses")
            List<PaymentStatus> statuses,

            @Param("lastPaymentId")
            Long lastPaymentId,

            Pageable pageable
    );

    // =====================================================
    // MARK SYNCHRONIZATION SUCCESS
    // =====================================================

    @Modifying(clearAutomatically = true)
    @Transactional
    @Query("""
            UPDATE Payment p
            SET p.bookingSyncPending = false,
                p.bookingSyncedAt = :syncedAt
            WHERE p.paymentId = :paymentId
              AND p.status = :expectedStatus
              AND p.bookingSyncPending = true
            """)
    int markBookingSyncCompleted(
            @Param("paymentId") Long paymentId,

            @Param("expectedStatus")
            PaymentStatus expectedStatus,

            @Param("syncedAt")
            LocalDateTime syncedAt
    );
    List<Payment> findByPaymentMethodAndStatusAndExpiredAtLessThanEqual(
        PaymentMethod paymentMethod,
        PaymentStatus status,
        LocalDateTime expiredAt
    );


    // =====================================================
        // LOCK PAYMENT BY BOOKING ID
        // =====================================================

        @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                SELECT p
                FROM Payment p
                WHERE p.bookingId = :bookingId
                """)
        Optional<Payment> findByBookingIdForUpdate(
                @Param("bookingId") Long bookingId
        );
}
