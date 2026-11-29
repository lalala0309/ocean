package com.payment_service.enums;

public enum ProviderPayoutStatus {

    /**
     * Provider chưa khai báo tài khoản nhận tiền.
     * Chờ provider cập nhật thông tin.
     */
    WAITING_BANK_INFO,

    /**
     * Đã có đủ thông tin nhận tiền.
     * Chờ hệ thống chuyển tiền.
     */
    PENDING,

    /**
     * Đã chuyển tiền cho provider thành công.
     */
    COMPLETED,

    /**
     * Chuyển tiền thất bại.
     */
    FAILED,

    /**
     * Cần kiểm tra thủ công.
     */
    REVIEW_REQUIRED,

    /**
     * Payout bị hủy.
     */
    CANCELLED
}