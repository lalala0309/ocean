
package com.booking_service.service;

import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import com.booking_service.config.BusinessTime;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingArrival;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.BookingType;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class BookingProviderLatePolicy {

    // Chuẩn hóa hạn đến trễ theo thời điểm lưu trữ.
    private final BusinessTime businessTime;

    @Value("${booking.provider.late-minutes:30}")
    private long providerLateMinutes;

    public boolean canCancel(
            Booking booking,
            BookingArrival arrival,
            LocalDateTime now) {
        if (booking.getBookingType() != BookingType.SCHEDULED
                || booking.getScheduledTime() == null) {
            return false;
        }

        BookingStatus status = booking.getStatus();

        if (status != BookingStatus.CONFIRMED
                && status != BookingStatus.ON_THE_WAY
                && status != BookingStatus.ARRIVAL_CONFIRMING) {
            return false;
        }

        LocalDateTime deadline = businessTime.toStorageTime(booking.getScheduledTime())
                .plusMinutes(providerLateMinutes);

        if (now.isBefore(deadline)) {
            return false;
        }

        if (arrival == null) {
            return true;
        }

        if (Boolean.TRUE.equals(
                arrival.getCustomerMetConfirmed())) {
            return false;
        }

        if (arrival.getServiceStartedAt() != null) {
            return false;
        }

        return arrival.getReportedAt() == null
                || arrival.getReportedAt().isAfter(deadline);
    }
}
