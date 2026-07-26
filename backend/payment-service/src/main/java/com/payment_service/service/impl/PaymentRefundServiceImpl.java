package com.payment_service.service.impl;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.entity.PaymentRefund;
import com.payment_service.entity.Payment;
import com.payment_service.enums.PaymentStatus;
import com.payment_service.enums.RefundStatus;
import com.payment_service.repository.PaymentRefundRepository;
import com.payment_service.repository.PaymentRepository;
import com.payment_service.service.PaymentRefundService;
import com.payment_service.dto.RefundAccountResponseDTO;
import com.payment_service.client.AuthClient;
import com.payment_service.util.RefundCodeGenerator;

import lombok.RequiredArgsConstructor;

import java.util.List;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Transactional
public class PaymentRefundServiceImpl
        implements PaymentRefundService {

    private final PaymentRefundRepository paymentRefundRepository;
    private final PaymentRepository paymentRepository;
    private final AuthClient authClient;
    private final RefundCodeGenerator refundCodeGenerator;
    @Override
    public PaymentRefund createRefund(Long paymentId) {

        Payment payment = paymentRepository.findById(paymentId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy giao dịch thanh toán."));

        if (payment.getStatus() != PaymentStatus.PAID) {
                throw new RuntimeException(
                        "Chỉ giao dịch đã thanh toán mới được hoàn tiền.");
        }

        if (paymentRefundRepository.findByPaymentId(paymentId).isPresent()) {
                throw new RuntimeException(
                        "Yêu cầu hoàn tiền đã tồn tại.");
        }

        RefundAccountResponseDTO refundAccount =
                authClient.getRefundAccount(
                        payment.getCustomerId());

        RefundStatus refundStatus =
                refundAccount.isHasRefundAccount()
                        ? RefundStatus.PENDING
                        : RefundStatus.WAITING_BANK_INFO;

        String refundCode = refundCodeGenerator.generate();

        LocalDateTime now = LocalDateTime.now();

        PaymentRefund refund = PaymentRefund.builder()
                .paymentId(payment.getPaymentId())
                .bookingId(payment.getBookingId())
                .customerId(payment.getCustomerId())
                .refundCode(refundCode)
                .amount(payment.getAmount())
                .currency(payment.getCurrency())
                .status(refundStatus)
                .customerBankCode(refundAccount.getBankCode())
                .customerAccountNumber(refundAccount.getAccountNumber())
                .customerAccountName(refundAccount.getAccountName())
                .createdAt(now)
                .updatedAt(now)
                .build();

        PaymentRefund savedRefund =
                paymentRefundRepository.save(refund);

        payment.setStatus(PaymentStatus.REFUND_PENDING);
        payment.setUpdatedAt(now);

        paymentRepository.save(payment);

        return savedRefund;
    }

    @Override
    public PaymentRefund markProcessing(Long refundId) {

        PaymentRefund refund = paymentRefundRepository
                .findById(refundId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy yêu cầu hoàn tiền."));

        if (refund.getStatus() != RefundStatus.PENDING) {
                throw new RuntimeException(
                        "Chỉ yêu cầu hoàn tiền ở trạng thái PENDING mới được xử lý.");
        }

        java.time.LocalDateTime now =
                java.time.LocalDateTime.now();

        refund.setStatus(RefundStatus.PROCESSING);
        refund.setProcessedAt(now);
        refund.setUpdatedAt(now);

        return paymentRefundRepository.save(refund);
    }

    @Override
    public PaymentRefund completeRefund(
                String refundCode,
                String bankTransactionId,
                String bankReferenceCode) {

        PaymentRefund refund = paymentRefundRepository
                .findByRefundCode(refundCode)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy yêu cầu hoàn tiền."));

        if (refund.getStatus() != RefundStatus.PROCESSING) {
                throw new RuntimeException(
                        "Chỉ yêu cầu hoàn tiền đang PROCESSING mới được hoàn tất.");
        }

        java.time.LocalDateTime now =
                java.time.LocalDateTime.now();

        refund.setStatus(RefundStatus.COMPLETED);
        refund.setBankTransactionId(bankTransactionId);
        refund.setBankReferenceCode(bankReferenceCode);
        refund.setCompletedAt(now);
        refund.setUpdatedAt(now);

        Payment payment = paymentRepository
                .findById(refund.getPaymentId())
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy giao dịch thanh toán."));

        payment.setStatus(PaymentStatus.REFUNDED);
        payment.setUpdatedAt(now);

        paymentRepository.save(payment);

        return paymentRefundRepository.save(refund);
    }

    @Override
    public PaymentRefund failRefund(
                Long refundId,
                String reason) {

        PaymentRefund refund = paymentRefundRepository
                .findById(refundId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy yêu cầu hoàn tiền."));

        if (refund.getStatus() != RefundStatus.PROCESSING) {
                throw new RuntimeException(
                        "Chỉ yêu cầu hoàn tiền đang PROCESSING mới được đánh dấu thất bại.");
        }

        LocalDateTime now = LocalDateTime.now();

        refund.setStatus(RefundStatus.FAILED);
        refund.setFailureReason(reason);
        refund.setUpdatedAt(now);

        return paymentRefundRepository.save(refund);
    }

    @Override
    public PaymentRefund refreshBankAccount(Long refundId) {

        PaymentRefund refund = paymentRefundRepository
                .findById(refundId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy yêu cầu hoàn tiền."));

        if (refund.getStatus() != RefundStatus.WAITING_BANK_INFO) {
                throw new RuntimeException(
                        "Chỉ yêu cầu ở trạng thái WAITING_BANK_INFO mới được đồng bộ.");
        }

        RefundAccountResponseDTO refundAccount =
                authClient.getRefundAccount(
                        refund.getCustomerId());

        if (!refundAccount.isHasRefundAccount()) {
                throw new RuntimeException(
                        "Khách hàng vẫn chưa cập nhật tài khoản hoàn tiền.");
        }

        java.time.LocalDateTime now =
                java.time.LocalDateTime.now();

        refund.setCustomerBankCode(
                refundAccount.getBankCode());

        refund.setCustomerAccountNumber(
                refundAccount.getAccountNumber());

        refund.setCustomerAccountName(
                refundAccount.getAccountName());

        refund.setStatus(RefundStatus.PENDING);

        refund.setUpdatedAt(now);

        return paymentRefundRepository.save(refund);
    }

    @Override
    public List<PaymentRefund> refreshMyRefundBankAccounts(
                Long customerId) {

        List<PaymentRefund> waitingRefunds =
                paymentRefundRepository
                        .findByCustomerIdAndStatus(
                                customerId,
                                RefundStatus.WAITING_BANK_INFO);

        if (waitingRefunds.isEmpty()) {
                return List.of();
        }

        RefundAccountResponseDTO refundAccount =
                authClient.getRefundAccount(customerId);

        if (!refundAccount.isHasRefundAccount()) {
                throw new RuntimeException(
                        "Khách hàng vẫn chưa cập nhật tài khoản hoàn tiền.");
        }

        LocalDateTime now = LocalDateTime.now();

        for (PaymentRefund refund : waitingRefunds) {

                refund.setCustomerBankCode(
                        refundAccount.getBankCode());

                refund.setCustomerAccountNumber(
                        refundAccount.getAccountNumber());

                refund.setCustomerAccountName(
                        refundAccount.getAccountName());

                refund.setStatus(RefundStatus.PENDING);
                refund.setUpdatedAt(now);
        }

        return paymentRefundRepository.saveAll(
                waitingRefunds);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentRefund> getAllRefunds() {
        return paymentRefundRepository.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentRefund getRefundById(Long refundId) {
        return paymentRefundRepository.findById(refundId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy yêu cầu hoàn tiền."));
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentRefund getRefundByPaymentId(Long paymentId) {

        return paymentRefundRepository.findByPaymentId(paymentId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy yêu cầu hoàn tiền theo giao dịch thanh toán."));
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentRefund getRefundByBookingId(Long bookingId) {

        return paymentRefundRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new RuntimeException(
                        "Không tìm thấy yêu cầu hoàn tiền theo đơn đặt dịch vụ."));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentRefund> getRefundsByCustomerId(
                Long customerId) {

        return paymentRefundRepository.findByCustomerId(
                customerId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentRefund> getRefundsByStatus(
                RefundStatus status) {

        return paymentRefundRepository.findByStatus(status);
    }

}