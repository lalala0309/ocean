package com.booking_service.controller;
import java.util.UUID;
import java.util.List;
import java.time.LocalDateTime;
import org.springframework.format.annotation.DateTimeFormat;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.server.ResponseStatusException;
import com.booking_service.service.BookingServiceAreaValidator;
import com.booking_service.dto.ServiceAreaEligibilityResponseDTO;
import com.booking_service.client.CustomerDeletionOperationClient;
import com.booking_service.dto.AssignStaffRequestDTO;
import com.booking_service.dto.BookingDetailResponse;
import com.booking_service.dto.BookingRecommendationDTO;
import com.booking_service.dto.BookingResponseDTO;
import com.booking_service.dto.BookingReviewInfoResponseDTO;
import com.booking_service.dto.CreateBookingRequestDTO;
import com.booking_service.dto.arrival.ArrivalResolutionResponseDTO;
import com.booking_service.dto.arrival.ResolveArrivalRequestDTO;
import com.booking_service.dto.payment.PaymentDetailResponseDTO;
import com.booking_service.dto.payment.PaymentQrResponseDTO;
import com.booking_service.dto.EmployeeStatisticsDTO;
import com.booking_service.dto.ProviderCancelBookingRequestDTO;
import com.booking_service.entity.Booking;
import com.booking_service.security.jwt.CurrentUserService;
import com.booking_service.service.BookingArrivalService;
import com.booking_service.service.BookingService;
import com.booking_service.service.EmployeeStatisticsService;
import com.booking_service.dto.CustomerBookingStatisticsDTO;
import org.springframework.beans.factory.annotation.Value;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/bookings")
@RequiredArgsConstructor
public class BookingController {

    private final BookingService bookingService;
    private final BookingArrivalService bookingArrivalService;
    private final CurrentUserService currentUserService;
    private final EmployeeStatisticsService employeeStatisticsService;
    private final BookingServiceAreaValidator bookingServiceAreaValidator;
    
        private final CustomerDeletionOperationClient
                customerDeletionOperationClient;

        @Value("${ocean.deletion.internal-token}")
        private String accountDeletionInternalToken;

    // =========================================================
   // KIỂM TRA KHẢ DỤNG ĐẶT NGAY
   // =========================================================

    
    // =========================================================
    // KIỂM TRA KHẢ DỤNG ĐẶT NGAY
    // Có xét thời lượng gói và lịch SCHEDULED sắp tới
    // =========================================================
    @GetMapping("/providers/{providerId}/instant-availability")
    public java.util.Map<String, Object> getInstantAvailability(
            @PathVariable Long providerId,
            @RequestParam(value = "durationMinutes", required = false)
            Integer durationMinutes
    ) {

        if (durationMinutes == null) {
            return bookingService.getInstantAvailability(providerId);
        }

        return bookingService.getInstantAvailability(
                providerId,
                durationMinutes
        );
    }


        @GetMapping("/providers/{providerId}/scheduled-availability")
        public Map<String, Object> getIndividualScheduledAvailability(
                @PathVariable Long providerId,

                @RequestParam
                @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
                LocalDateTime scheduledTime,

                @RequestParam Integer durationMinutes
        ) {
        return bookingService.getIndividualScheduledAvailability(
                providerId,
                scheduledTime,
                durationMinutes
        );
        }


    /**
     * Khách hàng tạo booking.
     */
        @PostMapping
        public BookingResponseDTO createBooking(
                @RequestBody CreateBookingRequestDTO request
        ) {
        Long currentUserId =
                currentUserService.getCurrentUserId();

        if (request == null
                || request.getCustomerId() == null
                || !currentUserId.equals(request.getCustomerId())) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Bạn không được tạo đơn cho tài khoản khác."
                );
        }

        String operationId = UUID.randomUUID().toString();

        /*
        * Đăng ký thao tác tại Auth trước khi tạo Booking.
        *
        * Auth từ chối nếu:
        * - CUSTOMER không ACTIVE;
        * - CUSTOMER đang xóa;
        * - CUSTOMER đã DELETED.
        */
        customerDeletionOperationClient.begin(
                operationId,
                currentUserId,
                accountDeletionInternalToken
        );

        try {
                /*
                * Giữ nguyên BookingService.createBooking().
                *
                * Lệnh này hoàn thành transaction trước
                * khi trả kết quả về Controller.
                */
                Booking booking = bookingService.createBooking(request);

                return toResponse(
                        booking,
                        "Đặt dịch vụ thành công"
                );

        } finally {
                /*
                * Chỉ kết thúc phiếu sau khi phương thức
                * transactional createBooking đã kết thúc.
                *
                * Nếu Auth mất kết nối, phiếu được giữ lại
                * để ngăn xóa nhầm tài khoản.
                */
                customerDeletionOperationClient.finish(
                        operationId,
                        accountDeletionInternalToken
                );
        }
        }



    /**
     * Lấy chi tiết booking.
     */
    @GetMapping("/{bookingId}")
    public BookingDetailResponse getBookingDetail(
            @PathVariable Long bookingId) {
        return bookingService.getBookingDetail(
                bookingId);
    }

    /**
     * Lấy thông tin thanh toán của booking
     */
    @GetMapping("/{bookingId}/payment")
    public PaymentDetailResponseDTO getPaymentByBookingId(
            @PathVariable Long bookingId) {

        return bookingService.getPaymentByBookingId(
                bookingId);
    }

    @GetMapping("/{bookingId}/payment/qr")
    public PaymentQrResponseDTO getPaymentQrByBookingId(
            @PathVariable Long bookingId) {

        return bookingService.getPaymentQrByBookingId(
                bookingId);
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
        return bookingService.getCustomerBookings(
                customerId);
    }

    /**
     * API nội bộ cung cấp dữ liệu booking đã hoàn thành
     * cho Recommendation Service.
     */
    @GetMapping("/internal/recommendation/customer/{customerId}")
    public List<BookingRecommendationDTO> getCompletedBookingsForRecommendation(
            @PathVariable Long customerId) {

        return bookingService
                .getCompletedBookingsForRecommendation(customerId);
    }

    
        /**
         * API công khai: tổng số đơn đã hoàn thành
         * của một nhà cung cấp dịch vụ.
         *
         * Chỉ trả về số lượng, không trả thông tin khách hàng.
         */
        @GetMapping("/public/providers/{providerId}/completed-count")
        public java.util.Map<String, Long> getPublicCompletedBookingCount(
                @PathVariable Long providerId
        ) {
        if (providerId == null || providerId <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Mã nhà cung cấp không hợp lệ."
                );
        }

        long completedCount =
                bookingService.getPublicCompletedBookingCount(providerId);

        return java.util.Map.of(
                "completedBookingCount",
                completedCount
        );
        }

    /**
     * Lấy danh sách booking của nhà cung cấp
     **/
    @GetMapping("/provider/{providerId}")
    public List<BookingDetailResponse> getProviderBookings(
            @PathVariable Long providerId) {
        return bookingService.getProviderBookings(
                providerId);
    }

    
    /**
     * THỐNG KÊ HIỆU SUẤT NHÂN VIÊN PROVIDER TẬP THỂ
    **/
    @GetMapping("/provider/{providerId}/employee-statistics")
    public List<EmployeeStatisticsDTO> getEmployeeStatistics(
            @PathVariable Long providerId,

            @RequestParam("from")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @RequestParam("to")
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to) {

        // Lấy authId của người đang đăng nhập từ JWT
        Long currentUserId =
                currentUserService.getCurrentUserId();

        // Service sẽ kiểm tra quyền sở hữu và loại Provider
        return employeeStatisticsService.getEmployeeStatistics(
                providerId,
                currentUserId,
                from,
                to);
    }


    /**
     * Danh sách booking của nhân viên.
     */
    @GetMapping("/staff/{staffUserId}")
    public List<BookingDetailResponse> getStaffBookings(
            @PathVariable Long staffUserId) {
        return bookingService.getStaffBookings(
                staffUserId);
    }

    /**
     * Provider xác nhận booking.
     * PENDING -> CONFIRMED
     */
    @PutMapping("/{bookingId}/confirm")
    public BookingResponseDTO confirmBooking(
            @PathVariable Long bookingId) {
        Booking booking = bookingService.confirmBooking(
                bookingId);

        return toResponse(
                booking,
                "Xác nhận đơn thành công");
    }

    /**
     * Provider từ chối booking.
     * PENDING -> REJECTED
     */
    @PutMapping("/{bookingId}/reject")
    public BookingResponseDTO rejectBooking(
            @PathVariable Long bookingId) {
        Booking booking = bookingService.rejectBooking(
                bookingId);

        return toResponse(
                booking,
                "Đã từ chối đơn");
    }

    /**
     * Khách hủy booking.
     * PENDING -> CANCELLED
     */
        @PutMapping("/{bookingId}/cancel")
        public BookingResponseDTO cancelBooking(
                @PathVariable Long bookingId
        ) {

        Long currentUserId =
                currentUserService.getCurrentUserId();

        Booking booking = bookingService.cancelBooking(
                bookingId,
                currentUserId
        );

        return toResponse(
                booking,
                "Hủy đơn thành công"
        );
    }

    /**
     * Provider hủy lịch hẹn đã xác nhận (chưa đi).
     * CONFIRMED -> CANCELLED
     */
    @PutMapping("/{bookingId}/provider-cancel")
    public BookingResponseDTO providerCancelBooking(
            @PathVariable Long bookingId,
            @RequestBody ProviderCancelBookingRequestDTO request) {

        Long currentUserId =
                currentUserService.getCurrentUserId();

        Booking booking = bookingService.providerCancelBooking(
                bookingId,
                currentUserId,
                request == null ? null : request.getReason());

        return toResponse(
                booking,
                "Đã hủy lịch hẹn");
    }

    /**
     * Provider phân công nhân viên.
     */
    @PutMapping("/{bookingId}/assign-staff")
    public BookingResponseDTO assignStaff(
            @PathVariable Long bookingId,
            @RequestBody AssignStaffRequestDTO request) {
        Booking booking = bookingService.assignStaff(
                bookingId,
                request);

        return toResponse(
                booking,
                "Phân công nhân viên thành công");
    }

    /**
     * API nội bộ kiểm tra nhân viên đang bận.
     */
    @GetMapping("/internal/busy-employees")
    public List<Long> getBusyEmployeeIds(
            @RequestParam List<Long> employeeIds) {
        return bookingService.getBusyEmployeeIds(
                employeeIds);
    }

    
    /**
    * Kiểm tra nhân viên có Booking trùng giờ hẹn.
    * Chỉ đọc dữ liệu, không thay đổi Booking.
    */
    @GetMapping("/employees/{employeeId}/schedule-conflict")
    public boolean hasEmployeeScheduleConflict(
            @PathVariable Long employeeId,
            @RequestParam String scheduledTime,
            @RequestParam Integer durationMinutes) {

        return bookingService.hasEmployeeScheduleConflict(
                employeeId,
                scheduledTime,
                durationMinutes
        );
    }
    
    /**
     * Người thực hiện bắt đầu di chuyển.
     * Hỗ trợ Provider cá nhân và nhân viên Provider tập thể.
     *
     * CONFIRMED -> ON_THE_WAY
     */
    @PutMapping("/{bookingId}/arriving")
    public BookingResponseDTO markArriving(
            @PathVariable Long bookingId,
            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false
            ) String authorization) {

        if (authorization == null
            || !authorization.startsWith("Bearer ")) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Thiếu Authorization Bearer token");
        }

        Long currentUserId = currentUserService.getCurrentUserId();
        Booking booking = bookingArrivalService.markArriving(
            bookingId,
            currentUserId
        );

        return toResponse(
            booking,
            "Đã bắt đầu di chuyển");
    }

    /**
     * Người thực hiện báo đã đến nơi.
     *
     * Luồng:
     * 1. Đọc authId từ JWT.
     * 2. Kiểm tra Authorization header.
     * 3. Kiểm tra đúng người thực hiện booking.
     * 4. Gọi Map Service kiểm tra GPS lần cuối.
     * 5. Lưu bằng chứng đến nơi.
     * 6. ON_THE_WAY -> ARRIVAL_CONFIRMING.
     */
    @PutMapping("/{bookingId}/confirm-arrival")
    public BookingResponseDTO confirmArrival(
            @PathVariable Long bookingId,

            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String authorization) {
        if (authorization == null
                || !authorization.startsWith("Bearer ")) {

            throw new SecurityException(
                    "Thiếu Authorization Bearer token");
        }

        Long currentUserId = currentUserService.getCurrentUserId();

        Booking booking = bookingArrivalService.confirmArrival(
                bookingId,
                currentUserId,
                authorization);

        return toResponse(
                booking,
                "Đã báo đến nơi, đang chờ khách xác nhận");
    }

    /**
     * Người thực hiện bắt đầu dịch vụ.
     *
     * Chỉ cho phép khi:
     * - booking đang ARRIVAL_CONFIRMING;
     * - khách đã xác nhận gặp;
     * - đúng người thực hiện.
     */
    @PutMapping("/{bookingId}/start")
    public BookingResponseDTO startBooking(
                @PathVariable Long bookingId,
                @RequestHeader(
                        value = HttpHeaders.AUTHORIZATION,
                        required = false
                ) String authorization) {

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {
                throw new SecurityException(
                        "Thiếu Authorization Bearer token");
        }

        Long currentUserId = currentUserService
                .getCurrentUserId();

        Booking booking = bookingArrivalService
                .startServiceAfterArrival(
                        bookingId,
                        currentUserId,
                        authorization);

        return toResponse(
                booking,
                "Đã bắt đầu thực hiện dịch vụ");
    }

    /**
     * Upload một ảnh hoàn thành.
     */
    @PostMapping(value = "/{bookingId}/completion-image", consumes = "multipart/form-data")
    public BookingResponseDTO uploadCompletionImage(
            @PathVariable Long bookingId,
            @RequestParam("image") MultipartFile image) {
        Booking booking = bookingService.uploadCompletionImage(
                bookingId,
                image);

        return toResponse(
                booking,
                "Upload ảnh hoàn thành thành công");
    }

    /**
     * Gửi yêu cầu hoàn thành sau khi đã upload ảnh.
     */
    @PutMapping("/{bookingId}/request-completion")
    public BookingResponseDTO requestCompletion(
                @PathVariable Long bookingId,
                @RequestHeader(
                        value = HttpHeaders.AUTHORIZATION,
                        required = false
                ) String authorization) {

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {
                throw new SecurityException(
                        "Thiếu Authorization Bearer token");
        }

        Booking booking = bookingService.requestCompletion(
                bookingId,
                authorization);

        return toResponse(
                booking,
                "Đã gửi yêu cầu khách hàng xác nhận hoàn thành");
    }

    /**
     * Gửi yêu cầu hoàn thành kèm nhiều ảnh.
     */
    @PostMapping(
                value = "/{bookingId}/complete-request",
                consumes = "multipart/form-data"
        )
    public BookingResponseDTO requestCompleteBooking(
                @PathVariable Long bookingId,

                @RequestParam(
                        value = "staffId",
                        required = false
                ) Long staffId,

                @RequestPart("images")
                List<MultipartFile> images,

                @RequestHeader(
                        value = HttpHeaders.AUTHORIZATION,
                        required = false
                ) String authorization) {

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {
                throw new SecurityException(
                        "Thiếu Authorization Bearer token");
        }

        Booking booking = bookingService
                .requestCompleteBooking(
                        bookingId,
                        staffId,
                        images,
                        authorization);

        return toResponse(
                booking,
                "Đã gửi yêu cầu xác nhận hoàn thành");
    }

    /**
     * Khách xác nhận hoàn thành.
     */
    @PutMapping("/{bookingId}/customer-confirm-complete")
    public BookingResponseDTO customerConfirmComplete(
            @PathVariable Long bookingId) {
        Booking booking = bookingService.customerConfirmComplete(
                bookingId);

        return toResponse(
                booking,
                "Khách hàng đã xác nhận hoàn thành");
    }

    /**
     * Alias cho frontend cũ.
     */
    @PutMapping("/{bookingId}/confirm-completion")
    public BookingResponseDTO confirmCompletion(
            @PathVariable Long bookingId) {
        Booking booking = bookingService.customerConfirmComplete(
                bookingId);

        return toResponse(
                booking,
                "Khách hàng đã xác nhận hoàn thành dịch vụ");
    }

    /**
     * Booking hoàn thành phục vụ review nhân viên.
     */
    @GetMapping("/staff/{staffUserId}/review-info")
    public List<BookingReviewInfoResponseDTO> getStaffReviewBookings(
            @PathVariable Long staffUserId) {
        return bookingService.getStaffReviewBookings(
                staffUserId);
    }

    private BookingResponseDTO toResponse(
            Booking booking,
            String message) {
        return BookingResponseDTO.builder()
                .bookingId(
                        booking.getBookingId())
                .status(
                        booking.getStatus().name())
                .paymentStatus(
                        booking.getPaymentStatus().name())
                .message(message)
                .build();
    }

    /**
     * Khách hàng xác nhận đã gặp người thực hiện.
     */
    @PutMapping("/{bookingId}/customer-confirm-met")
    public BookingResponseDTO confirmCustomerMet(
            @PathVariable Long bookingId) {
        Long currentUserId = currentUserService
                .getCurrentUserId();

        Booking booking = bookingArrivalService
                .confirmCustomerMet(
                        bookingId,
                        currentUserId);

        return toResponse(
                booking,
                "Đã xác nhận gặp người thực hiện");
    }



        @GetMapping("/{bookingId}/provider-late-cancel-eligibility")
        public ResponseEntity<Map<String, Boolean>>
        checkProviderLateCancel(
                @PathVariable Long bookingId
        ) {
        Long currentUserId =
                currentUserService.getCurrentUserId();

        boolean eligible =
                bookingService.canCustomerCancelProviderLate(
                        bookingId,
                        currentUserId
                );

        return ResponseEntity.ok(
                Map.of("eligible", eligible)
        );
        }

        @PostMapping("/{bookingId}/cancel-provider-late")
        public ResponseEntity<BookingResponseDTO>
        cancelProviderLate(
                @PathVariable Long bookingId
        ) {
        Long currentUserId =
                currentUserService.getCurrentUserId();

        Booking booking =
                bookingService.cancelBecauseProviderLate(
                        bookingId,
                        currentUserId
                );

        return ResponseEntity.ok(
                toResponse(
                        booking,
                        "Đã hủy miễn phạt do provider đến trễ"
                )
        );
        }


    /**
     * Người thực hiện báo chưa gặp được khách.
     */
    @PutMapping("/{bookingId}/arrival/report-not-met")
    public BookingResponseDTO reportCustomerNotMet(
            @PathVariable Long bookingId) {
        Long currentUserId = currentUserService.getCurrentUserId();

        Booking booking = bookingArrivalService.reportCustomerNotMet(
                bookingId,
                currentUserId);

        return toResponse(
                booking,
                "Đã ghi nhận chưa gặp được khách");
    }

    /**
     * Sau khi hết 15 phút, người thực hiện chọn tình huống.
     * Backend đối chiếu Call Service rồi mới quyết định BOOM.
     */
    @PostMapping("/{bookingId}/arrival/resolve")
    public ArrivalResolutionResponseDTO resolveArrival(
            @PathVariable Long bookingId,

            @Valid @RequestBody ResolveArrivalRequestDTO request) {
        Long currentUserId = currentUserService.getCurrentUserId();

        return bookingArrivalService.resolveNoShow(
                bookingId,
                currentUserId,
                request.resolutionType());
    }

        // =========================================================
        // API CŨ - KHÁCH HỦY SAU KHI NHÂN VIÊN BÁO ĐẾN
        // =========================================================
        //
        // Chính sách mới:
        // - PENDING: được hủy
        // - CONFIRMED: được hủy
        // - ON_THE_WAY: được hủy, trừ 5 điểm
        // - ARRIVAL_CONFIRMING trở đi: không được hủy
        //
        // API này được giữ lại để frontend cũ nhận HTTP 409.
        // Không gọi BookingArrivalService.
        // Không thay đổi trạng thái Booking.
        // Không trừ điểm uy tín.
        // =========================================================

        @PutMapping("/{bookingId}/arrival/customer-cancel")
        public BookingResponseDTO customerCancelDuringWaiting(
                @PathVariable Long bookingId
        ) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Khách hàng không thể tự hủy đơn sau khi "
                        + "người thực hiện đã báo đến nơi."
        );
        }


        /**
         * Kiem tra Provider co phuc vu tai toa do
         * ma khach hang lua chon hay khong.
         *
         * GET /api/bookings/providers/{providerId}/service-area-eligibility
         */
        @GetMapping("/providers/{providerId}/service-area-eligibility")
        public ServiceAreaEligibilityResponseDTO checkServiceAreaEligibility(

                @PathVariable Long providerId,

                @RequestParam Double latitude,

                @RequestParam Double longitude
        ) {

        return bookingServiceAreaValidator.check(
                providerId,
                latitude,
                longitude
        );
        }

        // =====================================================
        // CUSTOMER ACTIVITY STATISTICS
        // =====================================================

        @GetMapping("/customer/me/statistics")
        public ResponseEntity<CustomerBookingStatisticsDTO>
        getCustomerActivityStatistics() {

        return ResponseEntity.ok(
                bookingService.getCustomerActivityStatistics()
        );
        }


}
