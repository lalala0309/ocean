package com.booking_service.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.booking_service.entity.BookingCancellation;

@Repository
public interface BookingCancellationRepository
        extends JpaRepository<BookingCancellation, Long> {
    Optional<BookingCancellation> findByBooking_BookingId(Long bookingId);

    boolean existsByBooking_BookingId(
            Long bookingId
    );

}
