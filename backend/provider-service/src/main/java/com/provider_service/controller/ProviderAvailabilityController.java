package com.provider_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.provider_service.dto.ProviderProfileResponseDTO;
import com.provider_service.dto.UpdateProviderProfileRequestDTO;
import com.provider_service.service.ProviderProfileService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers")
@RequiredArgsConstructor
public class ProviderAvailabilityController {

    private final ProviderProfileService providerProfileService;

    /**
     * INDIVIDUAL:
     * true  -> Bắt đầu nhận khách
     * false -> Ngừng nhận khách
     *
     * ORGANIZATION:
     * true  -> Mở cửa trở lại
     * false -> Tạm đóng cửa
     */
    @PutMapping("/profile/{userId}/availability")
    public ResponseEntity<ProviderProfileResponseDTO> updateAvailability(
            @PathVariable Long userId,
            @RequestBody UpdateProviderProfileRequestDTO request
    ) {

        return ResponseEntity.ok(
                providerProfileService.updateAvailability(
                        userId,
                        request
                )
        );
    }
}