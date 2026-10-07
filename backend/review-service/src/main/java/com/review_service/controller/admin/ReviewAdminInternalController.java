package com.review_service.controller.admin;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.review_service.dto.admin.AdminServiceReviewPageDTO;
import com.review_service.service.admin.ReviewAdminInternalService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/reviews/internal/admin/services")
@RequiredArgsConstructor
public class ReviewAdminInternalController {

    private final ReviewAdminInternalService reviewAdminInternalService;

    @GetMapping("/{serviceId}")
    public ResponseEntity<AdminServiceReviewPageDTO> getByServiceId(
            @PathVariable Long serviceId,

            @RequestParam(required = false) Integer rating,

            @RequestParam(required = false) Long packageId,

            @RequestParam(required = false, defaultValue = "false") Boolean hasImages,

            @RequestParam(required = false, defaultValue = "0") Integer page,

            @RequestParam(required = false, defaultValue = "10") Integer size) {
        return ResponseEntity.ok(
                reviewAdminInternalService
                        .getByServiceId(
                                serviceId,
                                rating,
                                packageId,
                                hasImages,
                                page,
                                size));
    }
}
