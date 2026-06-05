package com.provider_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.provider_service.dto.ProviderProfileResponseDTO;
import com.provider_service.dto.UpdateProviderProfileRequestDTO;
import com.provider_service.service.ProviderProfileService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers/profile")
@RequiredArgsConstructor
public class ProviderProfileController {

    private final ProviderProfileService providerProfileService;

    @GetMapping("/{userId}")
    public ResponseEntity<ProviderProfileResponseDTO> getProfileByUserId(
            @PathVariable Long userId
    ) {
        return ResponseEntity.ok(
                providerProfileService.getProfileByUserId(userId)
        );
    }

    @PutMapping("/{userId}")
    public ResponseEntity<ProviderProfileResponseDTO> updateProfile(
            @PathVariable Long userId,
            @RequestBody UpdateProviderProfileRequestDTO request
    ) {
        return ResponseEntity.ok(
                providerProfileService.updateProfile(userId, request)
        );
    }
}