package com.booking_service.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.booking_service.entity.BookingPayoutOutbox;

import jakarta.persistence.LockModeType;

@Repository
public interface BookingPayoutOutboxRepository
        extends JpaRepository<BookingPayoutOutbox, Long> {

    Optional<BookingPayoutOutbox> findByBookingId(
            Long bookingId);

    @Query("""
                SELECT o.id
                FROM BookingPayoutOutbox o
                WHERE o.status IN ('PENDING', 'PROCESSING')
                  AND o.nextAttemptAt <= :now
                ORDER BY o.id ASC
            """)
    List<Long> findDueIds(
            @Param("now") LocalDateTime now,
            Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
                SELECT o
                FROM BookingPayoutOutbox o
                WHERE o.id = :id
            """)
    Optional<BookingPayoutOutbox> findByIdForUpdate(
            @Param("id") Long id);

    boolean existsByBookingId(
            Long bookingId);
}
