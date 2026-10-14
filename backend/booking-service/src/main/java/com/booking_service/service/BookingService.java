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
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

import com.booking_service.client.AuthReputationClient;
import com.booking_service.client.ComplaintClient;
import com.booking_service.client.PaymentServiceClient;
import com.booking_service.client.ProviderClient;
import com.booking_service.client.RecommendationClient;
import com.booking_service.client.ServiceClient;
import com.booking_service.client.MapClient;
import com.booking_service.dto.AssignStaffRequestDTO;
import com.booking_service.dto.BookingDetailResponse;
import com.booking_service.dto.BookingRecommendationDTO;
import com.booking_service.dto.BookingReviewInfoResponseDTO;
import com.booking_service.dto.ComplaintBookingResponse;
import com.booking_service.dto.CreateBookingRequestDTO;
import com.booking_service.dto.InteractionSignalRequestDTO;
import com.booking_service.dto.ProviderProfileResponseDTO;
import com.booking_service.dto.ServiceResponseDTO;
import com.booking_service.dto.client.BookingCompletedStatisticsRequest;
import com.booking_service.dto.client.ProviderBookingCompletedRequest;
import com.booking_service.dto.payment.CreatePaymentRequestDTO;
import com.booking_service.dto.payment.PaymentDetailResponseDTO;
import com.booking_service.dto.payment.PaymentQrResponseDTO;
import com.booking_service.dto.reputation.CustomerReputationResponseDTO;
import com.booking_service.dto.EmployeeAssignmentStatusDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingArrival;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingProofImage;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.PaymentStatus;
import com.booking_service.entity.ReputationAction;
import com.booking_service.entity.BookingType;
import com.booking_service.entity.ProviderScheduleLock;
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

    /**
     * Khách hàng tạo booking mới
     * Status mặc định: PENDING
     **/
    public Booking createBooking(
            CreateBookingRequestDTO request) {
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

        // Kiểm tra lịch hoạt động khi khách đặt lịch trước
        BookingType bookingType = request.getBookingType() != null
                ? request.getBookingType()
                : BookingType.INSTANT;

        if (bookingType == BookingType.SCHEDULED) {

        if (request.getScheduledTime() == null
                || request.getDurationMinutes() == null
                || request.getDurationMinutes() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Thời gian đặt lịch không hợp lệ");
        }

        ProviderProfileResponseDTO provider =
                providerClient.getProvider(request.getProviderId());

        if (provider == null) {
                throw new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy nhà cung cấp");
        }

        if (!"ACTIVE".equalsIgnoreCase(provider.getStatus())
                || !Boolean.TRUE.equals(provider.getIsOpen())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Nhà cung cấp đang tạm ngừng nhận đơn");
        }

        if ("ORGANIZATION".equalsIgnoreCase(provider.getProviderType())) {

                Boolean available = providerClient.checkScheduledAvailability(
                        provider.getUserId(),
                        request.getScheduledTime().toString(),
                        request.getDurationMinutes()
                );

                if (!Boolean.TRUE.equals(available)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Thời gian đặt lịch nằm ngoài lịch hoạt động của nhà cung cấp");
                }
        }
        }

        Point customerLocation = geometryFactory.createPoint(
                new Coordinate(
                        request.getLongitude(),
                        request.getLatitude()));

        customerLocation.setSRID(4326);

        Booking booking = Booking.builder()
                .customerId(request.getCustomerId())
                .customerName(request.getCustomerName())
                .customerPhone(request.getCustomerPhone())
                .providerId(request.getProviderId())
                .bookingType(
                        request.getBookingType() != null
                                ? request.getBookingType()
                                : BookingType.INSTANT)
                .serviceId(request.getServiceId())
                .packageId(request.getPackageId())
                .serviceName(request.getServiceName())
                .packageName(request.getPackageName())
                .scheduledTime(request.getScheduledTime())
                .customerLocation(customerLocation)
                .note(request.getNote())
                .basePrice(request.getBasePrice())
                .hasDiscount(Boolean.TRUE.equals(
                        request.getHasDiscount()))
                .discountScope(request.getDiscountScope())
                .discountType(request.getDiscountType())
                .discountValue(request.getDiscountValue())
                .discountAmount(request.getDiscountAmount())
                .finalPrice(request.getFinalPrice())
                .extraFee(request.getExtraFee())
                .totalPrice(request.getTotalPrice())
                .paymentMethod(request.getPaymentMethod())
                .serviceCategoryName(request.getServiceCategoryName())
                .durationMinutes(request.getDurationMinutes())
                .status(BookingStatus.PENDING)
                .paymentStatus(PaymentStatus.UNPAID)
                .build();

        Booking savedBooking = bookingRepository.save(booking);

        CreatePaymentRequestDTO paymentRequest = CreatePaymentRequestDTO.builder()
                .bookingId(savedBooking.getBookingId())
                .customerId(savedBooking.getCustomerId())
                .providerId(savedBooking.getProviderId())
                .amount(savedBooking.getTotalPrice())
                .paymentMethod(mapPaymentMethod(savedBooking.getPaymentMethod()))
                .build();

        try {

            System.out.println("========== SEND PAYMENT ==========");
            System.out.println(paymentRequest);
            System.out.println("==================================");

            paymentServiceClient.createPayment(paymentRequest);
        } catch (Exception e) {
            System.err.println(
                    "========== CREATE PAYMENT FAILED ==========");
            e.printStackTrace();
        }

        return savedBooking;
    }

    /**
     * Lấy chi tiết booking
     **/
    public BookingDetailResponse getBookingDetail(Long bookingId) {
        Booking booking = getBookingOrThrow(bookingId);
        return toResponse(booking);
    }

    /**
     * Lấy thông tin thanh toán theo bookingId
     */
    public PaymentDetailResponseDTO getPaymentByBookingId(
            Long bookingId) {
        // Kiểm tra booking có tồn tại trong Booking Service
        getBookingOrThrow(bookingId);
        // Gọi Payment Service qua OpenFeign
        return paymentServiceClient.getPaymentByBookingId(
                bookingId);
    }

    public PaymentQrResponseDTO getPaymentQrByBookingId(
            Long bookingId) {
        getBookingOrThrow(bookingId);
        return paymentServiceClient.getPaymentQrByBookingId(
                bookingId);
    }

    /**
     * Payment Service cập nhật trạng thái thanh toán của Booking.
     *
     * Có tính idempotent:
     * nếu trạng thái hiện tại đã giống trạng thái mới thì không lưu lại.
     */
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

    /**
     * Giữ lại method cũ để luồng webhook PAID hiện tại
     * không bị ảnh hưởng.
     */
    public Booking markPaymentPaid(Long bookingId) {
        return updatePaymentStatus(
                bookingId,
                PaymentStatus.PAID);
    }

    /**
     * Lấy danh sách booking của khách hàng
     **/
    public List<BookingDetailResponse> getCustomerBookings(Long customerId) {

        List<Booking> bookings = bookingRepository
                .findByCustomerIdOrderByCreatedAtDesc(customerId);

        return bookings.stream()
                .map(this::toResponse)
                .toList();
    }

    /**
     * Lấy dữ liệu booking đã hoàn thành để phục vụ recommendation.
     * Mỗi serviceId được nhóm lại và đếm số lần hoàn thành.
     */
    public List<BookingRecommendationDTO> getCompletedBookingsForRecommendation(Long customerId) {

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

    /**
     * Lấy danh sách booking của provider
     **/
    public List<BookingDetailResponse> getProviderBookings(Long providerId) {

        List<Booking> bookings = bookingRepository
                .findVisibleBookingsForProvider(
                        providerId,
                        PaymentStatus.PAID);

        return bookings.stream()
                .map(this::toResponse)
                .toList();
    }

    /**
     * Provider xác nhận booking
     * Status: PENDING -> CONFIRMED
     **/
    public Booking confirmBooking(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.PENDING) {
                throw new RuntimeException(
                        "Chỉ có thể xác nhận đơn đang chờ");
        }

        boolean isScheduled =
                booking.getBookingType() == BookingType.SCHEDULED;

        if (!isScheduled) {

                // Giữ nguyên kiểm tra đơn đang hoạt động cho Đặt ngay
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
                                )
                        );

                if (hasActiveBooking) {
                throw new RuntimeException(
                        "Bạn đang có đơn đang thực hiện, không thể nhận thêm đơn mới");
                }

        } else {

                // Đặt lịch trước: không chặn vì Provider đang bận hiện tại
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

    /**
     * Provider từ chối booking
     * Status: PENDING -> REJECTED
     **/
    public Booking rejectBooking(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new RuntimeException("Chỉ có thể từ chối đơn đang chờ");
        }

        booking.setStatus(BookingStatus.REJECTED);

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

    /**
     * Khách hàng hủy booking
     * Status: PENDING -> CANCELLED
     **/
    public Booking cancelBooking(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.PENDING) {
            throw new RuntimeException("Chỉ có thể hủy đơn đang chờ xác nhận");
        }

        booking.setStatus(BookingStatus.CANCELLED);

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
        ProviderScheduleLock lock = providerScheduleLockRepository
                .findByProviderIdForUpdate(providerId)
                .orElseThrow(() ->
                        new IllegalStateException(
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
                .orElseThrow(() ->
                        new RuntimeException("Không tìm thấy booking"));

        // Không cho phân công lặp lại một Booking
        if (!bookingAssignmentRepository
                .findByBooking_BookingId(bookingId).isEmpty()) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Đơn hàng đã được phân công nhân viên");
        }

        boolean isScheduled =
                booking.getBookingType() == BookingType.SCHEDULED;

        if (isScheduled) {

                // Đặt lịch trước phải được xác nhận trước khi phân công
                if (booking.getStatus() != BookingStatus.PENDING
                        && booking.getStatus() != BookingStatus.CONFIRMED) {
                    throw new ResponseStatusException(
                            HttpStatus.CONFLICT,
                            "Chỉ có thể phân công đơn đang chờ hoặc đã xác nhận");
                }

                if (booking.getScheduledTime() == null
                        || booking.getDurationMinutes() == null
                        || booking.getDurationMinutes() <= 0) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Thời gian đặt lịch không hợp lệ");
                }

                LocalDateTime startTime = booking.getScheduledTime();
                LocalDateTime endTime =
                        startTime.plusMinutes(booking.getDurationMinutes());

                // Kiểm tra nhân viên còn hoạt động và không nghỉ phép
                // tại đúng thời gian khách đặt
                EmployeeAssignmentStatusDTO employeeStatus =
                        providerClient.getEmployeeScheduledAvailability(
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
                        BookingStatus.COMPLETION_CONFIRMING
                );

                // Kiểm tra Booking đã phân công trùng khoảng thời gian
                Long conflictCount =
                        bookingAssignmentRepository.existsOverlappingAssignedBooking(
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

                EmployeeAssignmentStatusDTO employeeStatus =
                        providerClient.getEmployeeAssignmentStatus(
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
                BookingStatus.COMPLETION_CONFIRMING
        );

        Long conflictCount =
                bookingAssignmentRepository.existsOverlappingAssignedBooking(
                        employeeId,
                        startTime,
                        endTime,
                        activeStatuses.stream()
                                .map(Enum::name)
                                .toList()
                );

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

    /**
     * Lấy danh sách booking của nhân viên
     **/
    public List<BookingDetailResponse> getStaffBookings(Long staffUserId) {

        List<BookingAssignment> assignments = bookingAssignmentRepository
                .findByStaffUserIdOrderByAssignedAtDesc(staffUserId);

        return assignments.stream()
                .map(BookingAssignment::getBooking)
                .map(this::toResponse)
                .toList();
    }

    /**
     * Provider/Nhân viên báo đã đến điểm hẹn
     * Status: ON_THE_WAY/ARRIVAL_CONFIRMING -> ARRIVED
     **/
    public Booking markArrived(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.ON_THE_WAY
                && booking.getStatus() != BookingStatus.ARRIVAL_CONFIRMING) {
            throw new RuntimeException(
                    "Chỉ có thể báo đã đến khi đơn đang di chuyển hoặc đang chờ xác nhận đã đến");
        }

        booking.setStatus(BookingStatus.ARRIVED);

        return bookingRepository.save(booking);
    }

    /**
     * Provider/Nhân viên gửi xác nhận đã đến nơi
     * Status: ON_THE_WAY -> ARRIVAL_CONFIRMING
     **/
    public Booking confirmArrival(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.ON_THE_WAY) {
            throw new RuntimeException(
                    "Chỉ đơn đang di chuyển mới được gửi xác nhận đã đến. Status hiện tại: "
                            + booking.getStatus());
        }

        booking.setStatus(BookingStatus.ARRIVAL_CONFIRMING);

        return bookingRepository.save(booking);
    }

    /**
    * Bắt đầu thực hiện dịch vụ
    * Status: ARRIVED -> IN_PROGRESS
    **/
    public Booking startBooking(Long bookingId) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.ARRIVED) {
                throw new RuntimeException(
                        "Chỉ có thể bắt đầu khi đơn đã ở trạng thái đã đến");
        }

        booking.setStatus(BookingStatus.IN_PROGRESS);

        return bookingRepository.save(booking);
    }

    /**
     * Upload một ảnh hoàn thành
     * API này giữ để tương thích frontend cũ
     **/
    public Booking uploadCompletionImage(
            Long bookingId,
            MultipartFile image) {

        Booking booking = getBookingOrThrow(bookingId);

        if (booking.getStatus() != BookingStatus.IN_PROGRESS) {
            throw new RuntimeException(
                    "Chỉ có thể upload ảnh khi đơn đang thực hiện");
        }

        if (image == null || image.isEmpty()) {
            throw new RuntimeException("Ảnh hoàn thành không được để trống");
        }

        try {
            Path uploadDir = Paths.get(completionUploadDir);
            Files.createDirectories(uploadDir);

            String imageUrl = saveImage(
                    image,
                    uploadDir,
                    "booking_" + bookingId + "_");

            booking.setCompletionImageUrl(imageUrl);

            /*
             * Upload ảnh chỉ lưu bằng chứng hoàn thành.
             * Booking vẫn giữ trạng thái IN_PROGRESS.
             * Sau đó frontend gọi requestCompletion()
             * để chuyển sang COMPLETION_CONFIRMING.
             */
            return bookingRepository.save(booking);

        } catch (IOException e) {
            throw new RuntimeException("Upload ảnh hoàn thành thất bại", e);
        }
    }

    /**
     * Provider gửi yêu cầu khách xác nhận sau khi upload một ảnh
     * Status: IN_PROGRESS -> COMPLETION_CONFIRMING
     **/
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

        Booking savedBooking = bookingRepository.save(
                booking);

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

    /**
     * Provider/Nhân viên gửi yêu cầu hoàn thành kèm nhiều ảnh nghiệm thu
     * Status: IN_PROGRESS -> COMPLETION_CONFIRMING
     **/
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
            throw new RuntimeException("Vui lòng tải ít nhất 1 ảnh nghiệm thu");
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
                throw new RuntimeException("Vui lòng tải ít nhất 1 ảnh nghiệm thu hợp lệ");
            }

           booking.setCompletionImageUrl(firstImageUrl);
            booking.setStatus(
                BookingStatus.COMPLETION_CONFIRMING);

            Booking savedBooking = bookingRepository.save(
                booking);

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

        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi lưu ảnh nghiệm thu", e);
        }
    }

    /**
     * Khách hàng xác nhận hoàn thành dịch vụ
     * Status: COMPLETION_CONFIRMING -> COMPLETED
     **/
    public Booking customerConfirmComplete(Long bookingId) {
        Booking booking = getBookingOrThrow(bookingId);

        /*
         * Cho phép gọi lại nếu booking đã COMPLETED.
         * Mục đích là retry đồng bộ thống kê nếu lần gọi Feign trước lỗi.
         */
        if (booking.getStatus() == BookingStatus.COMPLETED) {
            return completeAndSyncStatistics(booking);
        }

        if (booking.getStatus() != BookingStatus.COMPLETION_CONFIRMING) {
            throw new RuntimeException(
                    "Chỉ đơn đang chờ khách xác nhận mới được hoàn thành");
        }

        return completeAndSyncStatistics(booking);
    }

    /**
     * Alias cho API cũ confirmCompletion
     **/
    public Booking confirmCompletion(Long bookingId) {
        return customerConfirmComplete(bookingId);
    }

    /**
     * API cũ: upload một ảnh và hoàn thành ngay
     * Không khuyến nghị dùng nếu cần khách xác nhận
     **/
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

        if (image == null || image.isEmpty()) {
            throw new RuntimeException("Vui lòng tải ảnh nghiệm thu");
        }

        try {
            Path uploadDir = Paths.get(completedUploadDir);
            Files.createDirectories(uploadDir);

            String imageUrl = saveImage(
                    image,
                    uploadDir,
                    "booking_" + bookingId + "_");

            booking.setCompletionImageUrl(imageUrl);

            return completeAndSyncStatistics(booking);

        } catch (IOException e) {
            throw new RuntimeException("Lỗi khi lưu ảnh nghiệm thu", e);
        }
    }

    /**
     * Convert entity Booking sang DTO trả về frontend
     **/
    private BookingDetailResponse toResponse(Booking booking) {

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
                .findByBooking_BookingId(booking.getBookingId())
                .stream()
                .map(BookingProofImage::getImageUrl)
                .toList();

        ComplaintBookingResponse complaintInfo;

        try {
            complaintInfo = complaintClient.getComplaintByBooking(
                    booking.getBookingId());
        } catch (Exception e) {
            complaintInfo = null;
        }

        CustomerReputationResponseDTO customerReputation;

        try {
            customerReputation = authReputationClient.getReputation(
                    booking.getCustomerId());
        } catch (Exception exception) {
            /*
             * Không làm hỏng toàn bộ danh sách booking
             * nếu Auth Service tạm thời lỗi.
             */
            customerReputation = null;
        }

        return BookingDetailResponse.builder()
                .bookingId(booking.getBookingId())
                .status(booking.getStatus().name())
                .paymentStatus(booking.getPaymentStatus().name())
                .bookingType(
                        booking.getBookingType() != null
                                ? booking.getBookingType()
                                : BookingType.INSTANT
                )
                .scheduledTime(booking.getScheduledTime())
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
                .providerId(provider.getProfileId())
                .providerName(provider.getShopName())
                .providerAvatar(provider.getAvatarUrl())
                .providerPhone(provider.getShopPhone())

                .serviceId(service.getServiceId())
                .serviceName(service.getName())
                .serviceImage(service.getImageUrl())

                .packageId(booking.getPackageId())
                .packageName(booking.getPackageName())

                .customerId(booking.getCustomerId())
                .customerName(booking.getCustomerName())
                .customerPhone(booking.getCustomerPhone())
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
                .completedAt(booking.getCompletedAt())

                .paymentMethod(booking.getPaymentMethod())
                .serviceCategoryName(booking.getServiceCategoryName())
                .durationMinutes(booking.getDurationMinutes())

                .employeeId(assignment != null ? assignment.getEmployeeId() : null)
                .staffUserId(assignment != null ? assignment.getStaffUserId() : null)
                .staffName(assignment != null ? assignment.getStaffName() : null)
                .staffPhone(assignment != null ? assignment.getStaffPhone() : null)

                .completionImageUrl(booking.getCompletionImageUrl())
                .proofImageUrls(proofImageUrls)

                .hasComplaint(complaintInfo != null && Boolean.TRUE.equals(complaintInfo.getHasComplaint()))
                .complaintId(complaintInfo != null ? complaintInfo.getComplaintId() : null)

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

    /**
     * Tìm booking hoặc báo lỗi
     **/
    private Booking getBookingOrThrow(Long bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy booking"));
    }

    /**
     * Chuyển booking sang COMPLETED và đồng bộ thống kê.
     *
     * Hàm này là nơi duy nhất nên xử lý nghiệp vụ hoàn thành booking,
     * nhằm tránh có luồng COMPLETED nhưng quên tăng bookingCount.
     */
    private Booking completeAndSyncStatistics(
            Booking booking) {

        /*
         * Nếu đã COMPLETED thì chỉ thử đồng bộ lại.
         * Các hàm bên dưới cần có cơ chế chống xử lý trùng.
         */
        if (booking.getStatus() == BookingStatus.COMPLETED) {

            processCompletedReputation(booking);

            syncBookingCompletedStatistics(booking);

            syncProviderBookingCompletedStatistics(booking);

            return booking;
        }

        booking.setStatus(BookingStatus.COMPLETED);

        if (booking.getCompletedAt() == null) {
            booking.setCompletedAt(LocalDateTime.now());
        }

        Booking savedBooking = bookingRepository.save(booking);

        processCompletedReputation(savedBooking);

        syncBookingCompletedStatistics(savedBooking);

        syncProviderBookingCompletedStatistics(savedBooking);

        return savedBooking;
    }

    /**
     * Gửi sự kiện booking hoàn thành sang Service Service.
     */
    private void syncBookingCompletedStatistics(
            Booking booking) {

        try {
            serviceClient.recordBookingCompleted(
                    BookingCompletedStatisticsRequest.builder()
                            .bookingId(booking.getBookingId())
                            .serviceId(booking.getServiceId())
                            .packageId(booking.getPackageId())
                            .build());

        } catch (feign.FeignException exception) {

            /*
             * Đồng bộ thống kê là tác vụ phụ.
             * Không làm thất bại toàn bộ thao tác hoàn thành booking.
             */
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

    /**
     * Lưu ảnh vào thư mục upload và trả về URL tương đối
     **/
    private String saveImage(
            MultipartFile image,
            Path uploadDir,
            String prefix) throws IOException {

        String originalName = image.getOriginalFilename();
        String extension = ".jpg";

        if (originalName != null && originalName.contains(".")) {
            extension = originalName.substring(originalName.lastIndexOf("."));
        }

        String fileName = prefix + UUID.randomUUID() + extension;
        Path filePath = uploadDir.resolve(fileName);

        Files.copy(
                image.getInputStream(),
                filePath,
                StandardCopyOption.REPLACE_EXISTING);

        return "/" + uploadDir.toString().replace("\\", "/") + "/" + fileName;
    }

    public List<BookingReviewInfoResponseDTO> getStaffReviewBookings(Long staffUserId) {

        List<BookingAssignment> assignments = bookingAssignmentRepository
                .findByStaffUserIdOrderByAssignedAtDesc(staffUserId);

        return assignments.stream()
                .map(BookingAssignment::getBooking)
                .filter(booking -> booking.getStatus() == BookingStatus.COMPLETED)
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
                            .bookingId(booking.getBookingId())

                            .customerId(booking.getCustomerId())
                            .customerName(booking.getCustomerName())

                            .providerId(booking.getProviderId())
                            .providerName(provider != null ? provider.getShopName() : null)

                            .staffUserId(assignment != null ? assignment.getStaffUserId() : staffUserId)

                            .serviceId(booking.getServiceId())
                            .serviceName(service != null ? service.getName() : booking.getServiceName())
                            .serviceImage(service != null ? service.getImageUrl() : null)

                            .packageId(booking.getPackageId())
                            .packageName(booking.getPackageName())

                            .status(booking.getStatus().name())
                            .build();
                })
                .toList();
    }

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
                            .bookingId(booking.getBookingId())
                            .providerId(booking.getProviderId())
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

    /* Hàm ấy quyền khách hàng */
    /**
     * Lấy thông tin uy tín khách hàng.
     */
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

    /**
     * Cộng điểm uy tín khi booking hoàn thành.
     */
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

    /**
     * Chuyển phương thức thanh toán của Booking
     * sang giá trị mà Payment Service chấp nhận.
     */
    private String mapPaymentMethod(String bookingPaymentMethod) {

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
