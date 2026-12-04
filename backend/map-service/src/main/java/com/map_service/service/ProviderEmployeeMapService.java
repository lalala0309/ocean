package com.map_service.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;

import org.springframework.stereotype.Service;

import com.map_service.client.BookingClient;
import com.map_service.client.ProviderClient;
import com.map_service.dto.BookingMapDTO;
import com.map_service.dto.ProviderEmployeeLocationDTO;
import com.map_service.dto.ProviderEmployeeMapDTO;
import com.map_service.dto.ProviderIdentityDTO;
import com.map_service.dto.TrackingLocationDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderEmployeeMapService {

    /*
     * Nếu GPS không được cập nhật quá 30 giây
     * thì không còn xem là realtime.
     *
     * Vị trí vẫn được giữ để Provider biết
     * vị trí cuối cùng của nhân viên.
     */
    private static final long LIVE_THRESHOLD_SECONDS = 30;

    private final ProviderClient providerClient;
    private final BookingClient bookingClient;
    private final TrackingRedisService redisService;

    public List<ProviderEmployeeLocationDTO> getEmployeeLocations(
            Long providerId) {

        List<ProviderEmployeeMapDTO> employees =
                providerClient.getEmployeesByProviderId(
                        providerId);

        if (employees == null || employees.isEmpty()) {
            return List.of();
        }

        List<Long> userIds = employees.stream()
                .map(ProviderEmployeeMapDTO::getUserId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        Map<Long, TrackingLocationDTO> locations =
                redisService.getLatestEmployeeLocations(userIds);

        return employees.stream()
                .map(employee -> buildEmployeeLocation(
                        employee,
                        locations.get(employee.getUserId())))
                .toList();
    }

    /**
     * Lấy vị trí nhân viên của Provider đang đăng nhập.
     *
     * providerUserId là authId lấy từ JWT.
     * Map Service dùng authId này để tìm profileId của Provider,
     * sau đó lấy danh sách nhân viên và vị trí GPS tương ứng.
     */
    public List<ProviderEmployeeLocationDTO> getMyEmployeeLocations(
            Long providerUserId) {

        ProviderIdentityDTO identity =
                providerClient.getProviderIdentityByUserId(
                        providerUserId);

        if (identity == null
                || identity.getProfileId() == null) {

            throw new IllegalStateException(
                    "Không xác định được hồ sơ nhà cung cấp");
        }

        return getEmployeeLocations(
                identity.getProfileId());
    }

    private ProviderEmployeeLocationDTO buildEmployeeLocation(
            ProviderEmployeeMapDTO employee,
            TrackingLocationDTO location) {

        boolean hasLocation =
                location != null
                && location.getLatitude() != null
                && location.getLongitude() != null;

        String trackingStatus = null;
        boolean isLive = false;

        if (hasLocation) {

            trackingStatus =
                    getTrackingStatus(location);

            isLive =
                    isLocationLive(location);
        }

        return ProviderEmployeeLocationDTO.builder()
                .employeeId(employee.getEmployeeId())
                .providerId(employee.getProviderId())
                .userId(employee.getUserId())
                .displayName(employee.getDisplayName())
                .avatarUrl(employee.getAvatarUrl())
                .workStatus(employee.getWorkStatus())
                .isActive(employee.getIsActive())

                .hasLocation(hasLocation)

                .bookingId(
                        hasLocation
                                ? location.getBookingId()
                                : null)

                .latitude(
                        hasLocation
                                ? location.getLatitude()
                                : null)

                .longitude(
                        hasLocation
                                ? location.getLongitude()
                                : null)

                .updatedAt(
                        hasLocation
                                ? location.getUpdatedAt()
                                : null)

                .trackingStatus(trackingStatus)
                .isLive(isLive)

                .build();
    }

    /**
     * Lấy trạng thái hiện tại của booking
     * đang gắn với vị trí nhân viên.
     */
    private String getTrackingStatus(
            TrackingLocationDTO location) {

        if (location == null
                || location.getBookingId() == null) {
            return null;
        }

        try {

            BookingMapDTO booking =
                    bookingClient.getBookingForMap(
                            location.getBookingId());

            if (booking == null) {
                return null;
            }

            return booking.getStatus();

        } catch (Exception exception) {

            /*
             * Booking Service lỗi tạm thời không được
             * làm hỏng toàn bộ bản đồ nhân viên.
             */
            return null;
        }
    }

    /**
     * Kiểm tra vị trí có còn đang được cập nhật
     * gần realtime hay không.
     */
    private boolean isLocationLive(
            TrackingLocationDTO location) {

        if (location == null
                || location.getUpdatedAt() == null) {
            return false;
        }

        LocalDateTime liveThreshold =
                LocalDateTime.now()
                        .minusSeconds(
                                LIVE_THRESHOLD_SECONDS);

        return location.getUpdatedAt()
                .isAfter(liveThreshold);
    }
}