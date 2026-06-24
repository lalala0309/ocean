package com.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.booking_service.dto.ProviderProfileResponseDTO;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    @GetMapping("/api/providers/profile/public/{profileId}")
    ProviderProfileResponseDTO getProvider(
            @PathVariable Long profileId);
}
