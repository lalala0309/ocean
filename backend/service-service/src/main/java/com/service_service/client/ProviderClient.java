package com.service_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestParam;

import com.service_service.dto.ProviderInfoDTO;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    @GetMapping("/api/providers/profile/count-by-service-category/{categoryId}")
    Long countProvidersByServiceCategory(
            @PathVariable("categoryId") Long categoryId
    );

    @GetMapping("/api/providers/profile/internal/by-profile-id")
    ProviderInfoDTO getProviderByProfileId(
            @RequestParam("profileId") Long profileId
    );

    // ===== FAVORITE =====

    @GetMapping("/api/providers/profile/public/{profileId}")
    ProviderInfoDTO getProviderProfile(
            @PathVariable("profileId") Long profileId
    );
}