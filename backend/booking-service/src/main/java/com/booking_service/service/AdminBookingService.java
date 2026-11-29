package com.booking_service.service;

import java.time.LocalDate;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.booking_service.dto.AdminBookingListItemDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.BookingType;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminBookingService {

    private final BookingRepository bookingRepository;

    @Transactional(readOnly = true)
    public Page<AdminBookingListItemDTO> search(
            BookingStatus status,
            BookingType bookingType,
            PaymentStatus paymentStatus,
            String period,
            String keyword,
            int page,
            int size) {

        AdminPeriod adminPeriod = AdminPeriod.from(period);
        LocalDate today = LocalDate.now();

        String normalizedKeyword =
                (keyword == null || keyword.isBlank()) ? null : keyword.trim();

        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));

        return bookingRepository.searchForAdmin(
                status,
                bookingType,
                paymentStatus,
                adminPeriod.start(today),
                adminPeriod.end(today),
                normalizedKeyword,
                pageable
        ).map(this::toDto);
    }

    private AdminBookingListItemDTO toDto(Booking b) {
        return new AdminBookingListItemDTO(
                b.getBookingId(),
                b.getCustomerName(),
                b.getCustomerPhone(),
                b.getProviderId(),
                null, // tên provider: bước sau mới điền
                b.getServiceName(),
                b.getPackageName(),
                b.getScheduledTime(),
                b.getBookingType(),
                b.getPaymentMethod(),
                b.getPaymentStatus(),
                b.getStatus(),
                b.getTotalPrice(),
                b.getCreatedAt()
        );
    }
}