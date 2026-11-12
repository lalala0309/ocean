package com.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;

import com.booking_service.dto.reputation.CustomerReputationResponseDTO;

@FeignClient(name = "AUTH-SERVICE")
public interface AuthReputationClient {

    // =====================================================
    // LẤY ĐIỂM UY TÍN
    // =====================================================

    @GetMapping(
            "/api/auth/internal/customers/{customerId}/reputation"
    )
    CustomerReputationResponseDTO getReputation(
            @PathVariable("customerId") Long customerId
    );

    // =====================================================
    // BOOM: -15 ĐIỂM
    // =====================================================

    @PostMapping(
            "/api/auth/internal/customers/{customerId}/reputation/boom"
    )
    CustomerReputationResponseDTO applyBoomPenalty(
            @PathVariable("customerId") Long customerId
    );

    // =====================================================
    // COMPLETED: +5 ĐIỂM
    // =====================================================

    @PostMapping(
            "/api/auth/internal/customers/{customerId}/reputation/completed"
    )
    CustomerReputationResponseDTO applyCompletedReward(
            @PathVariable("customerId") Long customerId
    );

    // =====================================================
    // API CŨ - GIỮ ĐỂ TƯƠNG THÍCH CODE
    // =====================================================

    @PostMapping(
            "/api/auth/internal/customers/{customerId}/reputation/arrival-cancel"
    )
    CustomerReputationResponseDTO applyArrivalCancellationPenalty(
            @PathVariable("customerId") Long customerId
    );

    // =====================================================
    // API MỚI: HỦY KHI ON_THE_WAY -5 ĐIỂM
    // =====================================================

    @PostMapping(
            "/api/auth/internal/customers/{customerId}"
                    + "/reputation/on-the-way-cancel/{bookingId}"
    )
    CustomerReputationResponseDTO applyOnTheWayCancellationPenalty(

            @PathVariable("customerId")
            Long customerId,

            @PathVariable("bookingId")
            Long bookingId,

            @RequestHeader("X-Internal-Service-Key")
            String internalServiceKey
    );

    
        @PostMapping(
                "/api/auth/internal/customers/{customerId}"
                        + "/reputation/scheduled-late-cancel/{bookingId}"
        )
        CustomerReputationResponseDTO
        applyScheduledLateCancellationPenalty(

                @PathVariable("customerId")
                Long customerId,

                @PathVariable("bookingId")
                Long bookingId,

                @RequestHeader("X-Internal-Service-Key")
                String internalServiceKey
        );

}