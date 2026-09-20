package com.map_service.service;

import com.map_service.dto.TrackingLocationDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

/**
 * Service chuyên gửi dữ liệu realtime qua WebSocket.
 *
 * Nhiệm vụ:
 * - Khi có GPS mới: publish cho client đang theo dõi booking.
 * - Khi Staff có GPS mới: publish cho bản đồ tổng nhân viên của Provider.
 * - Khi tracking kết thúc: gửi tín hiệu dừng tracking.
 */
@Service
@RequiredArgsConstructor
public class TrackingPublishService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Realtime cho một booking.
     *
     * Frontend subscribe:
     * /topic/tracking/{bookingId}
     */
    public void publishLocation(
            TrackingLocationDTO location
    ) {
        messagingTemplate.convertAndSend(
                "/topic/tracking/" + location.getBookingId(),
                location
        );
    }

    /**
     * Realtime cho bản đồ tổng nhân viên của Provider.
     *
     * Provider frontend subscribe:
     * /topic/provider/{providerId}/employees
     *
     * Mỗi khi một Staff gửi GPS mới,
     * marker tương ứng trên bản đồ Provider sẽ được cập nhật.
     */
    public void publishEmployeeLocation(
            Long providerId,
            TrackingLocationDTO location
    ) {
        if (providerId == null) {
            throw new IllegalArgumentException(
                    "providerId không được để trống"
            );
        }

        if (location == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu vị trí nhân viên không được để trống"
            );
        }

        messagingTemplate.convertAndSend(
                "/topic/provider/"
                        + providerId
                        + "/employees",
                location
        );
    }

    /**
    * Báo cho bản đồ tổng Provider rằng
    * một nhân viên đã kết thúc tracking.
    */
    public void publishEmployeeStopped(
                Long providerId,
                TrackingLocationDTO latest
    ) {
        if (
                providerId == null
                || latest == null
                || latest.getMoverUserId() == null
        ) {
                return;
        }

        TrackingLocationDTO stoppedEvent =
                TrackingLocationDTO.builder()
                        .bookingId(
                                latest.getBookingId())
                        .moverUserId(
                                latest.getMoverUserId())
                        .providerId(
                                providerId)
                        .trackingStatus(
                                "COMPLETION_CONFIRMING")
                        .stopped(true)
                        .updatedAt(
                                java.time.LocalDateTime.now())
                        .build();

        messagingTemplate.convertAndSend(
                "/topic/provider/"
                        + providerId
                        + "/employees",
                stoppedEvent
        );
    }

    /**
     * Gửi tín hiệu kết thúc tracking của booking.
     */
    public void publishStopped(
            Long bookingId
    ) {
        messagingTemplate.convertAndSend(
                "/topic/tracking/" + bookingId,
                "TRACKING_STOPPED"
        );
    }
}