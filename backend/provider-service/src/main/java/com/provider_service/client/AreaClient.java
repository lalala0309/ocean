package com.provider_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.provider_service.dto.CommuneResponse;
import com.provider_service.dto.ProvinceResponse;

@FeignClient(name = "AREA-SERVICE", path = "/api/areas")
public interface AreaClient {

    @GetMapping("/provinces/{code}")
    ProvinceResponse getProvince(@PathVariable String code);

    @GetMapping("/communes/{code}")
    CommuneResponse getCommune(@PathVariable String code);

}
