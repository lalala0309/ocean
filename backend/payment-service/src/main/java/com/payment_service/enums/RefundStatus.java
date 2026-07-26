package com.payment_service.enums;

public enum RefundStatus {

    /**
     * Đã tạo yêu cầu hoàn tiền nhưng khách
     * chưa thiết lập tài khoản nhận hoàn tiền.
     */
    WAITING_BANK_INFO,

    /**
     * Đã có đầy đủ thông tin nhận hoàn tiền.
     * Chờ admin xử lý.
     */
    PENDING,

    /**
     * Admin đã thực hiện chuyển khoản.
     * Đang chờ SePay xác nhận giao dịch.
     */
    PROCESSING,

    /**
     * SePay đã xác nhận tiền chuyển thành công.
     */
    COMPLETED,

    /**
     * Hoàn tiền thất bại.
     */
    FAILED,

    /**
     * Refund bị hủy.
     */
    CANCELLED,

    /**
     * Cần kiểm tra thủ công.
     *
     * Ví dụ:
     * - Sai số tiền
     * - Không tìm thấy refundCode
     * - Webhook bất thường
     */
    REVIEW_REQUIRED
}