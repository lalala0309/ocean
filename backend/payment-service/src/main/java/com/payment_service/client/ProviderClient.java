package com.payment_service.client;

import com.payment_service.dto.ProviderIdentityDTO;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    // authId -> profileId
    @GetMapping("/api/providers/internal/by-user/{userId}/identity")
    ProviderIdentityDTO getIdentityByUserId(
            @PathVariable("userId") Long userId
    );

    // profileId -> authId (dùng cho bước 4: cộng ví)
    @GetMapping("/api/providers/internal/{profileId}/call-identity")
    ProviderIdentityDTO getIdentityByProfileId(
            @PathVariable("profileId") Long profileId
    );
}