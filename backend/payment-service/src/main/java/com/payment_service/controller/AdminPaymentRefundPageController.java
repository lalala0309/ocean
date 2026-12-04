package com.payment_service.controller;

import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.common_security.jwt.JwtUser;
import com.payment_service.entity.PaymentRefund;
import com.payment_service.enums.RefundStatus;
import com.payment_service.repository.PaymentRefundRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/payment-refunds")
@RequiredArgsConstructor
public class AdminPaymentRefundPageController {

    private final PaymentRefundRepository paymentRefundRepository;

    // Danh sách hoàn tiền phân trang, chỉ dành cho ADMIN
    @GetMapping("/page")
    public Map<String, Object> getRefundsPage(
            @RequestParam(required = false) RefundStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            Authentication authentication) {

        if (authentication == null
                || !(authentication.getPrincipal() instanceof JwtUser user)
                || !"ADMIN".equalsIgnoreCase(user.role())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Chỉ ADMIN được xem danh sách này.");
        }

        PageRequest pageable = PageRequest.of(
                Math.max(page, 0),
                Math.min(Math.max(size, 1), 50),
                // Giữ thứ tự cũ: yêu cầu tạo trước đứng trước
                Sort.by(Sort.Order.asc("refundId")));

        Page<PaymentRefund> result = status == null
                ? paymentRefundRepository.findAll(pageable)
                : paymentRefundRepository.searchByStatus(status, pageable);

        List<Map<String, Object>> counts = paymentRefundRepository
                .countGroupByStatus()
                .stream()
                .map(row -> Map.of(
                        "status", (Object) String.valueOf(row[0]),
                        "total", row[1]))
                .toList();

        return Map.of(
                "content", result.getContent(),
                "page", result.getNumber(),
                "size", result.getSize(),
                "totalElements", result.getTotalElements(),
                "counts", counts);
    }
}