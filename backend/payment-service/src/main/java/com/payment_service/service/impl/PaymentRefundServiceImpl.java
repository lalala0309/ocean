
package com.payment_service.service.impl;

import com.payment_service.client.AuthClient;
import com.payment_service.dto.RefundAccountResponseDTO;
import com.payment_service.entity.Payment;
import com.payment_service.entity.PaymentRefund;
import com.payment_service.enums.PaymentStatus;
import com.payment_service.enums.RefundStatus;
import com.payment_service.repository.PaymentRefundRepository;
import com.payment_service.repository.PaymentRepository;
import com.payment_service.service.PaymentRefundService;
import com.payment_service.util.RefundCodeGenerator;
import com.payment_service.service.PaymentNotificationOutboxService;
import lombok.RequiredArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentRefundServiceImpl
        implements PaymentRefundService {

    private final PaymentRefundRepository paymentRefundRepository;
    private final PaymentRepository paymentRepository;
    private final AuthClient authClient;
    private final RefundCodeGenerator refundCodeGenerator;
    private final PaymentNotificationOutboxService notificationOutboxService;

    // =========================================================
    // TẠO REFUND - CHỐNG TẠO TRÙNG
    // =========================================================
        
        @Override
        public PaymentRefund createRefund(Long paymentId) {

        // =====================================================
        // 1. VALIDATE PAYMENT ID
        // =====================================================

        if (paymentId == null || paymentId <= 0) {
                throw new IllegalArgumentException(
                        "Mã giao dịch thanh toán không hợp lệ."
                );
        }

        // =====================================================
        // 2. LOCK PAYMENT
        // =====================================================

        Payment payment = paymentRepository
                .findByIdForUpdate(paymentId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy Payment: " + paymentId
                ));

        // =====================================================
        // 3. IDEMPOTENCY
        // =====================================================

        var existingRefund =
                paymentRefundRepository.findByPaymentId(paymentId);

        if (existingRefund.isPresent()) {
                // Không tạo Refund thứ hai.
                // Không thay đổi idempotencyKey.
                // Không tự bật autoRefund cho dữ liệu cũ.
                return existingRefund.get();
        }

        // =====================================================
        // 4. CHECK PAYMENT METHOD
        // =====================================================

        if (payment.getPaymentMethod()
                != com.payment_service.enums.PaymentMethod.SEPAY) {

                throw new IllegalStateException(
                        "Chỉ hỗ trợ hoàn tiền tự động cho SePay."
                );
        }

        // =====================================================
        // 5. CHECK PAYMENT STATUS
        // =====================================================

        if (payment.getStatus() != PaymentStatus.PAID) {
                throw new IllegalStateException(
                        "Chỉ Payment đã PAID mới được hoàn tiền."
                );
        }

        // =====================================================
        // 6. VALIDATE AMOUNT
        // =====================================================

        if (payment.getAmount() == null
                || payment.getAmount().signum() <= 0) {

                throw new IllegalStateException(
                        "Số tiền hoàn không hợp lệ."
                );
        }

        if (!"VND".equalsIgnoreCase(payment.getCurrency())) {
                throw new IllegalStateException(
                        "Hiện tại chỉ hỗ trợ hoàn tiền VND."
                );
        }

        LocalDateTime now = LocalDateTime.now();

        // =====================================================
        // 7. CREATE AUTOMATIC REFUND
        // =====================================================

        PaymentRefund refund = PaymentRefund.builder()
                .paymentId(payment.getPaymentId())
                .bookingId(payment.getBookingId())
                .customerId(payment.getCustomerId())
                .refundCode(refundCodeGenerator.generate())
                .amount(payment.getAmount())
                .currency(payment.getCurrency())
                .status(RefundStatus.PENDING)

                // Quan trọng:
                // Chỉ những Refund được tạo từ luồng
                // nghiệp vụ hợp lệ mới được tự động xử lý.
                .autoRefund(true)

                .createdAt(now)
                .updatedAt(now)
                .build();

        PaymentRefund savedRefund =
                paymentRefundRepository.saveAndFlush(refund);

        // =====================================================
        // 8. GENERATE STABLE IDEMPOTENCY KEY
        // =====================================================

        String idempotencyKey =
                "OCEAN-REFUND-"
                        + savedRefund.getRefundId()
                        + "-01";

        savedRefund.setIdempotencyKey(idempotencyKey);

        paymentRefundRepository.save(savedRefund);

        payment.setStatus(PaymentStatus.REFUND_PENDING);
        payment.setUpdatedAt(now);

        paymentRepository.save(payment);

        // Ghi nhận thông báo đang hoàn tiền.
        // Outbox được lưu cùng transaction tạo Refund.
        notificationOutboxService.enqueueRefundEvent(
                savedRefund,
                payment,
                "REFUND_PENDING"
        );

        return savedRefund;
        }

    // =========================================================
    // ĐỒNG BỘ TÀI KHOẢN HOÀN TIỀN
    // =========================================================

    @Override
    public PaymentRefund refreshBankAccount(Long refundId) {

        PaymentRefund refund = paymentRefundRepository
                .findByIdForUpdate(refundId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy yêu cầu hoàn tiền."
                ));

        if (refund.getStatus() != RefundStatus.WAITING_BANK_INFO) {
            throw new IllegalStateException(
                    "Chỉ yêu cầu WAITING_BANK_INFO mới được đồng bộ."
            );
        }

        RefundAccountResponseDTO refundAccount =
                authClient.getRefundAccount(
                        refund.getCustomerId()
                );

        if (refundAccount == null
                || !refundAccount.isHasRefundAccount()) {

            throw new IllegalStateException(
                    "Khách hàng chưa cập nhật tài khoản hoàn tiền."
            );
        }

        LocalDateTime now = LocalDateTime.now();

        refund.setCustomerBankCode(refundAccount.getBankCode());
        refund.setCustomerAccountNumber(
                refundAccount.getAccountNumber()
        );
        refund.setCustomerAccountName(refundAccount.getAccountName());
        refund.setStatus(RefundStatus.PENDING);
        refund.setUpdatedAt(now);

        return paymentRefundRepository.save(refund);
    }

    // =========================================================
    // ĐỒNG BỘ CÁC REFUND CỦA MỘT KHÁCH HÀNG
    // =========================================================

    @Override
    public List<PaymentRefund> refreshMyRefundBankAccounts(
            Long customerId
    ) {

        List<PaymentRefund> waitingRefunds =
                paymentRefundRepository
                        .findByCustomerIdAndStatus(
                                customerId,
                                RefundStatus.WAITING_BANK_INFO
                        );

        if (waitingRefunds.isEmpty()) {
            return List.of();
        }

        RefundAccountResponseDTO refundAccount =
                authClient.getRefundAccount(customerId);

        if (refundAccount == null
                || !refundAccount.isHasRefundAccount()) {

            throw new IllegalStateException(
                    "Khách hàng chưa cập nhật tài khoản hoàn tiền."
            );
        }

        LocalDateTime now = LocalDateTime.now();

        for (PaymentRefund refund : waitingRefunds) {

            refund.setCustomerBankCode(refundAccount.getBankCode());
            refund.setCustomerAccountNumber(
                    refundAccount.getAccountNumber()
            );
            refund.setCustomerAccountName(refundAccount.getAccountName());
            refund.setStatus(RefundStatus.PENDING);
            refund.setUpdatedAt(now);
        }

        return paymentRefundRepository.saveAll(waitingRefunds);
    }

    // =========================================================
    // CÁC HÀM TRUY VẤN
    // =========================================================

        @Override
        @Transactional(readOnly = true)
        public List<PaymentRefund> getAllRefunds() {
                return paymentRefundRepository.findAll();
        }

        @Override
        @Transactional(readOnly = true)
        public PaymentRefund getRefundById(Long refundId) {

        return paymentRefundRepository.findById(refundId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy yêu cầu hoàn tiền."
                ));
        }

        @Override
        @Transactional(readOnly = true)
        public PaymentRefund getRefundByPaymentId(Long paymentId) {

        return paymentRefundRepository.findByPaymentId(paymentId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy yêu cầu hoàn tiền theo Payment."
                ));
        }

        @Override
        @Transactional(readOnly = true)
        public PaymentRefund getRefundByBookingId(Long bookingId) {

        return paymentRefundRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy yêu cầu hoàn tiền theo Booking."
                ));
        }

        @Override
        @Transactional(readOnly = true)
        public List<PaymentRefund> getRefundsByCustomerId(
                Long customerId
        ) {
                return paymentRefundRepository.findByCustomerId(customerId);
        }

        @Override
        @Transactional(readOnly = true)
        public List<PaymentRefund> getRefundsByStatus(
                RefundStatus status
        ) {
                return paymentRefundRepository.findByStatus(status);
        }

        @Override
                @Transactional(readOnly = true)
                public Page<PaymentRefund> getRefundsByCustomerId(
                        Long customerId,
                        Pageable pageable
                ) {
                return paymentRefundRepository.findByCustomerId(
                        customerId,
                        pageable
                );
                }

        @Override
        @Transactional(readOnly = true)
        public List<PaymentRefund> getAllRefunds(Pageable pageable) {
                return paymentRefundRepository.findAll(pageable).getContent();
        }

        @Override
        @Transactional(readOnly = true)
        public List<PaymentRefund> getRefundsByStatus(
                RefundStatus status,
                Pageable pageable
        ) {
                return paymentRefundRepository.findByStatus(status, pageable);
        }
}
