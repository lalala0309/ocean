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
import com.booking_service.dto.BookingStatusHistoryDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingArrival;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingProofImage;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.BookingType;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.entity.ReputationAction;
import com.booking_service.entity.BookingStatusLog;
import com.booking_service.repository.BookingArrivalRepository;
import com.booking_service.repository.BookingAssignmentRepository;
import com.booking_service.repository.BookingProofImageRepository;
import com.booking_service.repository.BookingRepository;
import com.booking_service.repository.ProviderScheduleLockRepository;
import com.booking_service.repository.BookingStatusLogRepository;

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
    private final BookingStatusLogRepository bookingStatusLogRepository;
    private final GeometryFactory geometryFactory;

    private final BookingAssignmentRepository
            bookingAssignmentRepository;

    private final ProviderScheduleLockRepository
            providerScheduleLockRepository;

    private final BookingProofImageRepository
            bookingProofImageRepository;

    private final BookingArrivalRepository
            bookingArrivalRepository;


    private final ProviderClient providerClient;

    private final ServiceClient serviceClient;

    private final ComplaintClient complaintClient;

    private final RecommendationClient
            recommendationClient;

    private final AuthReputationClient
            authReputationClient;

    private final PaymentServiceClient
            paymentServiceClient;

    private final MapClient mapClient;

    private final BookingTermsService
            bookingTermsService;


    /*
     * =========================================================
     * NOTIFICATION OUTBOX
     * =========================================================
     */

    private final BookingNotificationTransactionService
            bookingNotificationTransactionService;

    private final BookingNotificationOutboxService
            bookingNotificationOutboxService;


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
    @Transactional
    public Booking createBooking(
            CreateBookingRequestDTO request
    ) {

        // =========================================
        // 1. KIỂM TRA REQUEST
        // =========================================

        if (request == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Dữ liệu đặt dịch vụ không được để trống."
            );
        }


        // =========================================
        // KIỂM TRA ĐỒNG Ý ĐIỀU KHOẢN
        // =========================================

        bookingTermsService.validateAcceptance(
                request.getTermsAccepted(),
                request.getTermsVersion()
        );


        // =========================================
        // 2. KIỂM TRA ĐIỂM UY TÍN
        // =========================================

        CustomerReputationResponseDTO reputation =
                getCustomerReputationOrThrow(
                        request.getCustomerId()
                );


        if (
                Boolean.TRUE.equals(
                        reputation.getBookingBlocked()
                )
        ) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Tài khoản đang bị tạm khóa tạo đơn đến "
                            + reputation.getBookingBlockedUntil()
            );
        }


        boolean isCash =
                request.getPaymentMethod() != null
                &&
                "CASH".equalsIgnoreCase(
                        request.getPaymentMethod()
                                .trim()
                );


        if (
                isCash
                &&
                !Boolean.TRUE.equals(
                        reputation.getCodAllowed()
                )
        ) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Điểm uy tín hiện tại là "
                            + reputation.getReputationScore()
                            + ". Bạn cần ít nhất 70 điểm "
                            + "để sử dụng thanh toán khi hoàn thành."
            );
        }


        // Loại đặt dịch vụ: INSTANT hoặc SCHEDULED
        BookingType bookingType =
                request.getBookingType()
                        != null

                        ? request.getBookingType()

                        : BookingType.INSTANT;


        if (
                bookingType
                == BookingType.SCHEDULED
        ) {

            if (
                    request.getScheduledTime()
                    == null
                    ||
                    request.getDurationMinutes()
                    == null
                    ||
                    request.getDurationMinutes()
                    <= 0
            ) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Thời gian đặt lịch không hợp lệ"
                );
            }


            if (
                    !request.getScheduledTime()
                            .isAfter(
                                    LocalDateTime.now()
                            )
            ) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Thời gian đặt lịch phải ở tương lai"
                );
            }


            ProviderProfileResponseDTO provider =
                    providerClient.getProvider(
                            request.getProviderId()
                    );


            if (provider == null) {

                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy nhà cung cấp"
                );
            }


            if (
                    !"ACTIVE".equalsIgnoreCase(
                            provider.getStatus()
                    )
            ) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Nhà cung cấp không hoạt động"
                );
            }


            /*
             * Tạm đóng cửa chỉ chặn đặt ngay;
             * đặt lịch tương lai vẫn được phép.
             */
            if (
                    "ORGANIZATION"
                            .equalsIgnoreCase(
                                    provider.getProviderType()
                            )
            ) {

                Boolean available =
                        providerClient
                                .checkScheduledAvailability(

                                        provider.getUserId(),

                                        request
                                                .getScheduledTime()
                                                .toString(),

                                        request
                                                .getDurationMinutes()
                                );


                if (
                        !Boolean.TRUE.equals(
                                available
                        )
                ) {

                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Thời gian đặt lịch nằm ngoài lịch hoạt động của nhà cung cấp"
                    );
                }
            }
        }


        Double latitude =
                request.getLatitude();

        Double longitude =
                request.getLongitude();


        if (
                latitude == null
                ||
                longitude == null
                ||
                !Double.isFinite(latitude)
                ||
                !Double.isFinite(longitude)
                ||
                latitude < -90
                ||
                latitude > 90
                ||
                longitude < -180
                ||
                longitude > 180
        ) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tọa độ địa chỉ thực hiện không hợp lệ."
            );
        }


        String serviceAddress =
                request.getServiceAddress()
                        == null

                        ? ""

                        : request
                                .getServiceAddress()
                                .trim();


        String addressNote =
                request.getAddressNote()
                        == null

                        ? null

                        : request
                                .getAddressNote()
                                .trim();


        if (
                serviceAddress.isBlank()
                ||
                serviceAddress.length()
                > 500
        ) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Địa chỉ thực hiện phải có từ 1 đến 500 ký tự."
            );
        }


        if (
                addressNote != null
                &&
                addressNote.length()
                > 500
        ) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Hướng dẫn tìm nhà không được vượt quá 500 ký tự."
            );
        }


        Point customerLocation =
                geometryFactory.createPoint(
                        new Coordinate(
                                longitude,
                                latitude
                        )
                );


        customerLocation.setSRID(
                4326
        );


        // =========================================
        // 6. TẠO BOOKING
        // =========================================

        Booking booking =
                Booking.builder()

                        .customerId(
                                request.getCustomerId()
                        )

                        .customerName(
                                request.getCustomerName()
                        )

                        .customerPhone(
                                request.getCustomerPhone()
                        )

                        .providerId(
                                request.getProviderId()
                        )

                        .bookingType(
                                bookingType
                        )

                        .serviceId(
                                request.getServiceId()
                        )

                        .packageId(
                                request.getPackageId()
                        )

                        .serviceName(
                                request.getServiceName()
                        )

                        .packageName(
                                request.getPackageName()
                        )

                        .scheduledTime(
                                request.getScheduledTime()
                        )

                        .customerLocation(
                                customerLocation
                        )

                        .serviceAddress(
                                serviceAddress
                        )

                        .addressNote(
                                addressNote
                        )

                        .note(
                                request.getNote()
                        )

                        .basePrice(
                                request.getBasePrice()
                        )

                        .hasDiscount(
                                Boolean.TRUE.equals(
                                        request.getHasDiscount()
                                )
                        )

                        .discountScope(
                                request.getDiscountScope()
                        )

                        .discountType(
                                request.getDiscountType()
                        )

                        .discountValue(
                                request.getDiscountValue()
                        )

                        .discountAmount(
                                request.getDiscountAmount()
                        )

                        .finalPrice(
                                request.getFinalPrice()
                        )

                        .extraFee(
                                request.getExtraFee()
                        )

                        .totalPrice(
                                request.getTotalPrice()
                        )

                        .paymentMethod(
                                request.getPaymentMethod()
                        )

                        .termsVersion(
                                bookingTermsService
                                        .getCurrentVersion()
                        )

                        .termsAcceptedAt(
                                LocalDateTime.now()
                        )

                        .serviceCategoryName(
                                request
                                        .getServiceCategoryName()
                        )

                        .durationMinutes(
                                request.getDurationMinutes()
                        )

                        .status(
                                BookingStatus.PENDING
                        )

                        .paymentStatus(
                                PaymentStatus.UNPAID
                        )

                        .build();


        // =========================================
        // 7. LƯU BOOKING
        // =========================================

        Booking savedBooking = bookingRepository.save(booking);
        saveBookingStatusHistory(savedBooking,null, BookingStatus.PENDING, "CUSTOMER:" + savedBooking.getCustomerId(), "Khách hàng tạo yêu cầu đặt dịch vụ");

        // =========================================
        // 8. TẠO THANH TOÁN
        // GIỮ NGUYÊN NGHIỆP VỤ CŨ
        // =========================================

        CreatePaymentRequestDTO paymentRequest =
                CreatePaymentRequestDTO.builder()

                        .bookingId(
                                savedBooking
                                        .getBookingId()
                        )

                        .customerId(
                                savedBooking
                                        .getCustomerId()
                        )

                        .providerId(
                                savedBooking
                                        .getProviderId()
                        )

                        .amount(
                                savedBooking
                                        .getTotalPrice()
                        )

                        .paymentMethod(
                                mapPaymentMethod(
                                        savedBooking
                                                .getPaymentMethod()
                                )
                        )

                        .build();


        try {

            System.out.println(
                    "========== SEND PAYMENT =========="
            );

            System.out.println(
                    paymentRequest
            );

            System.out.println(
                    "=================================="
            );


            paymentServiceClient.createPayment(
                    paymentRequest
            );

        } catch (Exception exception) {

            System.err.println(
                    "========== CREATE PAYMENT FAILED =========="
            );

            exception.printStackTrace();
        }


        return savedBooking;
    }


        // =========================================================
        // LẤY CHI TIẾT BOOKING VÀ LỊCH SỬ TRẠNG THÁI
        // =========================================================

        @Transactional(readOnly = true)
        public BookingDetailResponse getBookingDetail(
                Long bookingId
        ) {

        // 1. Lấy Booking
        Booking booking = getBookingOrThrow(bookingId);

        // 2. Chuyển Booking sang DTO
        BookingDetailResponse response = toResponse(booking);

        // 3. Lấy Timeline theo thời gian mới nhất,
        // nếu trùng thời gian thì sắp xếp theo logId
        List<BookingStatusLog> statusLogs =
                bookingStatusLogRepository
                        .findByBooking_BookingIdOrderByChangedAtDescLogIdDesc(
                                bookingId
                        );

        // 4. Chuyển log thành DTO
        List<BookingStatusHistoryDTO> history =
                statusLogs.stream()
                        .map(this::toStatusHistoryDTO)
                        .toList();

        // 5. Gắn Timeline vào response
        response.setStatusHistory(history);

        return response;
        }


    // =========================================================
    // THÔNG TIN THANH TOÁN
    // =========================================================

    public PaymentDetailResponseDTO getPaymentByBookingId(
            Long bookingId
    ) {

        getBookingOrThrow(
                bookingId
        );

        return paymentServiceClient
                .getPaymentByBookingId(
                        bookingId
                );
    }


    public PaymentQrResponseDTO getPaymentQrByBookingId(
            Long bookingId
    ) {

        getBookingOrThrow(
                bookingId
        );

        return paymentServiceClient
                .getPaymentQrByBookingId(
                        bookingId
                );
    }


    // =========================================================
    // CẬP NHẬT TRẠNG THÁI THANH TOÁN
    // =========================================================

    public Booking updatePaymentStatus(
            Long bookingId,
            PaymentStatus paymentStatus
    ) {

        if (bookingId == null) {

            throw new IllegalArgumentException(
                    "bookingId không được để trống"
            );
        }


        if (paymentStatus == null) {

            throw new IllegalArgumentException(
                    "paymentStatus không được để trống"
            );
        }


        Booking booking =
                getBookingOrThrow(
                        bookingId
                );


        if (
                booking.getPaymentStatus()
                == paymentStatus
        ) {

            return booking;
        }


        booking.setPaymentStatus(
                paymentStatus
        );


        return bookingRepository.save(
                booking
        );
    }


    public Booking markPaymentPaid(
            Long bookingId
    ) {

        return updatePaymentStatus(
                bookingId,
                PaymentStatus.PAID
        );
    }


    // =========================================================
    // DANH SÁCH BOOKING CỦA KHÁCH
    // =========================================================

    public List<BookingDetailResponse>
    getCustomerBookings(
            Long customerId
    ) {

        List<Booking> bookings =
                bookingRepository
                        .findByCustomerIdOrderByCreatedAtDesc(
                                customerId
                        );


        return bookings.stream()
                .map(
                        this::toResponse
                )
                .toList();
    }


    // =========================================================
    // RECOMMENDATION
    // =========================================================

    public List<BookingRecommendationDTO>
    getCompletedBookingsForRecommendation(
            Long customerId
    ) {

        List<Booking> completedBookings =
                bookingRepository
                        .findByCustomerIdAndStatus(

                                customerId,

                                BookingStatus.COMPLETED
                        );


        Map<Long, Long> completedCountByService =
                completedBookings.stream()

                        .map(
                                Booking::getServiceId
                        )

                        .collect(
                                Collectors.groupingBy(

                                        Function.identity(),

                                        Collectors.counting()
                                )
                        );


        return completedCountByService
                .entrySet()

                .stream()

                .map(
                        entry ->
                                BookingRecommendationDTO
                                        .builder()

                                        .serviceId(
                                                entry.getKey()
                                        )

                                        .completedCount(
                                                entry.getValue()
                                        )

                                        .build()
                )

                .toList();
    }


    // =========================================================
    // DANH SÁCH BOOKING CỦA PROVIDER
    // =========================================================

    public List<BookingDetailResponse>
    getProviderBookings(
            Long providerId
    ) {

        List<Booking> bookings =
                bookingRepository
                        .findVisibleBookingsForProvider(

                                providerId,

                                PaymentStatus.PAID
                        );


        return bookings.stream()
                .map(
                        this::toResponse
                )
                .toList();
    }

    // =========================================================
    // KIỂM TRA TRẠNG THÁI BẬN CỦA PROVIDER CÁ NHÂN
    // PHỤC VỤ CHỨC NĂNG ĐẶT NGAY (INSTANT)
    // =========================================================

    @Transactional(readOnly = true)
    public Map<String, Object> getInstantAvailability(Long providerId) {

        if (providerId == null || providerId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Provider ID không hợp lệ"
            );
        }

        ProviderProfileResponseDTO provider =
                providerClient.getProvider(providerId);

        if (provider == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy nhà cung cấp"
            );
        }

        // Provider tổ chức không bị khóa theo trạng thái
        // bận của toàn bộ cửa hàng.
        if ("ORGANIZATION".equalsIgnoreCase(
                provider.getProviderType())) {

            return Map.of(
                    "available", true,
                    "reason", ""
            );
        }

        if (!"INDIVIDUAL".equalsIgnoreCase(
                provider.getProviderType())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Loại nhà cung cấp không hợp lệ"
            );
        }

        List<BookingStatus> activeStatuses = List.of(
                BookingStatus.CONFIRMED,
                BookingStatus.ON_THE_WAY,
                BookingStatus.ARRIVAL_CONFIRMING,
                BookingStatus.ARRIVED,
                BookingStatus.IN_PROGRESS,
                BookingStatus.COMPLETION_CONFIRMING
        );

        boolean isBusy =
                bookingRepository
                        .existsActiveBookingForInstantAvailability(
                                providerId,
                                activeStatuses
                        );

        if (isBusy) {
            return Map.of(
                    "available", false,
                    "reason",
                    "Nhà cung cấp đang thực hiện đơn dịch vụ khác."
            );
        }

        return Map.of(
                "available", true,
                "reason", ""
        );
    }

    // =========================================================
    // KIỂM TRA ĐẶT NGAY THEO THỜI LƯỢNG GÓI DỊCH VỤ
    // Chỉ áp dụng cho Provider cá nhân
    // =========================================================
    @Transactional(readOnly = true)
    public Map<String, Object> getInstantAvailability(
            Long providerId,
            Integer durationMinutes
    ) {

        if (durationMinutes == null || durationMinutes <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thời lượng gói dịch vụ không hợp lệ"
            );
        }

        // Tận dụng kiểm tra Provider đang bận đã hoạt động
        Map<String, Object> currentAvailability =
                getInstantAvailability(providerId);

        if (!Boolean.TRUE.equals(
                currentAvailability.get("available"))) {
            return currentAvailability;
        }

        ProviderProfileResponseDTO provider =
                providerClient.getProvider(providerId);

        if (provider == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy nhà cung cấp"
            );
        }

        // Giữ nguyên cách xử lý Provider tổ chức
        if ("ORGANIZATION".equalsIgnoreCase(
                provider.getProviderType())) {
            return currentAvailability;
        }

        LocalDateTime startTime = LocalDateTime.now();

        LocalDateTime endTime =
                startTime.plusMinutes(durationMinutes);

        boolean hasScheduledConflict =
                bookingRepository
                        .existsConfirmedScheduledConflictWithInstant(
                                providerId,
                                startTime,
                                endTime
                        );

        if (hasScheduledConflict) {
            return Map.of(
                    "available", false,
                    "reason",
                    "Nhà cung cấp có lịch hẹn sắp tới, "
                            + "không đủ thời gian thực hiện gói dịch vụ này."
            );
        }

        return Map.of(
                "available", true,
                "reason", ""
        );
    }

    // =========================================================
    // PROVIDER XÁC NHẬN BOOKING
    // =========================================================

    @Transactional
    public Booking confirmBooking(Long bookingId) {

        // =====================================================
        // 1. LẤY BOOKING VÀ KHÓA LỊCH PROVIDER
        // =====================================================

        Booking booking = getBookingOrThrow(bookingId);

        // Chống hai request xác nhận đồng thời
        lockProviderSchedule(booking.getProviderId());

        // Đọc lại Booking sau khi đã khóa lịch Provider
        booking = bookingRepository
                .findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy đơn hàng"
                ));

        if (booking.getStatus() != BookingStatus.PENDING) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Chỉ có thể xác nhận đơn đang chờ"
                );
    }

    // =====================================================
    // 2. LẤY THÔNG TIN PROVIDER
    // =====================================================

    ProviderProfileResponseDTO provider =
            providerClient.getProvider(
                    booking.getProviderId()
            );

    if (provider == null) {
        throw new ResponseStatusException(
                HttpStatus.NOT_FOUND,
                "Không tìm thấy nhà cung cấp"
        );
    }

    String providerType = provider.getProviderType();

    if (providerType == null ||
            (!"INDIVIDUAL".equalsIgnoreCase(providerType)
                    && !"ORGANIZATION".equalsIgnoreCase(providerType))) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Loại nhà cung cấp không hợp lệ"
        );
    }

    boolean isIndividual =
            "INDIVIDUAL".equalsIgnoreCase(providerType);

    boolean isScheduled =
            booking.getBookingType() == BookingType.SCHEDULED;

    // =====================================================
    // 3. ĐƠN INSTANT - KIỂM TRA PROVIDER CÁ NHÂN
    // =====================================================
    if (!isScheduled) {

        if (isIndividual) {

            // Kiểm tra thời lượng đơn INSTANT.
            Integer durationMinutes = booking.getDurationMinutes();

            if (durationMinutes == null || durationMinutes <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Thời lượng gói dịch vụ không hợp lệ"
                );
            }

            // Kiểm tra Provider đang thực hiện đơn khác.
            // Không khóa vì các lịch SCHEDULED CONFIRMED
            // chưa bắt đầu thực hiện.
            List<BookingStatus> activeStatuses = List.of(
                    BookingStatus.CONFIRMED,
                    BookingStatus.ON_THE_WAY,
                    BookingStatus.ARRIVAL_CONFIRMING,
                    BookingStatus.ARRIVED,
                    BookingStatus.IN_PROGRESS,
                    BookingStatus.COMPLETION_CONFIRMING
            );

            boolean hasActiveBooking =
                    bookingRepository
                            .existsActiveBookingForInstantAvailability(
                                    booking.getProviderId(),
                                    activeStatuses
                            );

            if (hasActiveBooking) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Nhà cung cấp đang thực hiện đơn dịch vụ khác."
                );
            }

            // Kiểm tra lịch SCHEDULED CONFIRMED sắp tới.
            LocalDateTime startTime = LocalDateTime.now();

            LocalDateTime endTime =
                    startTime.plusMinutes(durationMinutes);

            boolean hasScheduledConflict =
                    bookingRepository
                            .existsConfirmedScheduledConflictWithInstant(
                                    booking.getProviderId(),
                                    startTime,
                                    endTime
                            );

            if (hasScheduledConflict) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Không thể xác nhận đơn. Nhà cung cấp có lịch "
                                + "hẹn sắp tới, không đủ thời gian "
                                + "thực hiện gói dịch vụ này."
                );
            }
        }

        // Provider ORGANIZATION:
        // Giữ nguyên khả năng nhận nhiều đơn INSTANT.
        // Kiểm tra nhân viên tại assignStaff().

    } else {

        // =================================================
        // 4. KIỂM TRA THỜI GIAN ĐẶT LỊCH TRƯỚC
        // =================================================

        if (booking.getScheduledTime() == null ||
                booking.getDurationMinutes() == null ||
                booking.getDurationMinutes() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thời gian đặt lịch không hợp lệ"
            );
        }

        if (!booking.getScheduledTime()
                .isAfter(LocalDateTime.now())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Thời gian đặt lịch đã qua"
            );
        }

        // =================================================
        // 5. CHỐNG TRÙNG LỊCH PROVIDER CÁ NHÂN
        // =================================================

        if (isIndividual) {

            LocalDateTime startTime =
                    booking.getScheduledTime();

            LocalDateTime endTime =
                    startTime.plusMinutes(
                            booking.getDurationMinutes()
                    );

            List<BookingStatus> activeStatuses = List.of(
                    BookingStatus.CONFIRMED,
                    BookingStatus.ON_THE_WAY,
                    BookingStatus.ARRIVAL_CONFIRMING,
                    BookingStatus.ARRIVED,
                    BookingStatus.IN_PROGRESS,
                    BookingStatus.COMPLETION_CONFIRMING
            );

            Long conflictCount =
                    bookingRepository.countOverlappingScheduledBookings(
                            booking.getProviderId(),
                            booking.getBookingId(),
                            startTime,
                            endTime,
                            activeStatuses
                    );

            if (conflictCount != null && conflictCount > 0) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Không thể xác nhận đơn. Bạn đã có lịch "
                                + "thực hiện dịch vụ trùng thời gian này."
                );
            }
        }

        // =================================================
        // 6. PROVIDER TỔ CHỨC
        // =================================================

        // Giữ nguyên nghiệp vụ:
        // Không chặn xác nhận theo lịch của toàn cửa hàng.
        // Kiểm tra trùng lịch nhân viên trong assignStaff().
    }

    // =====================================================
    // 7. LƯU TRẠNG THÁI CŨ
    // =====================================================

    BookingStatus oldStatus = booking.getStatus();

    // =====================================================
    // 8. XÁC NHẬN BOOKING
    // =====================================================

    booking.setStatus(BookingStatus.CONFIRMED);

    // =====================================================
    // 9. LƯU BOOKING VÀ NOTIFICATION OUTBOX
    // =====================================================

    Booking savedBooking =
            bookingNotificationTransactionService
                    .saveConfirmedWithEvent(booking);

    // =====================================================
    // 10. GHI LỊCH SỬ TRẠNG THÁI
    // =====================================================

    saveBookingStatusHistory(
            savedBooking,
            oldStatus,
            BookingStatus.CONFIRMED,
            "PROVIDER:" + savedBooking.getProviderId(),
            "Nhà cung cấp xác nhận yêu cầu đặt dịch vụ"
    );

    // =====================================================
    // 11. TRẢ VỀ BOOKING
    // =====================================================

    return savedBooking;
}


    // =========================================================
    // PROVIDER TỪ CHỐI BOOKING
    // =========================================================

// =========================================================
// PROVIDER TỪ CHỐI BOOKING
// =========================================================

@Transactional
public Booking rejectBooking(Long bookingId) {

    Booking booking = getBookingOrThrow(bookingId);

    if (booking.getStatus() != BookingStatus.PENDING) {
        throw new RuntimeException(
                "Chỉ có thể từ chối đơn đang chờ"
        );
    }

    BookingStatus oldStatus = booking.getStatus();

    booking.setStatus(BookingStatus.REJECTED);

    // Lưu trạng thái và Notification Outbox
    Booking savedBooking =
            bookingNotificationTransactionService
                    .saveTerminalWithEvent(
                            booking,
                            "BOOKING_REJECTED"
                    );

    // Ghi lịch sử Timeline
    saveBookingStatusHistory(
            savedBooking,
            oldStatus,
            BookingStatus.REJECTED,
            "PROVIDER:" + savedBooking.getProviderId(),
            "Nhà cung cấp từ chối yêu cầu đặt dịch vụ"
    );

    // =====================================================
    // KIỂM TRA PHƯƠNG THỨC THANH TOÁN
    // =====================================================

    String paymentMethod =
            savedBooking.getPaymentMethod();

    String normalizedPaymentMethod =
            paymentMethod == null
                    ? ""
                    : paymentMethod.trim();

    // CASH / COD: không hoàn tiền qua SePay
    if (
            "CASH".equalsIgnoreCase(normalizedPaymentMethod)
            || "COD".equalsIgnoreCase(normalizedPaymentMethod)
    ) {
        return savedBooking;
    }

    // =====================================================
    // GIỮ NGUYÊN LUỒNG HOÀN TIỀN SEPAY
    // =====================================================

    PaymentDetailResponseDTO payment =
            paymentServiceClient.getPaymentByBookingId(
                    savedBooking.getBookingId()
            );

    boolean isSepay =
            payment != null
            && "SEPAY".equalsIgnoreCase(
                    payment.getPaymentMethod()
            );

    boolean isPaid =
            payment != null
            && "PAID".equalsIgnoreCase(
                    payment.getStatus()
            );

    if (isSepay && isPaid) {
        paymentServiceClient.createRefund(
                payment.getPaymentId()
        );
    }

    return savedBooking;
}

    // =========================================================
    // KHÁCH HÀNG HỦY BOOKING
    // =========================================================

    @Transactional
        public Booking cancelBooking(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.PENDING) {
                throw new RuntimeException(
                        "Chỉ có thể hủy đơn đang chờ xác nhận"
                );
        }

        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(BookingStatus.CANCELLED);

        Booking savedBooking =
                bookingNotificationTransactionService
                        .saveTerminalWithEvent(
                                booking,
                                "BOOKING_CANCELLED"
                        );

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.CANCELLED,
                "CUSTOMER:" + savedBooking.getCustomerId(),
                "Khách hàng hủy đơn khi đang chờ xác nhận"
        );

        return savedBooking;
        }


    private void lockProviderSchedule(
            Long providerId
    ) {

        if (providerId == null) {

            throw new IllegalArgumentException(
                    "Provider ID không được để trống"
            );
        }


        /*
         * Tự tạo dòng khóa nếu
         * Provider chưa có.
         */
        providerScheduleLockRepository
                .ensureProviderLockExists(
                        providerId
                );


        /*
         * Khóa dòng Provider cho đến
         * khi transaction kết thúc.
         */
        providerScheduleLockRepository
                .findByProviderIdForUpdate(
                        providerId
                )

                .orElseThrow(
                        () ->
                                new IllegalStateException(
                                        "Không thể khóa lịch của nhà cung cấp"
                                )
                );
    }


    /**
     * Provider phân công nhân viên và
     * bắt đầu xử lý booking.
     *
     * Status:
     * PENDING/CONFIRMED -> ON_THE_WAY
     */
@Transactional
public Booking assignStaff(
        Long bookingId,
        AssignStaffRequestDTO request
) {

    Booking booking = getBookingOrThrow(bookingId);

    lockProviderSchedule(booking.getProviderId());

    booking = bookingRepository
            .findByIdForUpdate(bookingId)
            .orElseThrow(
                    () -> new RuntimeException(
                            "Không tìm thấy booking"
                    )
            );

    if (
            !bookingAssignmentRepository
                    .findByBooking_BookingId(bookingId)
                    .isEmpty()
    ) {
        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Đơn hàng đã được phân công nhân viên"
        );
    }

    boolean isScheduled =
            booking.getBookingType() == BookingType.SCHEDULED;

    if (isScheduled) {

        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Chỉ có thể phân công đơn đã xác nhận"
            );
        }

        if (
                booking.getScheduledTime() == null ||
                booking.getDurationMinutes() == null ||
                booking.getDurationMinutes() <= 0
        ) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thời gian đặt lịch không hợp lệ"
            );
        }

        LocalDateTime startTime = booking.getScheduledTime();

        LocalDateTime endTime =
                startTime.plusMinutes(booking.getDurationMinutes());

        EmployeeAssignmentStatusDTO employeeStatus =
                providerClient.getEmployeeScheduledAvailability(
                        booking.getProviderId(),
                        request.getEmployeeId(),
                        startTime.toString(),
                        booking.getDurationMinutes()
                );

        if (
                employeeStatus == null ||
                !Boolean.TRUE.equals(employeeStatus.getAssignable())
        ) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Nhân viên không khả dụng tại thời gian khách đặt"
            );
        }

        List<BookingStatus> activeStatuses = List.of(
                BookingStatus.CONFIRMED,
                BookingStatus.ON_THE_WAY,
                BookingStatus.ARRIVAL_CONFIRMING,
                BookingStatus.ARRIVED,
                BookingStatus.IN_PROGRESS,
                BookingStatus.COMPLETION_CONFIRMING
        );

        Long conflictCount =
                bookingAssignmentRepository
                        .existsOverlappingAssignedBooking(
                                request.getEmployeeId(),
                                startTime,
                                endTime,
                                activeStatuses.stream()
                                        .map(Enum::name)
                                        .toList()
                        );

        if (conflictCount != null && conflictCount > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Nhân viên đã có lịch làm việc trùng thời gian này"
            );
        }

    } else {

        if (
                booking.getStatus() != BookingStatus.PENDING &&
                booking.getStatus() != BookingStatus.CONFIRMED
        ) {
            throw new RuntimeException(
                    "Chỉ có thể phân công đơn đang chờ hoặc đã xác nhận"
            );
        }

        EmployeeAssignmentStatusDTO employeeStatus =
                providerClient.getEmployeeAssignmentStatus(
                        booking.getProviderId(),
                        request.getEmployeeId()
                );

        if (!Boolean.TRUE.equals(employeeStatus.getAssignable())) {

            if ("OFF".equals(employeeStatus.getWorkStatus())) {
                throw new RuntimeException(
                        "Nhân viên đang nghỉ, không thể phân công"
                );
            }

            if ("LOCKED".equals(employeeStatus.getWorkStatus())) {
                throw new RuntimeException(
                        "Tài khoản nhân viên đang bị khóa"
                );
            }

            throw new RuntimeException(
                    "Nhân viên hiện không thể nhận đơn"
            );
        }

        if (
                !getBusyEmployeeIds(
                        List.of(request.getEmployeeId())
                ).isEmpty()
        ) {
            throw new RuntimeException(
                    "Nhân viên này đang bận"
            );
        }
    }

    BookingAssignment assignment =
            BookingAssignment.builder()
                    .booking(booking)
                    .employeeId(request.getEmployeeId())
                    .staffUserId(request.getStaffUserId())
                    .staffName(request.getStaffName())
                    .staffPhone(request.getStaffPhone())
                    .status("ASSIGNED")
                    .build();

    bookingAssignmentRepository.save(assignment);

    // SCHEDULED: chỉ phân công, không bắt đầu di chuyển.
    if (isScheduled) {
        booking.setStatus(BookingStatus.CONFIRMED);
        return bookingRepository.save(booking);
    }

    // INSTANT: phân công xong chuyển ON_THE_WAY.
    BookingStatus oldStatus = booking.getStatus();

    booking.setStatus(BookingStatus.ON_THE_WAY);

    Booking savedBooking = bookingRepository.save(booking);

    bookingNotificationOutboxService.enqueueImmediate(
            savedBooking,
            "BOOKING_ON_THE_WAY"
    );

    saveBookingStatusHistory(
            savedBooking,
            oldStatus,
            BookingStatus.ON_THE_WAY,
            "PROVIDER:" + savedBooking.getProviderId(),
            "Nhà cung cấp phân công nhân viên thực hiện đơn"
    );

    return savedBooking;
}


    public boolean hasEmployeeScheduleConflict(
            Long employeeId,
            String scheduledTime,
            Integer durationMinutes
    ) {

        if (
                employeeId == null
                ||
                scheduledTime == null
                ||
                durationMinutes == null
                ||
                durationMinutes <= 0
        ) {

            throw new IllegalArgumentException(
                    "Thông tin kiểm tra lịch hẹn không hợp lệ"
            );
        }


        LocalDateTime startTime =
                LocalDateTime.parse(
                        scheduledTime
                );


        LocalDateTime endTime =
                startTime.plusMinutes(
                        durationMinutes
                );


        List<BookingStatus> activeStatuses =
                List.of(

                        BookingStatus.CONFIRMED,

                        BookingStatus.ON_THE_WAY,

                        BookingStatus.ARRIVAL_CONFIRMING,

                        BookingStatus.ARRIVED,

                        BookingStatus.IN_PROGRESS,

                        BookingStatus.COMPLETION_CONFIRMING
                );


        Long conflictCount =
                bookingAssignmentRepository
                        .existsOverlappingAssignedBooking(

                                employeeId,

                                startTime,

                                endTime,

                                activeStatuses
                                        .stream()
                                        .map(
                                                Enum::name
                                        )
                                        .toList()
                        );


        return conflictCount != null
                &&
                conflictCount > 0;
    }


    /**
     * Kiểm tra nhân viên đang bận
     * trong các đơn chưa kết thúc.
     */
    public List<Long> getBusyEmployeeIds(
            List<Long> employeeIds
    ) {

        if (
                employeeIds == null
                ||
                employeeIds.isEmpty()
        ) {

            return List.of();
        }


        List<BookingStatus> activeStatuses =
                List.of(

                        BookingStatus.CONFIRMED,

                        BookingStatus.ON_THE_WAY,

                        BookingStatus.ARRIVAL_CONFIRMING,

                        BookingStatus.ARRIVED,

                        BookingStatus.IN_PROGRESS,

                        BookingStatus.COMPLETION_CONFIRMING
                );


        return bookingAssignmentRepository
                .findBusyEmployeeIds(

                        employeeIds,

                        activeStatuses
                );
    }


    // =========================================================
    // DANH SÁCH BOOKING CỦA NHÂN VIÊN
    // =========================================================

    public List<BookingDetailResponse>
    getStaffBookings(
            Long staffUserId
    ) {

        List<BookingAssignment> assignments =
                bookingAssignmentRepository
                        .findByStaffUserIdOrderByAssignedAtDesc(
                                staffUserId
                        );


        return assignments.stream()

                .map(
                        BookingAssignment::getBooking
                )

                .map(
                        this::toResponse
                )

                .toList();
    }


// =========================================================
// BẮT ĐẦU DI CHUYỂN
// =========================================================

@Transactional
public Booking markArriving(Long bookingId) {

    Booking booking = getBookingOrThrow(bookingId);

    if (booking.getStatus() != BookingStatus.CONFIRMED) {
        throw new RuntimeException(
                "Chỉ có thể chuyển đơn đã xác nhận sang trạng thái đang đến"
        );
    }

    BookingStatus oldStatus = booking.getStatus();

    booking.setStatus(BookingStatus.ON_THE_WAY);

    Booking savedBooking =
            bookingNotificationTransactionService
                    .saveWithEventAndCancelReminders(
                            booking,
                            "BOOKING_ON_THE_WAY"
                    );

    saveBookingStatusHistory(
            savedBooking,
            oldStatus,
            BookingStatus.ON_THE_WAY,
            "SYSTEM",
            "Người thực hiện bắt đầu di chuyển"
    );

    return savedBooking;
}


// =========================================================
// BÁO ĐÃ ĐẾN
// =========================================================

@Transactional
public Booking markArrived(Long bookingId) {

    Booking booking = getBookingOrThrow(bookingId);

    if (
            booking.getStatus() != BookingStatus.ON_THE_WAY &&
            booking.getStatus() != BookingStatus.ARRIVAL_CONFIRMING
    ) {
        throw new RuntimeException(
                "Chỉ có thể báo đã đến khi đơn đang di chuyển hoặc đang chờ xác nhận đã đến"
        );
    }

    BookingStatus oldStatus = booking.getStatus();

    booking.setStatus(BookingStatus.ARRIVED);

    Booking savedBooking =
            bookingNotificationTransactionService
                    .saveWithEvent(
                            booking,
                            "BOOKING_ARRIVED"
                    );

    saveBookingStatusHistory(
            savedBooking,
            oldStatus,
            BookingStatus.ARRIVED,
            "SYSTEM",
            "Người thực hiện đã đến nơi"
    );

    return savedBooking;
}


// =========================================================
// GỬI XÁC NHẬN ĐÃ ĐẾN
// =========================================================

@Transactional
public Booking confirmArrival(Long bookingId) {

    Booking booking = getBookingOrThrow(bookingId);

    if (booking.getStatus() != BookingStatus.ON_THE_WAY) {
        throw new RuntimeException(
                "Chỉ đơn đang di chuyển mới được gửi xác nhận đã đến. Status hiện tại: "
                        + booking.getStatus()
        );
    }

    BookingStatus oldStatus = booking.getStatus();

    booking.setStatus(BookingStatus.ARRIVAL_CONFIRMING);

    Booking savedBooking =
            bookingNotificationTransactionService
                    .saveWithEvent(
                            booking,
                            "BOOKING_ARRIVAL_CONFIRMING"
                    );

    saveBookingStatusHistory(
            savedBooking,
            oldStatus,
            BookingStatus.ARRIVAL_CONFIRMING,
            "SYSTEM",
            "Người thực hiện gửi yêu cầu xác nhận đã đến"
    );

    return savedBooking;
}


// =========================================================
// BẮT ĐẦU THỰC HIỆN
// =========================================================

@Transactional
public Booking startBooking(Long bookingId) {

    Booking booking = getBookingOrThrow(bookingId);

    if (booking.getStatus() != BookingStatus.ARRIVED) {
        throw new RuntimeException(
                "Chỉ có thể bắt đầu khi đơn đã ở trạng thái đã đến"
        );
    }

    BookingStatus oldStatus = booking.getStatus();

    booking.setStatus(BookingStatus.IN_PROGRESS);

    Booking savedBooking = bookingRepository.save(booking);

    saveBookingStatusHistory(
            savedBooking,
            oldStatus,
            BookingStatus.IN_PROGRESS,
            "SYSTEM",
            "Người thực hiện bắt đầu dịch vụ"
    );

    return savedBooking;
}


    // =========================================================
    // UPLOAD ẢNH HOÀN THÀNH
    // =========================================================

    public Booking uploadCompletionImage(
            Long bookingId,
            MultipartFile image
    ) {

        Booking booking =
                getBookingOrThrow(
                        bookingId
                );


        if (
                booking.getStatus()
                != BookingStatus.IN_PROGRESS
        ) {

            throw new RuntimeException(
                    "Chỉ có thể upload ảnh khi đơn đang thực hiện"
            );
        }


        if (
                image == null
                ||
                image.isEmpty()
        ) {

            throw new RuntimeException(
                    "Ảnh hoàn thành không được để trống"
            );
        }


        try {

            Path uploadDir =
                    Paths.get(
                            completionUploadDir
                    );


            Files.createDirectories(
                    uploadDir
            );


            String imageUrl =
                    saveImage(

                            image,

                            uploadDir,

                            "booking_"
                                    + bookingId
                                    + "_"
                    );


            booking.setCompletionImageUrl(
                    imageUrl
            );


            /*
             * Upload chỉ lưu bằng chứng hoàn thành.
             * Booking vẫn IN_PROGRESS.
             */
            return bookingRepository.save(
                    booking
            );


        } catch (IOException exception) {

            throw new RuntimeException(
                    "Upload ảnh hoàn thành thất bại",
                    exception
            );
        }
    }


    // =========================================================
    // PROVIDER YÊU CẦU KHÁCH XÁC NHẬN HOÀN THÀNH
    // =========================================================

        @Transactional
        public Booking requestCompletion(
                Long bookingId,
                String authorization
        ) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {
                throw new RuntimeException(
                        "Chỉ có thể gửi yêu cầu hoàn thành khi đơn đang thực hiện"
                );
        }

        if (
                booking.getCompletionImageUrl() == null ||
                booking.getCompletionImageUrl().isBlank()
        ) {
                throw new RuntimeException(
                        "Vui lòng upload ảnh nghiệm thu trước"
                );
        }

        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(BookingStatus.COMPLETION_CONFIRMING);

        Booking savedBooking =
                bookingNotificationTransactionService
                        .saveWithEvent(
                                booking,
                                "BOOKING_COMPLETION_CONFIRMING"
                        );

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.COMPLETION_CONFIRMING,
                "SYSTEM",
                "Người thực hiện gửi yêu cầu nghiệm thu dịch vụ"
        );

        try {

                mapClient.stopTracking(bookingId, authorization);

                System.out.println(
                        "STOP-TRACKING success bookingId=" + bookingId
                );

        } catch (Exception exception) {

                System.err.println(
                        "STOP-TRACKING failed bookingId="
                                + bookingId
                                + ", message="
                                + exception.getMessage()
                );
        }

        return savedBooking;
        }


    // =========================================================
    // GỬI YÊU CẦU HOÀN THÀNH KÈM NHIỀU ẢNH
    // =========================================================

        @Transactional
        public Booking requestCompleteBooking(
                Long bookingId,
                Long staffId,
                List<MultipartFile> images,
                String authorization
        ) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {
                throw new RuntimeException(
                        "Chỉ đơn đang thực hiện mới được gửi yêu cầu hoàn thành. Status hiện tại: "
                                + booking.getStatus()
                );
        }

        if (images == null || images.isEmpty()) {
                throw new RuntimeException(
                        "Vui lòng tải ít nhất 1 ảnh nghiệm thu"
                );
        }

        try {

                Path uploadDir = Paths.get(proofUploadDir);

                Files.createDirectories(uploadDir);

                int index = 1;
                String firstImageUrl = null;

                for (MultipartFile image : images) {

                if (image == null || image.isEmpty()) {
                        continue;
                }

                String imageUrl = saveImage(
                        image,
                        uploadDir,
                        bookingId + "_" + staffId + "_" + index + "_"
                );

                BookingProofImage proof =
                        BookingProofImage.builder()
                                .booking(booking)
                                .imageUrl(imageUrl)
                                .build();

                bookingProofImageRepository.save(proof);

                if (firstImageUrl == null) {
                        firstImageUrl = imageUrl;
                }

                index++;
                }

                if (firstImageUrl == null) {
                throw new RuntimeException(
                        "Vui lòng tải ít nhất 1 ảnh nghiệm thu hợp lệ"
                );
                }

                booking.setCompletionImageUrl(firstImageUrl);

                BookingStatus oldStatus = booking.getStatus();

                booking.setStatus(BookingStatus.COMPLETION_CONFIRMING);

                Booking savedBooking =
                        bookingNotificationTransactionService
                                .saveWithEvent(
                                        booking,
                                        "BOOKING_COMPLETION_CONFIRMING"
                                );

                saveBookingStatusHistory(
                        savedBooking,
                        oldStatus,
                        BookingStatus.COMPLETION_CONFIRMING,
                        "USER:" + staffId,
                        "Người thực hiện gửi ảnh và yêu cầu nghiệm thu"
                );

                try {

                mapClient.stopTracking(bookingId, authorization);

                System.out.println(
                        "STOP-TRACKING success bookingId=" + bookingId
                );

                } catch (Exception exception) {

                System.err.println(
                        "STOP-TRACKING failed bookingId="
                                + bookingId
                                + ", message="
                                + exception.getMessage()
                );
                }

                return savedBooking;

        } catch (IOException exception) {

                throw new RuntimeException(
                        "Lỗi khi lưu ảnh nghiệm thu",
                        exception
                );
        }
        }
        // =========================================================
        // KHÁCH XÁC NHẬN HOÀN THÀNH
        // =========================================================

        @Transactional
        public Booking customerConfirmComplete(
                Long bookingId
        ) {

        Booking booking =
                getBookingOrThrow(
                        bookingId
                );


        // =====================================================
        // 1. RETRY SAU KHI ĐÃ COMPLETED
        // =====================================================
        //
        // Giữ nguyên hành vi retry hiện tại.
        //
        // Nếu business booking đã COMPLETED nhưng action
        // notification chưa được đồng bộ thì đảm bảo command
        // action vẫn tồn tại.
        //
        // dedup_key chống tạo outbox trùng.
        // =====================================================

        if (
                booking.getStatus()
                == BookingStatus.COMPLETED
        ) {

                bookingNotificationOutboxService
                        .enqueueActionCompleted(

                                booking,

                                "BOOKING_COMPLETION_CONFIRMING",

                                "CONFIRM_COMPLETION"
                        );


                /*
                * Giữ nguyên behavior cũ:
                *
                * completeAndSyncStatistics() tự xử lý trường hợp
                * booking đã COMPLETED.
                */
                return completeAndSyncStatistics(
                        booking
                );
        }


    // =====================================================
    // 2. KIỂM TRA TRẠNG THÁI
    // =====================================================

    if (
            booking.getStatus()
            != BookingStatus.COMPLETION_CONFIRMING
    ) {

        throw new RuntimeException(
                "Chỉ đơn đang chờ khách xác nhận mới được hoàn thành"
        );
    }


    // =====================================================
    // 3. COMPLETE ACTION NOTIFICATION
    // =====================================================
    //
    // Không gọi Notification Service trực tiếp.
    //
    // Chỉ ghi command vào Booking Outbox.
    //
    // Notification cần đổi:
    //
    // BOOKING_COMPLETION_CONFIRMING
    //
    // CONFIRM_COMPLETION
    //
    // PENDING -> COMPLETED
    //
    // customerConfirmComplete() đang @Transactional,
    // nên command này commit cùng transaction Booking.
    // =====================================================

    bookingNotificationOutboxService
            .enqueueActionCompleted(

                    booking,

                    "BOOKING_COMPLETION_CONFIRMING",

                    "CONFIRM_COMPLETION"
            );


    // =====================================================
    // 4. HOÀN THÀNH BOOKING
    // =====================================================
    //
    // completeAndSyncStatistics() vẫn giữ nguyên:
    //
    // COMPLETION_CONFIRMING
    // ->
    // COMPLETED
    //
    // tạo BOOKING_COMPLETED outbox
    //
    // cộng reputation
    //
    // đồng bộ Service statistics
    //
    // đồng bộ Provider statistics
    //
    // Recommendation interaction.
    // =====================================================

    return completeAndSyncStatistics(
            booking
    );
}


    // =========================================================
    // TƯƠNG THÍCH API CŨ
    // =========================================================

        @Transactional
        public Booking confirmCompletion(
                Long bookingId
        ) {

        return customerConfirmComplete(
                bookingId
        );
        }


    // =========================================================
    // HOÀN THÀNH BOOKING KÈM ẢNH
    // =========================================================
    @Transactional
    public Booking completeBooking(
            Long bookingId,
            MultipartFile image
    ) {

        Booking booking =
                getBookingOrThrow(
                        bookingId
                );


        if (
                booking.getStatus()
                != BookingStatus.IN_PROGRESS
                &&
                booking.getStatus()
                != BookingStatus.COMPLETION_CONFIRMING
        ) {

            throw new RuntimeException(
                    "Trạng thái hiện tại không thể xác nhận hoàn thành: "
                            + booking.getStatus()
            );
        }


        if (
                image == null
                ||
                image.isEmpty()
        ) {

            throw new RuntimeException(
                    "Vui lòng tải ảnh nghiệm thu"
            );
        }


        try {

            Path uploadDir =
                    Paths.get(
                            completedUploadDir
                    );


            Files.createDirectories(
                    uploadDir
            );


            String imageUrl =
                    saveImage(

                            image,

                            uploadDir,

                            "booking_"
                                    + bookingId
                                    + "_"
                    );


            booking.setCompletionImageUrl(
                    imageUrl
            );


            return completeAndSyncStatistics(
                    booking
            );


        } catch (IOException exception) {

            throw new RuntimeException(
                    "Lỗi khi lưu ảnh nghiệm thu",
                    exception
            );
        }
    }

    // =========================================================
// TIMELINE - CHUYỂN STATUS LOG -> DTO
// =========================================================

private BookingStatusHistoryDTO toStatusHistoryDTO(
        BookingStatusLog log
) {

    String oldStatus = log.getOldStatus();
    String newStatus = log.getNewStatus();

    String eventType = resolveHistoryEventType(log);

    return BookingStatusHistoryDTO.builder()
            .id(log.getLogId())
            .oldStatus(oldStatus)
            .newStatus(newStatus)
            .eventType(eventType)
            .description(
                    resolveHistoryDescription(eventType)
            )
            .changedAt(log.getChangedAt())
            .build();
}


// =========================================================
// XÁC ĐỊNH LOẠI SỰ KIỆN
// =========================================================

private String resolveHistoryEventType(
        BookingStatusLog log
) {

    String oldStatus = log.getOldStatus();
    String newStatus = log.getNewStatus();

    String note = log.getNote() == null
            ? ""
            : log.getNote().toLowerCase(
                    java.util.Locale.ROOT
            );

    // =========================================
    // TRƯỜNG HỢP KHÔNG ĐỔI TRẠNG THÁI
    // =========================================

    if (
            oldStatus != null
            && oldStatus.equals(newStatus)
    ) {

        if (
                "ARRIVAL_CONFIRMING".equals(newStatus)
        ) {

            if (
                    note.contains("xác nhận đã gặp")
                    || note.contains("xác nhận gặp")
            ) {
                return "CUSTOMER_MET_CONFIRMED";
            }

            if (
                    note.contains("chưa gặp")
                    || note.contains("không gặp")
            ) {
                return "STAFF_REPORTED_NOT_MET";
            }
        }

        // Không tự suy diễn đây là một chuyển trạng thái.
        return "STATUS_ACTION";
    }

    if (newStatus == null) {
        return "UNKNOWN";
    }

    return switch (newStatus) {

        case "PENDING" ->
                "BOOKING_CREATED";

        case "CONFIRMED" ->
                "BOOKING_CONFIRMED";

        case "ASSIGNED" ->
                "BOOKING_ASSIGNED";

        case "ON_THE_WAY" ->
                "BOOKING_ON_THE_WAY";

        case "ARRIVAL_CONFIRMING" ->
                "BOOKING_ARRIVAL_CONFIRMING";

        case "ARRIVED" ->
                "BOOKING_ARRIVED";

        case "START_WORK_CONFIRMING" ->
                "BOOKING_START_WORK_CONFIRMING";

        case "IN_PROGRESS" ->
                "BOOKING_IN_PROGRESS";

        case "COMPLETION_CONFIRMING" ->
                "BOOKING_COMPLETION_CONFIRMING";

        case "COMPLETED" ->
                "BOOKING_COMPLETED";

        case "REJECTED" ->
                "BOOKING_REJECTED";

        case "CANCELLED" ->
                "BOOKING_CANCELLED";

        case "BOOM" ->
                "BOOKING_BOOM";

        default ->
                "UNKNOWN";
    };
}


// =========================================================
// MÔ TẢ SỰ KIỆN DÀNH CHO KHÁCH HÀNG
// =========================================================

private String resolveHistoryDescription(
        String eventType
) {

    return switch (eventType) {

        case "BOOKING_CREATED" ->
                "Bạn đã gửi yêu cầu đặt dịch vụ.";

        case "BOOKING_CONFIRMED" ->
                "Nhà cung cấp đã xác nhận đơn dịch vụ.";

        case "BOOKING_ASSIGNED" ->
                "Đơn dịch vụ đã được phân công người thực hiện.";

        case "BOOKING_ON_THE_WAY" ->
                "Người thực hiện đã bắt đầu di chuyển đến địa điểm của bạn.";

        case "BOOKING_ARRIVAL_CONFIRMING" ->
                "Người thực hiện đã báo đến nơi và đang chờ bạn xác nhận.";

        case "CUSTOMER_MET_CONFIRMED" ->
                "Bạn đã xác nhận gặp người thực hiện.";

        case "STAFF_REPORTED_NOT_MET" ->
                "Người thực hiện đã báo chưa gặp được khách hàng.";

        case "BOOKING_ARRIVED" ->
                "Đã hoàn tất bước xác nhận đến nơi.";

        case "BOOKING_START_WORK_CONFIRMING" ->
                "Dịch vụ đang chờ xác nhận bắt đầu.";

        case "BOOKING_IN_PROGRESS" ->
                "Người thực hiện đã bắt đầu tiến hành dịch vụ.";

        case "BOOKING_COMPLETION_CONFIRMING" ->
                "Người thực hiện đã gửi yêu cầu nghiệm thu dịch vụ.";

        case "BOOKING_COMPLETED" ->
                "Dịch vụ đã được xác nhận hoàn thành.";

        case "BOOKING_REJECTED" ->
                "Nhà cung cấp đã từ chối yêu cầu đặt dịch vụ.";

        case "BOOKING_CANCELLED" ->
                "Đơn dịch vụ đã bị hủy.";

        case "BOOKING_BOOM" ->
                "Đơn đã kết thúc do khách không tiếp nhận dịch vụ.";

        case "STATUS_ACTION" ->
                "Một thao tác liên quan đến đơn dịch vụ đã được ghi nhận.";

        default ->
                "Trạng thái đơn dịch vụ đã được cập nhật.";
    };
}
    // =========================================================
    // CHUYỂN BOOKING SANG DTO
    // =========================================================

    private BookingDetailResponse toResponse(
            Booking booking
    ) {

        ProviderProfileResponseDTO provider =
                providerClient.getProvider(
                        booking.getProviderId()
                );


        ServiceResponseDTO service =
                serviceClient.getService(
                        booking.getServiceId()
                );


        BookingAssignment assignment =
                booking.getAssignments()
                        != null
                &&
                !booking.getAssignments()
                        .isEmpty()

                        ? booking.getAssignments()
                                .get(0)

                        : null;


        BookingArrival arrival =
                bookingArrivalRepository
                        .findByBooking_BookingId(
                                booking.getBookingId()
                        )

                        .orElse(
                                null
                        );


        List<String> proofImageUrls =
                bookingProofImageRepository
                        .findByBooking_BookingId(
                                booking.getBookingId()
                        )

                        .stream()

                        .map(
                                BookingProofImage::getImageUrl
                        )

                        .toList();


        ComplaintBookingResponse complaintInfo;


        try {

            complaintInfo =
                    complaintClient
                            .getComplaintByBooking(
                                    booking.getBookingId()
                            );

        } catch (Exception exception) {

            complaintInfo = null;
        }


        CustomerReputationResponseDTO
                customerReputation;


        try {

            customerReputation =
                    authReputationClient
                            .getReputation(
                                    booking.getCustomerId()
                            );

        } catch (Exception exception) {

            customerReputation = null;
        }


        Point customerLocation =
                booking.getCustomerLocation();


        return BookingDetailResponse
                .builder()

                .bookingId(
                        booking.getBookingId()
                )

                .status(
                        booking.getStatus()
                                .name()
                )

                .paymentStatus(
                        booking.getPaymentStatus()
                                .name()
                )

                .bookingType(
                        booking.getBookingType()
                                != null

                                ? booking.getBookingType()

                                : BookingType.INSTANT
                )

                .scheduledTime(
                        booking.getScheduledTime()
                )

                .serviceAddress(
                        booking.getServiceAddress()
                )

                .addressNote(
                        booking.getAddressNote()
                )

                .customerLatitude(
                        customerLocation != null
                                ? customerLocation.getY()
                                : null
                )

                .customerLongitude(
                        customerLocation != null
                                ? customerLocation.getX()
                                : null
                )

                .note(
                        booking.getNote()
                )

                .basePrice(
                        booking.getBasePrice()
                )

                .hasDiscount(
                        booking.getHasDiscount()
                )

                .discountScope(
                        booking.getDiscountScope()
                )

                .discountType(
                        booking.getDiscountType()
                )

                .discountValue(
                        booking.getDiscountValue()
                )

                .discountAmount(
                        booking.getDiscountAmount()
                )

                .finalPrice(
                        booking.getFinalPrice()
                )

                .extraFee(
                        booking.getExtraFee()
                )

                .totalPrice(
                        booking.getTotalPrice()
                )


                // =========================================
                // PROVIDER
                // =========================================

                .providerId(
                        provider.getProfileId()
                )

                .providerName(
                        provider.getShopName()
                )

                .providerAvatar(
                        provider.getAvatarUrl()
                )

                .providerPhone(
                        provider.getShopPhone()
                )


                // =========================================
                // SERVICE
                // =========================================

                .serviceId(
                        service.getServiceId()
                )

                .serviceName(
                        service.getName()
                )

                .serviceImage(
                        service.getImageUrl()
                )


                // =========================================
                // PACKAGE
                // =========================================

                .packageId(
                        booking.getPackageId()
                )

                .packageName(
                        booking.getPackageName()
                )


                // =========================================
                // CUSTOMER
                // =========================================

                .customerId(
                        booking.getCustomerId()
                )

                .customerName(
                        booking.getCustomerName()
                )

                .customerPhone(
                        booking.getCustomerPhone()
                )

                .customerReputationScore(
                        customerReputation != null

                                ? customerReputation
                                        .getReputationScore()

                                : null
                )

                .customerCodAllowed(
                        customerReputation != null

                                ? customerReputation
                                        .getCodAllowed()

                                : null
                )

                .customerBookingBlocked(
                        customerReputation != null

                                ? customerReputation
                                        .getBookingBlocked()

                                : null
                )

                .customerBookingBlockedUntil(
                        customerReputation != null

                                ? customerReputation
                                        .getBookingBlockedUntil()

                                : null
                )

                .createdAt(
                        booking.getCreatedAt()
                )

                .completedAt(
                        booking.getCompletedAt()
                )


                // =========================================
                // PAYMENT / SERVICE INFO
                // =========================================

                .paymentMethod(
                        booking.getPaymentMethod()
                )

                .serviceCategoryName(
                        booking.getServiceCategoryName()
                )

                .durationMinutes(
                        booking.getDurationMinutes()
                )


                // =========================================
                // NHÂN VIÊN
                // =========================================

                .employeeId(
                        assignment != null

                                ? assignment.getEmployeeId()

                                : null
                )

                .staffUserId(
                        assignment != null

                                ? assignment.getStaffUserId()

                                : null
                )

                .staffName(
                        assignment != null

                                ? assignment.getStaffName()

                                : null
                )

                .staffPhone(
                        assignment != null

                                ? assignment.getStaffPhone()

                                : null
                )


                // =========================================
                // NGHIỆM THU
                // =========================================

                .completionImageUrl(
                        booking.getCompletionImageUrl()
                )

                .proofImageUrls(
                        proofImageUrls
                )


                // =========================================
                // KHIẾU NẠI
                // =========================================

                .hasComplaint(
                        complaintInfo != null
                        &&
                        Boolean.TRUE.equals(
                                complaintInfo
                                        .getHasComplaint()
                        )
                )

                .complaintId(
                        complaintInfo != null

                                ? complaintInfo.getComplaintId()

                                : null
                )


                // =========================================
                // THÔNG TIN ĐẾN NƠI
                // =========================================

                .arrivalReportedAt(
                        arrival != null

                                ? arrival.getReportedAt()

                                : null
                )

                .arrivalWaitingDeadline(
                        arrival != null

                                ? arrival.getWaitingDeadline()

                                : null
                )

                .arrivalLatitude(
                        arrival != null
                        &&
                        arrival.getReportedLatitude()
                        != null

                                ? arrival
                                        .getReportedLatitude()
                                        .doubleValue()

                                : null
                )

                .arrivalLongitude(
                        arrival != null
                        &&
                        arrival.getReportedLongitude()
                        != null

                                ? arrival
                                        .getReportedLongitude()
                                        .doubleValue()

                                : null
                )

                .arrivalDistanceMeters(
                        arrival != null
                        &&
                        arrival.getDistanceMeters()
                        != null

                                ? arrival
                                        .getDistanceMeters()
                                        .doubleValue()

                                : null
                )

                .arrivalGpsAccuracyMeters(
                        arrival != null
                        &&
                        arrival.getGpsAccuracyMeters()
                        != null

                                ? arrival
                                        .getGpsAccuracyMeters()
                                        .doubleValue()

                                : null
                )

                .customerMetConfirmed(
                        arrival != null
                        &&
                        Boolean.TRUE.equals(
                                arrival
                                        .getCustomerMetConfirmed()
                        )
                )

                .staffReportedNotMet(
                        arrival != null
                        &&
                        Boolean.TRUE.equals(
                                arrival
                                        .getStaffReportedNotMet()
                        )
                )

                .customerMetConfirmedAt(
                        arrival != null

                                ? arrival
                                        .getCustomerMetConfirmedAt()

                                : null
                )

                .staffReportedNotMetAt(
                        arrival != null

                                ? arrival
                                        .getStaffReportedNotMetAt()

                                : null
                )

                .serviceStartedAt(
                        arrival != null

                                ? arrival
                                        .getServiceStartedAt()

                                : null
                )


                // =========================================
                // KHÁCH KHÔNG TIẾP NHẬN DỊCH VỤ
                // =========================================

                .noShowResult(
                        arrival != null
                        &&
                        arrival.getNoShowResult()
                        != null

                                ? arrival
                                        .getNoShowResult()
                                        .name()

                                : null
                )

                .noShowProcessedAt(
                        arrival != null

                                ? arrival
                                        .getNoShowProcessedAt()

                                : null
                )

                .customerCancelReported(
                        arrival != null
                        &&
                        Boolean.TRUE.equals(
                                arrival
                                        .getCustomerCancelReported()
                        )
                )

                .customerCancelReportedAt(
                        arrival != null

                                ? arrival
                                        .getCustomerCancelReportedAt()

                                : null
                )

                .customerCancelReportedBy(
                        arrival != null

                                ? arrival
                                        .getCustomerCancelReportedBy()

                                : null
                )

                .customerCancelConfirmed(
                        arrival != null
                        &&
                        Boolean.TRUE.equals(
                                arrival
                                        .getCustomerCancelConfirmed()
                        )
                )

                .customerCancelConfirmedAt(
                        arrival != null

                                ? arrival
                                        .getCustomerCancelConfirmedAt()

                                : null
                )

                .build();
    }


    // =========================================================
    // LẤY BOOKING
    // =========================================================

    private Booking getBookingOrThrow(
            Long bookingId
    ) {

        return bookingRepository
                .findById(
                        bookingId
                )

                .orElseThrow(
                        () ->
                                new RuntimeException(
                                        "Không tìm thấy booking"
                                )
                );
    }


    // =========================================================
    // HOÀN THÀNH BOOKING VÀ ĐỒNG BỘ THỐNG KÊ
    // =========================================================

    private Booking completeAndSyncStatistics(
                Booking booking
        ) {

        // Retry an toàn nếu Booking đã hoàn thành.
        if (booking.getStatus() == BookingStatus.COMPLETED) {

                processCompletedReputation(booking);

                syncBookingCompletedStatistics(booking);

                syncProviderBookingCompletedStatistics(booking);

                return booking;
        }

        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(BookingStatus.COMPLETED);

        if (booking.getCompletedAt() == null) {
                booking.setCompletedAt(LocalDateTime.now());
        }

        Booking savedBooking =
                bookingNotificationTransactionService
                        .saveTerminalWithEvent(
                                booking,
                                "BOOKING_COMPLETED"
                        );

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.COMPLETED,
                "SYSTEM",
                "Dịch vụ đã được xác nhận hoàn thành"
        );

        // Giữ nguyên nghiệp vụ cộng điểm uy tín.
        processCompletedReputation(savedBooking);

        // Giữ nguyên thống kê Service.
        syncBookingCompletedStatistics(savedBooking);

        // Giữ nguyên thống kê Provider.
        syncProviderBookingCompletedStatistics(savedBooking);

        return savedBooking;
        }


    // =========================================================
    // ĐỒNG BỘ THỐNG KÊ DỊCH VỤ
    // =========================================================

    private void syncBookingCompletedStatistics(
            Booking booking
    ) {

        try {

            serviceClient.recordBookingCompleted(

                    BookingCompletedStatisticsRequest
                            .builder()

                            .bookingId(
                                    booking.getBookingId()
                            )

                            .serviceId(
                                    booking.getServiceId()
                            )

                            .packageId(
                                    booking.getPackageId()
                            )

                            .build()
            );


        } catch (
                feign.FeignException exception
        ) {

            System.err.println(
                    "SYNC BOOKING COMPLETED STATISTICS FAILED"
                            + " | bookingId="
                            + booking.getBookingId()
                            + " | serviceId="
                            + booking.getServiceId()
                            + " | status="
                            + exception.status()
                            + " | response="
                            + exception.contentUTF8()
            );


        } catch (Exception exception) {

            System.err.println(
                    "SYNC BOOKING COMPLETED STATISTICS ERROR"
                            + " | bookingId="
                            + booking.getBookingId()
                            + " | message="
                            + exception.getMessage()
            );
        }


        try {

            recommendationClient.sendInteraction(

                    InteractionSignalRequestDTO
                            .builder()

                            .source(
                                    "BOOKING"
                            )

                            .count(
                                    1
                            )

                            .build()
            );


        } catch (Exception exception) {

            System.err.println(
                    "Không thể đồng bộ interaction tới Recommendation Service: "
                            + exception.getMessage()
            );
        }
    }


    // =========================================================
    // LƯU ẢNH NGHIỆM THU
    // =========================================================

    private String saveImage(
            MultipartFile image,
            Path uploadDir,
            String prefix
    )
            throws IOException {

        String originalName =
                image.getOriginalFilename();


        String extension =
                ".jpg";


        if (
                originalName != null
                &&
                originalName.contains(".")
        ) {

            extension =
                    originalName.substring(
                            originalName
                                    .lastIndexOf(".")
                    );
        }


        String fileName =
                prefix
                +
                UUID.randomUUID()
                +
                extension;


        Path filePath =
                uploadDir.resolve(
                        fileName
                );


        Files.copy(

                image.getInputStream(),

                filePath,

                StandardCopyOption.REPLACE_EXISTING
        );


        return "/"
                +
                uploadDir
                        .toString()
                        .replace(
                                "\\",
                                "/"
                        )
                +
                "/"
                +
                fileName;
    }


    // =========================================================
    // LẤY BOOKING PHỤC VỤ ĐÁNH GIÁ NHÂN VIÊN
    // =========================================================

    public List<BookingReviewInfoResponseDTO>
    getStaffReviewBookings(
            Long staffUserId
    ) {

        List<BookingAssignment> assignments =
                bookingAssignmentRepository
                        .findByStaffUserIdOrderByAssignedAtDesc(
                                staffUserId
                        );


        return assignments
                .stream()

                .map(
                        BookingAssignment::getBooking
                )

                .filter(
                        booking ->
                                booking.getStatus()
                                == BookingStatus.COMPLETED
                )

                .map(
                        booking -> {

                            ProviderProfileResponseDTO provider =
                                    providerClient.getProvider(
                                            booking.getProviderId()
                                    );


                            ServiceResponseDTO service =
                                    serviceClient.getService(
                                            booking.getServiceId()
                                    );


                            BookingAssignment assignment =
                                    booking.getAssignments()
                                            != null
                                    &&
                                    !booking.getAssignments()
                                            .isEmpty()

                                            ? booking
                                                    .getAssignments()
                                                    .get(0)

                                            : null;


                            return BookingReviewInfoResponseDTO
                                    .builder()

                                    .bookingId(
                                            booking
                                                    .getBookingId()
                                    )

                                    .customerId(
                                            booking
                                                    .getCustomerId()
                                    )

                                    .customerName(
                                            booking
                                                    .getCustomerName()
                                    )

                                    .providerId(
                                            booking
                                                    .getProviderId()
                                    )

                                    .providerName(
                                            provider != null

                                                    ? provider
                                                            .getShopName()

                                                    : null
                                    )

                                    .staffUserId(
                                            assignment != null

                                                    ? assignment
                                                            .getStaffUserId()

                                                    : staffUserId
                                    )

                                    .serviceId(
                                            booking
                                                    .getServiceId()
                                    )

                                    .serviceName(
                                            service != null

                                                    ? service
                                                            .getName()

                                                    : booking
                                                            .getServiceName()
                                    )

                                    .serviceImage(
                                            service != null

                                                    ? service
                                                            .getImageUrl()

                                                    : null
                                    )

                                    .packageId(
                                            booking
                                                    .getPackageId()
                                    )

                                    .packageName(
                                            booking
                                                    .getPackageName()
                                    )

                                    .status(
                                            booking
                                                    .getStatus()
                                                    .name()
                                    )

                                    .build();
                        }
                )

                .toList();
    }


    // =========================================================
    // ĐỒNG BỘ THỐNG KÊ PROVIDER
    // =========================================================

    private void syncProviderBookingCompletedStatistics(
            Booking booking
    ) {

        BookingAssignment assignment =
                bookingAssignmentRepository
                        .findTopByBooking_BookingIdOrderByAssignedAtDesc(
                                booking.getBookingId()
                        )

                        .orElse(
                                null
                        );


        Long employeeId =
                assignment != null

                        ? assignment.getEmployeeId()

                        : null;


        try {

            providerClient.recordBookingCompleted(

                    ProviderBookingCompletedRequest
                            .builder()

                            .bookingId(
                                    booking.getBookingId()
                            )

                            .providerId(
                                    booking.getProviderId()
                            )

                            .employeeId(
                                    employeeId
                            )

                            .build()
            );


        } catch (Exception exception) {

            System.err.println(
                    "Không thể đồng bộ lượt đặt provider/employee"
                            + " | bookingId="
                            + booking.getBookingId()
                            + " | message="
                            + exception.getMessage()
            );
        }
    }


    // =========================================================
    // LẤY THÔNG TIN UY TÍN KHÁCH HÀNG
    // =========================================================

    private CustomerReputationResponseDTO
    getCustomerReputationOrThrow(
            Long customerId
    ) {

        if (customerId == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thiếu customerId"
            );
        }


        try {

            CustomerReputationResponseDTO reputation =
                    authReputationClient
                            .getReputation(
                                    customerId
                            );


            if (reputation == null) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Auth Service không trả thông tin uy tín"
                );
            }


            return reputation;


        } catch (
                feign.FeignException.NotFound exception
        ) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy khách hàng: "
                            + customerId,
                    exception
            );


        } catch (
                feign.FeignException exception
        ) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Không thể kiểm tra uy tín khách hàng. HTTP "
                            + exception.status()
                            + ": "
                            + exception.contentUTF8(),
                    exception
            );
        }
    }


    // =========================================================
    // CỘNG ĐIỂM UY TÍN KHI HOÀN THÀNH
    // =========================================================

    private void processCompletedReputation(
            Booking booking
    ) {

        if (
                booking.getReputationProcessedAt()
                != null
        ) {

            if (
                    booking.getReputationAction()
                    != ReputationAction.COMPLETED_REWARD
            ) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Booking đã có xử lý uy tín khác: "
                                + booking.getReputationAction()
                );
            }


            return;
        }


        try {

            authReputationClient
                    .applyCompletedReward(
                            booking.getCustomerId()
                    );


            booking.setReputationAction(
                    ReputationAction.COMPLETED_REWARD
            );


            booking.setReputationProcessedAt(
                    LocalDateTime.now()
            );


            bookingRepository.save(
                    booking
            );


        } catch (
                feign.FeignException exception
        ) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Đã hoàn thành booking nhưng không thể "
                            + "cộng điểm uy tín. HTTP "
                            + exception.status()
                            + ": "
                            + exception.contentUTF8(),
                    exception
            );
        }
    }


    // =========================================================
    // CHUYỂN PHƯƠNG THỨC THANH TOÁN
    // =========================================================

    private String mapPaymentMethod(
            String bookingPaymentMethod
    ) {

        if (
                bookingPaymentMethod
                == null
                ||
                bookingPaymentMethod
                        .isBlank()
        ) {

            throw new IllegalArgumentException(
                    "Phương thức thanh toán không được để trống"
            );
        }


        return switch (
                bookingPaymentMethod
                        .trim()
                        .toLowerCase()
        ) {

            case "cod",
                 "cash"
                    ->
                    "CASH";


            case "bank",
                 "bank_transfer",
                 "sepay"
                    ->
                    "SEPAY";


            default ->
                    throw new IllegalArgumentException(
                            "Phương thức thanh toán chưa được hỗ trợ: "
                                    + bookingPaymentMethod
                    );
        };
    }

        // =========================================================
        // GHI LỊCH SỬ CHUYỂN TRẠNG THÁI BOOKING
        // =========================================================

        private void saveBookingStatusHistory(
                Booking booking,
                BookingStatus oldStatus,
                BookingStatus newStatus,
                String changedBy,
                String note
        ) {

        if (booking == null || booking.getBookingId() == null) {
                throw new IllegalArgumentException(
                        "Booking chưa được lưu"
                );
        }

        if (newStatus == null) {
                throw new IllegalArgumentException(
                        "Trạng thái mới không được để trống"
                );
        }

        // Không ghi log nếu trạng thái không thay đổi
        if (oldStatus == newStatus) {
                return;
        }

        BookingStatusLog statusLog =
                BookingStatusLog.builder()
                        .booking(booking)
                        .oldStatus(
                                oldStatus == null
                                        ? null
                                        : oldStatus.name()
                        )
                        .newStatus(newStatus.name())
                        .changedBy(
                                changedBy == null || changedBy.isBlank()
                                        ? "SYSTEM"
                                        : changedBy
                        )
                        .note(note)
                        .changedAt(LocalDateTime.now())
                        .build();

        bookingStatusLogRepository.save(statusLog);
        }
}
