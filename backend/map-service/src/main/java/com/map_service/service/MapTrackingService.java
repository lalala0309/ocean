package com.map_service.service;

import com.map_service.dto.BookingMapDTO;
import com.map_service.dto.GpsLocationRequestDTO;
import com.map_service.dto.TrackingInitResponseDTO;
import com.map_service.dto.TrackingLocationDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * Service điều phối chính của Map Live.
 *
 * File này không trực tiếp:
 * - gọi booking-service
 * - gọi provider-service
 * - thao tác Redis
 * - publish WebSocket
 *
 * Các việc đó đã được tách ra:
 * - TrackingValidationService: kiểm tra booking và quyền gửi GPS
 * - TrackingRedisService: lưu/đọc/xóa Redis
 * - TrackingPublishService: gửi dữ liệu realtime qua WebSocket
 */
@Service
@RequiredArgsConstructor
public class MapTrackingService {

    private final TrackingValidationService validationService;
    private final TrackingRedisService redisService;
    private final TrackingPublishService publishService;

    /**
     * API khởi tạo Map Live.
     *
     * Dùng khi:
     * - khách hàng mở màn hình theo dõi
     * - provider/staff mở màn hình chỉ đường
     */
    public TrackingInitResponseDTO getTrackingInit(Long bookingId) {

        BookingMapDTO booking =
                validationService.getValidOnTheWayBooking(bookingId);

        Long moverUserId =
                validationService.resolveMoverUserId(booking);

        String moverType =
                validationService.resolveMoverType(booking);

        String latestLocation =
                redisService.getLatestLocation(bookingId);

        return TrackingInitResponseDTO.builder()
                .bookingId(booking.getBookingId())
                .bookingStatus(booking.getStatus())
                .customerLatitude(booking.getCustomerLatitude())
                .customerLongitude(booking.getCustomerLongitude())
                .moverUserId(moverUserId)
                .moverType(moverType)
                .latestLocation(latestLocation)
                .message("Tracking init thành công")
                .build();
    }

    /**
     * Nhận GPS mới từ người thực hiện.
     *
     * currentUserId phải lấy từ JWT.
     * Không được lấy userId từ request body.
     */
    public TrackingLocationDTO receiveGps(
            GpsLocationRequestDTO request,
            Long currentUserId
    ) {

        validationService.validateMover(
                request.getBookingId(),
                currentUserId
        );

        TrackingLocationDTO location = TrackingLocationDTO.builder()
                .bookingId(request.getBookingId())
                .moverUserId(currentUserId)
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .speed(request.getSpeed())
                .heading(request.getHeading())
                .updatedAt(LocalDateTime.now())
                .build();

        redisService.saveLatestLocation(location);
        publishService.publishLocation(location);

        return location;
    }

    /**
     * Đọc vị trí GPS mới nhất từ Redis.
     */
    public String getLatestLocation(Long bookingId) {
        return redisService.getLatestLocation(bookingId);
    }

    /**
     * Dừng tracking.
     *
     * Dùng khi booking ARRIVED / COMPLETED hoặc khi muốn xóa tracking tạm.
     */
    public void stopTracking(Long bookingId) {
        redisService.deleteTracking(bookingId);
        publishService.publishStopped(bookingId);
    }
}