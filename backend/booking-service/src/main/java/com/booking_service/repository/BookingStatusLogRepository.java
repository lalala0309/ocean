package com.booking_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.booking_service.entity.BookingStatusLog;

@Repository
public interface BookingStatusLogRepository
        extends JpaRepository<BookingStatusLog, Long> {

    // =====================================================
    // LẤY LỊCH SỬ BOOKING - PHƯƠNG THỨC CŨ
    // =====================================================

    List<BookingStatusLog>
    findByBookingBookingIdOrderByChangedAtDesc(
            Long bookingId
    );

    // =====================================================
    // LẤY LỊCH SỬ TIMELINE - PHƯƠNG THỨC MỚI
    // =====================================================

    List<BookingStatusLog>
    findByBooking_BookingIdOrderByChangedAtDescLogIdDesc(
            Long bookingId
    );

    // =====================================================
    // TÌM LỊCH SỬ THEO NGƯỜI THỰC HIỆN
    // =====================================================

    List<BookingStatusLog> findByChangedBy(
            String changedBy
    );
}