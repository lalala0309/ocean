package com.booking_service.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;

import org.springframework.web.multipart.MultipartFile;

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

    @PutMapping("/{bookingId}/confirm")
    public BookingResponseDTO confirmBooking(@PathVariable Long bookingId) {
        Booking booking = bookingService.confirmBooking(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Xác nhận đơn thành công")
                .build();
    }

    @PutMapping("/{bookingId}/reject")
    public BookingResponseDTO rejectBooking(@PathVariable Long bookingId) {
        Booking booking = bookingService.rejectBooking(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Từ chối đơn thành công")
                .build();
    }

    @PutMapping("/{bookingId}/cancel")
    public BookingResponseDTO cancelBooking(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.cancelBooking(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Hủy đơn thành công")
                .build();
    }

    @PutMapping("/{bookingId}/arriving")
    public BookingResponseDTO markArriving(@PathVariable Long bookingId) {
        Booking booking = bookingService.markArriving(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Đã chuyển sang trạng thái đang đến")
                .build();
    }

    @PutMapping("/{bookingId}/arrived")
    public BookingResponseDTO markArrived(@PathVariable Long bookingId) {
        Booking booking = bookingService.markArrived(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Đã báo đến điểm hẹn")
                .build();
    }

    @PutMapping("/{bookingId}/start")
    public BookingResponseDTO startBooking(@PathVariable Long bookingId) {
        Booking booking = bookingService.startBooking(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Đã bắt đầu thực hiện dịch vụ")
                .build();
    }

    @PostMapping("/{bookingId}/completion-image")
    public BookingResponseDTO uploadCompletionImage(
            @PathVariable Long bookingId,
            @RequestParam("image") MultipartFile image) {

        Booking booking = bookingService.uploadCompletionImage(
                bookingId,
                image
        );

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Upload ảnh hoàn thành thành công")
                .build();
    }

    @PutMapping("/{bookingId}/request-completion")
    public BookingResponseDTO requestCompletion(@PathVariable Long bookingId) {
        Booking booking = bookingService.requestCompletion(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Đã gửi yêu cầu khách hàng xác nhận hoàn thành")
                .build();
    }

    @PutMapping("/{bookingId}/confirm-completion")
    public BookingResponseDTO confirmCompletion(@PathVariable Long bookingId) {
        Booking booking = bookingService.confirmCompletion(bookingId);

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message("Khách hàng đã xác nhận hoàn thành dịch vụ")
                .build();
    }
}
