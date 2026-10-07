package com.payment_service.enums;

public enum WalletTransactionSource {

    /**
     * Giao dịch thông qua ngân hàng
     * được kết nối bằng SePay Bank Hub.
     */
    SEPAY_BANK,

    /**
     * Nạp tiền bằng chuyển khoản QR.
     */
    QR_TRANSFER,

    /**
     * Thanh toán dịch vụ trên Ocean.
     */
    OCEAN_PAYMENT,

    /**
     * Hoàn tiền từ hệ thống Ocean.
     */
    OCEAN_REFUND,

    /**
     * Giao dịch nội bộ của hệ thống.
     */
    SYSTEM
}