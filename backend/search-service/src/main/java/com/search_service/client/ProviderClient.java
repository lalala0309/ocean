package com.search_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import com.search_service.dto.ProviderPublicSearchDTO;
import com.search_service.dto.external.ProviderProfileResponseDTO;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    @GetMapping("/api/providers/profile/by-service-category/{categoryId}")
    List<ProviderProfileResponseDTO> getProvidersByCategory(
            @PathVariable("categoryId") Long categoryId);

    @PostMapping("/api/providers/profile/search/by-ids")
    List<ProviderProfileResponseDTO> getProvidersByIds(
            @RequestBody List<Long> ids);

    @GetMapping("/api/providers/profile/{providerId}")
    ProviderProfileResponseDTO getProviderById(
            @PathVariable("providerId") Long providerId);

    @GetMapping("/api/providers/public-search/active")
    List<ProviderPublicSearchDTO> getActiveProviders(
            @RequestParam(required = false) Long serviceCategoryId);
}
