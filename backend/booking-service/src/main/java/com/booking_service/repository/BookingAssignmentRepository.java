package com.booking_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.booking_service.entity.BookingAssignment;

@Repository
public interface BookingAssignmentRepository
        extends JpaRepository<BookingAssignment, Long> {
    List<BookingAssignment> findByBooking_BookingId(Long bookingId);

    List<BookingAssignment> findByEmployeeId(Long employeeId);

    Optional<BookingAssignment> findByBooking_BookingIdAndEmployeeId(
            Long bookingId,
            Long employeeId);
}
