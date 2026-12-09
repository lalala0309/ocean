package com.provider_service.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.provider_service.dto.ProviderProfileResponseDTO;
import com.provider_service.dto.UpdateProviderProfileRequestDTO;
import com.provider_service.dto.UpdateProviderStatusRequestDTO;
import com.provider_service.service.ProviderProfileService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers/profile")
@RequiredArgsConstructor
public class ProviderProfileController {

    private final ProviderProfileService providerProfileService;

    @GetMapping("/public/{profileId}")
    public ResponseEntity<ProviderProfileResponseDTO> getPublicProfileByProfileId(
            @PathVariable Long profileId) {
        return ResponseEntity.ok(
                providerProfileService.getPublicProfileByProfileId(profileId));
    }

    @GetMapping("/{userId}")
    public ResponseEntity<ProviderProfileResponseDTO> getProfileByUserId(
            @PathVariable Long userId) {
        return ResponseEntity.ok(
                providerProfileService.getProfileByUserId(userId));
    }

    @PutMapping("/{userId}")
    public ResponseEntity<ProviderProfileResponseDTO> updateProfile(
            @PathVariable Long userId,
            @RequestBody UpdateProviderProfileRequestDTO request) {
        return ResponseEntity.ok(
                providerProfileService.updateProfile(userId, request));
    }

    @PostMapping("/{userId}/avatar")
    public ResponseEntity<?> uploadAvatar(
            @PathVariable Long userId,
            @RequestParam("avatar") MultipartFile file) {
        try {
            return ResponseEntity.ok(
                    providerProfileService.uploadAvatar(userId, file));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{userId}/cover")
    public ResponseEntity<?> uploadCover(
            @PathVariable Long userId,
            @RequestParam("cover") MultipartFile file) {
        try {
            return ResponseEntity.ok(
                    providerProfileService.uploadCover(userId, file));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", e.getMessage()));
        }
    }

    @GetMapping("/by-service-category/{categoryId}")
    public ResponseEntity<List<ProviderProfileResponseDTO>> getProvidersByServiceCategory(
            @PathVariable Long categoryId) {
        return ResponseEntity.ok(
                providerProfileService.getProvidersByServiceCategory(categoryId));
    }

    @GetMapping("/by-service-category/{categoryId}/page")
    public ResponseEntity<Map<String, Object>> getProvidersByServiceCategoryPage(
            @PathVariable Long categoryId,
            @RequestParam(value = "type", required = false) String type,
            @RequestParam(value = "keyword", required = false) String keyword,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "10") int size) {

        return ResponseEntity.ok(
                providerProfileService.getProvidersByServiceCategoryPage(
                        categoryId, type, keyword, page, size));
    }

    @GetMapping("/count-by-service-category/{categoryId}")
    public ResponseEntity<Long> countProvidersByServiceCategory(
            @PathVariable Long categoryId) {
        return ResponseEntity.ok(
                providerProfileService.countProvidersByServiceCategory(categoryId));
    }
    
    @PostMapping("/count-by-service-categories")
    public ResponseEntity<Map<Long, Long>> countProvidersByServiceCategories(
            @RequestBody List<Long> categoryIds) {
        return ResponseEntity.ok(
                providerProfileService.countProvidersByServiceCategories(categoryIds));
    }

    @PostMapping("/search/by-ids")
    public ResponseEntity<List<ProviderProfileResponseDTO>> getProvidersByIds(
            @RequestBody List<Long> ids) {

        return ResponseEntity.ok(
                providerProfileService.getProvidersByIds(ids));
    }

    @PutMapping("/internal/{userId}/status")
    public ResponseEntity<Void> updateProviderStatus(
            @PathVariable Long userId,
            @RequestBody UpdateProviderStatusRequestDTO request) {

        providerProfileService.updateProviderStatus(userId, request.getStatus());
        return ResponseEntity.ok().build();
        }
}
