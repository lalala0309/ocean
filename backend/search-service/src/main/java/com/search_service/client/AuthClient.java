package com.search_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import com.search_service.dto.AuthLocationDTO;

@FeignClient(name = "AUTH-SERVICE")
public interface AuthClient {

    @GetMapping("/api/auth/internal/locations")
    List<AuthLocationDTO> getLocationsByAuthIds(
            @RequestParam("authIds") List<Long> authIds
    );
}