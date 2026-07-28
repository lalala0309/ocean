package com.map_service.service;

import java.time.Duration;
import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.map_service.dto.ArrivalCheckResponseDTO;
import com.map_service.dto.BookingMapDTO;
import com.map_service.dto.GpsLocationRequestDTO;
import com.map_service.dto.TrackingInitResponseDTO;
import com.map_service.dto.TrackingLocationDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MapTrackingService {

    private static final String SOURCE_REAL = "REAL";
    private static final String SOURCE_DEMO = "DEMO";

    private final TrackingValidationService validationService;
    private final TrackingRedisService redisService;
    private final TrackingPublishService publishService;
    private final GeoDistanceCalculator geoDistanceCalculator;

    @Value("${app.tracking.arrival.radius-meters:300}")
    private double arrivalRadiusMeters;

    @Value("${app.tracking.arrival.max-accuracy-meters:100}")
    private double maxAccuracyMeters;

    @Value("${app.tracking.arrival.max-gps-age-seconds:30}")
    private long maxGpsAgeSeconds;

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
                redisService.getLatestLocation(
                        bookingId
                );

        return TrackingInitResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .bookingStatus(booking.getStatus())
                .customerLatitude(
                        booking.getCustomerLatitude()
                )
                .customerLongitude(
                        booking.getCustomerLongitude()
                )
                .moverUserId(moverUserId)
                .moverType(moverType)
                .latestLocation(latestLocation)
                .message("Tracking init thành công")
                .build();
    }

    /**
     * Backend là nơi duy nhất:
     * - tính khoảng cách;
     * - kiểm tra accuracy;
     * - quyết định arrivalAllowed.
     *
     * Frontend chỉ gửi GPS và chờ TrackingLocationDTO qua WebSocket.
     */
    public TrackingLocationDTO receiveGps(
            GpsLocationRequestDTO request,
            Long currentUserId
    ) {
        validateGpsRequest(request);

        BookingMapDTO booking =
                validationService
                        .validateMoverAndReturnBooking(
                                request.getBookingId(),
                                currentUserId
                        );

        validateCustomerLocation(booking);

        String source =
                normalizeSource(
                        request.getSource()
                );

        double distanceMeters =
                geoDistanceCalculator.calculateMeters(
                        request.getLatitude(),
                        request.getLongitude(),
                        booking.getCustomerLatitude(),
                        booking.getCustomerLongitude()
                );

        boolean withinArrivalRadius =
                distanceMeters <= arrivalRadiusMeters;

        boolean accuracyAvailable =
                request.getAccuracy() != null;

        boolean accuracyAccepted =
                accuracyAvailable
                        && request.getAccuracy() >= 0
                        && request.getAccuracy()
                        <= maxAccuracyMeters;

        boolean realGps =
                SOURCE_REAL.equals(source);

        /*
         * Chỉ GPS thật mới có thể mở nút.
         * DEMO vẫn được lưu/publish để mô phỏng marker,
         * nhưng arrivalAllowed luôn false.
         */
        boolean arrivalAllowed =
                realGps
                        && withinArrivalRadius
                        && accuracyAccepted;

        String arrivalReason =
                buildRealtimeArrivalReason(
                        source,
                        distanceMeters,
                        withinArrivalRadius,
                        request.getAccuracy(),
                        accuracyAvailable,
                        accuracyAccepted
                );

        TrackingLocationDTO location =
                TrackingLocationDTO.builder()
                        .bookingId(
                                request.getBookingId()
                        )
                        .moverUserId(
                                currentUserId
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
                        .source(source)
                        .updatedAt(
                                LocalDateTime.now()
                        )
                        .build();

        /*
         * Redis lưu trạng thái backend đã xử lý.
         */
        redisService.saveLatestLocation(location);

        /*
         * Sau khi lưu thành công, publish đúng object đó.
         * Marker và nút frontend cùng nhận một nguồn dữ liệu.
         */
        publishService.publishLocation(location);

        return location;
    }

    private String buildRealtimeArrivalReason(
            String source,
            double distanceMeters,
            boolean withinArrivalRadius,
            Double accuracy,
            boolean accuracyAvailable,
            boolean accuracyAccepted
    ) {
        if (SOURCE_DEMO.equals(source)) {
            return "Demo GPS chỉ dùng để mô phỏng di chuyển. "
                    + "Hãy tắt Demo và chờ GPS thật để xác nhận đến nơi";
        }

        if (!withinArrivalRadius) {
            return "Bạn còn cách vị trí khách "
                    + Math.round(distanceMeters)
                    + " mét. Chỉ được báo đã đến trong phạm vi "
                    + Math.round(arrivalRadiusMeters)
                    + " mét";
        }

        if (!accuracyAvailable) {
            return "Đã vào phạm vi khách hàng nhưng chưa nhận được độ chính xác GPS";
        }

        if (!accuracyAccepted) {
            return "Đã vào phạm vi khách hàng nhưng GPS chưa đủ chính xác. "
                    + "Sai số hiện tại: "
                    + Math.round(accuracy)
                    + " mét, yêu cầu không vượt quá "
                    + Math.round(maxAccuracyMeters)
                    + " mét";
        }

        return "Đủ điều kiện báo đã đến";
    }

    /**
     * Kiểm tra lại lần cuối khi người thực hiện bấm Báo đã đến.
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

        if (latest == null) {
            return denied(
                    bookingId,
                    currentUserId,
                    null,
                    "Chưa nhận được vị trí GPS"
            );
        }

        if (!currentUserId.equals(
                latest.getMoverUserId()
        )) {
            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "GPS gần nhất không thuộc người thực hiện booking"
            );
        }

        if (!SOURCE_REAL.equals(
                normalizeSource(
                        latest.getSource()
                )
        )) {
            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "GPS Demo không được dùng để xác nhận đến nơi"
            );
        }

        if (latest.getUpdatedAt() == null) {
            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "GPS không có thời gian cập nhật"
            );
        }

        long gpsAgeSeconds =
                Duration.between(
                        latest.getUpdatedAt(),
                        LocalDateTime.now()
                ).getSeconds();

        if (gpsAgeSeconds < 0
                || gpsAgeSeconds
                > maxGpsAgeSeconds) {
            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "GPS đã cũ. Vui lòng bật định vị và thử lại"
            );
        }

        if (latest.getAccuracy() == null) {
            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "Không xác định được độ chính xác GPS"
            );
        }

        if (latest.getAccuracy() < 0
                || latest.getAccuracy()
                > maxAccuracyMeters) {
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

        validateCustomerLocation(booking);

        double distanceMeters =
                geoDistanceCalculator.calculateMeters(
                        latest.getLatitude(),
                        latest.getLongitude(),
                        booking.getCustomerLatitude(),
                        booking.getCustomerLongitude()
                );

        boolean withinRadius =
                distanceMeters
                        <= arrivalRadiusMeters;

        if (!withinRadius) {
            return ArrivalCheckResponseDTO.builder()
                    .bookingId(bookingId)
                    .moverUserId(currentUserId)
                    .latitude(latest.getLatitude())
                    .longitude(latest.getLongitude())
                    .accuracy(latest.getAccuracy())
                    .distanceMeters(distanceMeters)
                    .withinArrivalRadius(false)
                    .allowed(false)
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

        return ArrivalCheckResponseDTO.builder()
                .bookingId(bookingId)
                .moverUserId(currentUserId)
                .latitude(latest.getLatitude())
                .longitude(latest.getLongitude())
                .accuracy(latest.getAccuracy())
                .distanceMeters(distanceMeters)
                .withinArrivalRadius(true)
                .allowed(true)
                .gpsUpdatedAt(
                        latest.getUpdatedAt()
                )
                .reason("Đủ điều kiện báo đã đến")
                .build();
    }

    public String getLatestLocation(
            Long bookingId
    ) {
        return redisService.getLatestLocation(
                bookingId
        );
    }

    public void stopTracking(
            Long bookingId
    ) {
        redisService.deleteTracking(bookingId);
        publishService.publishStopped(bookingId);
        validationService.evictBooking(bookingId);
    }

    private void validateGpsRequest(
            GpsLocationRequestDTO request
    ) {
        if (request == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu GPS không được để trống"
            );
        }

        if (request.getBookingId() == null) {
            throw new IllegalArgumentException(
                    "Thiếu bookingId"
            );
        }

        if (request.getLatitude() == null
                || request.getLongitude() == null) {
            throw new IllegalArgumentException(
                    "Thiếu tọa độ GPS"
            );
        }

        if (request.getLatitude() < -90
                || request.getLatitude() > 90) {
            throw new IllegalArgumentException(
                    "Latitude không hợp lệ"
            );
        }

        if (request.getLongitude() < -180
                || request.getLongitude() > 180) {
            throw new IllegalArgumentException(
                    "Longitude không hợp lệ"
            );
        }

        if (request.getAccuracy() != null
                && request.getAccuracy() < 0) {
            throw new IllegalArgumentException(
                    "Độ chính xác GPS không hợp lệ"
            );
        }

        normalizeSource(
                request.getSource()
        );
    }

    private void validateCustomerLocation(
            BookingMapDTO booking
    ) {
        if (booking.getCustomerLatitude() == null
                || booking.getCustomerLongitude() == null) {
            throw new IllegalStateException(
                    "Booking không có vị trí khách hàng"
            );
        }
    }

    private String normalizeSource(
            String source
    ) {
        if (source == null
                || source.isBlank()) {
            return SOURCE_REAL;
        }

        String normalized =
                source.trim().toUpperCase();

        if (!SOURCE_REAL.equals(normalized)
                && !SOURCE_DEMO.equals(normalized)) {
            throw new IllegalArgumentException(
                    "source GPS chỉ được là REAL hoặc DEMO"
            );
        }

        return normalized;
    }

    private ArrivalCheckResponseDTO denied(
            Long bookingId,
            Long moverUserId,
            TrackingLocationDTO latest,
            String reason
    ) {
        return ArrivalCheckResponseDTO.builder()
                .bookingId(bookingId)
                .moverUserId(moverUserId)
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
                .withinArrivalRadius(false)
                .allowed(false)
                .gpsUpdatedAt(
                        latest != null
                                ? latest.getUpdatedAt()
                                : null
                )
                .reason(reason)
                .build();
    }
}