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

    public TrackingLocationDTO receiveGps(
            GpsLocationRequestDTO request,
            Long currentUserId
    ) {
        validateGpsRequest(request);

        BookingMapDTO booking =
                validationService.validateMoverAndReturnBooking(
                        request.getBookingId(),
                        currentUserId
                );

        validateCustomerLocation(booking);

        double distanceMeters =
                geoDistanceCalculator.calculateMeters(
                        request.getLatitude(),
                        request.getLongitude(),
                        booking.getCustomerLatitude(),
                        booking.getCustomerLongitude()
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
                                distanceMeters
                                        <= arrivalRadiusMeters
                        )
                        .speed(
                                request.getSpeed()
                        )
                        .heading(
                                request.getHeading()
                        )
                        .updatedAt(
                                LocalDateTime.now()
                        )
                        .build();

        redisService.saveLatestLocation(location);
        publishService.publishLocation(location);

        return location;
    }

    /**
     * Kiểm tra lại GPS ngay khi nhân viên bấm Báo đã đến.
     */
    public ArrivalCheckResponseDTO checkArrivalEligibility(
            Long bookingId,
            Long currentUserId
    ) {
        BookingMapDTO booking =
                validationService.validateMoverAndReturnBooking(
                        bookingId,
                        currentUserId
                );

        TrackingLocationDTO latest =
                redisService.getLatestLocationObject(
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
                latest.getMoverUserId())) {
            return denied(
                    bookingId,
                    currentUserId,
                    latest,
                    "GPS gần nhất không thuộc người thực hiện booking"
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
                || gpsAgeSeconds > maxGpsAgeSeconds) {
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

        if (latest.getAccuracy()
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

        /*
         * Tính lại từ tọa độ mới nhất và vị trí khách.
         * Không tin hoàn toàn distance đã lưu trước đó.
         */
        double distanceMeters =
                geoDistanceCalculator.calculateMeters(
                        latest.getLatitude(),
                        latest.getLongitude(),
                        booking.getCustomerLatitude(),
                        booking.getCustomerLongitude()
                );

        boolean withinRadius =
                distanceMeters <= arrivalRadiusMeters;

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

    public String getLatestLocation(Long bookingId) {
        return redisService.getLatestLocation(
                bookingId
        );
    }

    public void stopTracking(Long bookingId) {
        redisService.deleteTracking(bookingId);
        publishService.publishStopped(bookingId);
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
                                ? latest.getDistanceToCustomerMeters()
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