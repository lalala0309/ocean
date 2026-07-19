package com.booking_service.entity;

public enum NoShowResult {

    /*
     * Người thực hiện gọi ít nhất 3 lần đúng khách,
     * trong thời gian chờ và cả 3 đều MISSED.
     */
    CUSTOMER_UNREACHABLE,

    /*
     * Khách đã nhận ít nhất một cuộc gọi nhưng
     * vẫn không xuất hiện.
     */
    CUSTOMER_CONTACTED_BUT_NOT_PRESENT
}