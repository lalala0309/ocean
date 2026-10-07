package com.service_service.controller.admin;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.service_service.dto.admin.service.AdminServiceDetailResponseDTO;
import com.service_service.dto.admin.service.AdminServiceReviewPageResponseDTO;
import com.service_service.service.admin.service.AdminServiceDetailService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/services/admin")
@RequiredArgsConstructor
public class AdminServiceDetailController {

    private final AdminServiceDetailService adminServiceDetailService;

    @GetMapping("/{serviceId}")
    public ResponseEntity<AdminServiceDetailResponseDTO> getDetail(
            @PathVariable Long serviceId) {
        return ResponseEntity.ok(
                adminServiceDetailService
                        .getDetail(
                                serviceId));
    }

    @GetMapping("/{serviceId}/reviews")
    public ResponseEntity<AdminServiceReviewPageResponseDTO> getReviews(
            @PathVariable Long serviceId,

            @RequestParam(required = false) Integer rating,

            @RequestParam(required = false) Long packageId,

            @RequestParam(required = false, defaultValue = "false") Boolean hasImages,

            @RequestParam(required = false, defaultValue = "0") Integer page,

            @RequestParam(required = false, defaultValue = "10") Integer size) {
        return ResponseEntity.ok(
                adminServiceDetailService
                        .getReviews(
                                serviceId,
                                rating,
                                packageId,
                                hasImages,
                                page,
                                size));
    }
}
