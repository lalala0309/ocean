package com.booking_service.service;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.client.AuthReputationClient;
import com.booking_service.client.BookingPackagePricingClient;
import com.booking_service.client.ComplaintClient;
import com.booking_service.client.MapClient;
import com.booking_service.client.PaymentServiceClient;
import com.booking_service.client.ProviderClient;
import com.booking_service.client.RecommendationClient;
import com.booking_service.client.ServiceClient;
import com.booking_service.config.BusinessTime;
import com.booking_service.dto.AssignStaffRequestDTO;
import com.booking_service.dto.BookingDetailResponse;
import com.booking_service.dto.BookingHistoryPageResponse;
import com.booking_service.dto.BookingRecommendationDTO;
import com.booking_service.dto.BookingReviewInfoResponseDTO;
import com.booking_service.dto.BookingStatusHistoryDTO;
import com.booking_service.dto.BookingValueSummaryDTO;
import com.booking_service.dto.ComplaintBookingResponse;
import com.booking_service.dto.CreateBookingRequestDTO;
import com.booking_service.dto.CustomerBookingStatisticsDTO;
import com.booking_service.dto.EmployeeAssignmentStatusDTO;
import com.booking_service.dto.InteractionSignalRequestDTO;
import com.booking_service.dto.ProviderLateCancelEligibilityDTO;
import com.booking_service.dto.ProviderProfileResponseDTO;
import com.booking_service.dto.ServiceBookingCountDTO;
import com.booking_service.dto.ServiceResponseDTO;
import com.booking_service.dto.client.BookingCompletedStatisticsRequest;
import com.booking_service.dto.client.ProviderBookingCompletedRequest;
import com.booking_service.dto.payment.CreatePaymentRequestDTO;
import com.booking_service.dto.payment.PaymentDetailResponseDTO;
import com.booking_service.dto.payment.PaymentQrResponseDTO;
import com.booking_service.dto.reputation.CustomerReputationResponseDTO;
import com.booking_service.dto.travel.BookingPackagePriceDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingArrival;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingCancellation;
import com.booking_service.entity.BookingProofImage;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.BookingStatusLog;
import com.booking_service.entity.BookingType;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.entity.ReputationAction;
import com.booking_service.repository.BookingArrivalRepository;
import com.booking_service.repository.BookingAssignmentRepository;
import com.booking_service.repository.BookingCancellationRepository;
import com.booking_service.repository.BookingProofImageRepository;
import com.booking_service.repository.BookingRepository;
import com.booking_service.repository.BookingStatusLogRepository;
import com.booking_service.repository.ProviderScheduleLockRepository;
import com.booking_service.security.jwt.CurrentUserService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class BookingService {

    // Nguồn thời gian nghiệp vụ và chuyển đổi thời điểm lưu trữ.
    private final BusinessTime businessTime;

    /** Thư mục lưu ảnh hoàn thành dịch vụ theo cấu hình. */

    @Value("${app.upload.completion-dir:uploads/bookings/completions}")
    private String completionUploadDir;

    /** Thư mục lưu ảnh bằng chứng hoặc nghiệm thu booking. */

    @Value("${app.upload.proof-dir:uploads/booking-proofs}")
    private String proofUploadDir;

    /** Thư mục lưu ảnh booking đã hoàn thành. */

    @Value("${app.upload.completed-dir:uploads/booking-completions}")
    private String completedUploadDir;

    /** Truy vấn và lưu dữ liệu Booking trong cơ sở dữ liệu. */
    private final BookingRepository bookingRepository;
    /** Lưu và truy vấn lịch sử chuyển trạng thái Booking. */
    private final BookingStatusLogRepository bookingStatusLogRepository;
    /** Tạo tọa độ POINT từ vị trí khách hàng. */
    private final GeometryFactory geometryFactory;
    /** Lấy giá và thời lượng gói từ Service Service, không tin giá frontend. */
    private final BookingPackagePricingClient bookingPackagePricingClient;

    /** Repository quản lý nhân viên được phân công cho Booking. */
    private final BookingAssignmentRepository bookingAssignmentRepository;

    /** Repository khóa lịch theo Provider để chống xử lý đồng thời. */
    private final ProviderScheduleLockRepository providerScheduleLockRepository;

    /** Repository lưu ảnh bằng chứng thực hiện Booking. */
    private final BookingProofImageRepository bookingProofImageRepository;

    /** Repository lưu thông tin đến nơi và xác minh người thực hiện. */
    private final BookingArrivalRepository bookingArrivalRepository;

    /** Gọi Provider Service để lấy hồ sơ và khả dụng lịch. */
    private final ProviderClient providerClient;

    /** Gọi Service Service để lấy thông tin dịch vụ. */
    private final ServiceClient serviceClient;

    /** Gọi Complaint Service để tra cứu thông tin khiếu nại. */
    private final ComplaintClient complaintClient;

    /** Client gửi dữ liệu cho Recommendation Service. */
    private final RecommendationClient recommendationClient;

    /** Client Auth Service xử lý điểm uy tín khách hàng. */
    private final AuthReputationClient authReputationClient;

    /** Client Payment Service xử lý thanh toán Booking. */
    private final PaymentServiceClient paymentServiceClient;

    /** Gọi Map Service để xác minh vị trí phục vụ. */
    private final MapClient mapClient;

    /** Service kiểm tra điều khoản và phiên bản được chấp nhận. */
    private final BookingTermsService bookingTermsService;
    /** Repository lưu thông tin hủy đơn và kiểm tra hủy lặp. */
    private final BookingCancellationRepository bookingCancellationRepository;

    /** Khóa xác thực giao tiếp nội bộ giữa các microservice. */

    private final CurrentUserService currentUserService;

    @Value("${internal.service-key}")
    private String internalServiceKey;
    /** Khóa xác thực khi gọi Payment Service. */
    @Value("${internal.payment-service-key}")
    private String paymentInternalServiceKey;

    /** Ghi yêu cầu hoàn tiền trong cùng giao dịch Booking. */
    private final BookingRefundOutboxService bookingRefundOutboxService;

    /** Ghi yêu cầu quyết toán provider trong cùng giao dịch Booking. */
    private final BookingPayoutOutboxService bookingPayoutOutboxService;

    /** Thời hạn phản hồi của nhà cung cấp (phút). */
    @Value("${booking.provider.response-timeout-minutes:30}")
    private long providerResponseTimeoutMinutes;

    /** Ngưỡng đến trễ của nhà cung cấp (phút). */
    @Value("${booking.provider.late-minutes:30}")
    private long providerLateMinutes;

    /*
     * =========================================================
     * NOTIFICATION OUTBOX
     * =========================================================
     */

    /** Service đồng bộ giao dịch Booking với sự kiện thông báo. */
    private final BookingNotificationTransactionService bookingNotificationTransactionService;

    /** Service tạo sự kiện gửi thông báo bất đồng bộ. */
    private final BookingNotificationOutboxService bookingNotificationOutboxService;
    private final BookingServiceAreaValidator bookingServiceAreaValidator;
    private final BookingProviderLatePolicy bookingProviderLatePolicy;

    private LocalDateTime calculateResponseDeadline(
            Booking booking,
            LocalDateTime pendingAt) {
        LocalDateTime deadline = pendingAt.plusMinutes(providerResponseTimeoutMinutes);

        if (booking.getBookingType() == BookingType.SCHEDULED
                && booking.getScheduledTime() != null
                && businessTime.toStorageTime(booking.getScheduledTime()).isBefore(deadline)) {

            deadline = businessTime.toStorageTime(booking.getScheduledTime());
        }

        return deadline;
    }

    private static final List<BookingStatus> ACTIVE_BOOKING_STATUSES = List.of(
            BookingStatus.CONFIRMED,
            BookingStatus.ON_THE_WAY,
            BookingStatus.ARRIVAL_CONFIRMING,
            BookingStatus.ARRIVED,
            BookingStatus.IN_PROGRESS,
            BookingStatus.COMPLETION_CONFIRMING);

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
    /**
     * Tạo booking sau khi kiểm tra điều khoản, uy tín, giá gói, lịch và địa chỉ;
     * ghi lịch sử, thông báo và yêu cầu thanh toán.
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
        String paymentMethod = mapPaymentMethod(
                request.getPaymentMethod());

        boolean isCash = "CASH".equals(paymentMethod);

        if (isCash
                &&
                !Boolean.TRUE.equals(
                        reputation.getCodAllowed())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Điểm uy tín hiện tại là "
                            + reputation.getReputationScore()
                            + ". Bạn cần ít nhất 70 điểm "
                            + "để sử dụng thanh toán khi hoàn thành.");
        }

        // =========================================
        // LẤY GIÁ GÓI TỪ SERVICE-SERVICE
        // KHÔNG TÍNH PHÍ DI CHUYỂN
        // =========================================

        if (request.getProviderId() == null
                || request.getServiceId() == null
                || request.getPackageId() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thiếu thông tin nhà cung cấp, dịch vụ hoặc gói.");
        }

        BookingPackagePriceDTO price = bookingPackagePricingClient.getPrice(
                request.getPackageId(),
                internalServiceKey);

        if (price == null
                || !request.getProviderId().equals(price.providerId())
                || !request.getServiceId().equals(price.serviceId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Gói dịch vụ không thuộc nhà cung cấp hoặc dịch vụ đã chọn.");
        }

        if (price.finalPrice() == null
                || price.finalPrice().signum() < 0
                || price.durationMinutes() == null
                || price.durationMinutes() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Giá hoặc thời lượng gói dịch vụ không hợp lệ.");
        }

        // Tổng thanh toán chỉ gồm giá dịch vụ sau giảm.
        // Backend không tin giá frontend gửi lên.

        if (request.getTotalPrice() == null
                || request.getTotalPrice()
                        .compareTo(price.finalPrice()) != 0) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Giá dịch vụ đã thay đổi. "
                            + "Vui lòng cập nhật lại thông tin gói trước khi đặt.");
        }

        // Loại đặt dịch vụ: INSTANT hoặc SCHEDULED
        BookingType bookingType = request.getBookingType() != null

                ? request.getBookingType()

                : BookingType.INSTANT;

        if (bookingType == BookingType.SCHEDULED) {

            if (request.getScheduledTime() == null
                    || price.durationMinutes() == null
                    || price.durationMinutes() <= 0) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Thời gian đặt lịch không hợp lệ");
            }

            if (!request.getScheduledTime()
                    .isAfter(
                            businessTime.now())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Thời gian đặt lịch phải ở tương lai");
            }

            ProviderProfileResponseDTO provider = providerClient.getProvider(
                    request.getProviderId());

            if (provider == null) {

                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy nhà cung cấp");
            }

            if (!"ACTIVE".equalsIgnoreCase(
                    provider.getStatus())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Nhà cung cấp không hoạt động");
            }

            /*
             * Tạm đóng cửa chỉ chặn đặt ngay;
             * đặt lịch tương lai vẫn được phép.
             */
            if ("ORGANIZATION"
                    .equalsIgnoreCase(
                            provider.getProviderType())) {

                Boolean available = providerClient.checkScheduledAvailability(
                        provider.getUserId(),
                        request.getScheduledTime().toString(),
                        price.durationMinutes());

                if (!Boolean.TRUE.equals(
                        available)) {

                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Thời gian đặt lịch nằm ngoài lịch hoạt động của nhà cung cấp");
                }
            }
        }

        Double latitude = request.getLatitude();

        Double longitude = request.getLongitude();

        if (latitude == null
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
                longitude > 180) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tọa độ địa chỉ thực hiện không hợp lệ.");
        }

        String serviceAddress = request.getServiceAddress() == null

                ? ""

                : request
                        .getServiceAddress()
                        .trim();

        String addressNote = request.getAddressNote() == null

                ? null

                : request
                        .getAddressNote()
                        .trim();

        if (serviceAddress.isBlank()
                ||
                serviceAddress.length() > 500) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Địa chỉ thực hiện phải có từ 1 đến 500 ký tự.");
        }

        if (addressNote != null
                && addressNote.length() > 500) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Hướng dẫn tìm nhà không được vượt quá 500 ký tự.");
        }

        // =====================================================
        // KIỂM TRA KHU VỰC PHỤC VỤ TRƯỚC KHI TẠO BOOKING
        // =====================================================
        //
        // Áp dụng cho cả:
        // - INSTANT: Đặt ngay
        // - SCHEDULED: Đặt lịch
        //
        // AREA-SERVICE:
        // Xác định mã tỉnh/xã từ tọa độ khách chọn.
        //
        // PROVIDER-SERVICE:
        // Kiểm tra Provider có đăng ký phục vụ xã/phường
        // tương ứng và khu vực đang hoạt động hay không.
        //
        // Ngoài khu vực: HTTP 409.
        // Không xác định được khu vực: HTTP 422.
        // Lỗi dịch vụ kiểm tra khu vực: HTTP 503.
        //
        // Không tạo Booking hoặc Payment nếu kiểm tra thất bại.
        // Không tự động xác nhận Booking.
        // =====================================================

        bookingServiceAreaValidator.requireServiceable(
                request.getProviderId(),
                latitude,
                longitude);

        // =====================================================
        // TẠO TỌA ĐỘ ĐỊA ĐIỂM SỬ DỤNG DỊCH VỤ
        // =====================================================

        Point customerLocation = geometryFactory.createPoint(
                new Coordinate(
                        longitude,
                        latitude));

        customerLocation.setSRID(4326);

        // =========================================
        // 6. TẠO BOOKING
        // =========================================

        Booking booking = Booking.builder()

                // =====================================
                // CUSTOMER
                // =====================================

                .customerId(
                        request.getCustomerId())

                .customerName(
                        request.getCustomerName())

                .customerPhone(
                        request.getCustomerPhone())

                // =====================================
                // PROVIDER / SERVICE / PACKAGE
                // LẤY TỪ BÁO GIÁ BACKEND
                // =====================================

                .providerId(
                        price.providerId())

                .bookingType(
                        bookingType)

                .serviceId(
                        price.serviceId())

                .packageId(
                        price.packageId())

                .serviceName(
                        price.serviceName())

                .packageName(
                        price.packageName())

                // =====================================
                // THỜI GIAN VÀ ĐỊA CHỈ
                // =====================================

                .scheduledTime(
                        bookingType == BookingType.INSTANT
                                ? LocalDateTime.now()
                                : request.getScheduledTime())

                .customerLocation(
                        customerLocation)

                .serviceAddress(
                        serviceAddress)

                .addressNote(
                        addressNote)

                .note(
                        request.getNote())

                // =====================================
                // GIÁ GÓI TỪ BACKEND
                // =====================================

                .basePrice(
                        price.basePrice())

                .hasDiscount(
                        price.hasDiscount())

                .discountScope(
                        price.discountScope())

                .discountType(
                        price.discountType())

                .discountValue(
                        price.discountValue())

                .discountAmount(
                        price.discountAmount())

                .finalPrice(
                        price.finalPrice())

                // =====================================
                // PHÍ BỔ SUNG
                // =====================================

                .extraFee(
                        java.math.BigDecimal.ZERO)

                // =====================================
                // TỔNG THANH TOÁN
                // CHỈ LẤY GIÁ DỊCH VỤ SAU KHUYẾN MÃI
                // =====================================

                .totalPrice(
                        price.finalPrice())

                // =====================================
                // THANH TOÁN
                // =====================================

                .paymentMethod(paymentMethod)

                // =====================================
                // ĐIỀU KHOẢN
                // =====================================

                .termsVersion(
                        bookingTermsService.getCurrentVersion())

                .termsAcceptedAt(
                        LocalDateTime.now())

                // =====================================
                // THÔNG TIN DỊCH VỤ
                // =====================================

                .serviceCategoryName(
                        request.getServiceCategoryName())

                .durationMinutes(
                        price.durationMinutes())

                // =====================================
                // TRẠNG THÁI CŨ - GIỮ NGUYÊN
                // =====================================

                .status(
                        isCash
                                ? BookingStatus.PENDING
                                : BookingStatus.PENDING_PAYMENT)
                .paymentStatus(PaymentStatus.UNPAID)

                .pendingAt(
                        isCash
                                ? LocalDateTime.now()
                                : null)

                .responseDeadline(null)

                .build();

        Booking savedBooking = bookingRepository.save(booking);

        if (isCash) {
            LocalDateTime pendingAt = savedBooking.getPendingAt();

            savedBooking.setResponseDeadline(
                    calculateResponseDeadline(savedBooking, pendingAt));

            savedBooking = bookingRepository.save(savedBooking);
        }
        // =====================================================
        // LỊCH SỬ TẠO ĐƠN
        // =====================================================

        saveBookingStatusHistory(
                savedBooking,
                null,
                savedBooking.getStatus(),
                "CUSTOMER:" + savedBooking.getCustomerId(),
                isCash
                        ? "Khách hàng gửi yêu cầu đặt dịch vụ, "
                                + "đang chờ nhà cung cấp phản hồi."
                        : "Khách hàng tạo yêu cầu thanh toán SePay, "
                                + "chưa gửi đến nhà cung cấp.");

        // =====================================================
        // NOTIFICATION - BOOKING CREATED / PENDING
        // =====================================================
        //
        // Áp dụng cho cả:
        // - INSTANT
        // - SCHEDULED
        //
        // Event được ghi vào Booking Notification Outbox
        // trong cùng transaction tạo Booking.
        //
        // Notification Service sẽ phân biệt nội dung
        // thông qua bookingType trong payload.
        //
        // Không gọi Notification Service trực tiếp.
        // =====================================================

        if (isCash) {
            bookingNotificationOutboxService.enqueueImmediate(
                    savedBooking,
                    "BOOKING_CREATED");
        }

        // =========================================
        // 8. TẠO THANH TOÁN
        // GIỮ NGUYÊN NGHIỆP VỤ CŨ
        // =========================================

        CreatePaymentRequestDTO paymentRequest = CreatePaymentRequestDTO.builder()

                .bookingId(
                        savedBooking
                                .getBookingId())

                .customerId(
                        savedBooking
                                .getCustomerId())

                .providerId(
                        savedBooking
                                .getProviderId())

                .amount(
                        savedBooking.getTotalPrice())

                .paymentMethod(
                        mapPaymentMethod(
                                savedBooking
                                        .getPaymentMethod()))

                .build();

        // =====================================================
        // KHỞI TẠO GIAO DỊCH THANH TOÁN
        // =====================================================

        try {

            var paymentResponse = paymentServiceClient.createPayment(paymentRequest);

            if (paymentResponse == null) {
                throw new IllegalStateException(
                        "Payment Service không trả về dữ liệu thanh toán.");
            }

        } catch (feign.FeignException exception) {

            System.err.println(
                    "CREATE PAYMENT FAILED"
                            + " | bookingId="
                            + savedBooking.getBookingId()
                            + " | status="
                            + exception.status());

            exception.printStackTrace();

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Hệ thống thanh toán tạm thời không khả dụng. "
                            + "Vui lòng thử lại sau.",
                    exception);

        } catch (Exception exception) {

            System.err.println(
                    "CREATE PAYMENT ERROR"
                            + " | bookingId="
                            + savedBooking.getBookingId());

            exception.printStackTrace();

            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Không thể khởi tạo giao dịch thanh toán. "
                            + "Vui lòng thử lại sau.",
                    exception);
        }

        return savedBooking;
    }

    // =========================================================
    // LẤY CHI TIẾT BOOKING VÀ LỊCH SỬ TRẠNG THÁI
    // =========================================================

    @Transactional(readOnly = true)
    /** Trả thông tin Booking kèm dòng thời gian thay đổi trạng thái. */
    public BookingDetailResponse getBookingDetail(
            Long bookingId) {

        // 1. Lấy Booking
        Booking booking = getBookingOrThrow(bookingId);

        // 2. Chuyển Booking sang DTO
        BookingDetailResponse response = toResponse(booking);

        // 3. Lấy Timeline theo thời gian mới nhất,
        // nếu trùng thời gian thì sắp xếp theo logId
        List<BookingStatusLog> statusLogs = bookingStatusLogRepository
                .findByBooking_BookingIdOrderByChangedAtDescLogIdDesc(
                        bookingId);

        // 4. Chuyển log thành DTO
        List<BookingStatusHistoryDTO> history = statusLogs.stream()
                .map(this::toStatusHistoryDTO)
                .toList();

        // 5. Gắn Timeline vào response
        response.setStatusHistory(history);

        return response;
    }

    // =========================================================
    // THÔNG TIN THANH TOÁN
    // =========================================================

    /** Lấy trạng thái và thông tin thanh toán từ Payment Service. */
    public PaymentDetailResponseDTO getPaymentByBookingId(
            Long bookingId) {

        getBookingOrThrow(
                bookingId);

        return paymentServiceClient
                .getPaymentByBookingId(
                        bookingId);
    }

    /** Lấy QR SePay sau khi kiểm tra trạng thái đơn và thanh toán. */
    public PaymentQrResponseDTO getPaymentQrByBookingId(
            Long bookingId) {

        // =====================================================
        // 1. KIỂM TRA BOOKING TỒN TẠI
        // =====================================================

        Booking booking = getBookingOrThrow(bookingId);

        // =====================================================
        // 2. KIỂM TRA PHƯƠNG THỨC THANH TOÁN
        // =====================================================

        if (!"SEPAY".equalsIgnoreCase(
                booking.getPaymentMethod())) {
            throw new IllegalStateException(
                    "Đơn hàng không sử dụng phương thức thanh toán SePay.");
        }

        // =====================================================
        // 3. KIỂM TRA TRẠNG THÁI BOOKING
        // =====================================================

        BookingStatus status = booking.getStatus();

        if (status != BookingStatus.PENDING_PAYMENT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn không còn ở trạng thái chờ thanh toán SePay.");
        }

        // =====================================================
        // 4. KIỂM TRA TRẠNG THÁI THANH TOÁN
        // =====================================================

        if (booking.getPaymentStatus() == PaymentStatus.PAID) {
            throw new IllegalStateException(
                    "Đơn hàng đã được thanh toán thành công.");
        }

        if (booking.getPaymentStatus() == PaymentStatus.EXPIRED) {
            throw new IllegalStateException(
                    "Đã hết thời hạn thanh toán SePay. "
                            + "Đơn hàng sẽ được hệ thống tự động hủy.");
        }

        // =====================================================
        // 5. LẤY QR TỪ PAYMENT-SERVICE
        // =====================================================

        // PAYMENT-SERVICE phải kiểm tra lại:
        // - Payment thuộc Booking này
        // - Phương thức SEPAY
        // - Trạng thái PENDING
        // - Thời điểm hiện tại chưa vượt expiredAt
        //
        // Không chỉ dựa vào trạng thái lưu trong Booking.

        return paymentServiceClient
                .getPaymentQrByBookingId(bookingId);
    }

    // =========================================================
    // CẬP NHẬT TRẠNG THÁI THANH TOÁN BOOKING
    // =========================================================

    @Transactional
    /** Đối soát và chuyển trạng thái thanh toán; xử lý hết hạn SePay an toàn. */
    public Booking updatePaymentStatus(
            Long bookingId,
            PaymentStatus paymentStatus) {

        // =====================================================
        // 1. VALIDATE REQUEST
        // =====================================================

        if (bookingId == null) {
            throw new IllegalArgumentException(
                    "bookingId không được để trống");
        }

        if (paymentStatus == null) {
            throw new IllegalArgumentException(
                    "paymentStatus không được để trống");
        }

        // =====================================================
        // 2. LOCK BOOKING
        // =====================================================

        Booking booking = bookingRepository
                .findByIdForUpdate(bookingId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy Booking: " + bookingId));

        PaymentStatus currentPaymentStatus = booking.getPaymentStatus();

        // =====================================================
        // 3. IDEMPOTENCY FOR PAID
        // =====================================================

        if (paymentStatus == PaymentStatus.PAID
                && currentPaymentStatus == PaymentStatus.PAID
                && booking.getStatus() != BookingStatus.PENDING_PAYMENT) {

            return booking;
        }

        // =====================================================
        // 4. IDEMPOTENCY FOR EXPIRED
        // =====================================================

        if (paymentStatus == PaymentStatus.EXPIRED
                && currentPaymentStatus == PaymentStatus.EXPIRED
                && booking.getStatus() == BookingStatus.CANCELLED
                && "PAYMENT_TIMEOUT".equals(
                        booking.getCancellationReason())) {

            return booking;
        }

        // =====================================================
        // 5. VERIFY REAL PAYMENT STATUS
        // =====================================================

        if (paymentStatus == PaymentStatus.PAID
                || paymentStatus == PaymentStatus.EXPIRED) {

            PaymentDetailResponseDTO payment = paymentServiceClient.getPaymentByBookingId(
                    bookingId);

            if (payment == null
                    || payment.getPaymentId() == null
                    || payment.getBookingId() == null
                    || !bookingId.equals(payment.getBookingId())) {

                throw new IllegalStateException(
                        "Không thể xác minh Payment của Booking "
                                + bookingId);
            }

            if (!paymentStatus.name().equalsIgnoreCase(
                    payment.getStatus())) {

                throw new IllegalStateException(
                        "Trạng thái Payment không khớp. "
                                + "Requested="
                                + paymentStatus
                                + ", actual="
                                + payment.getStatus());
            }

            if (paymentStatus == PaymentStatus.EXPIRED
                    && !"SEPAY".equalsIgnoreCase(
                            payment.getPaymentMethod())) {

                throw new IllegalStateException(
                        "Payment hết hạn không sử dụng SEPAY");
            }
        }

        // =====================================================
        // 6. BLOCK INVALID TRANSITIONS
        // =====================================================

        if (currentPaymentStatus == PaymentStatus.PAID
                && paymentStatus == PaymentStatus.EXPIRED) {

            throw new IllegalStateException(
                    "Booking đã ghi nhận PAID, không thể hết hạn");
        }

        if (currentPaymentStatus == PaymentStatus.EXPIRED
                && paymentStatus == PaymentStatus.PAID) {

            throw new IllegalStateException(
                    "Booking đã EXPIRED, cần đối soát thủ công");
        }

        // =====================================================
        // 7. PAYMENT EXPIRED -> CANCEL BOOKING
        // =====================================================

        if (paymentStatus == PaymentStatus.EXPIRED) {

            if (!"SEPAY".equalsIgnoreCase(
                    booking.getPaymentMethod())) {

                throw new IllegalStateException(
                        "Không áp dụng Payment EXPIRED cho CASH");
            }

            BookingStatus oldStatus = booking.getStatus();

            // Đơn đã hủy từ trước: không phát thông báo lần hai.

            if (oldStatus == BookingStatus.CANCELLED) {

                // Đồng bộ thanh toán hết hạn cho đơn khách đã tự hủy.
                if ("CUSTOMER_CANCELLED".equals(
                        booking.getCancellationReason())
                        && currentPaymentStatus == PaymentStatus.UNPAID) {

                    booking.setPaymentStatus(PaymentStatus.EXPIRED);

                    return bookingRepository.save(booking);
                }

                if ("PAYMENT_TIMEOUT".equals(
                        booking.getCancellationReason())) {

                    // Callback EXPIRED lặp lại.
                    // Không tạo thông báo lần thứ hai.
                    if (booking.getPaymentStatus() != PaymentStatus.EXPIRED) {
                        booking.setPaymentStatus(PaymentStatus.EXPIRED);
                        return bookingRepository.save(booking);
                    }

                    return booking;
                }

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Booking đã được hủy vì lý do khác. "
                                + "Cần đối soát trạng thái thanh toán.");
            }

            // Không được thay đổi các đơn đã kết thúc khác.
            if (oldStatus == BookingStatus.REJECTED
                    || oldStatus == BookingStatus.COMPLETED
                    || oldStatus == BookingStatus.BOOM) {

                throw new IllegalStateException(
                        "Booking đã kết thúc với trạng thái: "
                                + oldStatus);
            }

            if (oldStatus != BookingStatus.PENDING_PAYMENT) {
                throw new IllegalStateException(
                        "Không thể hủy do hết hạn thanh toán "
                                + "khi đơn đã qua bước chờ thanh toán. Status="
                                + oldStatus);
            }

            booking.setPaymentStatus(PaymentStatus.EXPIRED);
            booking.setStatus(BookingStatus.CANCELLED);
            booking.setCancellationReason("PAYMENT_TIMEOUT");

            Booking savedBooking = bookingNotificationTransactionService
                    .saveTerminalWithEvent(
                            booking,
                            "BOOKING_CANCELLED",
                            Map.of("cancelledBy", "SYSTEM"));

            saveBookingStatusHistory(
                    savedBooking,
                    oldStatus,
                    BookingStatus.CANCELLED,
                    "SYSTEM:PAYMENT_TIMEOUT",
                    "Đơn tự động hủy do không hoàn tất "
                            + "thanh toán SePay trong 15 phút");

            // Không gọi API trừ điểm uy tín.
            // Không tạo yêu cầu refund vì Payment chưa PAID.
            return savedBooking;
        }

        // =====================================================
        // 8. PAYMENT PAID
        // =====================================================

        if (paymentStatus == PaymentStatus.PAID) {

            BookingStatus oldStatus = booking.getStatus();

            // Không kích hoạt lại đơn đã kết thúc.
            if (oldStatus == BookingStatus.CANCELLED
                    || oldStatus == BookingStatus.REJECTED
                    || oldStatus == BookingStatus.BOOM
                    || oldStatus == BookingStatus.COMPLETED) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Booking đã kết thúc, cần đối soát thanh toán.");
            }

            // Chỉ SePay mới đi qua PENDING_PAYMENT.
            if (oldStatus == BookingStatus.PENDING_PAYMENT) {

                if (!"SEPAY".equalsIgnoreCase(
                        booking.getPaymentMethod())) {

                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Phương thức thanh toán không hợp lệ.");
                }

                LocalDateTime now = LocalDateTime.now();

                // Đảm bảo đơn đặt lịch chưa quá giờ hẹn.
                if (booking.getBookingType() == BookingType.SCHEDULED
                        && (booking.getScheduledTime() == null
                                || !businessTime.toStorageTime(booking.getScheduledTime()).isAfter(now))) {

                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Giờ hẹn đã qua. Cần xử lý hoàn tiền "
                                    + "cho giao dịch đã thanh toán.");
                }

                booking.setPaymentStatus(PaymentStatus.PAID);

                booking.setStatus(BookingStatus.PENDING);
                booking.setPendingAt(now);
                booking.setResponseDeadline(
                        calculateResponseDeadline(booking, now));

                Booking savedBooking = bookingRepository.save(booking);

                saveBookingStatusHistory(
                        savedBooking,
                        BookingStatus.PENDING_PAYMENT,
                        BookingStatus.PENDING,
                        "SYSTEM:SEPAY",
                        "Thanh toán SePay thành công. "
                                + "Yêu cầu đã được gửi đến nhà cung cấp.");

                bookingNotificationOutboxService.enqueueImmediate(
                        savedBooking,
                        "BOOKING_CREATED");

                return savedBooking;
            }

            // Tương thích các Booking cũ đã qua PENDING.
            booking.setPaymentStatus(PaymentStatus.PAID);

            return bookingRepository.save(booking);
        }

        // =====================================================
        // 9. OTHER PAYMENT STATES
        // =====================================================

        if (currentPaymentStatus == paymentStatus) {
            return booking;
        }

        // Không cho ghi đè trạng thái thanh toán cuối cùng.
        if (currentPaymentStatus == PaymentStatus.PAID
                || currentPaymentStatus == PaymentStatus.EXPIRED) {

            throw new IllegalStateException(
                    "Không được ghi đè trạng thái Payment cuối cùng");
        }

        booking.setPaymentStatus(paymentStatus);

        return bookingRepository.save(booking);
    }

    // =========================================================
    // PAYMENT SERVICE MARKS BOOKING PAID
    // =========================================================

    @Transactional
    /** Đánh dấu đã thanh toán bằng quy trình kiểm tra chung. */
    public Booking markPaymentPaid(Long bookingId) {

        return updatePaymentStatus(
                bookingId,
                PaymentStatus.PAID);
    }

    // =========================================================
    // THỐNG KÊ HOẠT ĐỘNG CỦA KHÁCH HÀNG
    // =========================================================

    @Transactional(readOnly = true)
    public CustomerBookingStatisticsDTO getCustomerActivityStatistics() {

        Long customerId = currentUserService.getCurrentUserId();

        if (customerId == null || customerId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập để xem thống kê.");
        }

        BookingValueSummaryDTO summary = bookingRepository.summarizeCustomerActivity(
                customerId,
                BookingStatus.COMPLETED,
                PaymentStatus.PAID);

        return CustomerBookingStatisticsDTO.builder()
                .completedBookings(
                        summary.bookingCount() != null
                                ? summary.bookingCount()
                                : 0L)
                .totalSpending(
                        summary.bookingValue() != null
                                ? summary.bookingValue()
                                : BigDecimal.ZERO)
                .build();
    }

    // =========================================================
    // DANH SÁCH BOOKING CỦA KHÁCH
    // =========================================================

    @Transactional(readOnly = true)
    public List<BookingDetailResponse> getCustomerBookings(
            Long customerId) {

        List<Booking> bookings = bookingRepository
                .findCustomerBookingsOrderByLatestUpdate(
                        customerId);

        return toResponseList(bookings);
    }

    // =========================================================
    // DANH SÁCH BOOKING CỦA PROVIDER
    // =========================================================

    @Transactional(readOnly = true)
    public List<BookingDetailResponse> getProviderBookings(
            Long providerId) {

        List<Booking> bookings = bookingRepository
                .findVisibleBookingsForProvider(
                        providerId,
                        PaymentStatus.PAID);

        return toResponseList(bookings);
    }

    // =========================================================
    // KIỂM TRA TRẠNG THÁI BẬN CỦA PROVIDER CÁ NHÂN
    // PHỤC VỤ CHỨC NĂNG ĐẶT NGAY (INSTANT)
    // =========================================================

    @Transactional(readOnly = true)
    public Map<String, Object> getInstantAvailability(
            Long providerId) {

        ProviderProfileResponseDTO provider = getProviderForAvailability(providerId);

        return checkInstantAvailability(
                providerId,
                provider);
    }

    // =========================================================
    // KIỂM TRA ĐẶT NGAY THEO THỜI LƯỢNG GÓI DỊCH VỤ
    // Chỉ áp dụng cho Provider cá nhân
    // =========================================================
    @Transactional(readOnly = true)
    public Map<String, Object> getInstantAvailability(
            Long providerId,
            Integer durationMinutes) {

        if (durationMinutes == null
                || durationMinutes <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thời lượng gói dịch vụ không hợp lệ");
        }

        ProviderProfileResponseDTO provider = getProviderForAvailability(providerId);

        Map<String, Object> currentAvailability = checkInstantAvailability(
                providerId,
                provider);

        if (!Boolean.TRUE.equals(
                currentAvailability.get("available"))) {
            return currentAvailability;
        }

        if ("ORGANIZATION".equalsIgnoreCase(
                provider.getProviderType())) {
            return currentAvailability;
        }

        LocalDateTime startTime = businessTime.now();

        LocalDateTime endTime = startTime.plusMinutes(durationMinutes);

        boolean hasScheduledConflict = bookingRepository
                .existsConfirmedScheduledConflictWithInstant(
                        providerId,
                        startTime,
                        endTime);

        if (hasScheduledConflict) {

            return Map.of(
                    "available", false,
                    "reason",
                    "Nhà cung cấp có lịch hẹn sắp tới, "
                            + "không đủ thời gian thực hiện gói dịch vụ này.");
        }

        return Map.of(
                "available", true,
                "reason", "");
    }

    private ProviderProfileResponseDTO getProviderForAvailability(
            Long providerId) {

        if (providerId == null || providerId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Provider ID không hợp lệ");
        }

        ProviderProfileResponseDTO provider = providerClient.getProvider(providerId);

        if (provider == null) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy nhà cung cấp");
        }

        return provider;
    }

    private Map<String, Object> checkInstantAvailability(
            Long providerId,
            ProviderProfileResponseDTO provider) {

        if ("ORGANIZATION".equalsIgnoreCase(
                provider.getProviderType())) {

            return Map.of(
                    "available", true,
                    "reason", "");
        }

        if (!"INDIVIDUAL".equalsIgnoreCase(
                provider.getProviderType())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Loại nhà cung cấp không hợp lệ");
        }

        boolean isBusy = bookingRepository
                .existsActiveBookingForInstantAvailability(
                        providerId,
                        ACTIVE_BOOKING_STATUSES);

        if (isBusy) {

            return Map.of(
                    "available", false,
                    "reason",
                    "Nhà cung cấp đang thực hiện đơn dịch vụ khác.");
        }

        return Map.of(
                "available", true,
                "reason", "");
    }

    // =========================================================
    // CUSTOMER - KIEM TRA LICH SCHEDULED PROVIDER CA NHAN
    // Chi doc du lieu, khong tao don va khong giu cho.
    // =========================================================
    @Transactional(readOnly = true)
    public Map<String, Object> getIndividualScheduledAvailability(
            Long providerId,
            LocalDateTime scheduledTime,
            Integer durationMinutes) {
        // 1. Kiem tra tham so
        if (providerId == null || providerId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Provider ID không hợp lệ");
        }

        if (scheduledTime == null
                || durationMinutes == null
                || durationMinutes <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thời gian hoặc thời lượng dịch vụ không hợp lệ");
        }

        // 2. Phai la thoi gian trong tuong lai
        LocalDateTime now = businessTime.now();

        if (!scheduledTime.isAfter(now)) {
            return Map.of(
                    "available", false,
                    "reason", "Giờ đặt lịch phải ở tương lai.");
        }

        // 3. Kiem tra thoi gian ket thuc
        LocalDateTime endTime = scheduledTime.plusMinutes(durationMinutes);

        if (!endTime.toLocalDate()
                .equals(scheduledTime.toLocalDate())) {
            return Map.of(
                    "available", false,
                    "reason",
                    "Dịch vụ phải hoàn thành trong cùng ngày.");
        }

        // 4. Lay Provider tu backend
        ProviderProfileResponseDTO provider = providerClient.getProvider(providerId);

        if (provider == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy nhà cung cấp");
        }

        // 5. Chi danh cho Provider ca nhan
        if (!"INDIVIDUAL".equalsIgnoreCase(
                provider.getProviderType())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "API này chỉ áp dụng cho Provider cá nhân");
        }

        // 6. Provider phai con hoat dong
        if (!"ACTIVE".equalsIgnoreCase(provider.getStatus())) {
            return Map.of(
                    "available", false,
                    "reason",
                    "Nhà cung cấp hiện không hoạt động.");
        }

        // 7. Cac trang thai SCHEDULED chiem lich
        List<BookingStatus> activeStatuses = List.of(
                BookingStatus.CONFIRMED,
                BookingStatus.ON_THE_WAY,
                BookingStatus.ARRIVAL_CONFIRMING,
                BookingStatus.ARRIVED,
                BookingStatus.IN_PROGRESS,
                BookingStatus.COMPLETION_CONFIRMING);

        // 8. Kiem tra giao nhau giua hai khoang thoi gian
        // -1L: khong loai tru don nao vi don moi chua ton tai.
        Long conflictCount = bookingRepository.countOverlappingScheduledBookings(
                providerId,
                -1L,
                scheduledTime,
                endTime,
                activeStatuses);

        if (conflictCount != null && conflictCount > 0) {
            return Map.of(
                    "available", false,
                    "reason",
                    "Khung giờ đã có lịch hẹn được xác nhận. "
                            + "Vui lòng chọn thời gian khác.");
        }

        // 9. Khong phat hien SCHEDULED xung dot
        return Map.of(
                "available", true,
                "reason",
                "Chưa phát hiện lịch đặt trước trùng thời gian.");
    }

    private void requirePendingResponseWindow(Booking booking) {

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn không còn chờ nhà cung cấp phản hồi.");
        }

        LocalDateTime deadline = booking.getResponseDeadline();

        if (deadline != null
                && !LocalDateTime.now().isBefore(deadline)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn đã quá thời hạn phản hồi "
                            + providerResponseTimeoutMinutes
                            + " phút.");
        }

        if ("SEPAY".equalsIgnoreCase(booking.getPaymentMethod())
                && booking.getPaymentStatus() != PaymentStatus.PAID) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn chưa được xác nhận thanh toán SePay.");
        }
    }

    @Transactional
    public boolean cancelPendingResponseTimeout(Long bookingId) {

        Booking booking = bookingRepository
                .findByIdForUpdate(bookingId)
                .orElse(null);

        if (booking == null
                || booking.getStatus() != BookingStatus.PENDING) {
            return false;
        }

        LocalDateTime deadline = booking.getResponseDeadline();

        if (deadline == null
                || LocalDateTime.now().isBefore(deadline)) {
            return false;
        }

        // Không hủy một đơn SePay chưa xác minh PAID
        // bằng luồng hết hạn phản hồi Provider.
        if ("SEPAY".equalsIgnoreCase(booking.getPaymentMethod())
                && booking.getPaymentStatus() != PaymentStatus.PAID) {

            return false;
        }

        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancellationReason("PROVIDER_RESPONSE_TIMEOUT");

        Booking savedBooking = bookingNotificationTransactionService
                .saveTerminalWithEvent(
                        booking,
                        "BOOKING_CANCELLED",
                        Map.of("cancelledBy", "SYSTEM"));

        saveBookingStatusHistory(
                savedBooking,
                BookingStatus.PENDING,
                BookingStatus.CANCELLED,
                "SYSTEM:PROVIDER_TIMEOUT",
                "Nhà cung cấp không phản hồi yêu cầu "
                        + "trong thời hạn "
                        + providerResponseTimeoutMinutes
                        + " phút.");

        // CASH không phát sinh hoàn tiền.
        // SePay đã thanh toán phải tạo Refund Outbox.
        if ("SEPAY".equalsIgnoreCase(
                savedBooking.getPaymentMethod())) {

            bookingRefundOutboxService.enqueue(
                    savedBooking,
                    "PROVIDER_RESPONSE_TIMEOUT");
        }

        return true;
    }

    @Transactional
    public Booking cancelBecauseProviderLate(
            Long bookingId,
            Long currentUserId) {
        Booking booking = bookingRepository
                .findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy booking"));

        if (currentUserId == null
                || !currentUserId.equals(booking.getCustomerId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền hủy booking này");
        }

        if (booking.getStatus() == BookingStatus.CANCELLED
                && "PROVIDER_LATE".equals(
                        booking.getCancellationReason())) {
            return booking;
        }

        BookingArrival arrival = bookingArrivalRepository
                .findByBooking_BookingId(bookingId)
                .orElse(null);

        LocalDateTime now = LocalDateTime.now();

        if (!bookingProviderLatePolicy.canCancel(
                booking, arrival, now)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Chưa đủ điều kiện hủy miễn phạt "
                            + "do provider đến trễ");
        }

        boolean isSePay = "SEPAY".equalsIgnoreCase(
                booking.getPaymentMethod());

        if (isSePay
                && booking.getPaymentStatus() != PaymentStatus.PAID) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Thanh toán chưa ở trạng thái PAID");
        }

        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancellationReason("PROVIDER_LATE");

        Booking savedBooking = bookingNotificationTransactionService
                .saveTerminalWithEvent(
                        booking,
                        "BOOKING_CANCELLED",
                        Map.of(
                                "cancelledBy",
                                "CUSTOMER:" + currentUserId));

        // Lưu lịch sử hủy vào bảng BookingCancellation.
        BookingCancellation cancellation = BookingCancellation.builder()
                .booking(savedBooking)
                .cancelledBy(
                        "CUSTOMER:" + currentUserId)
                .reason(
                        "Khách hủy miễn phạt do provider "
                                + "đến trễ từ "
                                + providerLateMinutes
                                + " phút.")
                .cancelledAt(now)
                .build();

        bookingCancellationRepository.save(cancellation);

        // Lưu lịch sử chuyển trạng thái.
        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.CANCELLED,
                "CUSTOMER:" + currentUserId,
                "Khách hủy miễn phạt vì provider đến trễ.");

        // Không gọi AuthReputationClient:
        // khách không bị trừ điểm uy tín.

        if (isSePay) {
            bookingRefundOutboxService.enqueue(
                    savedBooking,
                    "PROVIDER_LATE");
        }

        return savedBooking;
    }

    @Transactional(readOnly = true)
    public boolean canCustomerCancelProviderLate(
            Long bookingId,
            Long currentUserId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy booking"));

        if (currentUserId == null
                || !currentUserId.equals(booking.getCustomerId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Không có quyền xem booking");
        }

        BookingArrival arrival = bookingArrivalRepository
                .findByBooking_BookingId(bookingId)
                .orElse(null);

        return bookingProviderLatePolicy.canCancel(
                booking,
                arrival,
                LocalDateTime.now());
    }

    // =========================================================
    // PROVIDER XÁC NHẬN BOOKING
    // =========================================================

    @Transactional
    /**
     * Xác nhận Booking với khóa lịch Provider; kiểm tra xung đột INSTANT và
     * SCHEDULED.
     */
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
                        "Không tìm thấy đơn hàng"));

        requirePendingResponseWindow(booking);

        // =====================================================
        // 2. LẤY THÔNG TIN PROVIDER
        // =====================================================

        ProviderProfileResponseDTO provider = providerClient.getProvider(
                booking.getProviderId());

        if (provider == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy nhà cung cấp");
        }

        String providerType = provider.getProviderType();

        if (providerType == null ||
                (!"INDIVIDUAL".equalsIgnoreCase(providerType)
                        && !"ORGANIZATION".equalsIgnoreCase(providerType))) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Loại nhà cung cấp không hợp lệ");
        }

        boolean isIndividual = "INDIVIDUAL".equalsIgnoreCase(providerType);

        boolean isScheduled = booking.getBookingType() == BookingType.SCHEDULED;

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
                            "Thời lượng gói dịch vụ không hợp lệ");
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
                        BookingStatus.COMPLETION_CONFIRMING);

                boolean hasActiveBooking = bookingRepository
                        .existsActiveBookingForInstantAvailability(
                                booking.getProviderId(),
                                activeStatuses);

                if (hasActiveBooking) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Nhà cung cấp đang thực hiện đơn dịch vụ khác.");
                }

                // Kiểm tra lịch SCHEDULED CONFIRMED sắp tới.
                LocalDateTime startTime = businessTime.now();

                LocalDateTime endTime = startTime.plusMinutes(durationMinutes);

                boolean hasScheduledConflict = bookingRepository
                        .existsConfirmedScheduledConflictWithInstant(
                                booking.getProviderId(),
                                startTime,
                                endTime);

                if (hasScheduledConflict) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Không thể xác nhận đơn. Nhà cung cấp có lịch "
                                    + "hẹn sắp tới, không đủ thời gian "
                                    + "thực hiện gói dịch vụ này.");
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
                        "Thời gian đặt lịch không hợp lệ");
            }

            if (!booking.getScheduledTime()
                    .isAfter(businessTime.now())) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Thời gian đặt lịch đã qua");
            }

            // =================================================
            // 5. CHỐNG TRÙNG LỊCH PROVIDER CÁ NHÂN
            // =================================================

            if (isIndividual) {

                LocalDateTime startTime = booking.getScheduledTime();

                LocalDateTime endTime = startTime.plusMinutes(
                        booking.getDurationMinutes());

                List<BookingStatus> activeStatuses = List.of(
                        BookingStatus.CONFIRMED,
                        BookingStatus.ON_THE_WAY,
                        BookingStatus.ARRIVAL_CONFIRMING,
                        BookingStatus.ARRIVED,
                        BookingStatus.IN_PROGRESS,
                        BookingStatus.COMPLETION_CONFIRMING);

                Long conflictCount = bookingRepository.countOverlappingScheduledBookings(
                        booking.getProviderId(),
                        booking.getBookingId(),
                        startTime,
                        endTime,
                        activeStatuses);

                if (conflictCount != null && conflictCount > 0) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Không thể xác nhận đơn. Bạn đã có lịch "
                                    + "thực hiện dịch vụ trùng thời gian này.");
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

        Booking savedBooking = bookingNotificationTransactionService
                .saveConfirmedWithEvent(booking);

        // =====================================================
        // 10. GHI LỊCH SỬ TRẠNG THÁI
        // =====================================================

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.CONFIRMED,
                "PROVIDER:" + savedBooking.getProviderId(),
                "Nhà cung cấp xác nhận yêu cầu đặt dịch vụ");

        // =====================================================
        // 11. TRẢ VỀ BOOKING
        // =====================================================

        return savedBooking;
    }

    // =========================================================
    // PROVIDER TỪ CHỐI BOOKING
    // =========================================================

    @Transactional
    /**
     * Từ chối Booking đang chờ; ghi lịch sử, thông báo và yêu cầu hoàn tiền nếu phù
     * hợp.
     */
    public Booking rejectBooking(Long bookingId) {

        // =====================================================
        // 1. VALIDATE BOOKING ID
        // =====================================================

        if (bookingId == null || bookingId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Mã đơn dịch vụ không hợp lệ.");
        }

        // =====================================================
        // 2. LOCK BOOKING
        // =====================================================

        Booking booking = bookingRepository
                .findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy Booking: " + bookingId));

        // =====================================================
        // 3. CHECK BOOKING STATUS
        // =====================================================

        requirePendingResponseWindow(booking);

        // =====================================================
        // 4. SAVE OLD STATUS
        // =====================================================

        BookingStatus oldStatus = booking.getStatus();

        // =====================================================
        // 5. UPDATE BOOKING STATUS
        // =====================================================

        booking.setStatus(BookingStatus.REJECTED);

        // =====================================================
        // 6. SAVE BOOKING + NOTIFICATION OUTBOX
        // =====================================================

        Booking savedBooking = bookingNotificationTransactionService
                .saveTerminalWithEvent(
                        booking,
                        "BOOKING_REJECTED");

        // =====================================================
        // 7. SAVE BOOKING STATUS HISTORY
        // =====================================================

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.REJECTED,
                "PROVIDER:" + savedBooking.getProviderId(),
                "Nhà cung cấp từ chối yêu cầu đặt dịch vụ");

        // =====================================================
        // 8. CREATE REFUND REQUEST OUTBOX
        // =====================================================
        //
        // SEPAY + PAID:
        // Luu yeu cau hoan tien.
        //
        // CASH / UNPAID:
        // Khong tao Refund Outbox.
        //
        // Khong goi PAYMENT-SERVICE truc tiep tai day.
        // =====================================================

        bookingRefundOutboxService.enqueue(
                savedBooking,
                "PROVIDER_REJECTED");

        // =====================================================
        // 9. RETURN RESULT
        // =====================================================

        return savedBooking;
    }

    // =========================================================
    // KHÁCH HÀNG HỦY BOOKING INSTANT / SCHEDULED
    // =========================================================

    @Transactional
    /**
     * Khách hủy Booking theo quyền sở hữu, trạng thái, điểm uy tín và quy tắc hoàn
     * tiền.
     */
    public Booking cancelBooking(
            Long bookingId,
            Long currentUserId) {

        // =====================================================
        // 1. KIỂM TRA THÔNG TIN
        // =====================================================

        if (bookingId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Thiếu mã đơn dịch vụ.");
        }

        if (currentUserId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Bạn cần đăng nhập để hủy đơn dịch vụ.");
        }

        // =====================================================
        // 2. KHÓA BOOKING
        // =====================================================

        Booking booking = bookingRepository
                .findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy đơn dịch vụ: " + bookingId));

        // =====================================================
        // 3. KIỂM TRA ĐÚNG KHÁCH HÀNG
        // =====================================================

        if (!currentUserId.equals(booking.getCustomerId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền hủy đơn dịch vụ này.");
        }

        // =====================================================
        // 5. ĐÃ HỦY: RETRY AN TOÀN
        // =====================================================

        if (booking.getStatus() == BookingStatus.CANCELLED) {

            // Chỉ chấp nhận retry của lần khách tự hủy.
            // Không mặc định nhận một đơn CANCELLED do
            // hệ thống hết hạn thanh toán là khách tự hủy.

            BookingCancellation existingCancellation = bookingCancellationRepository
                    .findByBooking_BookingId(bookingId)
                    .orElse(null);

            if (existingCancellation != null
                    && ("CUSTOMER:" + currentUserId)
                            .equals(existingCancellation.getCancelledBy())) {

                return booking;
            }

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn đã được hủy trước đó bởi một luồng khác.");
        }

        // =====================================================
        // 6. KIỂM TRA TRẠNG THÁI HỢP LỆ
        // =====================================================

        BookingStatus oldStatus = booking.getStatus();

        boolean canCancel = oldStatus == BookingStatus.PENDING_PAYMENT
                || oldStatus == BookingStatus.PENDING
                || oldStatus == BookingStatus.CONFIRMED
                || oldStatus == BookingStatus.ON_THE_WAY;

        if (!canCancel) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Không thể hủy đơn ở trạng thái "
                            + oldStatus
                            + ". Khi người thực hiện đã báo đến nơi, "
                            + "khách hàng không được tự hủy đơn.");
        }

        // =====================================================
        // 7. KIỂM TRA BẢN GHI HỦY TRÙNG
        // =====================================================

        if (bookingCancellationRepository
                .existsByBooking_BookingId(bookingId)) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn dịch vụ đã có thông tin hủy trước đó.");
        }

        // =====================================================
        // 8. XÁC ĐỊNH TRỪ ĐIỂM
        // =====================================================

        LocalDateTime now = LocalDateTime.now();

        // Kiểm tra loại đơn
        boolean isScheduled = booking.getBookingType() == BookingType.SCHEDULED;

        // Đặt lịch trước đã xác nhận:
        // Hủy trong vòng 3 giờ trước giờ hẹn -> trừ 5 điểm.
        boolean isLateScheduledCancellation = isScheduled
                && oldStatus == BookingStatus.CONFIRMED
                && booking.getScheduledTime() != null
                && !now.isBefore(
                        businessTime.toStorageTime(booking.getScheduledTime()).minusHours(3));

        // Áp dụng chung hình phạt:
        // - Đang di chuyển: trừ 5 điểm
        // - SCHEDULED đã xác nhận và hủy muộn: trừ 5 điểm
        // - Các trường hợp khác: không trừ điểm
        boolean applyPenalty = oldStatus == BookingStatus.ON_THE_WAY
                || isLateScheduledCancellation;

        if (applyPenalty) {

            // Không cho phép ghi đè các action uy tín cũ.
            if (booking.getReputationAction() != null
                    || booking.getReputationProcessedAt() != null) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Đơn đã có lịch sử xử lý điểm uy tín.");
            }

            // AUTH-SERVICE chịu trách nhiệm trừ đúng 5 điểm.
            // bookingId là khóa chống trừ điểm trùng.

            try {
                if (isLateScheduledCancellation) {

                    // SCHEDULED + CONFIRMED, hủy trong 4 giờ
                    authReputationClient
                            .applyScheduledLateCancellationPenalty(
                                    booking.getCustomerId(),
                                    booking.getBookingId(),
                                    internalServiceKey);

                } else {

                    // INSTANT hoặc SCHEDULED đang ON_THE_WAY
                    authReputationClient
                            .applyOnTheWayCancellationPenalty(
                                    booking.getCustomerId(),
                                    booking.getBookingId(),
                                    internalServiceKey);
                }

            } catch (feign.FeignException exception) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Không thể cập nhật điểm uy tín. "
                                + "Vui lòng thử lại. HTTP "
                                + exception.status(),
                        exception);
            }

            booking.setReputationAction(
                    isLateScheduledCancellation
                            ? ReputationAction.SCHEDULED_LATE_CANCEL_PENALTY
                            : ReputationAction.ON_THE_WAY_CANCEL_PENALTY);

            booking.setReputationProcessedAt(now);

        }

        // =====================================================
        // 9. CẬP NHẬT TRẠNG THÁI BOOKING
        // =====================================================
        booking.setStatus(BookingStatus.CANCELLED);
        booking.setCancellationReason("CUSTOMER_CANCELLED");

        Booking savedBooking = bookingNotificationTransactionService
                .saveTerminalWithEvent(
                        booking,
                        "BOOKING_CANCELLED",
                        Map.of(
                                "cancelledBy",
                                "CUSTOMER:" + currentUserId));
        // =====================================================
        // 10. LƯU BOOKING CANCELLATION
        // =====================================================

        String cancellationReason;

        if (oldStatus == BookingStatus.ON_THE_WAY) {

            cancellationReason = "Khách hàng hủy đơn khi người thực hiện "
                    + "đang di chuyển. Trừ 5 điểm uy tín.";

        } else if (isLateScheduledCancellation) {

            cancellationReason = "Khách hàng hủy lịch trong vòng 3 giờ "
                    + "trước thời gian hẹn. Trừ 5 điểm uy tín.";

        } else {

            cancellationReason = "Khách hàng hủy đơn hợp lệ. Không trừ điểm uy tín.";
        }

        BookingCancellation cancellation = BookingCancellation.builder()

                .booking(savedBooking)

                .cancelledBy(
                        "CUSTOMER:" + currentUserId)

                .reason(cancellationReason)

                .cancelledAt(now)

                .build();

        bookingCancellationRepository.save(cancellation);

        // =====================================================
        // 11. LƯU TIMELINE
        // =====================================================

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.CANCELLED,
                "CUSTOMER:" + currentUserId,
                cancellationReason);

        // =====================================================
        // CUSTOMER CANCELLED - REFUND REQUEST OUTBOX
        // =====================================================
        //
        // Chỉ tạo cho SEPAY đã PAID.
        // Enqueue cùng transaction đang lưu Booking.
        //
        // Không gọi PAYMENT-SERVICE trực tiếp tại đây.
        // =====================================================

        bookingRefundOutboxService.enqueue(
                savedBooking,
                "CUSTOMER_CANCELLED");

        // =====================================================
        // 12. TRẢ KẾT QUẢ
        // =====================================================

        return savedBooking;
    }

    /**
     * Provider hủy đơn đặt lịch trước đã xác nhận, khi chưa bắt đầu di chuyển.
     * CONFIRMED -> CANCELLED
     */
    @Transactional
    public Booking providerCancelBooking(
            Long bookingId,
            Long currentUserId,
            String rawReason) {

        if (bookingId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Thiếu mã đơn dịch vụ.");
        }

        if (currentUserId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Bạn cần đăng nhập để hủy đơn.");
        }

        String reason = rawReason == null ? "" : rawReason.trim();

        if (reason.isBlank() || reason.length() > 500) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Vui lòng nhập lý do hủy (tối đa 500 ký tự).");
        }

        Booking booking = bookingRepository
                .findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy đơn dịch vụ: " + bookingId));

        // Chỉ chủ provider của đơn mới được hủy.
        ProviderProfileResponseDTO provider = providerClient.getProvider(booking.getProviderId());

        if (provider == null
                || !currentUserId.equals(provider.getUserId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền hủy đơn dịch vụ này.");
        }

        // Chỉ đơn đặt lịch trước đã xác nhận, chưa đi.
        if (booking.getBookingType() != BookingType.SCHEDULED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Chỉ có thể hủy đơn đặt lịch trước.");
        }

        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Chỉ hủy được khi đơn đã xác nhận và chưa bắt đầu di chuyển.");
        }

        if (bookingCancellationRepository
                .existsByBooking_BookingId(bookingId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn dịch vụ đã có thông tin hủy trước đó.");
        }

        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(BookingStatus.CANCELLED);

        Booking savedBooking = bookingNotificationTransactionService
                .saveTerminalWithEvent(
                        booking,
                        "BOOKING_CANCELLED",
                        Map.of(
                                "cancelledBy", "PROVIDER",
                                "reason", reason));

        bookingCancellationRepository.save(
                BookingCancellation.builder()
                        .booking(savedBooking)
                        .cancelledBy("PROVIDER:" + savedBooking.getProviderId())
                        .reason("Nhà cung cấp hủy lịch hẹn: " + reason)
                        .cancelledAt(LocalDateTime.now())
                        .build());

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.CANCELLED,
                "PROVIDER:" + savedBooking.getProviderId(),
                "Nhà cung cấp hủy lịch hẹn: " + reason);

        // Hoàn tiền nếu là đơn SePay đã thanh toán.
        bookingRefundOutboxService.enqueue(
                savedBooking,
                "PROVIDER_CANCELLED");

        return savedBooking;
    }

    /** Khóa lịch của một Provider trong transaction để tránh xử lý đồng thời. */
    private void lockProviderSchedule(
            Long providerId) {

        if (providerId == null) {

            throw new IllegalArgumentException(
                    "Provider ID không được để trống");
        }

        /*
         * Tự tạo dòng khóa nếu
         * Provider chưa có.
         */
        providerScheduleLockRepository
                .ensureProviderLockExists(
                        providerId);

        /*
         * Khóa dòng Provider cho đến
         * khi transaction kết thúc.
         */
        providerScheduleLockRepository
                .findByProviderIdForUpdate(
                        providerId)

                .orElseThrow(
                        () -> new IllegalStateException(
                                "Không thể khóa lịch của nhà cung cấp"));
    }

    /**
     * Provider phân công nhân viên và
     * bắt đầu xử lý booking.
     * /*
     * Status:
     * INSTANT:
     * CONFIRMED -> ON_THE_WAY khi phân công nhân viên.
     *
     * SCHEDULED:
     * CONFIRMED -> CONFIRMED khi phân công nhân viên.
     */
    @Transactional
    /** Phân công nhân viên và kiểm tra trùng lịch cũng như điều kiện thanh toán. */
    public Booking assignStaff(
            Long bookingId,
            AssignStaffRequestDTO request) {

        Booking booking = getBookingOrThrow(bookingId);

        lockProviderSchedule(booking.getProviderId());

        booking = bookingRepository
                .findByIdForUpdate(bookingId)
                .orElseThrow(
                        () -> new RuntimeException(
                                "Không tìm thấy booking"));
        requirePaymentBeforeExecution(booking);

        if (bookingAssignmentRepository
                .existsByBooking_BookingId(bookingId)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn hàng đã được phân công nhân viên");
        }

        boolean isScheduled = booking.getBookingType() == BookingType.SCHEDULED;

        if (isScheduled) {

            if (booking.getStatus() != BookingStatus.CONFIRMED) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Chỉ có thể phân công nhân viên sau khi "
                                + "nhà cung cấp đã xác nhận đơn dịch vụ.");
            }

            if (booking.getScheduledTime() == null ||
                    booking.getDurationMinutes() == null ||
                    booking.getDurationMinutes() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Thời gian đặt lịch không hợp lệ");
            }

            LocalDateTime startTime = booking.getScheduledTime();

            LocalDateTime endTime = startTime.plusMinutes(booking.getDurationMinutes());

            EmployeeAssignmentStatusDTO employeeStatus = providerClient.getEmployeeScheduledAvailability(
                    booking.getProviderId(),
                    request.getEmployeeId(),
                    startTime.toString(),
                    booking.getDurationMinutes());

            if (employeeStatus == null ||
                    !Boolean.TRUE.equals(employeeStatus.getAssignable())) {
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

            Long conflictCount = bookingAssignmentRepository
                    .existsOverlappingAssignedBooking(
                            request.getEmployeeId(),
                            startTime,
                            endTime,
                            businessTime.toStorageTime(startTime),
                            businessTime.toStorageTime(endTime),
                            activeStatuses.stream()
                                    .map(Enum::name)
                                    .toList());

            if (conflictCount != null && conflictCount > 0) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Nhân viên đã có lịch làm việc trùng thời gian này");
            }

        } else {

            if (booking.getStatus() != BookingStatus.CONFIRMED) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Chỉ có thể phân công nhân viên sau khi "
                                + "nhà cung cấp đã xác nhận đơn dịch vụ.");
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

        BookingAssignment assignment = BookingAssignment.builder()
                .booking(booking)
                .employeeId(request.getEmployeeId())
                .staffUserId(request.getStaffUserId())
                .staffName(request.getStaffName())
                .staffPhone(request.getStaffPhone())
                .status("ASSIGNED")
                .build();

        bookingAssignmentRepository.save(assignment);

        bookingNotificationOutboxService.enqueueStaffAssigned(
                booking,
                request.getStaffUserId());

        // SCHEDULED: chỉ phân công, không bắt đầu di chuyển.
        if (isScheduled) {
            booking.setStatus(BookingStatus.CONFIRMED);

            // Ghi nhận thời gian cập nhật khi phân công nhân viên.
            booking.setUpdatedAt(LocalDateTime.now());

            return bookingRepository.save(booking);
        }

        // INSTANT: phân công xong chuyển ON_THE_WAY.
        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(BookingStatus.ON_THE_WAY);

        Booking savedBooking = bookingRepository.save(booking);

        bookingNotificationOutboxService.enqueueImmediate(
                savedBooking,
                "BOOKING_ON_THE_WAY");

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.ON_THE_WAY,
                "PROVIDER:" + savedBooking.getProviderId(),
                "Nhà cung cấp phân công nhân viên thực hiện đơn");

        return savedBooking;
    }

    /** Kiểm tra nhân viên có xung đột với khung giờ dự kiến hay không. */
    public boolean hasEmployeeScheduleConflict(
            Long employeeId,
            String scheduledTime,
            Integer durationMinutes) {

        if (employeeId == null
                ||
                scheduledTime == null
                ||
                durationMinutes == null
                ||
                durationMinutes <= 0) {

            throw new IllegalArgumentException(
                    "Thông tin kiểm tra lịch hẹn không hợp lệ");
        }

        LocalDateTime startTime = LocalDateTime.parse(
                scheduledTime);

        LocalDateTime endTime = startTime.plusMinutes(
                durationMinutes);

        List<BookingStatus> activeStatuses = List.of(

                BookingStatus.CONFIRMED,

                BookingStatus.ON_THE_WAY,

                BookingStatus.ARRIVAL_CONFIRMING,

                BookingStatus.ARRIVED,

                BookingStatus.IN_PROGRESS,

                BookingStatus.COMPLETION_CONFIRMING);

        Long conflictCount = bookingAssignmentRepository
                .existsOverlappingAssignedBooking(

                        employeeId,

                        startTime,

                        endTime,

                        businessTime.toStorageTime(startTime),

                        businessTime.toStorageTime(endTime),

                        activeStatuses
                                .stream()
                                .map(
                                        Enum::name)
                                .toList());

        return conflictCount != null
                &&
                conflictCount > 0;
    }

    /**
     * Kiểm tra nhân viên đang bận
     * trong các đơn chưa kết thúc.
     */
    /** Trả danh sách nhân viên đang bận theo thời gian được yêu cầu. */
    public List<Long> getBusyEmployeeIds(
            List<Long> employeeIds) {

        if (employeeIds == null
                ||
                employeeIds.isEmpty()) {

            return List.of();
        }

        List<BookingStatus> activeStatuses = List.of(

                BookingStatus.CONFIRMED,

                BookingStatus.ON_THE_WAY,

                BookingStatus.ARRIVAL_CONFIRMING,

                BookingStatus.ARRIVED,

                BookingStatus.IN_PROGRESS,

                BookingStatus.COMPLETION_CONFIRMING);

        return bookingAssignmentRepository
                .findBusyEmployeeIds(

                        employeeIds,

                        activeStatuses);
    }

    // =========================================================
    // DANH SÁCH BOOKING CỦA NHÂN VIÊN
    // =========================================================

    @Transactional(readOnly = true)
    public List<BookingDetailResponse> getStaffBookings(
            Long staffUserId) {

        List<BookingAssignment> assignments = bookingAssignmentRepository
                .findStaffAssignmentsWithBooking(
                        staffUserId);

        List<Booking> bookings = assignments.stream()
                .map(BookingAssignment::getBooking)
                .toList();

        return toResponseList(bookings);
    }

    // =========================================================
    // BẮT ĐẦU DI CHUYỂN
    // =========================================================

    @Transactional
    /** Chuyển Booking sang trạng thái đang trên đường đến. */
    public Booking markArriving(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);
        requirePaymentBeforeExecution(booking);
        if (booking.getStatus() != BookingStatus.CONFIRMED) {
            throw new RuntimeException(
                    "Chỉ có thể chuyển đơn đã xác nhận sang trạng thái đang đến");
        }

        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(BookingStatus.ON_THE_WAY);

        Booking savedBooking = bookingNotificationTransactionService
                .saveWithEventAndCancelReminders(
                        booking,
                        "BOOKING_ON_THE_WAY");

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.ON_THE_WAY,
                "SYSTEM",
                "Người thực hiện bắt đầu di chuyển");

        return savedBooking;
    }

    // =========================================================
    // BÁO ĐÃ ĐẾN
    // =========================================================

    @Transactional
    /** Ghi nhận trạng thái đến nơi theo luồng cũ. */
    public Booking markArrived(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.ON_THE_WAY &&
                booking.getStatus() != BookingStatus.ARRIVAL_CONFIRMING) {
            throw new RuntimeException(
                    "Chỉ có thể báo đã đến khi đơn đang di chuyển hoặc đang chờ xác nhận đã đến");
        }

        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(BookingStatus.ARRIVED);

        Booking savedBooking = bookingNotificationTransactionService
                .saveWithEvent(
                        booking,
                        "BOOKING_ARRIVED");

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.ARRIVED,
                "SYSTEM",
                "Người thực hiện đã đến nơi");

        return savedBooking;
    }

    // =========================================================
    // GỬI XÁC NHẬN ĐÃ ĐẾN
    // =========================================================

    @Transactional
    /** Xác nhận người thực hiện đã đến nơi theo nghiệp vụ hiện tại. */
    public Booking confirmArrival(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.ON_THE_WAY) {
            throw new RuntimeException(
                    "Chỉ đơn đang di chuyển mới được gửi xác nhận đã đến. Status hiện tại: "
                            + booking.getStatus());
        }

        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(BookingStatus.ARRIVAL_CONFIRMING);

        Booking savedBooking = bookingNotificationTransactionService
                .saveWithEvent(
                        booking,
                        "BOOKING_ARRIVAL_CONFIRMING");

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.ARRIVAL_CONFIRMING,
                "SYSTEM",
                "Người thực hiện gửi yêu cầu xác nhận đã đến");

        return savedBooking;
    }

    // =========================================================
    // BẮT ĐẦU THỰC HIỆN
    // =========================================================

    @Transactional
    /** Chuyển sang trạng thái bắt đầu thực hiện dịch vụ. */
    public Booking startBooking(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.ARRIVED) {
            throw new RuntimeException(
                    "Chỉ có thể bắt đầu khi đơn đã ở trạng thái đã đến");
        }

        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(BookingStatus.IN_PROGRESS);

        Booking savedBooking = bookingNotificationTransactionService
                .saveWithEvent(
                        booking,
                        "BOOKING_IN_PROGRESS");

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.IN_PROGRESS,
                "SYSTEM",
                "Người thực hiện bắt đầu dịch vụ");

        return savedBooking;
    }

    // =========================================================
    // UPLOAD ẢNH HOÀN THÀNH
    // =========================================================

    /** Lưu ảnh hoàn thành cho Booking. */
    public Booking uploadCompletionImage(
            Long bookingId,
            MultipartFile image) {

        Booking booking = getBookingOrThrow(
                bookingId);

        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {

            throw new RuntimeException(
                    "Chỉ có thể upload ảnh khi đơn đang thực hiện");
        }

        if (image == null
                ||
                image.isEmpty()) {

            throw new RuntimeException(
                    "Ảnh hoàn thành không được để trống");
        }

        try {

            Path uploadDir = Paths.get(
                    completionUploadDir);

            Files.createDirectories(
                    uploadDir);

            String imageUrl = saveImage(

                    image,

                    uploadDir,

                    "booking_"
                            + bookingId
                            + "_");

            booking.setCompletionImageUrl(
                    imageUrl);

            /*
             * Upload chỉ lưu bằng chứng hoàn thành.
             * Booking vẫn IN_PROGRESS.
             */
            return bookingRepository.save(
                    booking);

        } catch (IOException exception) {

            throw new RuntimeException(
                    "Upload ảnh hoàn thành thất bại",
                    exception);
        }
    }

    // =========================================================
    // PROVIDER YÊU CẦU KHÁCH XÁC NHẬN HOÀN THÀNH
    // =========================================================

    @Transactional
    /** Gửi yêu cầu khách xác nhận hoàn thành. */
    public Booking requestCompletion(
            Long bookingId,
            String authorization) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {
            throw new RuntimeException(
                    "Chỉ có thể gửi yêu cầu hoàn thành khi đơn đang thực hiện");
        }

        if (booking.getCompletionImageUrl() == null ||
                booking.getCompletionImageUrl().isBlank()) {
            throw new RuntimeException(
                    "Vui lòng upload ảnh nghiệm thu trước");
        }

        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(BookingStatus.COMPLETION_CONFIRMING);

        Booking savedBooking = bookingNotificationTransactionService
                .saveWithEvent(
                        booking,
                        "BOOKING_COMPLETION_CONFIRMING");

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.COMPLETION_CONFIRMING,
                "SYSTEM",
                "Người thực hiện gửi yêu cầu nghiệm thu dịch vụ");

        try {

            mapClient.stopTracking(bookingId, authorization);

            System.out.println(
                    "STOP-TRACKING success bookingId=" + bookingId);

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

    @Transactional
    /** Gửi yêu cầu hoàn thành kèm ảnh nghiệm thu và thông tin nhân viên. */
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

        if (images == null || images.isEmpty()) {
            throw new RuntimeException(
                    "Vui lòng tải ít nhất 1 ảnh nghiệm thu");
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
                        bookingId + "_" + staffId + "_" + index + "_");

                BookingProofImage proof = BookingProofImage.builder()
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
                        "Vui lòng tải ít nhất 1 ảnh nghiệm thu hợp lệ");
            }

            booking.setCompletionImageUrl(firstImageUrl);

            BookingStatus oldStatus = booking.getStatus();

            booking.setStatus(BookingStatus.COMPLETION_CONFIRMING);

            Booking savedBooking = bookingNotificationTransactionService
                    .saveWithEvent(
                            booking,
                            "BOOKING_COMPLETION_CONFIRMING");

            saveBookingStatusHistory(
                    savedBooking,
                    oldStatus,
                    BookingStatus.COMPLETION_CONFIRMING,
                    "USER:" + staffId,
                    "Người thực hiện gửi ảnh và yêu cầu nghiệm thu");

            try {

                mapClient.stopTracking(bookingId, authorization);

                System.out.println(
                        "STOP-TRACKING success bookingId=" + bookingId);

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

    @Transactional
    public Booking customerConfirmComplete(
            Long bookingId) {

        Booking booking = bookingRepository
                .findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy Booking."));

        // =====================================================
        // KIỂM TRA QUYỀN XÁC NHẬN HOÀN THÀNH
        // =====================================================

        Long currentUserId = currentUserService.getCurrentUserId();

        if (currentUserId == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập để xác nhận hoàn thành.");
        }

        if (!currentUserId.equals(booking.getCustomerId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền xác nhận hoàn thành đơn này.");
        }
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

        if (booking.getStatus() == BookingStatus.COMPLETED) {

            bookingNotificationOutboxService
                    .enqueueActionCompleted(

                            booking,

                            "BOOKING_COMPLETION_CONFIRMING",

                            "CONFIRM_COMPLETION");

            /*
             * Giữ nguyên behavior cũ:
             *
             * completeAndSyncStatistics() tự xử lý trường hợp
             * booking đã COMPLETED.
             */
            return completeAndSyncStatistics(
                    booking);
        }

        // =====================================================
        // 2. KIỂM TRA TRẠNG THÁI
        // =====================================================

        if (booking.getStatus() != BookingStatus.COMPLETION_CONFIRMING) {

            throw new RuntimeException(
                    "Chỉ đơn đang chờ khách xác nhận mới được hoàn thành");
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

                        "CONFIRM_COMPLETION");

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
                booking);
    }

    // =========================================================
    // TƯƠNG THÍCH API CŨ
    // =========================================================

    @Transactional
    /** Điểm gọi tương thích với luồng xác nhận hoàn thành cũ. */
    public Booking confirmCompletion(
            Long bookingId) {

        return customerConfirmComplete(
                bookingId);
    }

    // =========================================================
    // HOÀN THÀNH BOOKING KÈM ẢNH
    // =========================================================
    @Transactional
    public Booking completeBooking(
            Long bookingId,
            MultipartFile image) {

        Booking booking = bookingRepository
                .findByIdForUpdate(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy Booking."));

        if (booking.getStatus() != BookingStatus.IN_PROGRESS
                &&
                booking.getStatus() != BookingStatus.COMPLETION_CONFIRMING) {

            throw new RuntimeException(
                    "Trạng thái hiện tại không thể xác nhận hoàn thành: "
                            + booking.getStatus());
        }

        if (image == null
                ||
                image.isEmpty()) {

            throw new RuntimeException(
                    "Vui lòng tải ảnh nghiệm thu");
        }

        try {

            Path uploadDir = Paths.get(
                    completedUploadDir);

            Files.createDirectories(
                    uploadDir);

            String imageUrl = saveImage(

                    image,

                    uploadDir,

                    "booking_"
                            + bookingId
                            + "_");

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
    // TIMELINE - CHUYỂN STATUS LOG -> DTO
    // =========================================================

    /** Chuyển bản ghi trạng thái sang DTO hiển thị. */
    private BookingStatusHistoryDTO toStatusHistoryDTO(
            BookingStatusLog log) {

        String oldStatus = log.getOldStatus();
        String newStatus = log.getNewStatus();

        String eventType = resolveHistoryEventType(log);

        return BookingStatusHistoryDTO.builder()
                .id(log.getLogId())
                .oldStatus(oldStatus)
                .newStatus(newStatus)
                .eventType(eventType)
                .description(
                        resolveHistoryDescription(eventType))
                .changedAt(log.getChangedAt())
                .build();
    }

    // =========================================================
    // XÁC ĐỊNH LOẠI SỰ KIỆN
    // =========================================================

    /** Xác định loại sự kiện từ lịch sử trạng thái. */
    private String resolveHistoryEventType(
            BookingStatusLog log) {

        String oldStatus = log.getOldStatus();
        String newStatus = log.getNewStatus();

        String note = log.getNote() == null
                ? ""
                : log.getNote().toLowerCase(
                        java.util.Locale.ROOT);

        // =========================================
        // TRƯỜNG HỢP KHÔNG ĐỔI TRẠNG THÁI
        // =========================================

        if (oldStatus != null
                && oldStatus.equals(newStatus)) {

            if ("ARRIVAL_CONFIRMING".equals(newStatus)) {

                if (note.contains("xác nhận đã gặp")
                        || note.contains("xác nhận gặp")) {
                    return "CUSTOMER_MET_CONFIRMED";
                }

                if (note.contains("chưa gặp")
                        || note.contains("không gặp")) {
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

            case "PENDING_PAYMENT" ->
                "BOOKING_PAYMENT_PENDING";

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

    /** Tạo mô tả cho sự kiện lịch sử trạng thái. */
    private String resolveHistoryDescription(
            String eventType) {

        return switch (eventType) {

            case "BOOKING_PAYMENT_PENDING" ->
                "Bạn đã tạo yêu cầu thanh toán SePay. "
                        + "Đơn sẽ được gửi đến nhà cung cấp "
                        + "sau khi thanh toán thành công.";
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
            Booking booking) {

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

        return toResponse(
                booking,
                new HashMap<>(),
                new HashMap<>(),
                new HashMap<>(),
                arrival,
                proofImageUrls);
    }

    private List<BookingDetailResponse> toResponseList(
            List<Booking> bookings) {

        if (bookings.isEmpty()) {
            return List.of();
        }

        Map<Long, ProviderProfileResponseDTO> providers = new HashMap<>();

        Map<Long, ServiceResponseDTO> services = new HashMap<>();

        Map<Long, Optional<CustomerReputationResponseDTO>> reputations = new HashMap<>();

        List<BookingDetailResponse> result = new ArrayList<>(bookings.size());

        final int batchSize = 50;

        for (int start = 0; start < bookings.size(); start += batchSize) {

            int end = Math.min(
                    start + batchSize,
                    bookings.size());

            List<Booking> batch = bookings.subList(start, end);

            List<Long> bookingIds = batch.stream()
                    .map(Booking::getBookingId)
                    .distinct()
                    .toList();

            Map<Long, BookingArrival> arrivals = new HashMap<>();

            for (BookingArrival arrival : bookingArrivalRepository
                    .findByBooking_BookingIdIn(bookingIds)) {

                arrivals.put(
                        arrival.getBooking().getBookingId(),
                        arrival);
            }

            Map<Long, List<String>> proofImages = new HashMap<>();

            for (BookingProofImage proof : bookingProofImageRepository
                    .findByBooking_BookingIdIn(bookingIds)) {

                proofImages.computeIfAbsent(
                        proof.getBooking().getBookingId(),
                        id -> new ArrayList<>()).add(proof.getImageUrl());
            }

            for (Booking booking : batch) {

                Long bookingId = booking.getBookingId();

                result.add(
                        toResponse(
                                booking,
                                providers,
                                services,
                                reputations,
                                arrivals.get(bookingId),
                                proofImages.getOrDefault(
                                        bookingId,
                                        List.of())));
            }
        }

        return List.copyOf(result);
    }

    private BookingDetailResponse toResponse(
            Booking booking,
            Map<Long, ProviderProfileResponseDTO> providers,
            Map<Long, ServiceResponseDTO> services,
            Map<Long, Optional<CustomerReputationResponseDTO>> reputations,
            BookingArrival arrival,
            List<String> proofImageUrls) {
        ProviderProfileResponseDTO provider = providers.computeIfAbsent(
                booking.getProviderId(), providerClient::getProvider);

        ServiceResponseDTO service = services.computeIfAbsent(
                booking.getServiceId(), serviceClient::getService);

        BookingAssignment assignment = booking.getAssignments() != null
                &&
                !booking.getAssignments()
                        .isEmpty()

                                ? booking.getAssignments()
                                        .get(0)

                                : null;

        ComplaintBookingResponse complaintInfo;

        try {

            complaintInfo = complaintClient
                    .getComplaintByBooking(
                            booking.getBookingId());

        } catch (Exception exception) {

            complaintInfo = null;
        }

        CustomerReputationResponseDTO customerReputation = reputations
                .computeIfAbsent(booking.getCustomerId(), customerId -> {
                    try {
                        return java.util.Optional.ofNullable(
                                authReputationClient.getReputation(customerId));
                    } catch (Exception exception) {
                        return java.util.Optional.empty();
                    }
                })
                .orElse(null);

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

                .customerLatitude(customerLocation != null
                        ? customerLocation.getY()
                        : null)

                .customerLongitude(customerLocation != null
                        ? customerLocation.getX()
                        : null)

                .note(booking.getNote())

                .basePrice(booking.getBasePrice())

                .hasDiscount(booking.getHasDiscount())

                .discountScope(booking.getDiscountScope())

                .discountType(booking.getDiscountType())

                .discountValue(booking.getDiscountValue())

                .discountAmount(booking.getDiscountAmount())

                .finalPrice(booking.getFinalPrice())

                .extraFee(booking.getExtraFee())

                .totalPrice(booking.getTotalPrice())

                // =========================================
                // PROVIDER
                // =========================================

                .providerId(
                        provider.getProfileId())

                .providerUserId(
                        provider.getUserId())

                .providerType(
                        provider.getProviderType())

                .providerName(
                        provider.getShopName())

                .providerAvatar(
                        provider.getAvatarUrl())

                .providerPhone(
                        provider.getShopPhone())

                // =========================================
                // SERVICE
                // =========================================

                .serviceId(
                        service.getServiceId())

                .serviceName(
                        service.getName())

                .serviceImage(
                        service.getImageUrl())

                // =========================================
                // PACKAGE
                // =========================================

                .packageId(
                        booking.getPackageId())

                .packageName(
                        booking.getPackageName())

                // =========================================
                // CUSTOMER
                // =========================================

                .customerId(
                        booking.getCustomerId())

                .customerName(
                        booking.getCustomerName())

                .customerPhone(
                        booking.getCustomerPhone())

                .customerReputationScore(
                        customerReputation != null

                                ? customerReputation
                                        .getReputationScore()

                                : null)

                .customerCodAllowed(
                        customerReputation != null

                                ? customerReputation
                                        .getCodAllowed()

                                : null)

                .customerBookingBlocked(
                        customerReputation != null

                                ? customerReputation
                                        .getBookingBlocked()

                                : null)

                .customerBookingBlockedUntil(
                        customerReputation != null

                                ? customerReputation
                                        .getBookingBlockedUntil()

                                : null)

                .createdAt(booking.getCreatedAt())

                .updatedAt(booking.getUpdatedAt())

                .pendingAt(booking.getPendingAt())

                .responseDeadline(booking.getResponseDeadline())

                .cancellationReason(booking.getCancellationReason())

                .completedAt(booking.getCompletedAt())

                // =========================================
                // PAYMENT / SERVICE INFO
                // =========================================

                .paymentMethod(booking.getPaymentMethod())

                .serviceCategoryName(booking.getServiceCategoryName())

                .durationMinutes(booking.getDurationMinutes())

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

                .proofImageUrls(
                        proofImageUrls)

                // =========================================
                // KHIẾU NẠI
                // =========================================

                .hasComplaint(
                        complaintInfo != null
                                &&
                                Boolean.TRUE.equals(
                                        complaintInfo
                                                .getHasComplaint()))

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
                                &&
                                arrival.getReportedLatitude() != null

                                        ? arrival
                                                .getReportedLatitude()
                                                .doubleValue()

                                        : null)

                .arrivalLongitude(
                        arrival != null
                                &&
                                arrival.getReportedLongitude() != null

                                        ? arrival
                                                .getReportedLongitude()
                                                .doubleValue()

                                        : null)

                .arrivalDistanceMeters(
                        arrival != null
                                &&
                                arrival.getDistanceMeters() != null

                                        ? arrival
                                                .getDistanceMeters()
                                                .doubleValue()

                                        : null)

                .arrivalGpsAccuracyMeters(
                        arrival != null
                                &&
                                arrival.getGpsAccuracyMeters() != null

                                        ? arrival
                                                .getGpsAccuracyMeters()
                                                .doubleValue()

                                        : null)

                .customerMetConfirmed(
                        arrival != null
                                &&
                                Boolean.TRUE.equals(
                                        arrival
                                                .getCustomerMetConfirmed()))

                .staffReportedNotMet(
                        arrival != null
                                &&
                                Boolean.TRUE.equals(
                                        arrival
                                                .getStaffReportedNotMet()))

                .customerMetConfirmedAt(
                        arrival != null

                                ? arrival
                                        .getCustomerMetConfirmedAt()

                                : null)

                .staffReportedNotMetAt(
                        arrival != null

                                ? arrival
                                        .getStaffReportedNotMetAt()

                                : null)

                .serviceStartedAt(
                        arrival != null

                                ? arrival
                                        .getServiceStartedAt()

                                : null)

                // =========================================
                // KHÁCH KHÔNG TIẾP NHẬN DỊCH VỤ
                // =========================================

                .noShowResult(
                        arrival != null
                                &&
                                arrival.getNoShowResult() != null

                                        ? arrival
                                                .getNoShowResult()
                                                .name()

                                        : null)

                .noShowProcessedAt(
                        arrival != null

                                ? arrival
                                        .getNoShowProcessedAt()

                                : null)

                .customerCancelReported(
                        arrival != null
                                &&
                                Boolean.TRUE.equals(
                                        arrival
                                                .getCustomerCancelReported()))

                .customerCancelReportedAt(
                        arrival != null

                                ? arrival
                                        .getCustomerCancelReportedAt()

                                : null)

                .customerCancelReportedBy(
                        arrival != null

                                ? arrival
                                        .getCustomerCancelReportedBy()

                                : null)

                .customerCancelConfirmed(
                        arrival != null
                                &&
                                Boolean.TRUE.equals(
                                        arrival
                                                .getCustomerCancelConfirmed()))

                .customerCancelConfirmedAt(
                        arrival != null

                                ? arrival
                                        .getCustomerCancelConfirmedAt()

                                : null)

                .build();
    }

    // =========================================================
    // LẤY BOOKING
    // =========================================================

    /** Lấy Booking hoặc ném lỗi nếu không tồn tại. */
    private Booking getBookingOrThrow(
            Long bookingId) {

        return bookingRepository
                .findById(
                        bookingId)

                .orElseThrow(
                        () -> new RuntimeException(
                                "Không tìm thấy booking"));
    }

    // =========================================================
    // XÁC NHẬN THANH TOÁN TIỀN MẶT KHI HOÀN THÀNH
    // =========================================================

    private void confirmCashPaymentOnCompletion(
            Booking booking) {

        // =====================================================
        // 1. CHỈ ÁP DỤNG CHO CASH
        // =====================================================

        if (!"CASH".equalsIgnoreCase(
                booking.getPaymentMethod())) {

            return;
        }

        // =====================================================
        // 2. VALIDATE PAYMENT STATUS
        // =====================================================

        PaymentStatus currentStatus = booking.getPaymentStatus();

        if (currentStatus != PaymentStatus.UNPAID
                && currentStatus != PaymentStatus.PAID) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Trạng thái thanh toán tiền mặt không hợp lệ.");
        }

        // =====================================================
        // 3. CONFIRM PAYMENT IN PAYMENT SERVICE
        // =====================================================

        try {

            paymentServiceClient.confirmCashPayment(
                    booking.getBookingId(),
                    paymentInternalServiceKey);

        } catch (feign.FeignException exception) {

            System.err.println(
                    "CONFIRM CASH PAYMENT FAILED"
                            + " | bookingId="
                            + booking.getBookingId()
                            + " | status="
                            + exception.status());

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Không thể cập nhật thanh toán tiền mặt. "
                            + "Vui lòng thử lại.",
                    exception);
        }

        // =====================================================
        // 4. UPDATE BOOKING PAYMENT STATUS
        // =====================================================

        booking.setPaymentStatus(PaymentStatus.PAID);

        System.out.println(
                "CONFIRM CASH PAYMENT SUCCESS"
                        + " | bookingId="
                        + booking.getBookingId());
    }

    // =========================================================
    // HOÀN THÀNH BOOKING VÀ ĐỒNG BỘ THỐNG KÊ
    // =========================================================

    /** Hoàn tất Booking và cập nhật số liệu thống kê. */
    private Booking completeAndSyncStatistics(
            Booking booking) {

        // Retry an toàn nếu Booking đã hoàn thành.
        if (booking.getStatus() == BookingStatus.COMPLETED) {

            processCompletedReputation(booking);

            syncBookingCompletedStatistics(booking);

            syncProviderBookingCompletedStatistics(booking);

            bookingPayoutOutboxService.enqueue(booking);

            return booking;
        }

        BookingStatus oldStatus = booking.getStatus();

        // Xác nhận thanh toán nếu Booking sử dụng CASH.
        confirmCashPaymentOnCompletion(booking);

        booking.setStatus(BookingStatus.COMPLETED);

        if (booking.getCompletedAt() == null) {
            booking.setCompletedAt(LocalDateTime.now());
        }

        Booking savedBooking = bookingNotificationTransactionService
                .saveTerminalWithEvent(
                        booking,
                        "BOOKING_COMPLETED");

        saveBookingStatusHistory(
                savedBooking,
                oldStatus,
                BookingStatus.COMPLETED,
                "SYSTEM",
                "Dịch vụ đã được xác nhận hoàn thành");

        // Giữ nguyên nghiệp vụ cộng điểm uy tín.
        processCompletedReputation(savedBooking);

        // Giữ nguyên thống kê Service.
        syncBookingCompletedStatistics(savedBooking);

        // Giữ nguyên thống kê Provider.
        syncProviderBookingCompletedStatistics(savedBooking);

        // Ghi yêu cầu trả tiền cho provider thông qua payout outbox.
        bookingPayoutOutboxService.enqueue(savedBooking);

        return savedBooking;
    }

    // =========================================================
    // ĐỒNG BỘ THỐNG KÊ DỊCH VỤ
    // =========================================================

    /** Đồng bộ thống kê hoàn thành sang hệ thống liên quan. */
    private void syncBookingCompletedStatistics(
            Booking booking) {

        try {

            serviceClient.recordBookingCompleted(

                    BookingCompletedStatisticsRequest
                            .builder()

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

                    InteractionSignalRequestDTO
                            .builder()

                            .source(
                                    "BOOKING")

                            .count(
                                    1)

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

    /** Lưu tệp ảnh lên hệ thống tập tin và trả đường dẫn. */
    private String saveImage(
            MultipartFile image,
            Path uploadDir,
            String prefix)
            throws IOException {

        String originalName = image.getOriginalFilename();

        String extension = ".jpg";

        if (originalName != null
                &&
                originalName.contains(".")) {

            extension = originalName.substring(
                    originalName
                            .lastIndexOf("."));
        }

        String fileName = prefix
                +
                UUID.randomUUID()
                +
                extension;

        Path filePath = uploadDir.resolve(
                fileName);

        Files.copy(

                image.getInputStream(),

                filePath,

                StandardCopyOption.REPLACE_EXISTING);

        return "/"
                +
                uploadDir
                        .toString()
                        .replace(
                                "\\",
                                "/")
                +
                "/"
                +
                fileName;
    }

    // =========================================================
    // LẤY BOOKING PHỤC VỤ ĐÁNH GIÁ NHÂN VIÊN
    // =========================================================

    public List<BookingReviewInfoResponseDTO> getStaffReviewBookings(
            Long staffUserId) {

        List<BookingAssignment> assignments = bookingAssignmentRepository
                .findByStaffUserIdOrderByAssignedAtDesc(
                        staffUserId);

        return assignments
                .stream()

                .map(
                        BookingAssignment::getBooking)

                .filter(
                        booking -> booking.getStatus() == BookingStatus.COMPLETED)

                .map(
                        booking -> {

                            ProviderProfileResponseDTO provider = providerClient.getProvider(
                                    booking.getProviderId());

                            ServiceResponseDTO service = serviceClient.getService(
                                    booking.getServiceId());

                            BookingAssignment assignment = booking.getAssignments() != null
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
                                                    .getBookingId())

                                    .customerId(
                                            booking
                                                    .getCustomerId())

                                    .customerName(
                                            booking
                                                    .getCustomerName())

                                    .providerId(
                                            booking
                                                    .getProviderId())

                                    .providerName(
                                            provider != null

                                                    ? provider
                                                            .getShopName()

                                                    : null)

                                    .staffUserId(
                                            assignment != null

                                                    ? assignment
                                                            .getStaffUserId()

                                                    : staffUserId)

                                    .serviceId(
                                            booking
                                                    .getServiceId())

                                    .serviceName(
                                            service != null

                                                    ? service
                                                            .getName()

                                                    : booking
                                                            .getServiceName())

                                    .serviceImage(
                                            service != null

                                                    ? service
                                                            .getImageUrl()

                                                    : null)

                                    .packageId(
                                            booking
                                                    .getPackageId())

                                    .packageName(
                                            booking
                                                    .getPackageName())

                                    .status(
                                            booking
                                                    .getStatus()
                                                    .name())

                                    .build();
                        })

                .toList();
    }

    // =========================================================
    // ĐỒNG BỘ THỐNG KÊ PROVIDER
    // =========================================================

    /** Đồng bộ số Booking hoàn thành sang Provider Service. */
    private void syncProviderBookingCompletedStatistics(
            Booking booking) {

        BookingAssignment assignment = bookingAssignmentRepository
                .findTopByBooking_BookingIdOrderByAssignedAtDesc(
                        booking.getBookingId())

                .orElse(
                        null);

        Long employeeId = assignment != null

                ? assignment.getEmployeeId()

                : null;

        try {

            providerClient.recordBookingCompleted(

                    ProviderBookingCompletedRequest
                            .builder()

                            .bookingId(
                                    booking.getBookingId())

                            .providerId(
                                    booking.getProviderId())

                            .employeeId(
                                    employeeId)

                            .commissionBase(
                                    booking.getFinalPrice())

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

            CustomerReputationResponseDTO reputation = authReputationClient
                    .getReputation(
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

    /** Xử lý điểm uy tín sau khi Booking hoàn thành. */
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

            authReputationClient
                    .applyCompletedReward(
                            booking.getCustomerId());

            booking.setReputationAction(
                    ReputationAction.COMPLETED_REWARD);

            booking.setReputationProcessedAt(
                    LocalDateTime.now());

            bookingRepository.save(
                    booking);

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

    /** Chuẩn hóa phương thức thanh toán sang giá trị Payment Service sử dụng. */
    private String mapPaymentMethod(
            String bookingPaymentMethod) {

        if (bookingPaymentMethod == null
                ||
                bookingPaymentMethod
                        .isBlank()) {

            throw new IllegalArgumentException(
                    "Phương thức thanh toán không được để trống");
        }

        return switch (bookingPaymentMethod
                .trim()
                .toLowerCase()) {

            case "cod",
                    "cash" ->
                "CASH";

            case "bank",
                    "bank_transfer",
                    "sepay" ->
                "SEPAY";

            default ->
                throw new IllegalArgumentException(
                        "Phương thức thanh toán chưa được hỗ trợ: "
                                + bookingPaymentMethod);
        };
    }

    // =========================================================
    // GHI LỊCH SỬ CHUYỂN TRẠNG THÁI BOOKING
    // =========================================================

    /** Ghi dòng lịch sử chuyển trạng thái Booking. */
    private void saveBookingStatusHistory(
            Booking booking,
            BookingStatus oldStatus,
            BookingStatus newStatus,
            String changedBy,
            String note) {

        if (booking == null || booking.getBookingId() == null) {
            throw new IllegalArgumentException(
                    "Booking chưa được lưu");
        }

        if (newStatus == null) {
            throw new IllegalArgumentException(
                    "Trạng thái mới không được để trống");
        }

        // Không ghi log nếu trạng thái không thay đổi
        if (oldStatus == newStatus) {
            return;
        }

        BookingStatusLog statusLog = BookingStatusLog.builder()
                .booking(booking)
                .oldStatus(
                        oldStatus == null
                                ? null
                                : oldStatus.name())
                .newStatus(newStatus.name())
                .changedBy(
                        changedBy == null || changedBy.isBlank()
                                ? "SYSTEM"
                                : changedBy)
                .note(note)
                .changedAt(LocalDateTime.now())
                .build();

        bookingStatusLogRepository.save(statusLog);
    }

    /** Chặn thực hiện dịch vụ nếu điều kiện thanh toán chưa đạt. */
    private void requirePaymentBeforeExecution(
            Booking booking) {

        if (booking == null) {
            throw new IllegalArgumentException(
                    "Booking không hợp lệ");
        }

        String paymentMethod = booking.getPaymentMethod();

        boolean isSepay = "SEPAY".equalsIgnoreCase(paymentMethod)
                || "BANK".equalsIgnoreCase(paymentMethod)
                || "BANK_TRANSFER".equalsIgnoreCase(paymentMethod);

        // CASH không yêu cầu thanh toán trước.
        if (!isSepay) {
            return;
        }

        if (booking.getPaymentStatus() != PaymentStatus.PAID) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Đơn thanh toán SePay chưa được ghi nhận PAID. "
                            + "Không thể bắt đầu thực hiện dịch vụ.");
        }
    }

    /** Đếm số Booking hoàn thành của Provider để hiển thị công khai. */
    public long getPublicCompletedBookingCount(Long providerId) {
        return bookingRepository.countByProviderIdAndStatus(
                providerId,
                BookingStatus.COMPLETED);
    }

    public ProviderLateCancelEligibilityDTO checkProviderLateCancellation(
            Long bookingId,
            Long currentUserId) {
        Booking booking = bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy booking"));

        if (currentUserId == null || !currentUserId.equals(booking.getCustomerId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không phải khách hàng của booking");
        }

        BookingArrival arrival = bookingArrivalRepository
                .findByBooking_BookingId(bookingId)
                .orElse(null);

        boolean eligible = bookingProviderLatePolicy.canCancel(
                booking, arrival, LocalDateTime.now());

        LocalDateTime deadline = booking.getScheduledTime() == null
                ? null
                : businessTime.toStorageTime(booking.getScheduledTime())
                        .plusMinutes(providerLateMinutes);

        return new ProviderLateCancelEligibilityDTO(
                eligible,
                booking.getScheduledTime(),
                deadline,
                arrival == null ? null : arrival.getReportedAt(),
                eligible
                        ? "Bạn có thể hủy miễn phạt vì provider đến trễ."
                        : "Chưa đủ điều kiện hủy miễn phạt vì đến trễ.");
    }

    @Transactional(readOnly = true)
    public BookingHistoryPageResponse getCustomerBookingsPage(
            Long customerId,
            int page,
            int size) {

        if (customerId == null || customerId <= 0) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Customer ID không hợp lệ.");
        }

        if (page < 0 || size < 1 || size > 50) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tham số phân trang không hợp lệ.");
        }

        Page<Booking> bookingPage = bookingRepository.findCustomerBookingsPage(
                customerId,
                PageRequest.of(page, size));

        List<BookingDetailResponse> content = toResponseList(
                bookingPage.getContent());

        return new BookingHistoryPageResponse(
                content,
                bookingPage.getNumber(),
                bookingPage.getSize(),
                bookingPage.getTotalElements(),
                bookingPage.getTotalPages(),
                bookingPage.hasNext());
    }

    @Transactional(readOnly = true)
    public List<BookingRecommendationDTO> getCompletedBookingsForRecommendation(
            Long customerId) {

        List<ServiceBookingCountDTO> rows = bookingRepository.countCustomerBookingsByService(
                customerId,
                BookingStatus.COMPLETED);

        return rows.stream()
                .map(row -> BookingRecommendationDTO.builder()
                        .serviceId(
                                row.serviceId())
                        .completedCount(
                                row.bookingCount())
                        .build())
                .toList();
    }

}
