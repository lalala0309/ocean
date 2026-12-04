package com.provider_service.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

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

    @PostMapping(
            value = "/register",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> registerProvider(
            @Valid @ModelAttribute ProviderRegisterRequestDTO request,
            @RequestParam("identityFront") MultipartFile identityFront,
            @RequestParam("identityBack") MultipartFile identityBack,
            @RequestParam(value = "certificate", required = false) MultipartFile certificate,
            @RequestParam(value = "businessLicense", required = false) MultipartFile businessLicense
    ) {
        try {
            return ResponseEntity.ok(
                    providerRegistrationService.registerProvider(
                            request,
                            identityFront,
                            identityBack,
                            certificate,
                            businessLicense
                    )
            );
        } catch (RuntimeException e) {
            return ResponseEntity
                    .status(HttpStatus.BAD_REQUEST)
                    .body(new ApiResponseDTO(e.getMessage()));
        }
    }

    @GetMapping("/registration-requests/pending")
    public ResponseEntity<?> getPendingRequests() {
        return ResponseEntity.ok(providerRegistrationService.getPendingRequests());
    }

    @GetMapping("/registration-requests/page")
    public ResponseEntity<?> getRequestsPage(
            @RequestParam(value = "status", required = false) String status,
            @RequestParam(value = "keyword", required = false) String keyword,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size) {

        return ResponseEntity.ok(
                providerRegistrationService.getRequestsPage(
                        status,
                        keyword,
                        page,
                        size));
    }

    @PutMapping("/registration-requests/{requestId}/approve")
    public ResponseEntity<?> approveRequest(@PathVariable Long requestId) {
        return ResponseEntity.ok(providerRegistrationService.approveRequest(requestId));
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
    public ResponseEntity<?> getRequestDetail(@PathVariable Long requestId) {
        return ResponseEntity.ok(providerRegistrationService.getRequestDetail(requestId));
    }

    @GetMapping("/registration-requests")
    public ResponseEntity<?> getAllRequests() {
        return ResponseEntity.ok(providerRegistrationService.getAllRequests());
    }
}