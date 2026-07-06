package com.booking_service.controller;

import org.locationtech.jts.geom.Point;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.booking_service.dto.BookingMapDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.repository.BookingAssignmentRepository;
import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;

/**
 * API internal cho map-service gọi.
 *
 * Controller này không xử lý realtime.
 * Nó chỉ trả dữ liệu booking cần thiết cho Map Live:
 * - trạng thái booking
 * - providerId
 * - staffUserId nếu booking đã phân công nhân viên
 * - vị trí khách hàng từ customerLocation POINT
 */
@RestController
@RequestMapping("/api/bookings/internal")
@RequiredArgsConstructor
public class BookingInternalMapController {

    private final BookingRepository bookingRepository;
    private final BookingAssignmentRepository bookingAssignmentRepository;

    @GetMapping("/map/{bookingId}")
    public ResponseEntity<BookingMapDTO> getBookingForMap(
            @PathVariable Long bookingId
    ) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy booking"));

        Long staffUserId = bookingAssignmentRepository
                .findFirstByBooking_BookingIdOrderByAssignedAtDesc(bookingId)
                .map(BookingAssignment::getStaffUserId)
                .orElse(null);

        Point customerLocation = booking.getCustomerLocation();

        Double customerLatitude = null;
        Double customerLongitude = null;

        if (customerLocation != null) {
            // JTS Point lưu theo dạng X/Y
            // X = longitude, Y = latitude
            customerLongitude = customerLocation.getX();
            customerLatitude = customerLocation.getY();
        }

        BookingMapDTO dto = BookingMapDTO.builder()
                .bookingId(booking.getBookingId())

                // status trong Booking là enum BookingStatus
                // map-service nhận String nên cần .name()
                .status(booking.getStatus().name())

                .providerId(booking.getProviderId())
                .staffUserId(staffUserId)
                .customerLatitude(customerLatitude)
                .customerLongitude(customerLongitude)
                .build();

        return ResponseEntity.ok(dto);
    }
}