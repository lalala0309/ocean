package com.map_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Dữ liệu GPS frontend gửi vào Map Service.
 *
 * source:
 * - REAL: GPS thật từ trình duyệt.
 * - DEMO: GPS mô phỏng phục vụ kiểm thử giao diện.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GpsLocationRequestDTO {

    private Long bookingId;

    private Double latitude;
    private Double longitude;

    /**
     * Sai số GPS do trình duyệt trả về, đơn vị mét.
     */
    private Double accuracy;

    /**
     * Tốc độ do trình duyệt trả về, đơn vị m/s.
     */
    private Double speed;

    /**
     * Hướng di chuyển do trình duyệt trả về, đơn vị độ.
     */
    private Double heading;

    /**
     * REAL hoặc DEMO.
     */
    private String source;
}
