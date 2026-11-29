
package com.booking_service.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class BookingResponseTimeoutWorker {

    private final BookingRepository bookingRepository;
    private final BookingService bookingService;

    @Scheduled(
        fixedDelayString =
            "${booking.response-timeout.scan-ms:10000}"
    )
    public void cancelExpiredBookings() {

        List<Long> expiredBookingIds =
                bookingRepository.findPendingResponseTimeoutIds(
                        LocalDateTime.now(),
                        PageRequest.of(0, 100)
                );

        for (Long bookingId : expiredBookingIds) {
            try {
                bookingService.cancelPendingResponseTimeout(
                        bookingId
                );
            } catch (Exception exception) {
                System.err.println(
                        "AUTO CANCEL FAILED: bookingId="
                        + bookingId
                        + ", error="
                        + exception.getMessage()
                );
            }
        }
    }
}
