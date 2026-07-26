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
import com.booking_service.dto.BookingReviewInfoResponseDTO;
import com.booking_service.dto.CreateBookingRequestDTO;
import com.booking_service.dto.BookingRecommendationDTO;
import com.booking_service.dto.payment.PaymentDetailResponseDTO;
import com.booking_service.dto.payment.PaymentQrResponseDTO;
import com.booking_service.entity.Booking;
import com.booking_service.service.BookingService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;

    /**
     * Khách hàng tạo booking mới
     **/
    @PostMapping
    public BookingResponseDTO createBooking(
            @RequestBody CreateBookingRequestDTO request) {

        Booking booking = bookingService.createBooking(request);

        return toResponse(booking, "Đặt lịch thành công");
    }

    /**
     * Lấy chi tiết một booking theo bookingId
     **/
    @GetMapping("/{bookingId}")
    public BookingDetailResponse getBookingDetail(
            @PathVariable Long bookingId) {

        return bookingService.getBookingDetail(bookingId);
    }

    /**
    * Lấy thông tin thanh toán của booking
    */
    @GetMapping("/{bookingId}/payment")
    public PaymentDetailResponseDTO getPaymentByBookingId(
            @PathVariable Long bookingId
    ) {

        return bookingService.getPaymentByBookingId(
                bookingId
        );
    }

    @GetMapping("/{bookingId}/payment/qr")
    public PaymentQrResponseDTO getPaymentQrByBookingId(
            @PathVariable Long bookingId
    ) {

        return bookingService.getPaymentQrByBookingId(
                bookingId
        );
    }

    /**
     * Payment Service thông báo booking đã thanh toán thành công.
     */
    @PutMapping("/internal/{bookingId}/payment-paid")
    public void markPaymentPaid(
            @PathVariable Long bookingId) {

        bookingService.markPaymentPaid(bookingId);
    }

    /**
     * Lấy danh sách booking của khách hàng
     **/
    @GetMapping("/customer/{customerId}")
    public List<BookingDetailResponse> getCustomerBookings(
            @PathVariable Long customerId) {

        return bookingService.getCustomerBookings(customerId);
    }

    /**
     * API nội bộ cung cấp dữ liệu booking đã hoàn thành
     * cho Recommendation Service.
     */
    @GetMapping("/internal/recommendation/customer/{customerId}")
    public List<BookingRecommendationDTO>
            getCompletedBookingsForRecommendation(
                    @PathVariable Long customerId) {

        return bookingService
                .getCompletedBookingsForRecommendation(customerId);
    }

    /**
     * Lấy danh sách booking của nhà cung cấp
     **/
    @GetMapping("/provider/{providerId}")
    public List<BookingDetailResponse> getProviderBookings(
            @PathVariable Long providerId) {

        return bookingService.getProviderBookings(providerId);
    }

    /**
     * Lấy danh sách booking của nhân viên
     **/
    @GetMapping("/staff/{staffUserId}")
    public List<BookingDetailResponse> getStaffBookings(
            @PathVariable Long staffUserId) {

        return bookingService.getStaffBookings(staffUserId);
    }

    /**
     * Provider xác nhận booking
     * Status: PENDING -> CONFIRMED
     **/
    @PutMapping("/{bookingId}/confirm")
    public BookingResponseDTO confirmBooking(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.confirmBooking(bookingId);

        return toResponse(booking, "Xác nhận đơn thành công");
    }

    /**
     * Provider từ chối booking
     * Status: PENDING -> REJECTED
     **/
    @PutMapping("/{bookingId}/reject")
    public BookingResponseDTO rejectBooking(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.rejectBooking(bookingId);

        return toResponse(booking, "Đã từ chối đơn");
    }

    /**
     * Khách hàng hủy booking
     * Status: PENDING -> CANCELLED
     **/
    @PutMapping("/{bookingId}/cancel")
    public BookingResponseDTO cancelBooking(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.cancelBooking(bookingId);

        return toResponse(booking, "Hủy đơn thành công");
    }

    /**
     * Provider phân công nhân viên cho booking
     * Status thường dùng: PENDING/CONFIRMED -> ASSIGNED hoặc ON_THE_WAY
     **/
    @PutMapping("/{bookingId}/assign-staff")
    public BookingResponseDTO assignStaff(
            @PathVariable Long bookingId,
            @RequestBody AssignStaffRequestDTO request) {

        Booking booking = bookingService.assignStaff(bookingId, request);

        return toResponse(booking, "Phân công nhân viên thành công");
    }

    /**
     * Kiểm tra danh sách nhân viên đang bận
     * Dùng nội bộ giữa booking-service và provider-service
     **/
    @GetMapping("/internal/busy-employees")
    public List<Long> getBusyEmployeeIds(
            @RequestParam List<Long> employeeIds) {

        return bookingService.getBusyEmployeeIds(employeeIds);
    }

    /**
     * Provider/Nhân viên báo đang di chuyển đến chỗ khách
     * Status: CONFIRMED -> ON_THE_WAY hoặc ARRIVING
     **/
    @PutMapping("/{bookingId}/arriving")
    public BookingResponseDTO markArriving(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.markArriving(bookingId);

        return toResponse(booking, "Đã chuyển sang trạng thái đang đến");
    }

    /**
     * Provider/Nhân viên báo đã đến điểm hẹn
     * Status: ON_THE_WAY/ARRIVING -> ARRIVED
     **/
    @PutMapping("/{bookingId}/arrived")
    public BookingResponseDTO markArrived(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.markArrived(bookingId);

        return toResponse(booking, "Đã báo đến điểm hẹn");
    }

    /**
     * Provider/Nhân viên xác nhận đã đến nơi
     * Status: CONFIRMED/ASSIGNED/ON_THE_WAY -> ARRIVAL_CONFIRMING
     **/
    @PutMapping("/{bookingId}/confirm-arrival")
    public BookingResponseDTO confirmArrival(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.confirmArrival(bookingId);

        return toResponse(booking, "Xác nhận đã đến nơi thành công");
    }

    /**
     * Provider/Nhân viên bắt đầu thực hiện dịch vụ
     * Status: ARRIVED hoặc START_WORK_CONFIRMING -> IN_PROGRESS
     **/
    @PutMapping("/{bookingId}/start")
    public BookingResponseDTO startBooking(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.startBooking(bookingId);

        return toResponse(booking, "Đã bắt đầu thực hiện dịch vụ");
    }

    /**
     * Upload một ảnh hoàn thành dịch vụ
     * API này giữ lại để tương thích với frontend cũ
     **/
    @PostMapping(value = "/{bookingId}/completion-image", consumes = "multipart/form-data")
    public BookingResponseDTO uploadCompletionImage(
            @PathVariable Long bookingId,
            @RequestParam("image") MultipartFile image) {

        Booking booking = bookingService.uploadCompletionImage(
                bookingId,
                image);

        return toResponse(booking, "Upload ảnh hoàn thành thành công");
    }

    /**
     * Provider gửi yêu cầu khách hàng xác nhận hoàn thành
     * Dùng sau khi đã upload ảnh qua API /completion-image
     **/
    @PutMapping("/{bookingId}/request-completion")
    public BookingResponseDTO requestCompletion(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.requestCompletion(bookingId);

        return toResponse(booking, "Đã gửi yêu cầu khách hàng xác nhận hoàn thành");
    }

    /**
     * Provider/Nhân viên gửi yêu cầu hoàn thành kèm nhiều ảnh nghiệm thu
     * Status: IN_PROGRESS/ARRIVED/... -> COMPLETION_CONFIRMING
     **/
    @PostMapping(value = "/{bookingId}/complete-request", consumes = "multipart/form-data")
    public BookingResponseDTO requestCompleteBooking(
            @PathVariable Long bookingId,
            @RequestParam(value = "staffId", required = false) Long staffId,
            @RequestPart("images") List<MultipartFile> images) {

        Booking booking = bookingService.requestCompleteBooking(
                bookingId,
                staffId,
                images);

        return toResponse(booking, "Đã gửi yêu cầu xác nhận hoàn thành");
    }

    /**
     * Khách hàng xác nhận hoàn thành dịch vụ
     * Status: COMPLETION_CONFIRMING -> COMPLETED
     **/
    @PutMapping("/{bookingId}/customer-confirm-complete")
    public BookingResponseDTO customerConfirmComplete(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.customerConfirmComplete(bookingId);

        return toResponse(booking, "Khách hàng đã xác nhận hoàn thành");
    }

    /**
     * Khách hàng xác nhận hoàn thành dịch vụ
     * API alias để tương thích frontend nhánh cũ
     **/
    @PutMapping("/{bookingId}/confirm-completion")
    public BookingResponseDTO confirmCompletion(
            @PathVariable Long bookingId) {

        Booking booking = bookingService.customerConfirmComplete(bookingId);

        return toResponse(booking, "Khách hàng đã xác nhận hoàn thành dịch vụ");
    }

    /**
     * Hàm dùng chung để trả response thống nhất cho các API đổi trạng thái booking
     **/
    private BookingResponseDTO toResponse(
            Booking booking,
            String message) {

        return BookingResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .message(message)
                .build();
    }

    @GetMapping("/staff/{staffUserId}/review-info")
    public List<BookingReviewInfoResponseDTO> getStaffReviewBookings(
            @PathVariable Long staffUserId) {

        return bookingService.getStaffReviewBookings(staffUserId);
    }
}
