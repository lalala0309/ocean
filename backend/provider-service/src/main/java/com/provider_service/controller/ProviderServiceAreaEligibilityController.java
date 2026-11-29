
package com.provider_service.controller;

import com.provider_service.dto.InternalServiceAreaEligibilityDTO;
import com.provider_service.service.ProviderServiceAreaEligibilityService;

import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

@RestController
@RequestMapping("/api/providers/internal/areas")
@RequiredArgsConstructor
public class ProviderServiceAreaEligibilityController {

    private final ProviderServiceAreaEligibilityService
            eligibilityService;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    /**
     * API noi bo:
     *
     * GET /api/providers/internal/areas/check
     *
     * Chi kiem tra khu vuc da dang ky.
     * Khong tu dong xac nhan booking.
     */
    @GetMapping("/check")
    public ResponseEntity<InternalServiceAreaEligibilityDTO>
    checkServiceArea(

            @RequestHeader(
                    value = "X-Internal-Service-Key",
                    required = false
            )
            String suppliedKey,

            @RequestParam Long providerId,

            @RequestParam String provinceCode,

            @RequestParam String communeCode
    ) {

        if (!hasValidInternalKey(suppliedKey)) {
            return ResponseEntity
                    .status(HttpStatus.FORBIDDEN)
                    .build();
        }

        if (providerId == null
                || providerId <= 0
                || provinceCode == null
                || provinceCode.isBlank()
                || communeCode == null
                || communeCode.isBlank()) {

            return ResponseEntity
                    .badRequest()
                    .build();
        }

        boolean serviceable =
                eligibilityService.isServiceable(
                        providerId,
                        provinceCode,
                        communeCode
                );

        return ResponseEntity.ok(
                new InternalServiceAreaEligibilityDTO(
                        providerId,
                        provinceCode.trim(),
                        communeCode.trim(),
                        serviceable
                )
        );
    }

    /**
     * So sanh service key theo byte,
     * tranh su dung so sanh String truc tiep.
     */
    private boolean hasValidInternalKey(String suppliedKey) {

        if (suppliedKey == null
                || suppliedKey.isBlank()
                || internalServiceKey == null
                || internalServiceKey.isBlank()) {

            return false;
        }

        byte[] expected = internalServiceKey
                .getBytes(StandardCharsets.UTF_8);

        byte[] actual = suppliedKey
                .getBytes(StandardCharsets.UTF_8);

        return MessageDigest.isEqual(expected, actual);
    }
}
