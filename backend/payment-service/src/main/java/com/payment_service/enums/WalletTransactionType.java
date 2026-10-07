package com.payment_service.enums;

public enum WalletTransactionType {

    /**
     * Nạp tiền vào OceanPay.
     */
    TOP_UP,

    /**
     * Rút tiền từ OceanPay.
     */
    WITHDRAW,

    /**
     * Thanh toán dịch vụ bằng OceanPay.
     */
    PAYMENT,

    /**
     * Hoàn tiền vào OceanPay.
     */
    REFUND,

    /**
     * Nhận tiền.
     */
    RECEIVE,

    /**
     * Điều chỉnh số dư bởi hệ thống.
     */
    ADJUSTMENT
}