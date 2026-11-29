package com.booking_service.entity;

public enum BookingStatus {
    PENDING_PAYMENT,
    PENDING,
    CONFIRMED,
    ON_THE_WAY,
    ARRIVAL_CONFIRMING,
    ARRIVED,
    IN_PROGRESS,
    COMPLETION_CONFIRMING,
    COMPLETED,
    REJECTED,
    CANCELLED,
        /*
     * Khách không tiếp nhận dịch vụ sau khi người thực hiện
     * đã đến hợp lệ và backend đã kiểm tra đủ bằng chứng.
     */
    BOOM
}
