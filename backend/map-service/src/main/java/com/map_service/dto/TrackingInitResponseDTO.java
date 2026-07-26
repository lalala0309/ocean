package com.map_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * DTO trả về cho frontend khi mở màn hình Map Live.
 *
 * Frontend gọi:
 * GET /api/map/tracking/{bookingId}/init
 *
 * Response này giúp frontend biết:
 * - vị trí khách hàng
 * - ai là người đang di chuyển
 * - booking có đang ON_THE_WAY không
 * - Redis hiện có vị trí realtime mới nhất chưa
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TrackingInitResponseDTO {

    private Long bookingId;
    private String bookingStatus;

    // Vĩ độ vị trí khách hàng
    private Double customerLatitude;

    // Kinh độ vị trí khách hàng
    private Double customerLongitude;

    /**
     * UserId của người được phép gửi GPS.
     *
     * Có thể là:
     * - provider.userId nếu provider cá nhân
     * - staffUserId nếu provider là cửa hàng và có nhân viên được phân công
     */
    private Long moverUserId;

    /**
     * Loại người đang di chuyển:
     * - PROVIDER
     * - STAFF
     */
    private String moverType;
    private String latestLocation;
    // Thông báo mô tả kết quả init
    private String message;

    /**
     * Vị trí realtime mới nhất trong Redis.
     *
     * Vì Redis đang lưu JSON string nên để String.
     *
     * Key Redis:
     * tracking:booking:{bookingId}
     */
}
