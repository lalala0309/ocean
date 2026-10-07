package com.service_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import com.service_service.dto.admin.service.AdminServiceReviewPageResponseDTO;

@FeignClient(name = "REVIEW-SERVICE")
public interface ReviewClient {

    @GetMapping("/api/reviews/internal/admin/services/{serviceId}")
    AdminServiceReviewPageResponseDTO getServiceReviews(
            @PathVariable("serviceId") Long serviceId,

            @RequestParam(value = "rating", required = false) Integer rating,

            @RequestParam(value = "packageId", required = false) Long packageId,

            @RequestParam(value = "hasImages", required = false, defaultValue = "false") Boolean hasImages,

            @RequestParam(value = "page", required = false, defaultValue = "0") Integer page,

            @RequestParam(value = "size", required = false, defaultValue = "10") Integer size);
}
