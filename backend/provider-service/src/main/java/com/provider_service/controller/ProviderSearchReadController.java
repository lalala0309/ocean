package com.provider_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.ProviderSearchSuggestionDTO;
import com.provider_service.service.ProviderSearchReadService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers/profile/search-read")
@RequiredArgsConstructor
public class ProviderSearchReadController {

    private final ProviderSearchReadService
            providerSearchReadService;

    // =========================================================
    // LẤY DANH SÁCH NHÀ CUNG CẤP PHỤC VỤ GỢI Ý
    // =========================================================

    @PostMapping("/suggestion-sources")
    public ResponseEntity<List<ProviderSearchSuggestionDTO>>
    getSuggestionSources(

            @RequestBody List<Long> providerIds

    ) {

        return ResponseEntity.ok(

                providerSearchReadService
                        .getSuggestionSources(
                                providerIds
                        )
        );
    }
}