package com.favorite_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.favorite_service.dto.ProviderInfoDTO;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    @GetMapping("/api/providers/profile/public/{profileId}")
    ProviderInfoDTO getProviderProfile(@PathVariable Long profileId);
}
