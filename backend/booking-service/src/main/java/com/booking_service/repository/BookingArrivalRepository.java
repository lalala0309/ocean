package com.booking_service.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.booking_service.entity.BookingArrival;

@Repository
public interface BookingArrivalRepository
        extends JpaRepository<BookingArrival, Long> {

    Optional<BookingArrival> findByBooking_BookingId(
            Long bookingId
    );

    boolean existsByBooking_BookingId(Long bookingId);

    List<BookingArrival>
    findByWaitingDeadlineLessThanEqualAndNoShowProcessedAtIsNull(
            LocalDateTime currentTime
    );

    List<BookingArrival> findByBooking_BookingIdIn(
        List<Long> bookingIds
        );
}