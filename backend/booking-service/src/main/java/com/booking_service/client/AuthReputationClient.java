package com.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;

import com.booking_service.dto.reputation.CustomerReputationResponseDTO;

@FeignClient(name = "AUTH-SERVICE")
public interface AuthReputationClient {

    @GetMapping(
            "/api/auth/internal/customers/{customerId}/reputation"
    )
    CustomerReputationResponseDTO getReputation(
            @PathVariable("customerId")
            Long customerId
    );

    @PostMapping(
            "/api/auth/internal/customers/{customerId}/reputation/boom"
    )
    CustomerReputationResponseDTO applyBoomPenalty(
            @PathVariable("customerId")
            Long customerId
    );

    @PostMapping(
            "/api/auth/internal/customers/{customerId}/reputation/completed"
    )
    CustomerReputationResponseDTO applyCompletedReward(
            @PathVariable("customerId")
            Long customerId
    );

    /**
     * Khách tự hủy trong thời gian chờ sau khi người thực hiện
     * đã xác nhận đến nơi: trừ 5 điểm.
     */
    @PostMapping(
        "/api/auth/internal/customers/{customerId}/reputation/arrival-cancel"
    )
    CustomerReputationResponseDTO applyArrivalCancellationPenalty(
        @PathVariable("customerId")
        Long customerId
    );

}