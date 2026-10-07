package com.provider_service.controller.admin;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.admin.ProviderAdminSummaryDTO;
import com.provider_service.service.admin.ProviderAdminInternalService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers/internal/admin")
@RequiredArgsConstructor
public class ProviderAdminInternalController {

    private final ProviderAdminInternalService providerAdminInternalService;

    @GetMapping("/{profileId}")
    public ResponseEntity<ProviderAdminSummaryDTO> getProvider(
            @PathVariable Long profileId) {
        return ResponseEntity.ok(
                providerAdminInternalService
                        .getByProfileId(
                                profileId));
    }
}
