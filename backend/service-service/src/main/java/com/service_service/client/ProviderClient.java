package com.service_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    @GetMapping("/api/providers/profile/count-by-service-category/{categoryId}")
    Long countProvidersByServiceCategory(
            @PathVariable("categoryId") Long categoryId);
}