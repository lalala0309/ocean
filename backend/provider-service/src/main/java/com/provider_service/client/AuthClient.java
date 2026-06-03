package com.provider_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.provider_service.dto.CreateProviderOwnerRequestDTO;
import com.provider_service.dto.CreateProviderOwnerResponseDTO;

@FeignClient(name = "AUTH-SERVICE")
public interface AuthClient {

    @PostMapping("/api/auth/internal/provider-owner")
    CreateProviderOwnerResponseDTO createProviderOwner(
            @RequestBody CreateProviderOwnerRequestDTO request
    );
}