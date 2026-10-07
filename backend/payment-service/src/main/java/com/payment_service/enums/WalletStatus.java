package com.payment_service.enums;

public enum WalletStatus {

    /**
     * Ví đã được tạo nhưng người dùng
     * chưa hoàn tất kích hoạt.
     */
    PENDING_ACTIVATION,

    /**
     * Ví đã kích hoạt và được phép sử dụng.
     */
    ACTIVE,

    /**
     * Ví đang bị khóa.
     */
    LOCKED
}