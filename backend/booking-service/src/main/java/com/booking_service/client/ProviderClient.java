package com.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.booking_service.dto.ProviderCallIdentityResponseDTO;
import com.booking_service.dto.ProviderProfileResponseDTO;
import com.booking_service.dto.client.ProviderBookingCompletedRequest;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    @GetMapping("/api/providers/profile/public/{profileId}")
    ProviderProfileResponseDTO getProvider(
            @PathVariable Long profileId);

    @PostMapping("/api/providers/internal/statistics/booking-completed")
    void recordBookingCompleted(
            @RequestBody ProviderBookingCompletedRequest request);

    @GetMapping("/api/providers/internal/{profileId}/call-identity")
    ProviderCallIdentityResponseDTO getProviderCallIdentity(
            @PathVariable("profileId") Long profileId);
}
