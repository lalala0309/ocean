package com.booking_service.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingStatus;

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

    boolean existsByProviderIdAndStatusIn(
            Long providerId,
            List<BookingStatus> statuses);
}