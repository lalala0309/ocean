
package com.payment_service.controller;

import com.common_security.jwt.JwtUser;
import com.payment_service.entity.PaymentRefund;
import com.payment_service.enums.RefundStatus;
import com.payment_service.service.PaymentRefundService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@RestController
@RequestMapping("/api/payment-refunds")
@RequiredArgsConstructor
public class PaymentRefundController {

    private final PaymentRefundService paymentRefundService;

    // Tạo yêu cầu hoàn tiền.
    // LƯU Ý: endpoint này phải được bảo vệ ở SecurityConfig
    // và kiểm tra điều kiện nghiệp vụ từ Booking Service.
    @PostMapping("/payment/{paymentId}")
    public ResponseEntity<PaymentRefund> createRefund(
            @PathVariable Long paymentId) {

        PaymentRefund refund =
                paymentRefundService.createRefund(paymentId);

        return ResponseEntity.ok(refund);
    }

    // Đồng bộ tài khoản hoàn tiền
    @PutMapping("/{refundId}/refresh-bank-account")
    public ResponseEntity<PaymentRefund> refreshBankAccount(
            @PathVariable Long refundId) {

        return ResponseEntity.ok(
                paymentRefundService.refreshBankAccount(refundId)
        );
    }

    // Lấy danh sách refund
    @GetMapping
    public ResponseEntity<List<PaymentRefund>> getAllRefunds() {

        return ResponseEntity.ok(
                paymentRefundService.getAllRefunds()
        );
    }

    // Lấy refund theo ID
    @GetMapping("/{refundId}")
    public ResponseEntity<PaymentRefund> getRefundById(
            @PathVariable Long refundId) {

        return ResponseEntity.ok(
                paymentRefundService.getRefundById(refundId)
        );
    }

    // Lấy refund theo payment
    @GetMapping("/payment/{paymentId}")
    public ResponseEntity<PaymentRefund> getRefundByPaymentId(
            @PathVariable Long paymentId) {

        return ResponseEntity.ok(
                paymentRefundService.getRefundByPaymentId(paymentId)
        );
    }

    // Lấy refund theo booking
    @GetMapping("/booking/{bookingId}")
    public ResponseEntity<PaymentRefund> getRefundByBookingId(
            @PathVariable Long bookingId) {

        return ResponseEntity.ok(
                paymentRefundService.getRefundByBookingId(bookingId)
        );
    }

    // Lấy refund theo khách hàng
    @GetMapping("/customer/{customerId}")
    public ResponseEntity<List<PaymentRefund>> getRefundsByCustomerId(
            @PathVariable Long customerId) {

        return ResponseEntity.ok(
                paymentRefundService.getRefundsByCustomerId(customerId)
        );
    }

    // Lấy refund theo trạng thái
    @GetMapping("/status/{status}")
    public ResponseEntity<List<PaymentRefund>> getRefundsByStatus(
            @PathVariable RefundStatus status) {

        return ResponseEntity.ok(
                paymentRefundService.getRefundsByStatus(status)
        );
    }

    // Đồng bộ tài khoản hoàn tiền của người đang đăng nhập
    @PutMapping("/my-refunds/refresh-bank-account")
    public ResponseEntity<List<PaymentRefund>>
            refreshMyRefundBankAccounts(
                    Authentication authentication) {

        JwtUser user =
                (JwtUser) authentication.getPrincipal();

        List<PaymentRefund> refunds =
                paymentRefundService.refreshMyRefundBankAccounts(
                        user.authId()
                );

        return ResponseEntity.ok(refunds);
    }

    @GetMapping("/my-refunds")
        public ResponseEntity<Page<PaymentRefund>> getMyRefunds(
                Authentication authentication,
                @RequestParam(defaultValue = "0") int page,
                @RequestParam(defaultValue = "5") int size
        ) {
        if (authentication == null ||
                !(authentication.getPrincipal() instanceof JwtUser user)) {
                throw new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "Bạn cần đăng nhập để xem yêu cầu hoàn tiền"
                );
        }

        if (page < 0 || size < 1 || size > 50) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Tham số phân trang không hợp lệ"
                );
        }

        PageRequest pageable = PageRequest.of(
                page,
                size,
                Sort.by(
                        Sort.Order.desc("createdAt"),
                        Sort.Order.desc("refundId")
                )
        );

        Page<PaymentRefund> refunds =
                paymentRefundService.getRefundsByCustomerId(
                        user.authId(),
                        pageable
                );

        return ResponseEntity.ok(refunds);
        }
}
