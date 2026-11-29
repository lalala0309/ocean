package com.booking_service.service;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.dto.notification.BookingStaffNearbyRequestDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingStatus;
import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;


@Slf4j
@Service
@RequiredArgsConstructor
public class BookingNotificationCommandService {

    private final BookingRepository
            bookingRepository;

    private final BookingNotificationOutboxService
            outboxService;


    // =========================================================
    // STAFF NEARBY
    // =========================================================

    /**
     * Nhận command từ MAP-SERVICE khi người thực hiện
     * đã đi vào vùng "nearby".
     *
     * Không thay đổi Booking status.
     *
     * Chỉ tạo BOOKING_STAFF_NEARBY nếu Booking
     * vẫn đang ON_THE_WAY.
     *
     * Outbox được ghi trong cùng local transaction.
     */
    @Transactional
    public void notifyStaffNearby(
            Long bookingId,
            BookingStaffNearbyRequestDTO request
    ) {

        // =====================================================
        // VALIDATE BOOKING ID
        // =====================================================

        if (
                bookingId == null
        ) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "bookingId không được để trống"
            );
        }


        // =====================================================
        // LOCK BOOKING
        // =====================================================

        /*
         * BookingRepository hiện tại của project đã dùng
         * findByIdForUpdate ở nhiều nghiệp vụ Booking.
         *
         * Giữ cùng cách khóa để tránh race condition giữa:
         *
         * GPS nearby
         *
         * và
         *
         * ON_THE_WAY -> ARRIVAL_CONFIRMING / CANCELLED / ...
         */
        Booking booking =
                bookingRepository
                        .findByIdForUpdate(
                                bookingId
                        )
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND,
                                                "Không tìm thấy booking: "
                                                        + bookingId
                                        )
                        );


        // =====================================================
        // KIỂM TRA STATUS
        // =====================================================

        /*
         * STAFF_NEARBY chỉ có ý nghĩa khi người thực hiện
         * đang di chuyển.
         *
         * Nếu trong lúc Map gửi request mà Booking đã chuyển:
         *
         * ARRIVAL_CONFIRMING
         * ARRIVED
         * IN_PROGRESS
         * COMPLETION_CONFIRMING
         * COMPLETED
         * CANCELLED
         * REJECTED
         * BOOM
         *
         * thì bỏ qua.
         *
         * Không throw exception vì đây không phải lỗi nghiệp vụ
         * cần làm Map Service thất bại.
         */
        if (
                booking.getStatus()
                != BookingStatus.ON_THE_WAY
        ) {

            log.debug(
                    "Skip BOOKING_STAFF_NEARBY "
                            + "| bookingId={} "
                            + "| status={}",
                    bookingId,
                    booking.getStatus()
            );

            return;
        }


        // =====================================================
        // VALIDATE METADATA
        // =====================================================

        if (
                request != null
                &&
                request.getDistanceMeters()
                        != null
                &&
                request.getDistanceMeters()
                        < 0
        ) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "distanceMeters không hợp lệ"
            );
        }


        if (
                request != null
                &&
                request.getAccuracyMeters()
                        != null
                &&
                request.getAccuracyMeters()
                        < 0
        ) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "accuracyMeters không hợp lệ"
            );
        }


        // =====================================================
        // BUILD PAYLOAD
        // =====================================================

        Map<String, Object> data =
                new HashMap<>();


        if (
                request != null
        ) {

            if (
                    request.getDistanceMeters()
                    != null
            ) {

                data.put(
                        "distanceMeters",
                        request.getDistanceMeters()
                );
            }


            if (
                    request.getAccuracyMeters()
                    != null
            ) {

                data.put(
                        "accuracyMeters",
                        request.getAccuracyMeters()
                );
            }


            if (
                    request.getMoverUserId()
                    != null
            ) {

                data.put(
                        "moverUserId",
                        request.getMoverUserId()
                );
            }
        }


        // =====================================================
        // CREATE OUTBOX
        // =====================================================

        /*
         * Không thay đổi Booking.
         *
         * Chỉ tạo durable event.
         *
         * BookingNotificationOutboxService tự dedup bằng:
         *
         * BOOKING:<bookingId>:BOOKING_STAFF_NEARBY
         *
         * nên một booking chỉ có tối đa một nearby event.
         */
        outboxService.enqueueImmediate(
                booking,
                "BOOKING_STAFF_NEARBY",
                data
        );


        log.info(
                "BOOKING_STAFF_NEARBY queued "
                        + "| bookingId={} "
                        + "| customerId={} "
                        + "| moverUserId={} "
                        + "| distanceMeters={} "
                        + "| accuracyMeters={}",
                booking.getBookingId(),
                booking.getCustomerId(),
                request != null
                        ? request.getMoverUserId()
                        : null,
                request != null
                        ? request.getDistanceMeters()
                        : null,
                request != null
                        ? request.getAccuracyMeters()
                        : null
        );
    }

    /**
     * Nhận command từ REVIEW-SERVICE khi khách đánh giá đơn.
     * Tạo thông báo cho provider và nhân viên thực hiện.
     */
    @Transactional
    public void notifyReviewCreated(
            Long bookingId,
            Long reviewId,
            Integer rating
    ) {

        if (bookingId == null || reviewId == null) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "bookingId và reviewId không được để trống"
            );
        }

        Booking booking =
                bookingRepository
                        .findById(bookingId)
                        .orElseThrow(
                                () -> new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Không tìm thấy booking: " + bookingId
                                )
                        );

        outboxService.enqueueReviewCreated(booking, reviewId, rating);
    }
}