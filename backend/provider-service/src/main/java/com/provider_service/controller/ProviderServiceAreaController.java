
package com.provider_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;
import com.provider_service.dto.ProviderServiceAreaResponseDTO;
import com.provider_service.dto.UpdateProviderServiceAreasRequestDTO;
import com.provider_service.service.ProviderServiceAreaService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers/service-areas")
@RequiredArgsConstructor
public class ProviderServiceAreaController {

    private final ProviderServiceAreaService service;

    @GetMapping("/search")
    public ResponseEntity<List<Long>> searchProvidersByArea(
            @RequestParam(required = false)
            String provinceCode,

            @RequestParam(required = false)
            String communeCode) {

        return ResponseEntity.ok(
                service.searchProviderIdsByArea(
                        provinceCode,
                        communeCode));
    }
    
    @GetMapping("/me")
    public ResponseEntity<List<ProviderServiceAreaResponseDTO>>
            getMyAreas(
                    @AuthenticationPrincipal(expression = "authId")
                    Long userId) {

        return ResponseEntity.ok(service.getMyAreas(userId));
    }

    @PutMapping("/me")
    public ResponseEntity<List<ProviderServiceAreaResponseDTO>>
            updateMyAreas(
                    @AuthenticationPrincipal(expression = "authId")
                    Long userId,
                    @RequestBody
                    UpdateProviderServiceAreasRequestDTO request) {

        return ResponseEntity.ok(
                service.updateMyAreas(userId, request));
    }
}
