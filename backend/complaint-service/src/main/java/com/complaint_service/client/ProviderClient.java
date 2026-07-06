package com.complaint_service.client;

import com.complaint_service.dto.ProviderProfileResponse;
import com.complaint_service.dto.UpdateProviderStatusRequest;

import org.springframework.cloud.openfeign.FeignClient;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    @GetMapping("/api/providers/profile/{userId}")
    ProviderProfileResponse getProviderProfileByUserId(
            @PathVariable("userId") Long userId
    );

    @GetMapping("/api/providers/profile/public/{profileId}")
    ProviderProfileResponse getProviderProfileById(
            @PathVariable("profileId") Long profileId
    );

    @PutMapping("/api/providers/profile/internal/{userId}/status")
    void updateProviderStatus(
            @PathVariable("userId") Long userId,
            @RequestBody UpdateProviderStatusRequest request
    );
}