package com.payment_service.service;


import java.util.List;

import com.payment_service.enums.RefundStatus;
import com.payment_service.entity.PaymentRefund;

public interface PaymentRefundService {

    /**
     * Tạo yêu cầu hoàn tiền.
     */
    PaymentRefund createRefund(Long paymentId);

    /**
     * Đồng bộ lại tài khoản hoàn tiền từ Auth Service.
     */
    PaymentRefund refreshBankAccount(Long refundId);

    /**
     * Đồng bộ tất cả yêu cầu hoàn tiền đang chờ
     * của khách hàng sau khi cập nhật tài khoản.
     */
    List<PaymentRefund> refreshMyRefundBankAccounts(
            Long customerId);

    /**
     * Admin bắt đầu xử lý hoàn tiền.
     */
    PaymentRefund markProcessing(Long refundId);

    /**
     * SePay xác nhận đã chuyển tiền thành công.
     */
    PaymentRefund completeRefund(
            String refundCode,
            String bankTransactionId,
            String bankReferenceCode);

    /**
     * Đánh dấu hoàn tiền thất bại.
     */
    PaymentRefund failRefund(
            Long refundId,
            String reason);

    /**
     * Lấy toàn bộ danh sách hoàn tiền.
     */
    List<PaymentRefund> getAllRefunds();

    /**
     * Lấy thông tin hoàn tiền theo ID.
     */
    PaymentRefund getRefundById(Long refundId);

    /**
     * Lấy thông tin hoàn tiền theo Payment.
     */
    PaymentRefund getRefundByPaymentId(Long paymentId);

    /**
     * Lấy thông tin hoàn tiền theo Booking.
     */
    PaymentRefund getRefundByBookingId(Long bookingId);

    /**
     * Lấy danh sách hoàn tiền của khách hàng.
     */
    List<PaymentRefund> getRefundsByCustomerId(Long customerId);

    /**
     * Lấy danh sách hoàn tiền theo trạng thái.
     */
    List<PaymentRefund> getRefundsByStatus(RefundStatus status);
}