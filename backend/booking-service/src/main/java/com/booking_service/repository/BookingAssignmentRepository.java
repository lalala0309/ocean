package com.booking_service.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingStatus;

@Repository
public interface BookingAssignmentRepository
        extends JpaRepository<BookingAssignment, Long> {
    List<BookingAssignment> findByBooking_BookingId(Long bookingId);

    List<BookingAssignment> findByEmployeeId(Long employeeId);

    Optional<BookingAssignment> findByBooking_BookingIdAndEmployeeId(
            Long bookingId,
            Long employeeId);

    @Query("""
                SELECT DISTINCT a.employeeId
                FROM BookingAssignment a
                JOIN a.booking b
                WHERE a.employeeId IN :employeeIds
                  AND b.status IN :activeStatuses
                  AND a.status = 'ASSIGNED'
            """)
    List<Long> findBusyEmployeeIds(
            @Param("employeeIds") List<Long> employeeIds,
            @Param("activeStatuses") List<BookingStatus> activeStatuses);

    List<BookingAssignment> findByStaffUserIdOrderByAssignedAtDesc(Long staffUserId);

    List<BookingAssignment> findByEmployeeIdOrderByAssignedAtDesc(Long employeeId);

    Optional<BookingAssignment> findTopByBooking_BookingIdOrderByAssignedAtDesc(Long bookingId);

    Optional<BookingAssignment> findTopByBooking_BookingIdAndStaffUserIdOrderByAssignedAtDesc(
            Long bookingId,
            Long staffUserId);

    Optional<BookingAssignment> findFirstByBooking_BookingIdOrderByAssignedAtDesc(Long bookingId);

        Optional<BookingAssignment>
        findFirstByBooking_BookingIdAndStatusOrderByAssignedAtDesc(
                Long bookingId,
                String status
        );


}
