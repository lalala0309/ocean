package com.booking_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.booking_service.entity.BookingStatusLog;

@Repository
public interface BookingStatusLogRepository
        extends JpaRepository<BookingStatusLog, Long> {

    List<BookingStatusLog> findByBookingBookingIdOrderByChangedAtDesc(Long bookingId);

    List<BookingStatusLog> findByChangedBy(String changedBy);
}
