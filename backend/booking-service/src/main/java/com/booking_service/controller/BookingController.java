package com.booking_service.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.booking_service.dto.AssignStaffRequestDTO;
import com.booking_service.dto.BookingDetailResponse;
import com.booking_service.dto.BookingResponseDTO;
import com.booking_service.dto.CreateBookingRequestDTO;
import com.booking_service.entity.Booking;
import com.booking_service.service.BookingService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    @PostMapping
    public BookingResponseDTO createBooking(
            @RequestBody CreateBookingRequestDTO request) {

        Booking booking = bookingService.createBooking(request);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(
                        booking.getPaymentStatus().name())
                .message("Đặt lịch thành công")
                .build();
    }

    @GetMapping("/{bookingId}")
    public BookingDetailResponse getBookingDetail(
            @PathVariable Long bookingId) {

        return bookingService.getBookingDetail(bookingId);
    }

    @GetMapping("/customer/{customerId}")
    public List<BookingDetailResponse> getCustomerBookings(
            @PathVariable Long customerId) {

        return bookingService.getCustomerBookings(customerId);
    }

    @GetMapping("/provider/{providerId}")
    public List<BookingDetailResponse> getProviderBookings(
            @PathVariable Long providerId) {

        return bookingService.getProviderBookings(providerId);
    }

    /**
     * Provider xác nhận booking
     */
    @PutMapping("/{bookingId}/confirm")
    public BookingResponseDTO confirmBooking(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.confirmBooking(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Xác nhận đơn thành công")
                .build();
    }

    /**
     * Provider từ chối booking
     */
    @PutMapping("/{bookingId}/reject")
    public BookingResponseDTO rejectBooking(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.rejectBooking(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Đã từ chối đơn")
                .build();
    }

    @PutMapping("/{bookingId}/assign-staff")
    public BookingResponseDTO assignStaff(
            @PathVariable Long bookingId,
            @RequestBody AssignStaffRequestDTO request) {

        Booking booking = bookingService.assignStaff(bookingId, request);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Phân công nhân viên thành công")
                .build();
    }

    @GetMapping("/internal/busy-employees")
    public List<Long> getBusyEmployeeIds(
            @RequestParam List<Long> employeeIds) {

        return bookingService.getBusyEmployeeIds(employeeIds);
    }

    @GetMapping("/staff/{staffUserId}")
    public List<BookingDetailResponse> getStaffBookings(
            @PathVariable Long staffUserId) {

        return bookingService.getStaffBookings(staffUserId);
    }

    @PutMapping("/{bookingId}/confirm-arrival")
    public BookingResponseDTO confirmArrival(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.confirmArrival(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Xác nhận đã đến nơi thành công")
                .build();
    }

    @PostMapping(value = "/{bookingId}/complete-request", consumes = "multipart/form-data")
    public BookingResponseDTO requestCompleteBooking(
            @PathVariable Long bookingId,
            @RequestPart("staffId") Long staffId,
            @RequestPart("images") List<MultipartFile> images) {

        Booking booking = bookingService.requestCompleteBooking(
                bookingId,
                staffId,
                images);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Đã gửi yêu cầu xác nhận hoàn thành")
                .build();
    }

    @PutMapping("/{bookingId}/customer-confirm-complete")
    public BookingResponseDTO customerConfirmComplete(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.customerConfirmComplete(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Khách hàng đã xác nhận hoàn thành")
                .build();
    }
}
