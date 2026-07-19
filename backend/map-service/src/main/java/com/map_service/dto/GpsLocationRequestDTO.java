package com.map_service.dto;

import lombok.*;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GpsLocationRequestDTO {//Nhận GPS

    private Long bookingId;
    private Double latitude;
    private Double longitude;
     /**
     * Độ chính xác do trình duyệt trả về, đơn vị mét.
     */
    private Double accuracy;
    //tốc độ, lấy từ trình duyệt nếu có.
    private Double speed;
    //hướng di chuyển, lấy từ trình duyệt nếu có.
    private Double heading;
}