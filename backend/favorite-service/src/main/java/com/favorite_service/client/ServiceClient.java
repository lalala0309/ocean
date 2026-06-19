package com.favorite_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import java.util.List;

import com.favorite_service.dto.ServicePackageInfoDTO;
import com.favorite_service.dto.ServiceInfoDTO;

@FeignClient(name = "SERVICE-SERVICE")
public interface ServiceClient {

    @GetMapping("/api/services/{serviceId}")
    ServiceInfoDTO getServiceById(@PathVariable Long serviceId);

    @GetMapping("/api/service-packages/service/{serviceId}")
    List<ServicePackageInfoDTO> getPackagesByService(@PathVariable Long serviceId);

}