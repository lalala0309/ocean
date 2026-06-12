package com.provider_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.ApiResponseDTO;
import com.provider_service.dto.ProviderRegisterRequestDTO;
import com.provider_service.dto.RejectProviderRequestDTO;
import com.provider_service.service.ProviderRegistrationService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers")
@RequiredArgsConstructor
public class ProviderRegistrationController {

    private final ProviderRegistrationService providerRegistrationService;

    @PostMapping("/register")
    public ResponseEntity<?> registerProvider(
            @Valid @RequestBody ProviderRegisterRequestDTO request) {
        try {
            return ResponseEntity.ok(
                    providerRegistrationService.registerProvider(request));
        } catch (RuntimeException e) {
            return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body(new ApiResponseDTO(e.getMessage()));
        }
    }

    @GetMapping("/registration-requests/pending")
    public ResponseEntity<?> getPendingRequests() {
        return ResponseEntity.ok(
                providerRegistrationService.getPendingRequests());
    }

    @PutMapping("/registration-requests/{requestId}/approve")
    public ResponseEntity<?> approveRequest(
            @PathVariable Long requestId) {
        return ResponseEntity.ok(
                providerRegistrationService.approveRequest(requestId));
    }

    @PutMapping("/registration-requests/{requestId}/reject")
    public ResponseEntity<?> rejectRequest(
            @PathVariable Long requestId,
            @RequestBody RejectProviderRequestDTO request) {

        return ResponseEntity.ok(
                providerRegistrationService.rejectRequest(
                        requestId,
                        request.getReason()));
    }

    @GetMapping("/registration-requests/{requestId}")
    public ResponseEntity<?> getRequestDetail(
            @PathVariable Long requestId) {

        return ResponseEntity.ok(
                providerRegistrationService.getRequestDetail(requestId));
    }

    @GetMapping("/registration-requests")
    public ResponseEntity<?> getAllRequests() {
        return ResponseEntity.ok(
                providerRegistrationService.getAllRequests());
    }
}
