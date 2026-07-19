package com.booking_service.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingStatus;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    List<Booking> findByCustomerId(Long customerId);

    List<Booking> findByProviderId(Long providerId);

    List<Booking> findByServiceId(Long serviceId);

    List<Booking> findByStatus(String status);

    List<Booking> findByCustomerIdAndStatus(Long customerId, String status);

    List<Booking> findByProviderIdAndStatus(Long providerId, String status);

    List<Booking> findByScheduledTimeBetween(
            LocalDateTime start,
            LocalDateTime end);

    List<Booking> findByCustomerIdOrderByCreatedAtDesc(
            Long customerId);

    List<Booking> findByProviderIdOrderByCreatedAtDesc(
            Long providerId);

    boolean existsByProviderIdAndStatusIn(
            Long providerId,
            List<BookingStatus> statuses);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
        @Query("""
                SELECT booking
                FROM Booking booking
                WHERE booking.bookingId = :bookingId
                """)
        Optional<Booking> findByIdForUpdate(
                @Param("bookingId")
                Long bookingId
        );
}
