package com.provider_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.CreateProviderOwnerRequestDTO;
import com.provider_service.dto.CreateProviderOwnerResponseDTO;

@FeignClient(name = "AUTH-SERVICE")
public interface AuthClient {

    @PostMapping("/api/auth/internal/provider-owner")
    CreateProviderOwnerResponseDTO createProviderOwner(
            @RequestBody CreateProviderOwnerRequestDTO request
    );

    @GetMapping("/api/users/{authId}")
    AuthUserInfoDTO getUserInfoById(
            @PathVariable("authId") Long authId
    );
}