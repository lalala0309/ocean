package com.booking_service.repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.PaymentStatus;

import jakarta.persistence.LockModeType;

@Repository
public interface BookingRepository
        extends JpaRepository<Booking, Long> {

    List<Booking> findByCustomerId(Long customerId);

    List<Booking> findByProviderId(Long providerId);

    List<Booking> findByServiceId(Long serviceId);

    List<Booking> findByStatus(BookingStatus status);

    List<Booking> findByCustomerIdAndStatus(
            Long customerId,
            BookingStatus status);

    List<Booking> findByProviderIdAndStatus(
            Long providerId,
            BookingStatus status);

    List<Booking> findByScheduledTimeBetween(
            LocalDateTime start,
            LocalDateTime end);

    List<Booking> findByCustomerIdOrderByCreatedAtDesc(
            Long customerId);

    List<Booking> findByProviderIdOrderByCreatedAtDesc(
            Long providerId);

    @Query("""
            SELECT booking
            FROM Booking booking
            WHERE booking.providerId = :providerId
            AND (
                    LOWER(booking.paymentMethod) IN ('cash', 'cod')
                    OR booking.paymentStatus = :paidStatus
            )
            ORDER BY booking.createdAt DESC
            """)
    List<Booking> findVisibleBookingsForProvider(
            @Param("providerId") Long providerId,
            @Param("paidStatus") PaymentStatus paidStatus);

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
            @Param("bookingId") Long bookingId);

    @Query("""
            SELECT COUNT(b)
            FROM Booking b
            WHERE b.providerId = :providerId
              AND b.status = :status
              AND b.completedAt >= :from
              AND b.completedAt < :to
            """)
    Long countCompletedBookingsForStatistics(
            @Param("providerId") Long providerId,
            @Param("status") BookingStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    @Query("""
            SELECT COALESCE(SUM(b.totalPrice), 0)
            FROM Booking b
            WHERE b.providerId = :providerId
              AND b.status = :status
              AND b.completedAt >= :from
              AND b.completedAt < :to
            """)
    java.math.BigDecimal sumCompletedBookingValueForStatistics(
            @Param("providerId") Long providerId,
            @Param("status") BookingStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    @Query("""
            SELECT b
            FROM Booking b
            WHERE b.providerId = :providerId
              AND b.status = :status
              AND b.completedAt >= :from
              AND b.completedAt < :to
            ORDER BY b.completedAt DESC
            """)
    List<Booking> findCompletedBookingsForStatistics(
            @Param("providerId") Long providerId,
            @Param("status") BookingStatus status,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    long countByProviderIdAndStatus(
        Long providerId,
        BookingStatus status
     );
}
