package com.booking_service.service;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.booking_service.config.BusinessTime;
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
    private final BusinessTime businessTime;

    // Tìm kiếm và lọc đơn dịch vụ theo múi giờ nghiệp vụ.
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

        LocalDate today = businessTime.today();

        // Chuyển khoảng thời gian nghiệp vụ sang giờ lưu trữ.
        LocalDateTime from = businessTime.toStorageTime(
                adminPeriod.start(today));

        LocalDateTime to = businessTime.toStorageTime(
                adminPeriod.end(today));

        // Chuẩn hóa từ khóa tìm kiếm.
        String normalizedKeyword = keyword == null || keyword.isBlank()
                ? null
                : keyword.trim();

        // Giữ nguyên cấu hình phân trang và sắp xếp.
        Pageable pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));

        return bookingRepository.searchForAdmin(
                status,
                bookingType,
                paymentStatus,
                from,
                to,
                normalizedKeyword,
                pageable).map(this::toDto);
    }

    // Chuyển thông tin đơn dịch vụ sang DTO quản trị.
    private AdminBookingListItemDTO toDto(Booking booking) {
        return new AdminBookingListItemDTO(
                booking.getBookingId(),
                booking.getCustomerName(),
                booking.getCustomerPhone(),
                booking.getProviderId(),
                null,
                booking.getServiceName(),
                booking.getPackageName(),
                booking.getScheduledTime(),
                booking.getBookingType(),
                booking.getPaymentMethod(),
                booking.getPaymentStatus(),
                booking.getStatus(),
                booking.getTotalPrice(),
                booking.getCreatedAt());
    }
}
