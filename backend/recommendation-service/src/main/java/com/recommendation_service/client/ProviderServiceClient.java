package com.recommendation_service.client;

import com.recommendation_service.dto.ProviderRecommendationDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;

@FeignClient(
        name = "provider-service-client",
        url = "${ocean.provider-service.base-url}"
)
public interface ProviderServiceClient {
    @GetMapping("/api/providers/internal/by-ids")
    List<ProviderRecommendationDTO> getProvidersByIds(@RequestParam("ids") List<Long> ids);
}