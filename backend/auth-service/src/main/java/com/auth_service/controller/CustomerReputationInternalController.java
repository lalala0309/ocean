package com.auth_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.auth_service.dto.reputation.CustomerReputationResponseDTO;
import com.auth_service.service.CustomerReputationService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping(
        "/api/auth/internal/customers"
)
@RequiredArgsConstructor
public class CustomerReputationInternalController {

    private final CustomerReputationService
            customerReputationService;

    /**
     * Lấy điểm uy tín và quyền đặt đơn/COD.
     */
    @GetMapping("/{customerId}/reputation")
    public ResponseEntity<CustomerReputationResponseDTO>
    getReputation(
            @PathVariable Long customerId
    ) {
        return ResponseEntity.ok(
                customerReputationService
                        .getReputation(customerId)
        );
    }

    /**
     * Booking Service gọi khi booking đã BOOM.
     */
    @PostMapping(
            "/{customerId}/reputation/boom"
    )
    public ResponseEntity<CustomerReputationResponseDTO>
    applyBoomPenalty(
            @PathVariable Long customerId
    ) {
        return ResponseEntity.ok(
                customerReputationService
                        .applyBoomPenalty(customerId)
        );
    }


    /**
         * Booking Service gọi khi khách tự hủy đơn
         * trong thời gian chờ sau khi người thực hiện đến nơi.
         */
        @PostMapping(
                "/{customerId}/reputation/arrival-cancel"
        )
        public ResponseEntity<CustomerReputationResponseDTO>
        applyArrivalCancellationPenalty(
                @PathVariable Long customerId
        ) {
        return ResponseEntity.ok(
                customerReputationService
                        .applyArrivalCancellationPenalty(
                                customerId
                        )
        );
        }

    /**
     * Booking Service gọi khi booking đã COMPLETED.
     */
    @PostMapping(
            "/{customerId}/reputation/completed"
    )
    public ResponseEntity<CustomerReputationResponseDTO>
    applyCompletedReward(
            @PathVariable Long customerId
    ) {
        return ResponseEntity.ok(
                customerReputationService
                        .applyCompletedReward(customerId)
        );
    }
}