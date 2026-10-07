package com.provider_service.controller.internal;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.service.internal.ProviderInternalAreaService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers/internal/areas")
@RequiredArgsConstructor
public class ProviderInternalAreaController {

    private final ProviderInternalAreaService providerInternalAreaService;

    /*
     * Internal API dành cho các service khác.
     *
     * Ví dụ:
     *
     * GET /api/providers/internal/areas/provider-ids
     * ?provinceCode=92
     * &communeCode=92001
     */
    @GetMapping("/provider-ids")
    public List<Long> getProviderIdsByLocation(

            @RequestParam(required = false) String provinceCode,

            @RequestParam(required = false) String communeCode) {

        return providerInternalAreaService
                .getProviderIdsByLocation(
                        provinceCode,
                        communeCode);
    }
}
