package com.search_service.client;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import com.search_service.dto.MapPackageSearchDTO;
import com.search_service.dto.PublicCategorySearchDTO;
import com.search_service.dto.PublicPackageSearchDTO;

@FeignClient(name = "SERVICE-SERVICE", contextId = "serviceSearchClient")
public interface ServiceSearchClient {

    @GetMapping("/api/services/public-search/categories")
    List<PublicCategorySearchDTO> getActiveCategories();

    @GetMapping("/api/services/public-search/packages")
    List<PublicPackageSearchDTO> getActivePackages();


    @GetMapping("/api/services/public-search/packages/by-providers")
    List<PublicPackageSearchDTO> getPackagesByProviderIds(
            @RequestParam("providerIds")
            List<Long> providerIds);


        @GetMapping("/api/services/public-search/map-packages")
        List<MapPackageSearchDTO> findPackagesForMapSearch(
                @RequestParam(value = "serviceCategoryId", required = false)
                Long serviceCategoryId,

                @RequestParam(value = "minPrice", required = false)
                BigDecimal minPrice,

                @RequestParam(value = "maxPrice", required = false)
                BigDecimal maxPrice,

                @RequestParam(value = "keyword", required = false)
                String keyword
        );

}