package com.service_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import com.service_service.dto.ServiceResponseDTO;
import com.service_service.dto.ServiceBookingCountDTO;
import com.service_service.dto.ServiceSearchSuggestionDTO;
import com.service_service.service.ServiceSearchReadService;
import org.springframework.web.bind.annotation.RequestParam;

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

        // =====================================================
        // DỮ LIỆU NHẸ PHỤC VỤ TÌM KIẾM CHÍNH THỨC
        // =====================================================

        @PostMapping("/by-ids")
        public ResponseEntity<List<ServiceResponseDTO>>
        getSearchDetails(
                @RequestBody List<Long> serviceIds
        ) {

        return ResponseEntity.ok(
                serviceSearchReadService
                        .getSearchDetails(serviceIds)
        );
        }

        // =====================================================
        // HOME - DANH SÁCH DỊCH VỤ
        // =====================================================

        @GetMapping("/home-candidates")
        public ResponseEntity<List<ServiceResponseDTO>>
        getHomeCandidates(

                @RequestParam(
                        defaultValue = "false"
                ) boolean discountOnly

        ) {

        return ResponseEntity.ok(
                serviceSearchReadService
                        .getHomeCandidates(discountOnly)
        );
        }


    // =====================================================
    // HOME - DANH SÁCH PHÂN TRANG
    // =====================================================

    @GetMapping("/home-candidates/paged")
    public ResponseEntity<List<ServiceResponseDTO>>
    getPagedHomeCandidates(

            @RequestParam(defaultValue = "false")
            boolean discountOnly,

            @RequestParam(defaultValue = "false")
            boolean popularOnly,

            @RequestParam(required = false)
            Long afterCount,

            @RequestParam(required = false)
            Long afterId,

            @RequestParam(defaultValue = "40")
            int size
    ) {

        return ResponseEntity.ok(

                serviceSearchReadService
                        .getPagedHomeCandidates(
                                discountOnly,
                                popularOnly,
                                afterCount,
                                afterId,
                                size
                        )
        );
    }

}