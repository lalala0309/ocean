package com.booking_service.service;

import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingStatusLog;
import com.booking_service.repository.BookingStatusLogRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class BookingStatusHistoryService {

    private final BookingStatusLogRepository
            bookingStatusLogRepository;

    @Transactional(propagation = Propagation.MANDATORY)
    public void recordStatusChange(
            Booking booking,
            String oldStatus,
            String newStatus,
            String changedBy,
            String note
    ) {

        if (booking == null || booking.getBookingId() == null) {
            throw new IllegalArgumentException(
                    "Booking chưa được lưu"
            );
        }

        if (newStatus == null || newStatus.isBlank()) {
            throw new IllegalArgumentException(
                    "Trạng thái mới không hợp lệ"
            );
        }

        if (Objects.equals(oldStatus, newStatus)) {
            return;
        }

        BookingStatusLog log =
                BookingStatusLog.builder()
                        .booking(booking)
                        .oldStatus(oldStatus)
                        .newStatus(newStatus)
                        .changedBy(
                                changedBy == null ||
                                changedBy.isBlank()
                                        ? "SYSTEM"
                                        : changedBy
                        )
                        .note(note)
                        .changedAt(LocalDateTime.now())
                        .build();

        bookingStatusLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public List<BookingStatusLog> getHistory(Long bookingId) {

        return bookingStatusLogRepository
                .findByBooking_BookingIdOrderByChangedAtDescLogIdDesc(
                        bookingId
                );
    }
}