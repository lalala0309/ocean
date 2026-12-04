
package com.payment_service.service;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import com.payment_service.entity.PaymentRefund;
import com.payment_service.enums.RefundStatus;

public interface PaymentRefundService {

    // Tạo refund tự động
    PaymentRefund createRefund(Long paymentId);

    // Đồng bộ tài khoản ngân hàng
    PaymentRefund refreshBankAccount(Long refundId);

    // Đồng bộ tài khoản cho các refund đang chờ
    List<PaymentRefund> refreshMyRefundBankAccounts(
            Long customerId
    );

    // Truy vấn
    List<PaymentRefund> getAllRefunds();

    PaymentRefund getRefundById(Long refundId);

    PaymentRefund getRefundByPaymentId(Long paymentId);

    PaymentRefund getRefundByBookingId(Long bookingId);

    List<PaymentRefund> getRefundsByCustomerId(
            Long customerId
    );

    Page<PaymentRefund> getRefundsByCustomerId(
        Long customerId,
        Pageable pageable
        );

    List<PaymentRefund> getRefundsByStatus(
            RefundStatus status
    );

    List<PaymentRefund> getAllRefunds(Pageable pageable);

    List<PaymentRefund> getRefundsByStatus(
            RefundStatus status,
            Pageable pageable
    );
}
