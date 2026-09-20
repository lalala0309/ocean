package com.map_service.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Kết quả GPS do Map Service xử lý.
 *
 * Object này được:
 * - lưu Redis;
 * - gửi qua WebSocket;
 * - dùng để hiển thị marker;
 * - dùng để bật/tắt nút báo đã đến.
 *
 * Frontend không tự tính arrivalAllowed.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TrackingLocationDTO {

    private Long bookingId;

    /**
     * authId của người thực hiện booking.
     */
    private Long moverUserId;

    /**
     * Provider sở hữu booking.
     */
    private Long providerId;

    /**
     * Trạng thái booking hiện tại.
     *
     * Ví dụ:
     * ON_THE_WAY
     * ARRIVAL_CONFIRMING
     * ARRIVED
     * IN_PROGRESS
     */
    private String trackingStatus;

    /**
     * true khi Map Service yêu cầu
     * Provider xóa marker nhân viên.
     */
    private Boolean stopped;

    private Double latitude;
    private Double longitude;
    private Double accuracy;

    /**
     * Khoảng cách đường chim bay đến khách hàng, đơn vị mét.
     */
    private Double distanceToCustomerMeters;

    /**
     * Chỉ phản ánh điều kiện khoảng cách.
     */
    private Boolean withinArrivalRadius;

    /**
     * Kết luận realtime do Map Service tính.
     *
     * GPS DEMO luôn false.
     */
    private Boolean arrivalAllowed;

    private String arrivalReason;

    private Double speed;
    private Double heading;

    /**
     * REAL hoặc DEMO.
     */
    private String source;

    private LocalDateTime updatedAt;
}
