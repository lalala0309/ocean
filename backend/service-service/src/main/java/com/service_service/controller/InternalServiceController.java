package com.service_service.controller;

import com.service_service.dto.ServiceRecommendationDTO;
import com.service_service.service.ServiceManagementService;

import lombok.RequiredArgsConstructor;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/services/internal")
public class InternalServiceController {

    private final ServiceManagementService serviceManagementService;

    @GetMapping("/recommendations/test")
    public String testRecommendationInternalApi() {
        return "Internal service recommendation API is running";
    }

    /*
     * Dùng khi train AI:
     * cần lấy toàn bộ catalog dịch vụ.
     */
    @GetMapping("/recommendations")
    public List<ServiceRecommendationDTO> getServicesForRecommendation() {
        return serviceManagementService.getRecommendationServices();
    }

    /*
     * Dùng khi hiển thị recommendation:
     * chỉ lấy đúng những dịch vụ AI đã gợi ý.
     */
    @PostMapping("/recommendations/by-ids")
    public List<ServiceRecommendationDTO> getServicesForRecommendationByIds(
            @RequestBody List<Long> serviceIds
    ) {
        return serviceManagementService
                .getRecommendationServicesByIds(serviceIds);
    }
}