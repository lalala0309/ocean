package com.booking_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.client.AuthReputationClient;
import com.booking_service.client.CallClient;
import com.booking_service.client.MapClient;
import com.booking_service.client.ProviderClient;
import com.booking_service.dto.ProviderProfileResponseDTO;
import com.booking_service.dto.arrival.ArrivalResolutionResponseDTO;
import com.booking_service.dto.arrival.ArrivalResolutionType;
import com.booking_service.dto.call.ArrivalCallEvidenceResponseDTO;
import com.booking_service.dto.map.ArrivalCheckResponseDTO;
import com.booking_service.dto.reputation.CustomerReputationResponseDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingArrival;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingStatus;
import com.booking_service.entity.BookingStatusLog;
import com.booking_service.entity.NoShowResult;
import com.booking_service.entity.ReputationAction;
import com.booking_service.repository.BookingArrivalRepository;
import com.booking_service.repository.BookingAssignmentRepository;
import com.booking_service.repository.BookingCancellationRepository;
import com.booking_service.repository.BookingRepository;
import com.booking_service.repository.BookingStatusLogRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
@Slf4j
@Service
@RequiredArgsConstructor
public class BookingArrivalService {

    private static final int WAITING_MINUTES = 5;

    private final BookingRepository bookingRepository;
    private final BookingArrivalRepository bookingArrivalRepository;
    private final BookingAssignmentRepository bookingAssignmentRepository;
    private final BookingStatusLogRepository bookingStatusLogRepository;
    private final AuthReputationClient authReputationClient;
    private final BookingCancellationRepository bookingCancellationRepository;

    private final ProviderClient providerClient;
    private final MapClient mapClient;
    private final CallClient callClient;
    @Value("${internal.service-key}")
        private String internalServiceKey;

    /**
     * Nhân viên hoặc provider cá nhân báo đã đến.
     *
     * Luồng:
     * 1. Kiểm tra booking ON_THE_WAY.
     * 2. Kiểm tra đúng người thực hiện.
     * 3. Gọi Map Service kiểm tra GPS.
     * 4. Lưu bằng chứng đến nơi.
     * 5. Chuyển ARRIVAL_CONFIRMING.
     * 6. Ghi status log.
     */
    @Transactional
    public Booking confirmArrival(
            Long bookingId,
            Long currentUserId,
            String authorization
    ) {
        Booking booking = getBookingOrThrow(bookingId);

        /*
         * Cho phép frontend retry an toàn nếu request trước đã thành công
         * nhưng response bị lỗi mạng.
         */
        if (booking.getStatus()
                == BookingStatus.ARRIVAL_CONFIRMING) {

            BookingArrival existing =
                    bookingArrivalRepository
                            .findByBooking_BookingId(bookingId)
                            .orElseThrow(() ->
                                    new IllegalStateException(
                                            "Booking đang xác nhận đến nơi nhưng thiếu dữ liệu arrival"
                                    )
                            );

            if (!existing.getReportedByUserId()
                    .equals(currentUserId)) {
                throw new SecurityException(
                        "Bạn không phải người đã báo đến cho booking này"
                );
            }

            return booking;
        }

        if (booking.getStatus() != BookingStatus.ON_THE_WAY) {
            throw new IllegalStateException(
                    "Chỉ booking đang di chuyển mới được báo đã đến. "
                            + "Trạng thái hiện tại: "
                            + booking.getStatus()
            );
        }

        validateMover(
                booking,
                currentUserId
        );

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {
            throw new SecurityException(
                    "Thiếu JWT khi kiểm tra vị trí"
            );
        }

        ArrivalCheckResponseDTO gpsResult;

        try {
        gpsResult =
                mapClient.checkArrival(
                        bookingId,
                        authorization
                );
        } catch (feign.FeignException.Unauthorized exception) {
        throw new SecurityException(
                "Map Service từ chối JWT xác thực",
                exception
        );
        } catch (feign.FeignException.Forbidden exception) {
        throw new SecurityException(
                "Bạn không có quyền kiểm tra vị trí booking này",
                exception
        );
        } catch (feign.FeignException.NotFound exception) {
        throw new IllegalStateException(
                "Map Service không tìm thấy dữ liệu tracking của booking",
                exception
        );
        } catch (feign.FeignException exception) {
        throw new IllegalStateException(
                "Không thể kiểm tra GPS từ Map Service. HTTP "
                        + exception.status()
                        + ": "
                        + exception.contentUTF8(),
                exception
        );
        }

        if (gpsResult == null) {
            throw new IllegalStateException(
                    "Map Service không trả kết quả kiểm tra GPS"
            );
        }

        if (!Boolean.TRUE.equals(gpsResult.getAllowed())) {
            throw new IllegalStateException(
                    gpsResult.getReason() != null
                            ? gpsResult.getReason()
                            : "Vị trí hiện tại chưa đủ điều kiện báo đến"
            );
        }

        if (gpsResult.getMoverUserId() == null) {
        throw new IllegalStateException(
                "Map Service không trả moverUserId"
        );
        }

        if (gpsResult.getLatitude() == null
                || gpsResult.getLongitude() == null) {

        throw new IllegalStateException(
                "Map Service không trả tọa độ GPS"
        );
        }

        if (gpsResult.getDistanceMeters() == null) {
        throw new IllegalStateException(
                "Map Service không trả khoảng cách"
        );
        }

        if (gpsResult.getGpsUpdatedAt() == null) {
        throw new IllegalStateException(
                "Map Service không trả thời gian cập nhật GPS"
        );
        }

        if (!currentUserId.equals(
                gpsResult.getMoverUserId())) {
            throw new SecurityException(
                    "Vị trí GPS không thuộc người thực hiện booking"
            );
        }

        LocalDateTime now = LocalDateTime.now();

        BookingArrival arrival =
                BookingArrival.builder()
                        .booking(booking)
                        .reportedByUserId(currentUserId)
                        .reportedAt(now)
                        .reportedLatitude(
                                BigDecimal.valueOf(
                                        gpsResult.getLatitude()
                                )
                        )
                        .reportedLongitude(
                                BigDecimal.valueOf(
                                        gpsResult.getLongitude()
                                )
                        )
                        .distanceMeters(
                                BigDecimal.valueOf(
                                        gpsResult.getDistanceMeters()
                                )
                        )
                        .gpsAccuracyMeters(
                                gpsResult.getAccuracy() == null
                                        ? null
                                        : BigDecimal.valueOf(
                                                gpsResult.getAccuracy()
                                        )
                        )
                        .gpsUpdatedAt(
                                gpsResult.getGpsUpdatedAt()
                        )
                        .waitingDeadline(
                                now.plusMinutes(WAITING_MINUTES)
                        )
                        .customerMetConfirmed(false)
                        .staffReportedNotMet(false)
                        .build();

        bookingArrivalRepository.save(arrival);

        BookingStatus oldStatus = booking.getStatus();

        booking.setStatus(
                BookingStatus.ARRIVAL_CONFIRMING
        );

        Booking savedBooking =
                bookingRepository.save(booking);

        BookingStatusLog log =
                BookingStatusLog.builder()
                        .booking(savedBooking)
                        .oldStatus(oldStatus.name())
                        .newStatus(
                                BookingStatus
                                        .ARRIVAL_CONFIRMING
                                        .name()
                        )
                        .changedBy(
                                "USER:" + currentUserId
                        )
                        .note(
                                "Báo đã đến hợp lệ. "
                                        + "Khoảng cách: "
                                        + gpsResult.getDistanceMeters()
                                        + " m, độ chính xác GPS: "
                                        + gpsResult.getAccuracy()
                                        + " m"
                        )
                        .build();

        bookingStatusLogRepository.save(log);

        return savedBooking;
    }


        /**
         * Khách hàng xác nhận đã gặp người thực hiện.
         *
         * Không chuyển booking sang IN_PROGRESS.
         * Chỉ ghi nhận xác nhận của khách.
         */
        @Transactional
        public Booking confirmCustomerMet(
                Long bookingId,
                Long currentUserId
        ) {
        Booking booking =
                getBookingOrThrow(
                        bookingId
                );

        if (booking.getStatus()
                != BookingStatus.ARRIVAL_CONFIRMING) {

                throw new IllegalStateException(
                        "Chỉ đơn đang chờ xác nhận đến nơi mới được xác nhận đã gặp. "
                                + "Trạng thái hiện tại: "
                                + booking.getStatus()
                );
        }

        if (booking.getCustomerId() == null
                || !booking.getCustomerId()
                        .equals(currentUserId)) {

                throw new SecurityException(
                        "Bạn không phải khách hàng của booking này"
                );
        }

        BookingArrival arrival =
                bookingArrivalRepository
                        .findByBooking_BookingId(
                                bookingId
                        )
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "Booking chưa có dữ liệu báo đến nơi"
                                )
                        );
        if (arrival.getNoShowProcessedAt() != null
                || arrival.getNoShowResult() != null) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Booking đã được xử lý BOOM, không thể xác nhận đã gặp"
        );
        }

        /*
        * Cho phép retry an toàn.
        */
        if (Boolean.TRUE.equals(
                arrival.getCustomerMetConfirmed()
        )) {
                return booking;
        }

        LocalDateTime now =
                LocalDateTime.now();

        arrival.setCustomerMetConfirmed(
                true
        );

        arrival.setCustomerMetConfirmedAt(
                now
        );

        bookingArrivalRepository.save(
                arrival
        );

        BookingStatusLog statusLog =
                BookingStatusLog.builder()
                        .booking(booking)
                        .oldStatus(
                                booking.getStatus().name()
                        )
                        .newStatus(
                                booking.getStatus().name()
                        )
                        .changedBy(
                                "CUSTOMER:"
                                        + currentUserId
                        )
                        .note(
                                "Khách hàng xác nhận đã gặp người thực hiện"
                        )
                        .build();

        bookingStatusLogRepository.save(
                statusLog
        );

        log.info(
                "CUSTOMER-CONFIRM-MET success bookingId={}, customerId={}",
                bookingId,
                currentUserId
        );

        return booking;
        }
        




        /**
         * Người thực hiện bắt đầu dịch vụ sau khi khách đã xác nhận gặp.
         *
         * ARRIVAL_CONFIRMING -> ARRIVED -> IN_PROGRESS
         */
        @Transactional
        public Booking startServiceAfterArrival(
                Long bookingId,
                Long currentUserId
        ) {
        Booking booking =
                getBookingOrThrow(
                        bookingId
                );

        if (booking.getStatus()
                != BookingStatus.ARRIVAL_CONFIRMING) {

                throw new IllegalStateException(
                        "Chỉ booking đang chờ xác nhận đến nơi mới được bắt đầu. "
                                + "Trạng thái hiện tại: "
                                + booking.getStatus()
                );
        }



        /*
        * Kiểm tra đúng nhân viên/provider thực hiện.
        */
        validateMover(
                booking,
                currentUserId
        );

        BookingArrival arrival =
                bookingArrivalRepository
                        .findByBooking_BookingId(
                                bookingId
                        )
                        .orElseThrow(() ->
                                new IllegalStateException(
                                        "Booking chưa có dữ liệu báo đến nơi"
                                )
                        );

        if (arrival.getNoShowProcessedAt() != null
                || arrival.getNoShowResult() != null) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Booking đã được xử lý BOOM, không thể bắt đầu dịch vụ"
                );
        }

        if (!Boolean.TRUE.equals(
                arrival.getCustomerMetConfirmed()
        )) {
                throw new IllegalStateException(
                        "Khách hàng chưa xác nhận đã gặp người thực hiện"
                );
        }

        LocalDateTime now =
                LocalDateTime.now();

        /*
        * Ghi bước ARRIVED vào log.
        */
        BookingStatusLog arrivedLog =
                BookingStatusLog.builder()
                        .booking(booking)
                        .oldStatus(
                                BookingStatus
                                        .ARRIVAL_CONFIRMING
                                        .name()
                        )
                        .newStatus(
                                BookingStatus
                                        .ARRIVED
                                        .name()
                        )
                        .changedBy(
                                "USER:"
                                        + currentUserId
                        )
                        .note(
                                "Khách đã xác nhận gặp, người thực hiện xác nhận bắt đầu dịch vụ"
                        )
                        .build();

        bookingStatusLogRepository.save(
                arrivedLog
        );

        booking.setStatus(
                BookingStatus.ARRIVED
        );

        bookingRepository.saveAndFlush(
                booking
        );

        /*
        * Chuyển tiếp sang IN_PROGRESS trong cùng transaction.
        */
        BookingStatusLog inProgressLog =
                BookingStatusLog.builder()
                        .booking(booking)
                        .oldStatus(
                                BookingStatus
                                        .ARRIVED
                                        .name()
                        )
                        .newStatus(
                                BookingStatus
                                        .IN_PROGRESS
                                        .name()
                        )
                        .changedBy(
                                "USER:"
                                        + currentUserId
                        )
                        .note(
                                "Bắt đầu thực hiện dịch vụ"
                        )
                        .build();

        bookingStatusLogRepository.save(inProgressLog);
        booking.setStatus(BookingStatus.IN_PROGRESS);
        /*
        * Khách đã xuất hiện và dịch vụ bắt đầu.
        * Báo cáo chưa gặp không còn hiệu lực.
        */
        arrival.setStaffReportedNotMet(false);
        arrival.setStaffReportedNotMetAt(null);

        /*
        * Báo cáo khách yêu cầu hủy đang chờ
        * cũng không còn hiệu lực.
        */
        arrival.setCustomerCancelReported(false);
        arrival.setCustomerCancelReportedAt(null);
        arrival.setCustomerCancelReportedBy(null);

        arrival.setCustomerCancelConfirmed(false);
        arrival.setCustomerCancelConfirmedAt(null);

        /*
        * Điều kiện chặn BOOM.
        */
        arrival.setServiceStartedAt(now);

        bookingArrivalRepository.save(arrival);
        Booking savedBooking =
                bookingRepository.save(
                        booking
                );

        log.info(
                "START-SERVICE-AFTER-ARRIVAL success bookingId={}, executorId={}",
                bookingId,
                currentUserId
        );

        return savedBooking;
        }



    /**
     * Booking có nhân viên thì chỉ nhân viên được phân công được thao tác.
     * Booking provider cá nhân thì provider.userId được thao tác.
     */
        private void validateMover(
                Booking booking,
                Long currentUserId
        ) {
        ProviderProfileResponseDTO provider =
                providerClient.getProvider(
                        booking.getProviderId()
                );

        if (provider == null) {
                throw new IllegalStateException(
                        "Không tìm thấy thông tin nhà cung cấp"
                );
        }

        String providerType =
                provider.getProviderType();

        /*
        * Provider tập thể:
        * bắt buộc đúng nhân viên được phân công.
        */
        if (isOrganizationProvider(providerType)) {

                BookingAssignment assignment =
                        bookingAssignmentRepository
                                .findTopByBooking_BookingIdOrderByAssignedAtDesc(
                                        booking.getBookingId()
                                )
                                .orElseThrow(() ->
                                        new IllegalStateException(
                                                "Booking của nhà cung cấp tập thể chưa được phân công nhân viên"
                                        )
                                );

                if (!"ASSIGNED".equalsIgnoreCase(
                        assignment.getStatus())) {
                throw new IllegalStateException(
                        "Phân công nhân viên không còn hiệu lực"
                );
                }

                if (assignment.getStaffUserId() == null) {
                throw new IllegalStateException(
                        "Phân công chưa có staffUserId"
                );
                }

                if (!currentUserId.equals(
                        assignment.getStaffUserId())) {
                throw new SecurityException(
                        "Bạn không phải nhân viên được phân công booking này"
                );
                }

                return;
        }

        /*
        * Provider cá nhân:
        * chính provider.userId thực hiện.
        */
        if (isIndividualProvider(providerType)) {

                if (provider.getUserId() == null) {
                throw new IllegalStateException(
                        "Không xác định được tài khoản provider cá nhân"
                );
                }

                if (!currentUserId.equals(
                        provider.getUserId())) {
                throw new SecurityException(
                        "Bạn không phải provider cá nhân thực hiện booking này"
                );
                }

                return;
        }

        throw new IllegalStateException(
                "Loại nhà cung cấp không hợp lệ: "
                        + providerType
        );
        }


        private boolean isIndividualProvider(String providerType) {
        return providerType != null
                && "INDIVIDUAL".equalsIgnoreCase(providerType.trim());
        }

        private boolean isOrganizationProvider(String providerType) {
        return providerType != null
                && "ORGANIZATION".equalsIgnoreCase(providerType.trim());
        }

        private Booking getBookingOrThrow(
                Long bookingId
        ) {
        return bookingRepository
                .findByIdForUpdate(bookingId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.NOT_FOUND,
                                "Không tìm thấy booking: "
                                        + bookingId
                        )
                );
        }

    // Xử lý nhân viên báo chưa gặp khách
    @Transactional
        public Booking reportCustomerNotMet(
                Long bookingId,
                Long currentUserId
        ) {
        Booking booking =
                getBookingOrThrow(bookingId);

        requireArrivalConfirming(booking);

        validateMover(
                booking,
                currentUserId
        );

        BookingArrival arrival =
                getArrivalOrThrow(bookingId);

        if (arrival.getServiceStartedAt() != null) {
        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Dịch vụ đã bắt đầu, không thể báo chưa gặp khách"
        );
        }

        if (arrival.getNoShowProcessedAt() != null
                || arrival.getNoShowResult() != null) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Booking đã được xử lý BOOM"
        );
        }

        /*
        * Retry an toàn.
        */
        if (Boolean.TRUE.equals(
                arrival.getStaffReportedNotMet()
        )) {
                return booking;
        }

        arrival.setStaffReportedNotMet(true);
        arrival.setStaffReportedNotMetAt(
                LocalDateTime.now()
        );

        bookingArrivalRepository.save(arrival);

        saveSameStatusLog(
                booking,
                "USER:" + currentUserId,
                "Người thực hiện báo chưa gặp được khách"
        );

        return booking;
     }

/**
 * Xử lý BOOM sau khi người thực hiện đã báo đến.
 *
 * Điều kiện:
 * - Booking đang ARRIVAL_CONFIRMING.
 * - Đúng người thực hiện.
 * - Dịch vụ chưa bắt đầu.
 * - Khách chưa xác nhận hủy.
 * - Chưa xử lý BOOM trước đó.
 * - Đã hết thời gian chờ.
 * - Có tối thiểu 3 cuộc gọi hợp lệ.
 *
 * Cuộc gọi hợp lệ:
 * - MISSED.
 * - REJECTED.
 * - Khách đã nghe, acceptedAt khác null.
 *
 * Không hợp lệ:
 * - Người gọi tự tắt khi khách chưa nghe, CANCELLED.
 */
@Transactional
public ArrivalResolutionResponseDTO resolveNoShow(
        Long bookingId,
        Long currentUserId,
        ArrivalResolutionType resolutionType
) {
    Booking booking =
            getBookingOrThrow(
                    bookingId
            );

    requireArrivalConfirming(
            booking
    );

    validateMover(
            booking,
            currentUserId
    );

    BookingArrival arrival =
            getArrivalOrThrow(
                    bookingId
            );

    /*
     * Hiện hệ thống chỉ cho phép backend tự động
     * xác định kết quả từ lịch sử cuộc gọi.
     */
    if (resolutionType == null) {
        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Tình huống xử lý không được để trống"
        );
    }

    if (resolutionType
            != ArrivalResolutionType.AUTO) {

        throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Hệ thống chỉ hỗ trợ xử lý tự động AUTO"
        );
    }

    /*
     * Dịch vụ đã bắt đầu thì tuyệt đối
     * không được chuyển sang BOOM.
     */
    if (arrival.getServiceStartedAt()
            != null) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Dịch vụ đã bắt đầu, không thể xử lý BOOM"
        );
    }

    /*
     * Khách đã xác nhận hủy thì kết quả phải
     * là CANCELLED, không được chuyển BOOM.
     */
    if (Boolean.TRUE.equals(
            arrival.getCustomerCancelConfirmed()
    )) {
        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Khách đã xác nhận hủy booking"
        );
    }

    /*
     * Chống xử lý BOOM nhiều lần.
     */
    if (arrival.getNoShowProcessedAt()
            != null
            || arrival.getNoShowResult()
            != null) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Booking đã được xử lý BOOM trước đó"
        );
    }

    LocalDateTime now =
            LocalDateTime.now();

    if (arrival.getWaitingDeadline()
            == null) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Booking không có thời hạn chờ hợp lệ"
        );
    }

    /*
     * Chưa hết thời gian chờ thì chưa được kết thúc đơn.
     */
    if (now.isBefore(
            arrival.getWaitingDeadline()
    )) {
        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Chưa hết thời gian chờ. Deadline: "
                        + arrival.getWaitingDeadline()
        );
    }

    /*
     * Lấy bằng chứng cuộc gọi từ lúc báo đến
     * đến thời điểm bấm kết thúc đơn.
     */
    ArrivalCallEvidenceResponseDTO evidence =
            getCallEvidence(
                    booking,
                    arrival,
                    currentUserId,
                    now
            );

    long validCallCount =
            evidence.getValidCallCount();

    /*
     * Điều kiện duy nhất để BOOM:
     * có ít nhất 3 cuộc gọi hợp lệ.
     */
    if (validCallCount < 3) {

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Chưa đủ bằng chứng liên hệ. "
                        + "Hệ thống hiện ghi nhận "
                        + validCallCount
                        + "/3 cuộc gọi hợp lệ. "
                        + "Chi tiết: "
                        + evidence.getMissedCount()
                        + " cuộc gọi nhỡ, "
                        + evidence.getRejectedCount()
                        + " cuộc khách từ chối, "
                        + evidence.getAnsweredCount()
                        + " cuộc khách đã nghe. "
                        + evidence.getCallerCancelledCount()
                        + " cuộc người gọi tự tắt "
                        + "không được tính."
        );
    }

    /*
     * noShowResult chỉ dùng để mô tả kết quả.
     *
     * Nó không còn quyết định đơn có đủ điều kiện
     * BOOM hay không.
     */
    NoShowResult noShowResult;

    if (evidence.getAnsweredCount() > 0) {

        noShowResult =
                NoShowResult
                        .CUSTOMER_CONTACTED_BUT_NOT_PRESENT;

    } else {

        noShowResult =
                NoShowResult
                        .CUSTOMER_UNREACHABLE;
    }

    /*
     * Ghi nhận người thực hiện xác nhận không gặp khách.
     */
    arrival.setStaffReportedNotMet(
            true
    );

    arrival.setStaffReportedNotMetAt(
            now
    );

    arrival.setNoShowResult(
            noShowResult
    );

    arrival.setNoShowProcessedAt(
            now
    );

    BookingStatus oldStatus =
            booking.getStatus();

    booking.setStatus(
            BookingStatus.BOOM
    );

    bookingArrivalRepository.save(
            arrival
    );

    Booking savedBooking =
            bookingRepository.save(
                    booking
            );

    /*
     * Chỉ trừ điểm sau khi đã xác minh
     * đủ điều kiện BOOM.
     */
    CustomerReputationResponseDTO
            reputationResult =
            processBoomReputation(
                    savedBooking,
                    now
            );

    saveStatusLog(
            savedBooking,
            oldStatus,
            BookingStatus.BOOM,
            "USER:" + currentUserId,
            "Xử lý BOOM tự động: "
                    + noShowResult.name()
                    + ", tổng phiên gọi="
                    + evidence.getTotalCallCount()
                    + ", cuộc gọi hợp lệ="
                    + evidence.getValidCallCount()
                    + ", MISSED="
                    + evidence.getMissedCount()
                    + ", REJECTED="
                    + evidence.getRejectedCount()
                    + ", khách đã nghe="
                    + evidence.getAnsweredCount()
                    + ", người gọi tự hủy="
                    + evidence
                            .getCallerCancelledCount()
                    + ", điểm uy tín sau xử lý="
                    + (
                    reputationResult != null
                            ? reputationResult
                                    .getReputationScore()
                            : "đã xử lý trước đó"
                    )
    );

    log.info(
            "RESOLVE-NO-SHOW success "
                    + "bookingId={}, "
                    + "executorId={}, "
                    + "validCallCount={}, "
                    + "result={}",
            bookingId,
            currentUserId,
            validCallCount,
            noShowResult
    );

    return ArrivalResolutionResponseDTO
            .builder()
            .bookingId(
                    savedBooking.getBookingId()
            )
            .bookingStatus(
                    savedBooking
                            .getStatus()
                            .name()
            )
            .resolutionType(
                    resolutionType.name()
            )
            .noShowResult(
                    noShowResult.name()
            )
            .totalCallCount(
                    evidence.getTotalCallCount()
            )
            .validCallCount(
                    evidence.getValidCallCount()
            )
            .missedCount(
                    evidence.getMissedCount()
            )
            .rejectedCount(
                    evidence.getRejectedCount()
            )
            .answeredCount(
                    evidence.getAnsweredCount()
            )
            .callerCancelledCount(
                    evidence
                            .getCallerCancelledCount()
            )
            .reportedAt(
                    arrival.getReportedAt()
            )
            .waitingDeadline(
                    arrival.getWaitingDeadline()
            )
            .processedAt(
                    now
            )
            .message(
                    "Đã xác minh tối thiểu 3 "
                            + "cuộc gọi hợp lệ và "
                            + "chuyển booking sang BOOM"
            )
            .build();
}

        /**
         * Khách hàng tự hủy booking trong thời gian chờ
         * sau khi người thực hiện đã báo đến nơi.
         *
         * Điều kiện:
         * - đúng khách của booking;
         * - trạng thái ARRIVAL_CONFIRMING;
         * - chưa hết waitingDeadline;
         * - dịch vụ chưa bắt đầu;
         * - chưa xử lý BOOM;
         * - chưa CANCELLED.
         *
         * Kết quả:
         * - ARRIVAL_CONFIRMING -> CANCELLED;
         * - ghi cancellation;
         * - trừ 5 điểm uy tín đúng một lần.
         */
        @Transactional
        public Booking customerCancelDuringArrivalWaiting(
                Long bookingId,
                Long currentUserId
        ) {
        Booking booking =
                getBookingOrThrow(bookingId);

        /*
        * Cho phép retry an toàn khi request trước đã thành công
        * nhưng frontend không nhận được response.
        */
        if (booking.getStatus() == BookingStatus.CANCELLED) {
                return booking;
        }

        if (booking.getCustomerId() == null
                || !booking.getCustomerId()
                        .equals(currentUserId)) {

                throw new SecurityException(
                        "Bạn không phải khách hàng của booking này"
                );
        }

        if (booking.getStatus()
                != BookingStatus.ARRIVAL_CONFIRMING) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Chỉ đơn đang trong thời gian chờ sau khi "
                                + "người thực hiện đến nơi mới được hủy. "
                                + "Trạng thái hiện tại: "
                                + booking.getStatus()
                );
        }

        BookingArrival arrival =
                getArrivalOrThrow(bookingId);

        if (arrival.getServiceStartedAt() != null) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Dịch vụ đã bắt đầu, bạn không thể hủy đơn"
                );
        }

        if (arrival.getNoShowProcessedAt() != null
                || arrival.getNoShowResult() != null) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Booking đã được xử lý BOOM"
                );
        }

        if (arrival.getWaitingDeadline() == null) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Booking không có thời hạn chờ hợp lệ"
                );
        }

        LocalDateTime now =
                LocalDateTime.now();

        /*
        * Phải còn nằm trong thời gian chờ.
        * Khi now == deadline cũng được xem là đã hết hạn.
        */
        if (!now.isBefore(
                arrival.getWaitingDeadline()
        )) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Đã hết thời gian được phép hủy đơn. "
                                + "Thời hạn hủy là "
                                + arrival.getWaitingDeadline()
                );
        }

        BookingStatus oldStatus =
                booking.getStatus();

        /*
        * Có thể giữ các field này để tương thích DTO và database cũ,
        * nhưng ý nghĩa mới là khách chủ động hủy, không phải nhân viên báo.
        */
        arrival.setCustomerCancelReported(true);
        arrival.setCustomerCancelReportedAt(now);
        arrival.setCustomerCancelReportedBy(
                currentUserId
        );

        arrival.setCustomerCancelConfirmed(true);
        arrival.setCustomerCancelConfirmedAt(now);

        booking.setStatus(
                BookingStatus.CANCELLED
        );

        bookingArrivalRepository.save(arrival);

        Booking savedBooking =
                bookingRepository.saveAndFlush(
                        booking
                );

        CustomerReputationResponseDTO reputation =
                processArrivalCancellationReputation(
                        savedBooking,
                        now
                );

        saveStatusLog(
                savedBooking,
                oldStatus,
                BookingStatus.CANCELLED,
                "CUSTOMER:" + currentUserId,
                "Khách chủ động hủy trong thời gian chờ "
                        + "sau khi người thực hiện đã đến. "
                        + "Điểm uy tín sau xử lý="
                        + (
                                reputation != null
                                ? reputation.getReputationScore()
                                : "đã xử lý trước đó"
                        )
        );

        log.info(
                "CUSTOMER-CANCEL-DURING-ARRIVAL-WAITING "
                        + "success bookingId={}, customerId={}",
                bookingId,
                currentUserId
        );

        return savedBooking;
        }


        /*Hàm chống trừ điểm  2 lân */
        private CustomerReputationResponseDTO
                processArrivalCancellationReputation(
                        Booking booking,
                        LocalDateTime processedAt
                ) {
                /*
                * Đã xử lý rồi thì không gọi Auth Service lần nữa.
                */
                if (booking.getReputationAction()
                        == ReputationAction.ARRIVAL_CANCEL_PENALTY) {

                        return null;
                }

                /*
                * Booking đã có một reputation action khác là trạng thái bất thường.
                */
                if (booking.getReputationAction() != null) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Booking đã được xử lý điểm uy tín bằng hành động: "
                                        + booking.getReputationAction()
                        );
                }

                CustomerReputationResponseDTO result;

                try {
                        result =
                                authReputationClient
                                        .applyArrivalCancellationPenalty(
                                                booking.getCustomerId()
                                        );
                } catch (feign.FeignException exception) {
                        /*
                        * Ném lỗi để transaction booking rollback.
                        * Như vậy không xảy ra trường hợp đơn CANCELLED
                        * nhưng điểm uy tín chưa bị trừ.
                        */
                        throw new IllegalStateException(
                                "Không thể cập nhật điểm uy tín khách hàng. HTTP "
                                        + exception.status()
                                        + ": "
                                        + exception.contentUTF8(),
                                exception
                        );
                }

                booking.setReputationAction(
                        ReputationAction
                                .ARRIVAL_CANCEL_PENALTY
                );

                booking.setReputationProcessedAt(
                        processedAt
                );

                bookingRepository.save(booking);

                return result;
                }

        //Các hàm hỗ trợ
        private ArrivalCallEvidenceResponseDTO getCallEvidence(
                Booking booking,
                BookingArrival arrival,
                Long executorId,
                LocalDateTime evidenceTo
        ) {
        if (arrival.getReportedAt() == null) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Booking không có thời điểm báo đến hợp lệ"
                );
        }

        if (evidenceTo == null) {
                evidenceTo = LocalDateTime.now();
        }

        if (evidenceTo.isBefore(arrival.getReportedAt())) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Khoảng thời gian kiểm tra cuộc gọi không hợp lệ"
                        );
                }

                try {
                        ArrivalCallEvidenceResponseDTO evidence =
                                callClient.getArrivalEvidence(
                                        booking.getBookingId(),
                                        executorId,
                                        booking.getCustomerId(),
                                        arrival.getReportedAt(),
                                        evidenceTo,
                                        internalServiceKey
                                );

                        if (evidence == null) {
                        throw new IllegalStateException(
                                "Call Service không trả dữ liệu bằng chứng"
                        );
                        }

                        return evidence;

                } catch (feign.FeignException exception) {
                        throw new ResponseStatusException(
                                HttpStatus.BAD_GATEWAY,
                                "Không thể kiểm tra lịch sử cuộc gọi. HTTP "
                                        + exception.status()
                                        + ": "
                                        + exception.contentUTF8(),
                                exception
                        );
                }
                }

        private void requireArrivalConfirming(
                Booking booking
        ) {
        if (booking.getStatus()
                != BookingStatus.ARRIVAL_CONFIRMING) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Booking phải đang ở trạng thái ARRIVAL_CONFIRMING. "
                                + "Trạng thái hiện tại: "
                                + booking.getStatus()
                );
        }
        }

        private BookingArrival getArrivalOrThrow(
                Long bookingId
        ) {
        return bookingArrivalRepository
                .findByBooking_BookingId(bookingId)
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "Booking chưa có dữ liệu báo đến"
                        )
                );
        }

        private void saveSameStatusLog(
                Booking booking,
                String changedBy,
                String note
        ) {
        BookingStatusLog statusLog =
                BookingStatusLog.builder()
                        .booking(booking)
                        .oldStatus(
                                booking.getStatus().name()
                        )
                        .newStatus(
                                booking.getStatus().name()
                        )
                        .changedBy(changedBy)
                        .note(note)
                        .build();

        bookingStatusLogRepository.save(statusLog);
        }

        private void saveStatusLog(
                Booking booking,
                BookingStatus oldStatus,
                BookingStatus newStatus,
                String changedBy,
                String note
        ) {
        BookingStatusLog statusLog =
                BookingStatusLog.builder()
                        .booking(booking)
                        .oldStatus(oldStatus.name())
                        .newStatus(newStatus.name())
                        .changedBy(changedBy)
                        .note(note)
                        .build();

        bookingStatusLogRepository.save(statusLog);
        }



        /**
         * Xử lý trừ điểm uy tín khi booking BOOM.
         */
        private CustomerReputationResponseDTO processBoomReputation(
                Booking booking,
                LocalDateTime processedAt
        ) {
        /*
        * Booking đã được xử lý uy tín trước đó
        * thì không gọi Auth Service lần nữa.
        */
        if (booking.getReputationProcessedAt() != null) {

                if (booking.getReputationAction()
                        != ReputationAction.BOOM_PENALTY) {

                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Booking đã có xử lý uy tín khác: "
                                + booking.getReputationAction()
                );
                }

                return null;
        }

        try {
                CustomerReputationResponseDTO result =
                        authReputationClient.applyBoomPenalty(
                                booking.getCustomerId()
                        );

                booking.setReputationAction(
                        ReputationAction.BOOM_PENALTY
                );

                booking.setReputationProcessedAt(
                        processedAt
                );

                bookingRepository.save(booking);

                return result;

        } catch (feign.FeignException exception) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Booking đã đủ điều kiện BOOM nhưng không thể "
                                + "cập nhật điểm uy tín. HTTP "
                                + exception.status()
                                + ": "
                                + exception.contentUTF8(),
                        exception
                );
        }
        }
}