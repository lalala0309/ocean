package com.search_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import com.search_service.dto.ProviderPublicSearchDTO;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderSearchClient {

    @GetMapping("/api/providers/public-search/active")
    List<ProviderPublicSearchDTO> getActiveProviders(
            @RequestParam(required = false) Long serviceCategoryId);
}