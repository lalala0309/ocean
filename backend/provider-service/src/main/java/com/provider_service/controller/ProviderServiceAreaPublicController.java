
package com.provider_service.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.ProviderServiceAreaResponseDTO;
import com.provider_service.service.ProviderServiceAreaService;

import lombok.RequiredArgsConstructor;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/providers/public")
public class ProviderServiceAreaPublicController {

    private final ProviderServiceAreaService service;

    @GetMapping("/{providerId}/service-areas")
    public List<ProviderServiceAreaResponseDTO> getServiceAreas(
            @PathVariable Long providerId) {

        return service.getPublicAreas(providerId);
    }
}
