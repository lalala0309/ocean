package com.service_service.controller;

import java.math.BigDecimal;
import java.util.List;
import com.service_service.service.MapPackageKeywordSearchService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.service_service.dto.MapPackageSearchDTO;
import com.service_service.dto.PublicCategorySearchDTO;
import com.service_service.dto.PublicPackageSearchDTO;
import com.service_service.repository.ServicePackageRepository;
import com.service_service.service.ServicePublicSearchService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/services/public-search")
@RequiredArgsConstructor
public class ServicePublicSearchController {

    private final ServicePublicSearchService servicePublicSearchService;
    private final ServicePackageRepository servicePackageRepository;
    private final MapPackageKeywordSearchService mapPackageKeywordSearchService;
    @GetMapping("/categories")
    public List<PublicCategorySearchDTO> getActiveCategories() {
        return servicePublicSearchService.getActiveCategories();
    }


    @GetMapping("/packages")
    public List<PublicPackageSearchDTO> searchPackages(

            @RequestParam(required = false)
            String keyword,

            @RequestParam(required = false)
            Long categoryId,

            @RequestParam(required = false)
            String provinceCode,

            @RequestParam(required = false)
            String communeCode
    ) {
        return servicePublicSearchService.searchPackages(
                keyword,
                categoryId,
                provinceCode,
                communeCode
        );
    }


    @GetMapping("/packages/by-providers")
    public List<PublicPackageSearchDTO> getPackagesByProviderIds(
            @RequestParam List<Long> providerIds) {
        return servicePublicSearchService.getPackagesByProviderIds(providerIds);
    }



    @GetMapping("/map-packages")
    public ResponseEntity<List<MapPackageSearchDTO>>
            findPackagesForMapSearch(

            @RequestParam(required = false)
            Long serviceCategoryId,

            @RequestParam(required = false)
            BigDecimal minPrice,

            @RequestParam(required = false)
            BigDecimal maxPrice,

            @RequestParam(required = false)
            String keyword
    ) {
        return ResponseEntity.ok(
                mapPackageKeywordSearchService.search(
                        serviceCategoryId,
                        minPrice,
                        maxPrice,
                        keyword
                )
        );
    }


}
