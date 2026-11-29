package com.service_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.service_service.dto.ServiceBookingCountDTO;
import com.service_service.dto.ServiceSearchSuggestionDTO;
import com.service_service.service.ServiceSearchReadService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/services/search-read")
@RequiredArgsConstructor
public class ServiceSearchReadController {

    private final ServiceSearchReadService
            serviceSearchReadService;

    // =========================================================
    // DỮ LIỆU NHẸ CHO GỢI Ý TÌM KIẾM
    // =========================================================

    @GetMapping("/suggestion-sources")
    public ResponseEntity<List<ServiceSearchSuggestionDTO>>
    getSuggestionSources() {

        return ResponseEntity.ok(

                serviceSearchReadService
                        .getSuggestionSources()
        );
    }

    // =========================================================
    // LƯỢT ĐẶT DỊCH VỤ PHỤC VỤ TÌM KIẾM MAP
    // =========================================================

    @PostMapping("/booking-counts")
    public ResponseEntity<List<ServiceBookingCountDTO>>
    getBookingCounts(

            @RequestBody List<Long> serviceIds

    ) {

        return ResponseEntity.ok(

                serviceSearchReadService
                        .getBookingCounts(serviceIds)
        );
    }
}