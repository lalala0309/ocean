package com.auth_service.controller;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.auth_service.dto.reputation.CustomerReputationResponseDTO;
import com.auth_service.service.CustomerReputationService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth/internal/customers")
@RequiredArgsConstructor
public class CustomerReputationInternalController {

    private final CustomerReputationService
            customerReputationService;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    // =====================================================
    // LẤY ĐIỂM UY TÍN
    // =====================================================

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

    // =====================================================
    // BOOM -15 ĐIỂM
    // =====================================================

    @PostMapping("/{customerId}/reputation/boom")
    public ResponseEntity<CustomerReputationResponseDTO>
    applyBoomPenalty(
            @PathVariable Long customerId
    ) {

        return ResponseEntity.ok(
                customerReputationService
                        .applyBoomPenalty(customerId)
        );
    }

    // =====================================================
    // API CŨ - GIỮ ĐỂ TƯƠNG THÍCH
    // =====================================================

    @PostMapping("/{customerId}/reputation/arrival-cancel")
    public ResponseEntity<CustomerReputationResponseDTO>
    applyArrivalCancellationPenalty(
            @PathVariable Long customerId
    ) {

        // Luồng hủy sau khi đến không còn được áp dụng.
        // Không cho gọi trực tiếp để trừ điểm.

        throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "Nghiệp vụ hủy sau khi người thực hiện "
                        + "đến nơi đã ngừng áp dụng."
        );
    }

    // =====================================================
    // COMPLETED +5 ĐIỂM
    // =====================================================

    @PostMapping("/{customerId}/reputation/completed")
    public ResponseEntity<CustomerReputationResponseDTO>
    applyCompletedReward(
            @PathVariable Long customerId
    ) {

        return ResponseEntity.ok(
                customerReputationService
                        .applyCompletedReward(customerId)
        );
    }

    // =====================================================
    // HỦY ON_THE_WAY -5 ĐIỂM
    // =====================================================

    @PostMapping(
            "/{customerId}/reputation/on-the-way-cancel/{bookingId}"
    )
    public ResponseEntity<CustomerReputationResponseDTO>
    applyOnTheWayCancellationPenalty(

            @PathVariable Long customerId,

            @PathVariable Long bookingId,

            @RequestHeader(
                    value = "X-Internal-Service-Key",
                    required = false
            )
            String providedKey
    ) {

        // =================================================
        // XÁC THỰC SERVICE NỘI BỘ
        // =================================================

        if (internalServiceKey == null
                || internalServiceKey.isBlank()
                || providedKey == null
                || !MessageDigest.isEqual(
                        internalServiceKey.getBytes(
                                StandardCharsets.UTF_8
                        ),
                        providedKey.getBytes(
                                StandardCharsets.UTF_8
                        )
                )) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Không có quyền gọi API nội bộ."
            );
        }

        // =================================================
        // TRỪ ĐIỂM VÀ CHỐNG TRỪ TRÙNG
        // =================================================

        CustomerReputationResponseDTO result =
                customerReputationService
                        .applyOnTheWayCancellationPenalty(
                                customerId,
                                bookingId
                        );

        return ResponseEntity.ok(result);
    }

    
        @PostMapping(
        "/{customerId}/reputation/scheduled-late-cancel/{bookingId}"
        )
        public ResponseEntity<CustomerReputationResponseDTO>
        applyScheduledLateCancellationPenalty(

                @PathVariable Long customerId,
                @PathVariable Long bookingId,

                @RequestHeader(
                        value = "X-Internal-Service-Key",
                        required = false
                )
                String providedKey
        ) {

        if (internalServiceKey == null
                || internalServiceKey.isBlank()
                || providedKey == null
                || !MessageDigest.isEqual(
                        internalServiceKey.getBytes(
                                StandardCharsets.UTF_8
                        ),
                        providedKey.getBytes(
                                StandardCharsets.UTF_8
                        )
                )) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Không có quyền gọi API nội bộ."
                );
        }

        return ResponseEntity.ok(
                customerReputationService
                        .applyScheduledLateCancellationPenalty(
                                customerId,
                                bookingId
                        )
        );
        }

}