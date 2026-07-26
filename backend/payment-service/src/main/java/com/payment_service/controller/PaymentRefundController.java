package com.payment_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.security.core.Authentication;

import com.payment_service.entity.PaymentRefund;
import com.payment_service.service.PaymentRefundService;
import com.payment_service.dto.CompleteRefundRequestDTO;
import com.payment_service.dto.FailRefundRequestDTO;
import com.payment_service.enums.RefundStatus;
import com.common_security.jwt.JwtUser;

import java.util.List;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/payment-refunds")
@RequiredArgsConstructor
public class PaymentRefundController {

    private final PaymentRefundService paymentRefundService;

    @PostMapping("/payment/{paymentId}")
    public ResponseEntity<PaymentRefund> createRefund(
            @PathVariable Long paymentId) {

        PaymentRefund refund =
                paymentRefundService.createRefund(paymentId);

        return ResponseEntity.ok(refund);
    }

    @PutMapping("/{refundId}/refresh-bank-account")
    public ResponseEntity<PaymentRefund> refreshBankAccount(
            @PathVariable Long refundId) {

        PaymentRefund refund =
                paymentRefundService.refreshBankAccount(refundId);

        return ResponseEntity.ok(refund);
    }

    @PutMapping("/{refundId}/processing")
    public ResponseEntity<PaymentRefund> markProcessing(
            @PathVariable Long refundId) {

        PaymentRefund refund =
                paymentRefundService.markProcessing(refundId);

        return ResponseEntity.ok(refund);
    }

    @PutMapping("/{refundCode}/complete")
    public ResponseEntity<PaymentRefund> completeRefund(
            @PathVariable String refundCode,
            @RequestBody CompleteRefundRequestDTO request) {

        PaymentRefund refund =
                paymentRefundService.completeRefund(
                        refundCode,
                        request.getBankTransactionId(),
                        request.getBankReferenceCode());

        return ResponseEntity.ok(refund);
    }

    @PutMapping("/{refundId}/fail")
    public ResponseEntity<PaymentRefund> failRefund(
            @PathVariable Long refundId,
            @RequestBody FailRefundRequestDTO request) {

        PaymentRefund refund =
                paymentRefundService.failRefund(
                        refundId,
                        request.getReason());

        return ResponseEntity.ok(refund);
    }

    @GetMapping
    public ResponseEntity<List<PaymentRefund>> getAllRefunds() {
        return ResponseEntity.ok(
                paymentRefundService.getAllRefunds());
    }

    @GetMapping("/{refundId}")
    public ResponseEntity<PaymentRefund> getRefundById(
            @PathVariable Long refundId) {

        return ResponseEntity.ok(
                paymentRefundService.getRefundById(refundId));
    }

    @GetMapping("/payment/{paymentId}")
    public ResponseEntity<PaymentRefund> getRefundByPaymentId(
            @PathVariable Long paymentId) {

        return ResponseEntity.ok(
                paymentRefundService.getRefundByPaymentId(paymentId));
    }

    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<PaymentRefund> getRefundByBookingId(
            @PathVariable Long bookingId) {

        return ResponseEntity.ok(
                paymentRefundService.getRefundByBookingId(bookingId));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<List<PaymentRefund>> getRefundsByCustomerId(
            @PathVariable Long customerId) {

        return ResponseEntity.ok(
                paymentRefundService.getRefundsByCustomerId(customerId));
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<PaymentRefund>> getRefundsByStatus(
            @PathVariable RefundStatus status) {

        return ResponseEntity.ok(
                paymentRefundService.getRefundsByStatus(status));
    }

    @PutMapping("/my-refunds/refresh-bank-account")
    public ResponseEntity<List<PaymentRefund>> refreshMyRefundBankAccounts(
                Authentication authentication) {

        JwtUser user = (JwtUser) authentication.getPrincipal();

        List<PaymentRefund> refunds =
                paymentRefundService.refreshMyRefundBankAccounts(
                        user.authId());

        return ResponseEntity.ok(refunds);
    }
}