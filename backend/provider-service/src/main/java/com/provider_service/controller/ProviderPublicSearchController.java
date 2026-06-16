package com.provider_service.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.ProviderPublicSearchDTO;
import com.provider_service.service.ProviderPublicSearchService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers/public-search")
@RequiredArgsConstructor
public class ProviderPublicSearchController {

    private final ProviderPublicSearchService providerPublicSearchService;

    @GetMapping("/active")
    public List<ProviderPublicSearchDTO> getActiveProviders(
            @RequestParam(required = false) Long serviceCategoryId) {
        return providerPublicSearchService.getActiveProviders(serviceCategoryId);
    }
}