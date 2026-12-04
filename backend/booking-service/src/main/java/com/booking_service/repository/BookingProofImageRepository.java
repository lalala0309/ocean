package com.booking_service.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.booking_service.entity.BookingProofImage;

public interface BookingProofImageRepository extends JpaRepository<BookingProofImage, Long> {

    List<BookingProofImage> findByBooking_BookingId(Long bookingId);

    List<BookingProofImage> findByBooking_BookingIdIn(
        List<Long> bookingIds
    );
}
