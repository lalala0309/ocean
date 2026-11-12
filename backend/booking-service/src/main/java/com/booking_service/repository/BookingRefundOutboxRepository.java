package com.booking_service.repository;

import com.booking_service.entity.BookingRefundOutbox;

import jakarta.persistence.LockModeType;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface BookingRefundOutboxRepository
        extends JpaRepository<BookingRefundOutbox, Long> {

    Optional<BookingRefundOutbox> findByBookingId(
            Long bookingId
    );

    @Query("""
        SELECT o.id
        FROM BookingRefundOutbox o
        WHERE o.status IN ('PENDING', 'PROCESSING')
          AND o.nextAttemptAt <= :now
        ORDER BY o.id ASC
    """)
    List<Long> findDueIds(
            @Param("now") LocalDateTime now,
            Pageable pageable
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        SELECT o
        FROM BookingRefundOutbox o
        WHERE o.id = :id
    """)
    Optional<BookingRefundOutbox> findByIdForUpdate(
            @Param("id") Long id
    );
}