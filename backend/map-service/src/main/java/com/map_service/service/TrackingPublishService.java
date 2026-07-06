package com.map_service.service;

import com.map_service.dto.TrackingLocationDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

/**
 * Service chuyên gửi dữ liệu realtime qua WebSocket.
 *
 * Nhiệm vụ:
 * - Khi có GPS mới: publish cho khách hàng đang theo dõi booking.
 * - Khi tracking kết thúc: gửi tín hiệu dừng tracking.
 */
@Service
@RequiredArgsConstructor
public class TrackingPublishService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Gửi vị trí GPS mới nhất tới tất cả client đang subscribe booking này.
     *
     * Frontend customer sẽ subscribe:
     * /topic/tracking/{bookingId}
     *
     * Ví dụ:
     * /topic/tracking/1
     */
    public void publishLocation(TrackingLocationDTO location) {
        messagingTemplate.convertAndSend(
                "/topic/tracking/" + location.getBookingId(),
                location
        );
    }

    /**
     * Gửi tín hiệu kết thúc tracking.
     *
     * Dùng khi booking chuyển ARRIVED/COMPLETED
     * hoặc khi hệ thống muốn dừng Map Live.
     */
    public void publishStopped(Long bookingId) {
        messagingTemplate.convertAndSend(
                "/topic/tracking/" + bookingId,
                "TRACKING_STOPPED"
        );
    }
}