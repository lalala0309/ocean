package com.map_service.service;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import com.map_service.client.BookingClient;
import com.map_service.client.ProviderClient;
import com.map_service.dto.BookingMapDTO;
import com.map_service.dto.ProviderPublicDTO;

import lombok.RequiredArgsConstructor;

/**
 * Service chuyên kiểm tra logic bảo mật của Map Live.
 */
@Service
@RequiredArgsConstructor
public class TrackingValidationService {

    private final BookingClient bookingClient;
    private final ProviderClient providerClient;

    /**
     * Lấy booking và kiểm tra booking có đang ON_THE_WAY không.
     */
    public BookingMapDTO getValidOnTheWayBooking(Long bookingId) {
        BookingMapDTO booking = bookingClient.getBookingForMap(bookingId);

        if (booking == null) {
            throw new RuntimeException("Không tìm thấy booking");
        }

        if (!"ON_THE_WAY".equalsIgnoreCase(booking.getStatus())) {
            throw new IllegalStateException("Booking chưa ở trạng thái ON_THE_WAY");
        }

        return booking;
    }

    /**
     * Xác định userId của người được phép gửi GPS.
     */
    public Long resolveMoverUserId(BookingMapDTO booking) {
        if (booking.getStaffUserId() != null) {
            return booking.getStaffUserId();
        }

        ProviderPublicDTO provider =
                providerClient.getProviderPublic(booking.getProviderId());

        if (provider == null || provider.getUserId() == null) {
            throw new RuntimeException("Không xác định được provider userId");
        }

        return provider.getUserId();
    }

    /**
     * Xác định loại người đang di chuyển để frontend hiển thị.
     */
    public String resolveMoverType(BookingMapDTO booking) {
        if (booking.getStaffUserId() != null) {
            return "STAFF";
        }

        return "PROVIDER";
    }

    /**
     * Kiểm tra user hiện tại có được phép gửi GPS cho booking này không.
     */
    public void validateMover(Long bookingId, Long currentUserId) {
        BookingMapDTO booking = getValidOnTheWayBooking(bookingId);
        Long moverUserId = resolveMoverUserId(booking);

        if (!moverUserId.equals(currentUserId)) {
            throw new AccessDeniedException("Bạn không có quyền gửi GPS cho booking này");
        }
    }
}