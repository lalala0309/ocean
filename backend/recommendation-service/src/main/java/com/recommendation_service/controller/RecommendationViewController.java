package com.recommendation_service.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.recommendation_service.dto.RecordViewRequestDTO;
import com.recommendation_service.dto.RecordViewResponseDTO;
import com.recommendation_service.service.ServiceViewService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/recommendations/views")
@RequiredArgsConstructor
public class RecommendationViewController {

    private final ServiceViewService serviceViewService;

    @PostMapping
    public ResponseEntity<RecordViewResponseDTO> recordView(
            @RequestBody RecordViewRequestDTO request
    ) {
        RecordViewResponseDTO response =
                serviceViewService.recordView(
                        request.getUserId(),
                        request.getServiceId()
                );

        return ResponseEntity.ok(response);
    }
}