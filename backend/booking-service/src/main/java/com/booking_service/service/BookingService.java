
package com.booking_service.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.client.AuthReputationClient;
import com.booking_service.client.ComplaintClient;
import com.booking_service.client.MapClient;
import com.booking_service.client.PaymentServiceClient;
import com.booking_service.client.ProviderClient;
import com.booking_service.client.RecommendationClient;
import com.booking_service.client.ServiceClient;
import com.booking_service.dto.AssignStaffRequestDTO;
import com.booking_service.dto.BookingDetailResponse;
import com.booking_service.dto.BookingRecommendationDTO;
import com.booking_service.dto.BookingReviewInfoResponseDTO;
import com.booking_service.dto.ComplaintBookingResponse;
import com.booking_service.dto.CreateBookingRequestDTO;
import com.booking_service.dto.EmployeeAssignmentStatusDTO;
import com.booking_service.dto.InteractionSignalRequestDTO;
import com.booking_service.dto.ProviderProfileResponseDTO;
import com.booking_service.dto.ServiceResponseDTO;
import com.booking_service.dto.client.BookingCompletedStatisticsRequest;
import com.booking_service.dto.client.ProviderBookingCompletedRequest;
import com.booking_service.dto.payment.CreatePaymentRequestDTO;
import com.booking_service.dto.payment.PaymentDetailResponseDTO;
import com.booking_service.dto.payment.PaymentQrResponseDTO;
import com.booking_service.dto.reputation.CustomerReputationResponseDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingArrival;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingProofImage;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.BookingType;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.entity.ReputationAction;
import com.booking_service.repository.BookingArrivalRepository;
import com.booking_service.repository.BookingAssignmentRepository;
import com.booking_service.repository.BookingProofImageRepository;
import com.booking_service.repository.BookingRepository;
import com.booking_service.repository.ProviderScheduleLockRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BookingService {

    @Value("${app.upload.completion-dir:uploads/bookings/completions}")
    private String completionUploadDir;

    @Value("${app.upload.proof-dir:uploads/booking-proofs}")
    private String proofUploadDir;

    @Value("${app.upload.completed-dir:uploads/booking-completions}")
    private String completedUploadDir;

    private final BookingRepository bookingRepository;
    private final GeometryFactory geometryFactory;
    private final BookingAssignmentRepository bookingAssignmentRepository;
    private final ProviderScheduleLockRepository providerScheduleLockRepository;
    private final BookingProofImageRepository bookingProofImageRepository;
    private final BookingArrivalRepository bookingArrivalRepository;

    private final ProviderClient providerClient;
    private final ServiceClient serviceClient;
    private final ComplaintClient complaintClient;
    private final RecommendationClient recommendationClient;
    private final AuthReputationClient authReputationClient;
    private final PaymentServiceClient paymentServiceClient;
    private final MapClient mapClient;
    private final BookingTermsService bookingTermsService;

    // =========================================================
    // KHÁCH HÀNG TẠO BOOKING
    // =========================================================

    /**
     * Khách hàng tạo booking mới.
     *
     * Status mặc định: PENDING.
     *
     * Vị trí thực hiện:
     * - Khách chọn vị trí trên bản đồ.
     * - Frontend gửi latitude, longitude.
     * - Frontend gửi serviceAddress, addressNote.
     * - Backend lưu POINT SRID 4326 và địa chỉ.
     */
    public Booking createBooking(
            CreateBookingRequestDTO request) {

        // =========================================
        // 1. KIỂM TRA REQUEST
        // =========================================

        if (request == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Dữ liệu đặt dịch vụ không được để trống.");
        }
        // =========================================
        // KIỂM TRA ĐỒNG Ý ĐIỀU KHOẢN
        // =========================================

        bookingTermsService.validateAcceptance(
                request.getTermsAccepted(),
                request.getTermsVersion());

        // =========================================
        // 2. KIỂM TRA ĐIỂM UY TÍN
        // =========================================

        CustomerReputationResponseDTO reputation = getCustomerReputationOrThrow(
                request.getCustomerId());

        if (Boolean.TRUE.equals(
                reputation.getBookingBlocked())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Tài khoản đang bị tạm khóa tạo đơn đến "
                            + reputation.getBookingBlockedUntil());
        }

        boolean isCash = request.getPaymentMethod() != null
                && "CASH".equalsIgnoreCase(
                        request.getPaymentMethod().trim());

        if (isCash
                && !Boolean.TRUE.equals(
                        reputation.getCodAllowed())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Điểm uy tín hiện tại là "
                            + reputation.getReputationScore()
                            + ". Bạn cần ít nhất 70 điểm "
                            + "để sử dụng thanh toán khi hoàn thành.");
        }

        // Loại đặt dịch vụ: INSTANT hoặc SCHEDULED
        BookingType bookingType = request.getBookingType() != null
                ? request.getBookingType()
                : BookingType.INSTANT;

        if (bookingType == BookingType.SCHEDULED) {
            if (request.getScheduledTime() == null
                    || request.getDurationMinutes() == null
                    || request.getDurationMinutes() <= 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Thời gian đặt lịch không hợp lệ");
            }
            if (!request.getScheduledTime().isAfter(LocalDateTime.now())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Thời gian đặt lịch phải ở tương lai");
            }
            ProviderProfileResponseDTO provider = providerClient.getProvider(request.getProviderId());
            if (provider == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy nhà cung cấp");
            }
            if (!"ACTIVE".equalsIgnoreCase(provider.getStatus())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Nhà cung cấp không hoạt động");
            }
            // Tạm đóng cửa chỉ chặn đặt ngay; đặt lịch tương lai vẫn được phép.
            if ("ORGANIZATION".equalsIgnoreCase(provider.getProviderType())) {
                Boolean available = providerClient.checkScheduledAvailability(
                        provider.getUserId(), request.getScheduledTime().toString(),
                        request.getDurationMinutes());
                if (!Boolean.TRUE.equals(available)) {
                    throw new ResponseStatusException(HttpStatus.CONFLICT,
                            "Thời gian đặt lịch nằm ngoài lịch hoạt động của nhà cung cấp");
                }
            }
        }

        Double latitude = request.getLatitude();
        Double longitude = request.getLongitude();
        if (latitude == null || longitude == null
                || !Double.isFinite(latitude) || !Double.isFinite(longitude)
                || latitude < -90 || latitude > 90
                || longitude < -180 || longitude > 180) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Tọa độ địa chỉ thực hiện không hợp lệ.");
        }

        String serviceAddress = request.getServiceAddress() == null
                ? ""
                : request.getServiceAddress().trim();
        String addressNote = request.getAddressNote() == null
                ? null
                : request.getAddressNote().trim();
        if (serviceAddress.isBlank() || serviceAddress.length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Địa chỉ thực hiện phải có từ 1 đến 500 ký tự.");
        }
        if (addressNote != null && addressNote.length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Hướng dẫn tìm nhà không được vượt quá 500 ký tự.");
        }
        Point customerLocation = geometryFactory.createPoint(
                new Coordinate(longitude, latitude));

        customerLocation.setSRID(4326);

        // =========================================
        // 6. TẠO BOOKING
        // =========================================

        Booking booking = Booking.builder()

                .customerId(request.getCustomerId())
                .customerName(request.getCustomerName())
                .customerPhone(request.getCustomerPhone())

                .providerId(request.getProviderId())
                .bookingType(bookingType)
                .serviceId(request.getServiceId())
                .packageId(request.getPackageId())

                .serviceName(request.getServiceName())
                .packageName(request.getPackageName())

                .scheduledTime(request.getScheduledTime())

                // Tọa độ khách chọn trên bản đồ
                .customerLocation(customerLocation)

                // Thông tin địa chỉ mới
                .serviceAddress(serviceAddress)
                .addressNote(addressNote)

                // Ghi chú dịch vụ hiện tại
                .note(request.getNote())

                .basePrice(request.getBasePrice())

                .hasDiscount(
                        Boolean.TRUE.equals(
                                request.getHasDiscount()))

                .discountScope(request.getDiscountScope())
                .discountType(request.getDiscountType())
                .discountValue(request.getDiscountValue())
                .discountAmount(request.getDiscountAmount())

                .finalPrice(request.getFinalPrice())
                .extraFee(request.getExtraFee())
                .totalPrice(request.getTotalPrice())

                .paymentMethod(request.getPaymentMethod())
                // Điều khoản đã được Backend kiểm tra
                .termsVersion(
                        bookingTermsService.getCurrentVersion())

                .termsAcceptedAt(
                        LocalDateTime.now())
                .serviceCategoryName(
                        request.getServiceCategoryName())

                .durationMinutes(
                        request.getDurationMinutes())

                .status(BookingStatus.PENDING)
                .paymentStatus(PaymentStatus.UNPAID)

                .build();

        // =========================================
        // 7. LƯU BOOKING
        // =========================================

        Booking savedBooking = bookingRepository.save(booking);

        // =========================================
        // 8. TẠO THANH TOÁN
        // GIỮ NGUYÊN NGHIỆP VỤ CŨ
        // =========================================

        CreatePaymentRequestDTO paymentRequest = CreatePaymentRequestDTO.builder()

                .bookingId(
                        savedBooking.getBookingId())

                .customerId(
                        savedBooking.getCustomerId())

                .providerId(
                        savedBooking.getProviderId())

                .amount(
                        savedBooking.getTotalPrice())

                .paymentMethod(
                        mapPaymentMethod(
                                savedBooking.getPaymentMethod()))

                .build();

        try {

            System.out.println(
                    "========== SEND PAYMENT ==========");

            System.out.println(paymentRequest);

            System.out.println(
                    "==================================");

            paymentServiceClient.createPayment(
                    paymentRequest);

        } catch (Exception exception) {

            System.err.println(
                    "========== CREATE PAYMENT FAILED ==========");

            exception.printStackTrace();
        }

        return savedBooking;
    }

    // =========================================================
    // LẤY CHI TIẾT BOOKING
    // =========================================================

    public BookingDetailResponse getBookingDetail(
            Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        return toResponse(booking);
    }

    // =========================================================
    // THÔNG TIN THANH TOÁN
    // =========================================================

    public PaymentDetailResponseDTO getPaymentByBookingId(
            Long bookingId) {

        getBookingOrThrow(bookingId);

        return paymentServiceClient.getPaymentByBookingId(
                bookingId);
    }

    public PaymentQrResponseDTO getPaymentQrByBookingId(
            Long bookingId) {

        getBookingOrThrow(bookingId);

        return paymentServiceClient.getPaymentQrByBookingId(
                bookingId);
    }

    // =========================================================
    // CẬP NHẬT TRẠNG THÁI THANH TOÁN
    // =========================================================

    public Booking updatePaymentStatus(
            Long bookingId,
            PaymentStatus paymentStatus) {

        if (bookingId == null) {
            throw new IllegalArgumentException(
                    "bookingId không được để trống");
        }

        if (paymentStatus == null) {
            throw new IllegalArgumentException(
                    "paymentStatus không được để trống");
        }

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getPaymentStatus() == paymentStatus) {
            return booking;
        }

        booking.setPaymentStatus(paymentStatus);

        return bookingRepository.save(booking);
    }

    public Booking markPaymentPaid(Long bookingId) {

        return updatePaymentStatus(
                bookingId,
                PaymentStatus.PAID);
    }

    // =========================================================
    // DANH SÁCH BOOKING CỦA KHÁCH
    // =========================================================

    public List<BookingDetailResponse> getCustomerBookings(
            Long customerId) {

        List<Booking> bookings = bookingRepository
                .findByCustomerIdOrderByCreatedAtDesc(
                        customerId);

        return bookings.stream()
                .map(this::toResponse)
                .toList();
    }

    // =========================================================
    // RECOMMENDATION
    // =========================================================

    public List<BookingRecommendationDTO> getCompletedBookingsForRecommendation(
            Long customerId) {

        List<Booking> completedBookings = bookingRepository.findByCustomerIdAndStatus(
                customerId,
                BookingStatus.COMPLETED);

        Map<Long, Long> completedCountByService = completedBookings.stream()

                .map(Booking::getServiceId)

                .collect(
                        Collectors.groupingBy(
                                Function.identity(),
                                Collectors.counting()));

        return completedCountByService.entrySet()

                .stream()

                .map(entry -> BookingRecommendationDTO.builder()

                        .serviceId(entry.getKey())

                        .completedCount(entry.getValue())

                        .build())

                .toList();
    }

    // =========================================================
    // DANH SÁCH BOOKING CỦA PROVIDER
    // =========================================================

    public List<BookingDetailResponse> getProviderBookings(
            Long providerId) {

        List<Booking> bookings = bookingRepository.findVisibleBookingsForProvider(
                providerId,
                PaymentStatus.PAID);

        return bookings.stream()
                .map(this::toResponse)
                .toList();
    }

    // =========================================================
    // PROVIDER XÁC NHẬN BOOKING
    // =========================================================

    public Booking confirmBooking(Long bookingId) {

    Booking booking = getBookingOrThrow(bookingId);

    if (booking.getStatus() != BookingStatus.PENDING) {
        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Chỉ có thể xác nhận đơn đang chờ");
    }

    boolean isScheduled =
            booking.getBookingType() == BookingType.SCHEDULED;

    if (!isScheduled) {

        // Lấy thông tin loại Provider từ Provider Service
        ProviderProfileResponseDTO provider =
                providerClient.getProvider(booking.getProviderId());

        if (provider == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy nhà cung cấp");
        }

        String providerType = provider.getProviderType();

        if (providerType == null
                || (!"INDIVIDUAL".equalsIgnoreCase(providerType)
                && !"ORGANIZATION".equalsIgnoreCase(providerType))) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Loại nhà cung cấp không hợp lệ");
        }

        // PROVIDER CÁ NHÂN:
        // Giữ nguyên quy tắc không nhận thêm đơn khi đang bận.
        if ("INDIVIDUAL".equalsIgnoreCase(providerType)) {

            boolean hasActiveBooking =
                    bookingRepository.existsByProviderIdAndStatusIn(
                            booking.getProviderId(),
                            List.of(
                                    BookingStatus.CONFIRMED,
                                    BookingStatus.ON_THE_WAY,
                                    BookingStatus.ARRIVAL_CONFIRMING,
                                    BookingStatus.ARRIVED,
                                    BookingStatus.IN_PROGRESS,
                                    BookingStatus.COMPLETION_CONFIRMING
                            ));

                if (hasActiveBooking) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Bạn đang có đơn đang thực hiện, không thể nhận thêm đơn mới");
                }
                }

                // PROVIDER TẬP THỂ:
                // Không chặn toàn cửa hàng vì có đơn đang thực hiện.
                // Nhân viên bận/rảnh sẽ được kiểm tra trong assignStaff().

        } else {

                // ĐẶT LỊCH TRƯỚC:
                // Giữ nguyên toàn bộ quy tắc cũ.
                if (booking.getScheduledTime() == null
                        || booking.getDurationMinutes() == null
                        || booking.getDurationMinutes() <= 0) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Thời gian đặt lịch không hợp lệ");
                }

                if (!booking.getScheduledTime().isAfter(LocalDateTime.now())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Thời gian đặt lịch đã qua");
                }
        }

        booking.setStatus(BookingStatus.CONFIRMED);

        return bookingRepository.save(booking);
    }

    // =========================================================
    // PROVIDER TỪ CHỐI BOOKING
    // =========================================================

    public Booking rejectBooking(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new RuntimeException(
                    "Chỉ có thể từ chối đơn đang chờ");
        }

        booking.setStatus(
                BookingStatus.REJECTED);

        Booking savedBooking = bookingRepository.save(booking);

        PaymentDetailResponseDTO payment = paymentServiceClient.getPaymentByBookingId(
                savedBooking.getBookingId());

        boolean isSepay = payment != null
                && "SEPAY".equalsIgnoreCase(
                        payment.getPaymentMethod());

        boolean isPaid = payment != null
                && "PAID".equalsIgnoreCase(
                        payment.getStatus());

        if (isSepay && isPaid) {
            paymentServiceClient.createRefund(
                    payment.getPaymentId());
        }

        return savedBooking;
    }

    // =========================================================
    // KHÁCH HÀNG HỦY BOOKING
    // =========================================================

    public Booking cancelBooking(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new RuntimeException(
                    "Chỉ có thể hủy đơn đang chờ xác nhận");
        }

        booking.setStatus(
                BookingStatus.CANCELLED);

        return bookingRepository.save(booking);
    }

    private void lockProviderSchedule(Long providerId) {

        if (providerId == null) {
            throw new IllegalArgumentException(
                    "Provider ID không được để trống");
        }

        // Tự tạo dòng khóa nếu Provider chưa có
        providerScheduleLockRepository.ensureProviderLockExists(providerId);

        // Khóa dòng Provider cho đến khi transaction kết thúc
        providerScheduleLockRepository
                .findByProviderIdForUpdate(providerId)
                .orElseThrow(() -> new IllegalStateException(
                        "Không thể khóa lịch của nhà cung cấp"));
    }

    /**
     * Provider phân công nhân viên và bắt đầu xử lý booking
     * Status: PENDING/CONFIRMED -> ON_THE_WAY
     **/
    @Transactional
    public Booking assignStaff(
            Long bookingId,
            AssignStaffRequestDTO request) {

        Booking booking = getBookingOrThrow(bookingId);

        // Khóa lịch Provider trước khi kiểm tra phân công
        lockProviderSchedule(booking.getProviderId());

        // Đọc lại Booking với khóa ghi
        booking = bookingRepository.findByIdForUpdate(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy booking"));

        // Không cho phân công lặp lại một Booking
        if (!bookingAssignmentRepository
                .findByBooking_BookingId(bookingId).isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn hàng đã được phân công nhân viên");
        }

        boolean isScheduled = booking.getBookingType() == BookingType.SCHEDULED;

        if (isScheduled) {

            // Đặt lịch trước phải được xác nhận trước khi phân công
            if (booking.getStatus() != BookingStatus.CONFIRMED) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Chỉ có thể phân công đơn đã xác nhận");
            }

            if (booking.getScheduledTime() == null
                    || booking.getDurationMinutes() == null
                    || booking.getDurationMinutes() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Thời gian đặt lịch không hợp lệ");
            }

            LocalDateTime startTime = booking.getScheduledTime();
            LocalDateTime endTime = startTime.plusMinutes(booking.getDurationMinutes());

            // Kiểm tra nhân viên còn hoạt động và không nghỉ phép
            // tại đúng thời gian khách đặt
            EmployeeAssignmentStatusDTO employeeStatus = providerClient.getEmployeeScheduledAvailability(
                    booking.getProviderId(),
                    request.getEmployeeId(),
                    startTime.toString(),
                    booking.getDurationMinutes());

            if (employeeStatus == null
                    || !Boolean.TRUE.equals(employeeStatus.getAssignable())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Nhân viên không khả dụng tại thời gian khách đặt");
            }

            List<BookingStatus> activeStatuses = List.of(
                    BookingStatus.CONFIRMED,
                    BookingStatus.ON_THE_WAY,
                    BookingStatus.ARRIVAL_CONFIRMING,
                    BookingStatus.ARRIVED,
                    BookingStatus.IN_PROGRESS,
                    BookingStatus.COMPLETION_CONFIRMING);

            // Kiểm tra Booking đã phân công trùng khoảng thời gian
            Long conflictCount = bookingAssignmentRepository.existsOverlappingAssignedBooking(
                    request.getEmployeeId(),
                    startTime,
                    endTime,
                    activeStatuses.stream()
                            .map(Enum::name)
                            .toList());

            boolean hasConflict = conflictCount != null && conflictCount > 0;

            if (hasConflict) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Nhân viên đã có lịch làm việc trùng thời gian này");
            }

        } else {

            // Giữ nguyên logic kiểm tra nhân viên cho Đặt ngay
            if (booking.getStatus() != BookingStatus.PENDING
                    && booking.getStatus() != BookingStatus.CONFIRMED) {
                throw new RuntimeException(
                        "Chỉ có thể phân công đơn đang chờ hoặc đã xác nhận");
            }

            EmployeeAssignmentStatusDTO employeeStatus = providerClient.getEmployeeAssignmentStatus(
                    booking.getProviderId(),
                    request.getEmployeeId());

            if (!Boolean.TRUE.equals(employeeStatus.getAssignable())) {

                if ("OFF".equals(employeeStatus.getWorkStatus())) {
                    throw new RuntimeException(
                            "Nhân viên đang nghỉ, không thể phân công");
                }

                if ("LOCKED".equals(employeeStatus.getWorkStatus())) {
                    throw new RuntimeException(
                            "Tài khoản nhân viên đang bị khóa");
                }

                throw new RuntimeException(
                        "Nhân viên hiện không thể nhận đơn");
            }

            if (!getBusyEmployeeIds(
                    List.of(request.getEmployeeId())).isEmpty()) {
                throw new RuntimeException(
                        "Nhân viên này đang bận");
            }
        }

        // Lưu phân công nhân viên
        BookingAssignment assignment = BookingAssignment.builder()
                .booking(booking)
                .employeeId(request.getEmployeeId())
                .staffUserId(request.getStaffUserId())
                .staffName(request.getStaffName())
                .staffPhone(request.getStaffPhone())
                .status("ASSIGNED")
                .build();

        bookingAssignmentRepository.save(assignment);

        if (isScheduled) {
            // Lịch tương lai: phân công xong vẫn chờ ngày thực hiện
            booking.setStatus(BookingStatus.CONFIRMED);
        } else {
            // Đặt ngay: giữ nguyên hành vi cũ
            booking.setStatus(BookingStatus.ON_THE_WAY);
        }

        return bookingRepository.save(booking);
    }

    public boolean hasEmployeeScheduleConflict(
            Long employeeId,
            String scheduledTime,
            Integer durationMinutes) {

        if (employeeId == null || scheduledTime == null
                || durationMinutes == null || durationMinutes <= 0) {
            throw new IllegalArgumentException(
                    "Thông tin kiểm tra lịch hẹn không hợp lệ");
        }

        LocalDateTime startTime = LocalDateTime.parse(scheduledTime);
        LocalDateTime endTime = startTime.plusMinutes(durationMinutes);

        List<BookingStatus> activeStatuses = List.of(
                BookingStatus.CONFIRMED,
                BookingStatus.ON_THE_WAY,
                BookingStatus.ARRIVAL_CONFIRMING,
                BookingStatus.ARRIVED,
                BookingStatus.IN_PROGRESS,
                BookingStatus.COMPLETION_CONFIRMING);

        Long conflictCount = bookingAssignmentRepository.existsOverlappingAssignedBooking(
                employeeId,
                startTime,
                endTime,
                activeStatuses.stream()
                        .map(Enum::name)
                        .toList());

        return conflictCount != null && conflictCount > 0;
    }

    /**
     * Kiểm tra nhân viên đang bận trong các đơn chưa kết thúc
     **/
    public List<Long> getBusyEmployeeIds(List<Long> employeeIds) {

        if (employeeIds == null || employeeIds.isEmpty()) {
            return List.of();
        }

        List<BookingStatus> activeStatuses = List.of(
                BookingStatus.CONFIRMED,
                BookingStatus.ON_THE_WAY,
                BookingStatus.ARRIVAL_CONFIRMING,
                BookingStatus.ARRIVED,
                BookingStatus.IN_PROGRESS,
                BookingStatus.COMPLETION_CONFIRMING);

        return bookingAssignmentRepository.findBusyEmployeeIds(
                employeeIds,
                activeStatuses);
    }

    // =========================================================
    // DANH SÁCH BOOKING CỦA NHÂN VIÊN
    // =========================================================

    public List<BookingDetailResponse> getStaffBookings(
            Long staffUserId) {

        List<BookingAssignment> assignments = bookingAssignmentRepository
                .findByStaffUserIdOrderByAssignedAtDesc(
                        staffUserId);

        return assignments.stream()
                .map(BookingAssignment::getBooking)
                .map(this::toResponse)
                .toList();
    }

    // =========================================================
    // PROVIDER / NHÂN VIÊN BẮT ĐẦU DI CHUYỂN
    // =========================================================

    public Booking markArriving(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new RuntimeException(
                    "Chỉ có thể chuyển đơn đã xác nhận sang trạng thái đang đến");
        }

        booking.setStatus(
                BookingStatus.ON_THE_WAY);

        return bookingRepository.save(booking);
    }

    // =========================================================
    // BÁO ĐÃ ĐẾN
    // =========================================================

    public Booking markArrived(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.ON_THE_WAY
                && booking.getStatus() != BookingStatus.ARRIVAL_CONFIRMING) {
            throw new RuntimeException(
                    "Chỉ có thể báo đã đến khi đơn đang di chuyển hoặc đang chờ xác nhận đã đến");
        }

        booking.setStatus(
                BookingStatus.ARRIVED);

        return bookingRepository.save(booking);
    }

    // =========================================================
    // XÁC NHẬN ĐÃ ĐẾN
    // =========================================================

    public Booking confirmArrival(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.ON_THE_WAY) {
            throw new RuntimeException(
                    "Chỉ đơn đang di chuyển mới được gửi xác nhận đã đến. Status hiện tại: "
                            + booking.getStatus());
        }

        booking.setStatus(
                BookingStatus.ARRIVAL_CONFIRMING);

        return bookingRepository.save(booking);
    }

    // =========================================================
    // BẮT ĐẦU THỰC HIỆN DỊCH VỤ
    // =========================================================

    public Booking startBooking(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.ARRIVED) {
            throw new RuntimeException(
                    "Chỉ có thể bắt đầu khi đơn đã ở trạng thái đã đến");
        }

        booking.setStatus(
                BookingStatus.IN_PROGRESS);

        return bookingRepository.save(booking);
    }

    // =========================================================
    // UPLOAD ẢNH HOÀN THÀNH
    // =========================================================

    public Booking uploadCompletionImage(
            Long bookingId,
            MultipartFile image) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {
            throw new RuntimeException(
                    "Chỉ có thể upload ảnh khi đơn đang thực hiện");
        }

        if (image == null
                || image.isEmpty()) {
            throw new RuntimeException(
                    "Ảnh hoàn thành không được để trống");
        }

        try {

            Path uploadDir = Paths.get(completionUploadDir);

            Files.createDirectories(uploadDir);

            String imageUrl = saveImage(
                    image,
                    uploadDir,
                    "booking_" + bookingId + "_");

            booking.setCompletionImageUrl(
                    imageUrl);

            /*
             * Upload chỉ lưu bằng chứng hoàn thành.
             * Booking vẫn IN_PROGRESS.
             */

            return bookingRepository.save(booking);

        } catch (IOException exception) {

            throw new RuntimeException(
                    "Upload ảnh hoàn thành thất bại",
                    exception);
        }
    }

    // =========================================================
    // PROVIDER YÊU CẦU KHÁCH XÁC NHẬN HOÀN THÀNH
    // =========================================================

    public Booking requestCompletion(
            Long bookingId,
            String authorization) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {
            throw new RuntimeException(
                    "Chỉ có thể gửi yêu cầu hoàn thành khi đơn đang thực hiện");
        }

        if (booking.getCompletionImageUrl() == null
                || booking.getCompletionImageUrl().isBlank()) {
            throw new RuntimeException(
                    "Vui lòng upload ảnh nghiệm thu trước");
        }

        booking.setStatus(
                BookingStatus.COMPLETION_CONFIRMING);

        Booking savedBooking = bookingRepository.save(booking);

        try {

            mapClient.stopTracking(
                    bookingId,
                    authorization);

            System.out.println(
                    "STOP-TRACKING success bookingId="
                            + bookingId);

        } catch (Exception exception) {

            System.err.println(
                    "STOP-TRACKING failed bookingId="
                            + bookingId
                            + ", message="
                            + exception.getMessage());
        }

        return savedBooking;
    }

    // =========================================================
    // GỬI YÊU CẦU HOÀN THÀNH KÈM NHIỀU ẢNH
    // =========================================================

    public Booking requestCompleteBooking(
            Long bookingId,
            Long staffId,
            List<MultipartFile> images,
            String authorization) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {
            throw new RuntimeException(
                    "Chỉ đơn đang thực hiện mới được gửi yêu cầu hoàn thành. Status hiện tại: "
                            + booking.getStatus());
        }

        if (images == null
                || images.isEmpty()) {
            throw new RuntimeException(
                    "Vui lòng tải ít nhất 1 ảnh nghiệm thu");
        }

        try {

            Path uploadDir = Paths.get(proofUploadDir);

            Files.createDirectories(uploadDir);

            int index = 1;

            String firstImageUrl = null;

            for (MultipartFile image : images) {

                if (image == null
                        || image.isEmpty()) {
                    continue;
                }

                String imageUrl = saveImage(
                        image,
                        uploadDir,
                        bookingId
                                + "_"
                                + staffId
                                + "_"
                                + index
                                + "_");

                BookingProofImage proof = BookingProofImage.builder()

                        .booking(booking)

                        .imageUrl(imageUrl)

                        .build();

                bookingProofImageRepository.save(
                        proof);

                if (firstImageUrl == null) {
                    firstImageUrl = imageUrl;
                }

                index++;
            }

            if (firstImageUrl == null) {
                throw new RuntimeException(
                        "Vui lòng tải ít nhất 1 ảnh nghiệm thu hợp lệ");
            }

            booking.setCompletionImageUrl(
                    firstImageUrl);

            booking.setStatus(
                    BookingStatus.COMPLETION_CONFIRMING);

            Booking savedBooking = bookingRepository.save(booking);

            try {

                mapClient.stopTracking(
                        bookingId,
                        authorization);

                System.out.println(
                        "STOP-TRACKING success bookingId="
                                + bookingId);

            } catch (Exception exception) {

                System.err.println(
                        "STOP-TRACKING failed bookingId="
                                + bookingId
                                + ", message="
                                + exception.getMessage());
            }

            return savedBooking;

        } catch (IOException exception) {

            throw new RuntimeException(
                    "Lỗi khi lưu ảnh nghiệm thu",
                    exception);
        }
    }

    // =========================================================
    // KHÁCH XÁC NHẬN HOÀN THÀNH
    // =========================================================

    public Booking customerConfirmComplete(
            Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() == BookingStatus.COMPLETED) {
            return completeAndSyncStatistics(
                    booking);
        }

        if (booking.getStatus() != BookingStatus.COMPLETION_CONFIRMING) {
            throw new RuntimeException(
                    "Chỉ đơn đang chờ khách xác nhận mới được hoàn thành");
        }

        return completeAndSyncStatistics(
                booking);
    }

    // =========================================================
    // TƯƠNG THÍCH API CŨ
    // =========================================================

    public Booking confirmCompletion(
            Long bookingId) {

        return customerConfirmComplete(
                bookingId);
    }

    // =========================================================
    // HOÀN THÀNH BOOKING KÈM ẢNH
    // =========================================================

    public Booking completeBooking(
            Long bookingId,
            MultipartFile image) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.IN_PROGRESS
                && booking.getStatus() != BookingStatus.COMPLETION_CONFIRMING) {
            throw new RuntimeException(
                    "Trạng thái hiện tại không thể xác nhận hoàn thành: "
                            + booking.getStatus());
        }

        if (image == null
                || image.isEmpty()) {
            throw new RuntimeException(
                    "Vui lòng tải ảnh nghiệm thu");
        }

        try {

            Path uploadDir = Paths.get(completedUploadDir);

            Files.createDirectories(uploadDir);

            String imageUrl = saveImage(
                    image,
                    uploadDir,
                    "booking_" + bookingId + "_");

            booking.setCompletionImageUrl(
                    imageUrl);

            return completeAndSyncStatistics(
                    booking);

        } catch (IOException exception) {

            throw new RuntimeException(
                    "Lỗi khi lưu ảnh nghiệm thu",
                    exception);
        }
    }

    // =========================================================
    // CHUYỂN BOOKING SANG DTO
    // =========================================================

    private BookingDetailResponse toResponse(
            Booking booking) {

        ProviderProfileResponseDTO provider = providerClient.getProvider(
                booking.getProviderId());

        ServiceResponseDTO service = serviceClient.getService(
                booking.getServiceId());

        BookingAssignment assignment = booking.getAssignments() != null
                && !booking.getAssignments().isEmpty()
                        ? booking.getAssignments().get(0)
                        : null;

        BookingArrival arrival = bookingArrivalRepository
                .findByBooking_BookingId(
                        booking.getBookingId())
                .orElse(null);

        List<String> proofImageUrls = bookingProofImageRepository
                .findByBooking_BookingId(
                        booking.getBookingId())
                .stream()
                .map(BookingProofImage::getImageUrl)
                .toList();

        ComplaintBookingResponse complaintInfo;

        try {

            complaintInfo = complaintClient.getComplaintByBooking(
                    booking.getBookingId());

        } catch (Exception exception) {

            complaintInfo = null;
        }

        CustomerReputationResponseDTO customerReputation;

        try {

            customerReputation = authReputationClient.getReputation(
                    booking.getCustomerId());

        } catch (Exception exception) {

            customerReputation = null;
        }

        Point customerLocation = booking.getCustomerLocation();

        return BookingDetailResponse.builder()

                .bookingId(booking.getBookingId())

                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .bookingType(booking.getBookingType() != null
                        ? booking.getBookingType()
                        : BookingType.INSTANT)
                .scheduledTime(booking.getScheduledTime())
                .serviceAddress(booking.getServiceAddress())
                .addressNote(booking.getAddressNote())
                .customerLatitude(customerLocation != null ? customerLocation.getY() : null)
                .customerLongitude(customerLocation != null ? customerLocation.getX() : null)
                .note(booking.getNote())

                .basePrice(booking.getBasePrice())

                .hasDiscount(booking.getHasDiscount())

                .discountScope(booking.getDiscountScope())

                .discountType(booking.getDiscountType())

                .discountValue(booking.getDiscountValue())

                .discountAmount(
                        booking.getDiscountAmount())

                .finalPrice(booking.getFinalPrice())

                .extraFee(booking.getExtraFee())

                .totalPrice(booking.getTotalPrice())

                // =========================================
                // PROVIDER
                // =========================================

                .providerId(provider.getProfileId())

                .providerName(provider.getShopName())

                .providerAvatar(provider.getAvatarUrl())

                .providerPhone(provider.getShopPhone())

                // =========================================
                // SERVICE
                // =========================================

                .serviceId(service.getServiceId())

                .serviceName(service.getName())

                .serviceImage(service.getImageUrl())

                // =========================================
                // PACKAGE
                // =========================================

                .packageId(booking.getPackageId())

                .packageName(booking.getPackageName())

                // =========================================
                // CUSTOMER
                // =========================================

                .customerId(booking.getCustomerId())

                .customerName(booking.getCustomerName())

                .customerPhone(booking.getCustomerPhone())

                .customerReputationScore(
                        customerReputation != null
                                ? customerReputation.getReputationScore()
                                : null)

                .customerCodAllowed(
                        customerReputation != null
                                ? customerReputation.getCodAllowed()
                                : null)

                .customerBookingBlocked(
                        customerReputation != null
                                ? customerReputation.getBookingBlocked()
                                : null)

                .customerBookingBlockedUntil(
                        customerReputation != null
                                ? customerReputation.getBookingBlockedUntil()
                                : null)

                .createdAt(booking.getCreatedAt())

                .completedAt(booking.getCompletedAt())

                // =========================================
                // PAYMENT / SERVICE INFO
                // =========================================

                .paymentMethod(
                        booking.getPaymentMethod())

                .serviceCategoryName(
                        booking.getServiceCategoryName())

                .durationMinutes(
                        booking.getDurationMinutes())

                // =========================================
                // NHÂN VIÊN
                // =========================================

                .employeeId(
                        assignment != null
                                ? assignment.getEmployeeId()
                                : null)

                .staffUserId(
                        assignment != null
                                ? assignment.getStaffUserId()
                                : null)

                .staffName(
                        assignment != null
                                ? assignment.getStaffName()
                                : null)

                .staffPhone(
                        assignment != null
                                ? assignment.getStaffPhone()
                                : null)

                // =========================================
                // NGHIỆM THU
                // =========================================

                .completionImageUrl(
                        booking.getCompletionImageUrl())

                .proofImageUrls(proofImageUrls)

                // =========================================
                // KHIẾU NẠI
                // =========================================

                .hasComplaint(
                        complaintInfo != null
                                && Boolean.TRUE.equals(
                                        complaintInfo.getHasComplaint()))

                .complaintId(
                        complaintInfo != null
                                ? complaintInfo.getComplaintId()
                                : null)

                // =========================================
                // THÔNG TIN ĐẾN NƠI
                // =========================================

                .arrivalReportedAt(
                        arrival != null
                                ? arrival.getReportedAt()
                                : null)

                .arrivalWaitingDeadline(
                        arrival != null
                                ? arrival.getWaitingDeadline()
                                : null)

                .arrivalLatitude(
                        arrival != null
                                && arrival.getReportedLatitude() != null
                                        ? arrival.getReportedLatitude()
                                                .doubleValue()
                                        : null)

                .arrivalLongitude(
                        arrival != null
                                && arrival.getReportedLongitude() != null
                                        ? arrival.getReportedLongitude()
                                                .doubleValue()
                                        : null)

                .arrivalDistanceMeters(
                        arrival != null
                                && arrival.getDistanceMeters() != null
                                        ? arrival.getDistanceMeters()
                                                .doubleValue()
                                        : null)

                .arrivalGpsAccuracyMeters(
                        arrival != null
                                && arrival.getGpsAccuracyMeters() != null
                                        ? arrival.getGpsAccuracyMeters()
                                                .doubleValue()
                                        : null)

                .customerMetConfirmed(
                        arrival != null
                                && Boolean.TRUE.equals(
                                        arrival.getCustomerMetConfirmed()))

                .staffReportedNotMet(
                        arrival != null
                                && Boolean.TRUE.equals(
                                        arrival.getStaffReportedNotMet()))

                .customerMetConfirmedAt(
                        arrival != null
                                ? arrival.getCustomerMetConfirmedAt()
                                : null)

                .staffReportedNotMetAt(
                        arrival != null
                                ? arrival.getStaffReportedNotMetAt()
                                : null)

                .serviceStartedAt(
                        arrival != null
                                ? arrival.getServiceStartedAt()
                                : null)

                // =========================================
                // KHÁCH KHÔNG TIẾP NHẬN DỊCH VỤ
                // =========================================

                .noShowResult(
                        arrival != null
                                && arrival.getNoShowResult() != null
                                        ? arrival.getNoShowResult().name()
                                        : null)

                .noShowProcessedAt(
                        arrival != null
                                ? arrival.getNoShowProcessedAt()
                                : null)

                .customerCancelReported(
                        arrival != null
                                && Boolean.TRUE.equals(
                                        arrival.getCustomerCancelReported()))

                .customerCancelReportedAt(
                        arrival != null
                                ? arrival.getCustomerCancelReportedAt()
                                : null)

                .customerCancelReportedBy(
                        arrival != null
                                ? arrival.getCustomerCancelReportedBy()
                                : null)

                .customerCancelConfirmed(
                        arrival != null
                                && Boolean.TRUE.equals(
                                        arrival.getCustomerCancelConfirmed()))

                .customerCancelConfirmedAt(
                        arrival != null
                                ? arrival.getCustomerCancelConfirmedAt()
                                : null)

                .build();
    }

    // =========================================================
    // LẤY BOOKING
    // =========================================================

    private Booking getBookingOrThrow(
            Long bookingId) {

        return bookingRepository.findById(bookingId)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Không tìm thấy booking"));
    }

    // =========================================================
    // HOÀN THÀNH BOOKING VÀ ĐỒNG BỘ THỐNG KÊ
    // =========================================================

    private Booking completeAndSyncStatistics(
            Booking booking) {

        if (booking.getStatus() == BookingStatus.COMPLETED) {

            processCompletedReputation(booking);

            syncBookingCompletedStatistics(booking);

            syncProviderBookingCompletedStatistics(booking);

            return booking;
        }

        booking.setStatus(
                BookingStatus.COMPLETED);

        if (booking.getCompletedAt() == null) {

            booking.setCompletedAt(
                    LocalDateTime.now());
        }

        Booking savedBooking = bookingRepository.save(booking);

        processCompletedReputation(savedBooking);

        syncBookingCompletedStatistics(savedBooking);

        syncProviderBookingCompletedStatistics(savedBooking);

        return savedBooking;
    }

    // =========================================================
    // ĐỒNG BỘ THỐNG KÊ DỊCH VỤ
    // =========================================================

    private void syncBookingCompletedStatistics(
            Booking booking) {

        try {

            serviceClient.recordBookingCompleted(
                    BookingCompletedStatisticsRequest.builder()

                            .bookingId(
                                    booking.getBookingId())

                            .serviceId(
                                    booking.getServiceId())

                            .packageId(
                                    booking.getPackageId())

                            .build());

        } catch (feign.FeignException exception) {

            System.err.println(
                    "SYNC BOOKING COMPLETED STATISTICS FAILED"
                            + " | bookingId="
                            + booking.getBookingId()
                            + " | serviceId="
                            + booking.getServiceId()
                            + " | status="
                            + exception.status()
                            + " | response="
                            + exception.contentUTF8());

        } catch (Exception exception) {

            System.err.println(
                    "SYNC BOOKING COMPLETED STATISTICS ERROR"
                            + " | bookingId="
                            + booking.getBookingId()
                            + " | message="
                            + exception.getMessage());
        }

        try {

            recommendationClient.sendInteraction(
                    InteractionSignalRequestDTO.builder()

                            .source("BOOKING")

                            .count(1)

                            .build());

        } catch (Exception exception) {

            System.err.println(
                    "Không thể đồng bộ interaction tới Recommendation Service: "
                            + exception.getMessage());
        }
    }

    // =========================================================
    // LƯU ẢNH NGHIỆM THU
    // =========================================================

    private String saveImage(
            MultipartFile image,
            Path uploadDir,
            String prefix) throws IOException {

        String originalName = image.getOriginalFilename();

        String extension = ".jpg";

        if (originalName != null
                && originalName.contains(".")) {
            extension = originalName.substring(
                    originalName.lastIndexOf("."));
        }

        String fileName = prefix + UUID.randomUUID() + extension;

        Path filePath = uploadDir.resolve(fileName);

        Files.copy(
                image.getInputStream(),
                filePath,
                StandardCopyOption.REPLACE_EXISTING);

        return "/"
                + uploadDir.toString()
                        .replace("\\", "/")
                + "/"
                + fileName;
    }

    // =========================================================
    // LẤY BOOKING PHỤC VỤ ĐÁNH GIÁ NHÂN VIÊN
    // =========================================================

    public List<BookingReviewInfoResponseDTO> getStaffReviewBookings(
            Long staffUserId) {

        List<BookingAssignment> assignments = bookingAssignmentRepository
                .findByStaffUserIdOrderByAssignedAtDesc(
                        staffUserId);

        return assignments.stream()

                .map(BookingAssignment::getBooking)

                .filter(
                        booking -> booking.getStatus() == BookingStatus.COMPLETED)

                .map(booking -> {

                    ProviderProfileResponseDTO provider = providerClient.getProvider(
                            booking.getProviderId());

                    ServiceResponseDTO service = serviceClient.getService(
                            booking.getServiceId());

                    BookingAssignment assignment = booking.getAssignments() != null
                            && !booking.getAssignments().isEmpty()
                                    ? booking.getAssignments().get(0)
                                    : null;

                    return BookingReviewInfoResponseDTO.builder()

                            .bookingId(
                                    booking.getBookingId())

                            .customerId(
                                    booking.getCustomerId())

                            .customerName(
                                    booking.getCustomerName())

                            .providerId(
                                    booking.getProviderId())

                            .providerName(
                                    provider != null
                                            ? provider.getShopName()
                                            : null)

                            .staffUserId(
                                    assignment != null
                                            ? assignment.getStaffUserId()
                                            : staffUserId)

                            .serviceId(
                                    booking.getServiceId())

                            .serviceName(
                                    service != null
                                            ? service.getName()
                                            : booking.getServiceName())

                            .serviceImage(
                                    service != null
                                            ? service.getImageUrl()
                                            : null)

                            .packageId(
                                    booking.getPackageId())

                            .packageName(
                                    booking.getPackageName())

                            .status(
                                    booking.getStatus().name())

                            .build();
                })

                .toList();
    }

    // =========================================================
    // ĐỒNG BỘ THỐNG KÊ PROVIDER
    // =========================================================

    private void syncProviderBookingCompletedStatistics(
            Booking booking) {

        BookingAssignment assignment = bookingAssignmentRepository
                .findTopByBooking_BookingIdOrderByAssignedAtDesc(
                        booking.getBookingId())
                .orElse(null);

        Long employeeId = assignment != null
                ? assignment.getEmployeeId()
                : null;

        try {

            providerClient.recordBookingCompleted(
                    ProviderBookingCompletedRequest.builder()

                            .bookingId(
                                    booking.getBookingId())

                            .providerId(
                                    booking.getProviderId())

                            .employeeId(employeeId)

                            .build());

        } catch (Exception exception) {

            System.err.println(
                    "Không thể đồng bộ lượt đặt provider/employee"
                            + " | bookingId="
                            + booking.getBookingId()
                            + " | message="
                            + exception.getMessage());
        }
    }

    // =========================================================
    // LẤY THÔNG TIN UY TÍN KHÁCH HÀNG
    // =========================================================

    private CustomerReputationResponseDTO getCustomerReputationOrThrow(
            Long customerId) {

        if (customerId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thiếu customerId");
        }

        try {

            CustomerReputationResponseDTO reputation = authReputationClient.getReputation(
                    customerId);

            if (reputation == null) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Auth Service không trả thông tin uy tín");
            }

            return reputation;

        } catch (feign.FeignException.NotFound exception) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy khách hàng: "
                            + customerId,
                    exception);

        } catch (feign.FeignException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Không thể kiểm tra uy tín khách hàng. HTTP "
                            + exception.status()
                            + ": "
                            + exception.contentUTF8(),
                    exception);
        }
    }

    // =========================================================
    // CỘNG ĐIỂM UY TÍN KHI HOÀN THÀNH
    // =========================================================

    private void processCompletedReputation(
            Booking booking) {

        if (booking.getReputationProcessedAt() != null) {

            if (booking.getReputationAction() != ReputationAction.COMPLETED_REWARD) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Booking đã có xử lý uy tín khác: "
                                + booking.getReputationAction());
            }

            return;
        }

        try {

            authReputationClient.applyCompletedReward(
                    booking.getCustomerId());

            booking.setReputationAction(
                    ReputationAction.COMPLETED_REWARD);

            booking.setReputationProcessedAt(
                    LocalDateTime.now());

            bookingRepository.save(booking);

        } catch (feign.FeignException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Đã hoàn thành booking nhưng không thể "
                            + "cộng điểm uy tín. HTTP "
                            + exception.status()
                            + ": "
                            + exception.contentUTF8(),
                    exception);
        }
    }

    // =========================================================
    // CHUYỂN PHƯƠNG THỨC THANH TOÁN
    // =========================================================

    private String mapPaymentMethod(
            String bookingPaymentMethod) {

        if (bookingPaymentMethod == null
                || bookingPaymentMethod.isBlank()) {
            throw new IllegalArgumentException(
                    "Phương thức thanh toán không được để trống");
        }

        return switch (bookingPaymentMethod.trim().toLowerCase()) {

            case "cod", "cash" -> "CASH";

            case "bank", "bank_transfer", "sepay" -> "SEPAY";

            default -> throw new IllegalArgumentException(
                    "Phương thức thanh toán chưa được hỗ trợ: "
                            + bookingPaymentMethod);
        };
    }
}
