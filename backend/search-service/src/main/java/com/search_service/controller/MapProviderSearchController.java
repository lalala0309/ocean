package com.search_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.search_service.dto.MapProviderSearchRequestDTO;
import com.search_service.dto.MapProviderSearchResponseDTO;
import com.search_service.service.MapProviderSearchService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class MapProviderSearchController {

    private final MapProviderSearchService mapProviderSearchService;

    @PostMapping("/map-providers")
    public ResponseEntity<List<MapProviderSearchResponseDTO>> searchProvidersForMap(
            @RequestBody MapProviderSearchRequestDTO request
    ) {
        return ResponseEntity.ok(
                mapProviderSearchService.search(request)
        );
    }
}