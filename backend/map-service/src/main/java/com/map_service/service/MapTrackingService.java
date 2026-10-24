package com.map_service.service;

import java.time.Duration;
import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.map_service.client.BookingNotificationClient;
import com.map_service.dto.ArrivalCheckResponseDTO;
import com.map_service.dto.BookingMapDTO;
import com.map_service.dto.BookingStaffNearbyRequestDTO;
import com.map_service.dto.GpsLocationRequestDTO;
import com.map_service.dto.TrackingInitResponseDTO;
import com.map_service.dto.TrackingLocationDTO;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;


@Slf4j
@Service
@RequiredArgsConstructor
public class MapTrackingService {

    private static final String SOURCE_REAL =
            "REAL";

    private static final String SOURCE_DEMO =
            "DEMO";


    // =========================================================
    // DEPENDENCIES CŨ
    // =========================================================

    private final TrackingValidationService
            validationService;

    private final TrackingRedisService
            redisService;

    private final TrackingPublishService
            publishService;

    private final GeoDistanceCalculator
            geoDistanceCalculator;


    // =========================================================
    // STAFF NEARBY - MỚI
    // =========================================================

    private final BookingNotificationClient
            bookingNotificationClient;

    private final NearbyNotificationRedisService
            nearbyNotificationRedisService;


    // =========================================================
    // ARRIVAL CONFIG CŨ
    // =========================================================

    @Value(
            "${app.tracking.arrival.radius-meters:300}"
    )
    private double arrivalRadiusMeters;


    @Value(
            "${app.tracking.arrival.max-accuracy-meters:150}"
    )
    private double maxAccuracyMeters;


    @Value(
            "${app.tracking.arrival.max-gps-age-seconds:30}"
    )
    private long maxGpsAgeSeconds;


    // =========================================================
    // STAFF NEARBY CONFIG MỚI
    // =========================================================

    @Value(
            "${app.tracking.nearby.radius-meters:800}"
    )
    private double nearbyRadiusMeters;


    @Value(
            "${internal.service-key}"
    )
    private String internalServiceKey;


    // =========================================================
    // TRACKING INIT
    // =========================================================

    public TrackingInitResponseDTO getTrackingInit(
            Long bookingId
    ) {

        BookingMapDTO booking =
                validationService
                        .getValidOnTheWayBooking(
                                bookingId
                        );


        Long moverUserId =
                validationService
                        .resolveMoverUserId(
                                booking
                        );


        String moverType =
                validationService
                        .resolveMoverType(
                                booking
                        );


        String latestLocation =
                redisService
                        .getLatestLocation(
                                bookingId
                        );


        return TrackingInitResponseDTO
                .builder()

                .bookingId(
                        booking.getBookingId()
                )

                .bookingStatus(
                        booking.getStatus()
                )

                .customerLatitude(
                        booking.getCustomerLatitude()
                )

                .customerLongitude(
                        booking.getCustomerLongitude()
                )

                .moverUserId(
                        moverUserId
                )

                .moverType(
                        moverType
                )

                .latestLocation(
                        latestLocation
                )

                .message(
                        "Tracking init thành công"
                )

                .build();
    }


    // =========================================================
    // RECEIVE GPS
    // =========================================================

    /**
     * Backend là nơi duy nhất:
     *
     * - tính khoảng cách;
     * - kiểm tra accuracy;
     * - quyết định arrivalAllowed;
     * - phát BOOKING_STAFF_NEARBY.
     *
     * Frontend vẫn chỉ gửi GPS và nhận
     * TrackingLocationDTO qua WebSocket.
     */
    public TrackingLocationDTO receiveGps(
            GpsLocationRequestDTO request,
            Long currentUserId
    ) {

        // =====================================================
        // VALIDATE GPS CŨ
        // =====================================================

        validateGpsRequest(
                request
        );


        /*
         * Giữ nguyên:
         *
         * - validate booking;
         * - booking phải đang tracking;
         * - kiểm tra đúng mover;
         * - lấy thông tin customer/provider/staff.
         */
        BookingMapDTO booking =
                validationService
                        .validateMoverAndReturnBooking(

                                request.getBookingId(),

                                currentUserId
                        );


        validateCustomerLocation(
                booking
        );


        String source =
                normalizeSource(
                        request.getSource()
                );


        // =====================================================
        // DISTANCE CŨ
        // =====================================================

        double distanceMeters =
                geoDistanceCalculator
                        .calculateMeters(

                                request.getLatitude(),

                                request.getLongitude(),

                                booking.getCustomerLatitude(),

                                booking.getCustomerLongitude()
                        );


        boolean withinArrivalRadius =
                distanceMeters
                <= arrivalRadiusMeters;


        boolean accuracyAvailable =
                request.getAccuracy()
                != null;


        boolean accuracyAccepted =
                accuracyAvailable
                &&
                request.getAccuracy()
                        >= 0
                &&
                request.getAccuracy()
                        <= maxAccuracyMeters;


        boolean realGps =
                SOURCE_REAL.equals(
                        source
                );


        /*
         * =====================================================
         * ARRIVAL RULE CŨ
         * =====================================================
         *
         * Chỉ GPS thật mới mở quyền "Báo đã đến".
         *
         * DEMO vẫn:
         *
         * - lưu Redis;
         * - publish WebSocket;
         * - chạy marker.
         *
         * Nhưng arrivalAllowed = false.
         */
        boolean arrivalAllowed =
                realGps
                &&
                withinArrivalRadius
                &&
                accuracyAccepted;


        String arrivalReason =
                buildRealtimeArrivalReason(

                        source,

                        distanceMeters,

                        withinArrivalRadius,

                        request.getAccuracy(),

                        accuracyAvailable,

                        accuracyAccepted
                );


        // =====================================================
        // STAFF NEARBY RULE MỚI
        // =====================================================

        /*
         * Không thay đổi arrivalAllowed.
         *
         * STAFF_NEARBY:
         *
         * - GPS phải REAL;
         * - accuracy phải đạt;
         * - distance <= nearby radius.
         *
         * Ví dụ:
         *
         * distance = 700m:
         *
         * nearbyEligible = true
         * arrivalAllowed = false
         *
         * distance = 250m:
         *
         * nearbyEligible = true
         * arrivalAllowed = true
         */
        boolean nearbyEligible =
                realGps
                &&
                accuracyAccepted
                &&
                distanceMeters
                        <= nearbyRadiusMeters;


        // =====================================================
        // BUILD LOCATION DTO
        // =====================================================

        /*
         * Giữ nguyên toàn bộ field cũ.
         */
        TrackingLocationDTO location =
                TrackingLocationDTO
                        .builder()

                        .bookingId(
                                request.getBookingId()
                        )

                        .moverUserId(
                                currentUserId
                        )

                        .providerId(
                                booking.getProviderId()
                        )

                        .trackingStatus(
                                booking.getStatus()
                        )

                        .stopped(
                                false
                        )

                        .latitude(
                                request.getLatitude()
                        )

                        .longitude(
                                request.getLongitude()
                        )

                        .accuracy(
                                request.getAccuracy()
                        )

                        .distanceToCustomerMeters(
                                distanceMeters
                        )

                        .withinArrivalRadius(
                                withinArrivalRadius
                        )

                        .arrivalAllowed(
                                arrivalAllowed
                        )

                        .arrivalReason(
                                arrivalReason
                        )

                        .speed(
                                request.getSpeed()
                        )

                        .heading(
                                request.getHeading()
                        )

                        .source(
                                source
                        )

                        .updatedAt(
                                LocalDateTime.now()
                        )

                        .build();


        // =====================================================
        // REDIS CŨ
        // =====================================================

        /*
         * Redis lưu trạng thái backend đã xử lý.
         */
        redisService.saveLatestLocation(
                location
        );


        // =====================================================
        // BOOKING TRACKING WEBSOCKET CŨ
        // =====================================================

        /*
         * Publish realtime cho tracking theo booking.
         */
        publishService.publishLocation(
                location
        );


        // =====================================================
        // PROVIDER EMPLOYEE TRACKING CŨ
        // =====================================================

        /*
         * Nếu booking được phân công Staff:
         *
         * - lưu thêm vị trí mới nhất theo nhân viên;
         * - publish realtime cho bản đồ tổng nhân viên
         *   của Provider.
         *
         * GIỮ NGUYÊN nghiệp vụ cũ.
         */
        if (
                booking.getStaffUserId()
                != null
        ) {

            redisService
                    .saveLatestEmployeeLocation(
                            location
                    );


            publishService
                    .publishEmployeeLocation(

                            booking.getProviderId(),

                            location
                    );
        }


        // =====================================================
        // STAFF NEARBY NOTIFICATION MỚI
        // =====================================================

        /*
         * Chạy SAU các nghiệp vụ GPS/Redis/WebSocket cũ.
         *
         * Vì vậy nếu notification service-side gặp lỗi,
         * tracking chính vẫn không bị hỏng.
         */
        tryNotifyStaffNearby(

                booking,

                request,

                currentUserId,

                distanceMeters,

                nearbyEligible
        );


        return location;
    }


    // =========================================================
    // STAFF NEARBY
    // =========================================================

    private void tryNotifyStaffNearby(
            BookingMapDTO booking,
            GpsLocationRequestDTO request,
            Long currentUserId,
            double distanceMeters,
            boolean nearbyEligible
    ) {

        /*
         * Chưa đủ điều kiện thì không làm gì.
         */
        if (
                !nearbyEligible
        ) {

            return;
        }


        Long bookingId =
                request.getBookingId();


        /*
         * =====================================================
         * DEDUP LỚP 1 - MAP REDIS
         * =====================================================
         *
         * GPS có thể gửi liên tục:
         *
         * 790m
         * 760m
         * 700m
         * 650m
         * ...
         *
         * nhưng chỉ request đầu tiên được đi tiếp.
         */
        boolean acquired =
                nearbyNotificationRedisService
                        .tryAcquire(
                                bookingId
                        );


        if (
                !acquired
        ) {

            return;
        }


        try {

            BookingStaffNearbyRequestDTO requestDTO =
                    BookingStaffNearbyRequestDTO
                            .builder()

                            .distanceMeters(
                                    distanceMeters
                            )

                            .accuracyMeters(
                                    request.getAccuracy()
                            )

                            .moverUserId(
                                    currentUserId
                            )

                            .build();


            /*
             * =================================================
             * MAP -> BOOKING
             * =================================================
             *
             * Feign dùng Eureka service name.
             *
             * Map Service KHÔNG:
             *
             * - ghi Booking DB;
             * - ghi Notification DB;
             * - tự tạo Outbox.
             *
             * Booking Service mới là source of truth.
             */
            bookingNotificationClient
                    .notifyStaffNearby(

                            bookingId,

                            internalServiceKey,

                            requestDTO
                    );


            log.info(
                    "BOOKING_STAFF_NEARBY command sent "
                            + "| bookingId={} "
                            + "| moverUserId={} "
                            + "| providerId={} "
                            + "| distanceMeters={} "
                            + "| accuracyMeters={}",
                    bookingId,
                    currentUserId,
                    booking.getProviderId(),
                    distanceMeters,
                    request.getAccuracy()
            );


        } catch (
                Exception exception
        ) {

            /*
             * =================================================
             * KHÔNG ĐỂ NOTIFICATION PHÁ TRACKING
             * =================================================
             *
             * Nếu Booking Service:
             *
             * - down;
             * - timeout;
             * - Eureka chưa tìm thấy;
             * - internal request lỗi;
             *
             * thì GPS hiện tại vẫn đã:
             *
             * - lưu Redis;
             * - publish WebSocket;
             * - publish employee tracking.
             *
             * Release key để GPS tiếp theo retry.
             */
            nearbyNotificationRedisService
                    .release(
                            bookingId
                    );


            log.warn(
                    "Không thể gửi BOOKING_STAFF_NEARBY "
                            + "| bookingId={} "
                            + "| error={}",
                    bookingId,
                    exception.getMessage()
            );
        }
    }


    // =========================================================
    // ARRIVAL REASON CŨ
    // =========================================================

    private String buildRealtimeArrivalReason(
            String source,
            double distanceMeters,
            boolean withinArrivalRadius,
            Double accuracy,
            boolean accuracyAvailable,
            boolean accuracyAccepted
    ) {

        if (
                SOURCE_DEMO.equals(
                        source
                )
        ) {

            return "Demo GPS chỉ dùng để mô phỏng di chuyển. "
                    + "Hãy tắt Demo và chờ GPS thật để xác nhận đến nơi";
        }


        if (
                !withinArrivalRadius
        ) {

            return "Bạn còn cách vị trí khách "
                    + Math.round(
                            distanceMeters
                    )
                    + " mét. Chỉ được báo đã đến trong phạm vi "
                    + Math.round(
                            arrivalRadiusMeters
                    )
                    + " mét";
        }


        if (
                !accuracyAvailable
        ) {

            return "Đã vào phạm vi khách hàng "
                    + "nhưng chưa nhận được độ chính xác GPS";
        }


        if (
                !accuracyAccepted
        ) {

            return "Đã vào phạm vi khách hàng "
                    + "nhưng GPS chưa đủ chính xác. "
                    + "Sai số hiện tại: "
                    + Math.round(
                            accuracy
                    )
                    + " mét, yêu cầu không vượt quá "
                    + Math.round(
                            maxAccuracyMeters
                    )
                    + " mét";
        }


        return "Đủ điều kiện báo đã đến";
    }


    // =========================================================
    // CHECK ARRIVAL CŨ
    // =========================================================

    /**
     * Kiểm tra lại lần cuối khi người thực hiện
     * bấm Báo đã đến.
     *
     * GIỮ NGUYÊN nghiệp vụ cũ.
     */
    public ArrivalCheckResponseDTO checkArrivalEligibility(
            Long bookingId,
            Long currentUserId
    ) {

        BookingMapDTO booking =
                validationService
                        .validateMoverAndReturnBooking(

                                bookingId,

                                currentUserId
                        );


        TrackingLocationDTO latest =
                redisService
                        .getLatestLocationObject(
                                bookingId
                        );


        if (
                latest == null
        ) {

            return denied(
                    bookingId,
                    currentUserId,
                    null,
                    "Chưa nhận được vị trí GPS"
            );
        }


        if (
                !currentUserId.equals(
                        latest.getMoverUserId()
                )
        ) {

            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "GPS gần nhất không thuộc người thực hiện booking"
            );
        }


        if (
                !SOURCE_REAL.equals(
                        normalizeSource(
                                latest.getSource()
                        )
                )
        ) {

            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "GPS Demo không được dùng để xác nhận đến nơi"
            );
        }


        if (
                latest.getUpdatedAt()
                == null
        ) {

            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "GPS không có thời gian cập nhật"
            );
        }


        long gpsAgeSeconds =
                Duration
                        .between(

                                latest.getUpdatedAt(),

                                LocalDateTime.now()
                        )
                        .getSeconds();


        if (
                gpsAgeSeconds < 0
                ||
                gpsAgeSeconds
                        > maxGpsAgeSeconds
        ) {

            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "GPS đã cũ. Vui lòng bật định vị và thử lại"
            );
        }


        if (
                latest.getAccuracy()
                == null
        ) {

            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "Không xác định được độ chính xác GPS"
            );
        }


        if (
                latest.getAccuracy()
                        < 0
                ||
                latest.getAccuracy()
                        > maxAccuracyMeters
        ) {

            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "GPS chưa đủ chính xác. Sai số hiện tại: "
                            + Math.round(
                                    latest.getAccuracy()
                            )
                            + " mét"
            );
        }


        validateCustomerLocation(
                booking
        );


        double distanceMeters =
                geoDistanceCalculator
                        .calculateMeters(

                                latest.getLatitude(),

                                latest.getLongitude(),

                                booking.getCustomerLatitude(),

                                booking.getCustomerLongitude()
                        );


        boolean withinRadius =
                distanceMeters
                <= arrivalRadiusMeters;


        if (
                !withinRadius
        ) {

            return ArrivalCheckResponseDTO
                    .builder()

                    .bookingId(
                            bookingId
                    )

                    .moverUserId(
                            currentUserId
                    )

                    .latitude(
                            latest.getLatitude()
                    )

                    .longitude(
                            latest.getLongitude()
                    )

                    .accuracy(
                            latest.getAccuracy()
                    )

                    .distanceMeters(
                            distanceMeters
                    )

                    .withinArrivalRadius(
                            false
                    )

                    .allowed(
                            false
                    )

                    .gpsUpdatedAt(
                            latest.getUpdatedAt()
                    )

                    .reason(
                            "Bạn còn cách vị trí khách "
                                    + Math.round(
                                            distanceMeters
                                    )
                                    + " mét. Chỉ được báo đến trong phạm vi "
                                    + Math.round(
                                            arrivalRadiusMeters
                                    )
                                    + " mét"
                    )

                    .build();
        }


        return ArrivalCheckResponseDTO
                .builder()

                .bookingId(
                        bookingId
                )

                .moverUserId(
                        currentUserId
                )

                .latitude(
                        latest.getLatitude()
                )

                .longitude(
                        latest.getLongitude()
                )

                .accuracy(
                        latest.getAccuracy()
                )

                .distanceMeters(
                        distanceMeters
                )

                .withinArrivalRadius(
                        true
                )

                .allowed(
                        true
                )

                .gpsUpdatedAt(
                        latest.getUpdatedAt()
                )

                .reason(
                        "Đủ điều kiện báo đã đến"
                )

                .build();
    }


    // =========================================================
    // GET LATEST LOCATION CŨ
    // =========================================================

    public String getLatestLocation(
            Long bookingId
    ) {

        return redisService
                .getLatestLocation(
                        bookingId
                );
    }


    // =========================================================
    // STOP TRACKING CŨ
    // =========================================================

    public void stopTracking(
            Long bookingId
    ) {

        /*
         * =====================================================
         * GIỮ NGUYÊN TOÀN BỘ LOGIC CŨ
         * =====================================================
         */

        TrackingLocationDTO latest =
                redisService
                        .getLatestLocationObject(
                                bookingId
                        );


        redisService.deleteTracking(
                bookingId
        );


        if (
                latest != null
        ) {

            redisService
                    .deleteEmployeeLocationIfBookingMatches(

                            latest.getMoverUserId(),

                            bookingId
                    );


            /*
             * Báo cho màn hình tổng Provider
             * xóa marker nhân viên ngay.
             */
            publishService
                    .publishEmployeeStopped(

                            latest.getProviderId(),

                            latest
                    );
        }


        /*
         * Giữ nguyên event cho màn hình
         * tracking một booking.
         */
        publishService.publishStopped(
                bookingId
        );


        validationService.evictBooking(
                bookingId
        );


        /*
         * QUAN TRỌNG:
         *
         * KHÔNG xóa:
         *
         * tracking:nearby-notified:<bookingId>
         *
         * tại đây.
         *
         * Nếu xóa thì tracking được mở lại
         * có thể phát STAFF_NEARBY lần nữa.
         *
         * Redis TTL tự dọn key sau này.
         * Booking Outbox còn có dedup cuối cùng.
         */
    }


    // =========================================================
    // VALIDATE GPS REQUEST CŨ
    // =========================================================

    private void validateGpsRequest(
            GpsLocationRequestDTO request
    ) {

        if (
                request == null
        ) {

            throw new IllegalArgumentException(
                    "Dữ liệu GPS không được để trống"
            );
        }


        if (
                request.getBookingId()
                == null
        ) {

            throw new IllegalArgumentException(
                    "Thiếu bookingId"
            );
        }


        if (
                request.getLatitude()
                        == null
                ||
                request.getLongitude()
                        == null
        ) {

            throw new IllegalArgumentException(
                    "Thiếu tọa độ GPS"
            );
        }


        if (
                request.getLatitude()
                        < -90
                ||
                request.getLatitude()
                        > 90
        ) {

            throw new IllegalArgumentException(
                    "Latitude không hợp lệ"
            );
        }


        if (
                request.getLongitude()
                        < -180
                ||
                request.getLongitude()
                        > 180
        ) {

            throw new IllegalArgumentException(
                    "Longitude không hợp lệ"
            );
        }


        if (
                request.getAccuracy()
                        != null
                &&
                request.getAccuracy()
                        < 0
        ) {

            throw new IllegalArgumentException(
                    "Độ chính xác GPS không hợp lệ"
            );
        }


        normalizeSource(
                request.getSource()
        );
    }


    // =========================================================
    // VALIDATE CUSTOMER LOCATION CŨ
    // =========================================================

    private void validateCustomerLocation(
            BookingMapDTO booking
    ) {

        if (
                booking.getCustomerLatitude()
                        == null
                ||
                booking.getCustomerLongitude()
                        == null
        ) {

            throw new IllegalStateException(
                    "Booking không có vị trí khách hàng"
            );
        }
    }


    // =========================================================
    // NORMALIZE SOURCE CŨ
    // =========================================================

    private String normalizeSource(
            String source
    ) {

        if (
                source == null
                ||
                source.isBlank()
        ) {

            return SOURCE_REAL;
        }


        String normalized =
                source
                        .trim()
                        .toUpperCase();


        if (
                !SOURCE_REAL.equals(
                        normalized
                )
                &&
                !SOURCE_DEMO.equals(
                        normalized
                )
        ) {

            throw new IllegalArgumentException(
                    "source GPS chỉ được là REAL hoặc DEMO"
            );
        }


        return normalized;
    }


    // =========================================================
    // DENIED RESPONSE CŨ
    // =========================================================

    private ArrivalCheckResponseDTO denied(
            Long bookingId,
            Long moverUserId,
            TrackingLocationDTO latest,
            String reason
    ) {

        return ArrivalCheckResponseDTO
                .builder()

                .bookingId(
                        bookingId
                )

                .moverUserId(
                        moverUserId
                )

                .latitude(
                        latest != null
                                ? latest.getLatitude()
                                : null
                )

                .longitude(
                        latest != null
                                ? latest.getLongitude()
                                : null
                )

                .accuracy(
                        latest != null
                                ? latest.getAccuracy()
                                : null
                )

                .distanceMeters(
                        latest != null

                                ? latest
                                        .getDistanceToCustomerMeters()

                                : null
                )

                .withinArrivalRadius(
                        false
                )

                .allowed(
                        false
                )

                .gpsUpdatedAt(
                        latest != null
                                ? latest.getUpdatedAt()
                                : null
                )

                .reason(
                        reason
                )

                .build();
    }
}