package com.booking_service.dto.notification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;


@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingStaffNearbyRequestDTO {

    /**
     * Khoảng cách từ người thực hiện
     * đến vị trí khách hàng.
     */
    private Double distanceMeters;


    /**
     * Độ chính xác GPS do thiết bị cung cấp.
     */
    private Double accuracyMeters;


    /**
     * authId của người đang di chuyển.
     *
     * Giá trị này chỉ dùng làm metadata.
     * Quyền truy cập thực tế đã được Map Service
     * kiểm tra trước khi phát command.
     */
    private Long moverUserId;
}