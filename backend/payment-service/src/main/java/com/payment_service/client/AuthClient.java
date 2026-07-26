package com.payment_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.payment_service.dto.RefundAccountResponseDTO;

@FeignClient(name = "AUTH-SERVICE")
public interface AuthClient {

    @GetMapping("/api/users/internal/{authId}/refund-account")
    RefundAccountResponseDTO getRefundAccount(
            @PathVariable("authId") Long authId);
}