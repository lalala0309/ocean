package com.provider_service.client;

import com.provider_service.dto.ServiceCategoryResponseDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "SERVICE-SERVICE")
public interface ServiceCategoryClient {

    @GetMapping("/api/service-categories/{id}")
    ServiceCategoryResponseDTO getCategoryById(@PathVariable("id") Long id);
}