package com.search_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import com.search_service.dto.PublicCategorySearchDTO;
import com.search_service.dto.PublicPackageSearchDTO;
import com.search_service.dto.ServiceMinPriceDTO;
import com.search_service.dto.external.ServiceCategoryProviderDTO;
import com.search_service.dto.external.ServiceDiscountSourceDTO;
import com.search_service.dto.external.ServiceResponseDTO;
import com.search_service.dto.external.ServiceSearchSuggestionDTO;
import com.search_service.dto.external.ServiceBookingCountDTO;

@FeignClient(name = "SERVICE-SERVICE", contextId = "serviceClient")
public interface ServiceClient {

    @PostMapping("/api/services/search")
    List<ServiceResponseDTO> searchServices(
            @RequestBody SearchKeywordRequest request);

    @PostMapping("/api/services/by-category-ids")
    List<ServiceResponseDTO> getServicesByCategoryIds(
            @RequestBody List<Long> categoryIds);

    @PostMapping("/api/services/by-ids")
    List<ServiceResponseDTO> getServicesByIds(
            @RequestBody List<Long> serviceIds);

    @PostMapping("/api/service-categories/by-provider-ids")
    List<ServiceCategoryProviderDTO> getCategoriesByProviderIds(
            @RequestBody List<Long> providerIds);

    @GetMapping("/api/services/provider/{providerId}")
    List<ServiceResponseDTO> getServicesByProvider(
            @PathVariable("providerId") Long providerId);

    @lombok.Data
    @lombok.AllArgsConstructor
    class SearchKeywordRequest {
        private String keyword;
        private List<Long> categoryIds;
    }

    @GetMapping("/api/services/public-search/categories")
    List<PublicCategorySearchDTO> getActiveCategories();

    @GetMapping("/api/services/public-search/packages")
    List<PublicPackageSearchDTO> searchPackages(
            @RequestParam(value = "keyword", required = false) String keyword,
            @RequestParam(value = "categoryId", required = false) Long categoryId);

    @PostMapping("/api/service-packages/min-price/by-service-ids")
    List<ServiceMinPriceDTO> getMinPriceByServiceIds(@RequestBody List<Long> serviceIds);

    @PostMapping("/api/services/internal/random-discounted")
    List<ServiceDiscountSourceDTO> getRandomDiscountedServices(
            @RequestParam("limit") Integer limit,
            @RequestBody List<Long> excludedServiceIds);


     // =========================================================
        // DỮ LIỆU NHẸ CHO CACHE GỢI Ý
        // =========================================================

        @GetMapping("/api/services/search-read/suggestion-sources")
        List<ServiceSearchSuggestionDTO> getSearchSuggestionSources();

        // =========================================================
        // LẤY LƯỢT ĐẶT DỊCH VỤ PHỤC VỤ MAP
        // =========================================================

        @PostMapping("/api/services/search-read/booking-counts")
        List<ServiceBookingCountDTO> getBookingCountsByServiceIds(

                @RequestBody List<Long> serviceIds

        );

        // =====================================================
        // LẤY DỮ LIỆU NHẸ PHỤC VỤ TÌM KIẾM
        // =====================================================

        @PostMapping("/api/services/search-read/by-ids")
        List<ServiceResponseDTO> getSearchDetailsByIds(
                @RequestBody List<Long> serviceIds
        );


        // =====================================================
        // HOME - LẤY DANH SÁCH DỊCH VỤ
        // =====================================================

        @GetMapping("/api/services/search-read/home-candidates")
        List<ServiceResponseDTO> getHomeCandidates(

                @RequestParam("discountOnly")
                boolean discountOnly
        );


    // =====================================================
    // HOME - DANH SÁCH DỊCH VỤ PHÂN TRANG
    // =====================================================

    @GetMapping("/api/services/search-read/home-candidates/paged")
    List<ServiceResponseDTO> getPagedHomeCandidates(

            @RequestParam("discountOnly")
            boolean discountOnly,

            @RequestParam("popularOnly")
            boolean popularOnly,

            @RequestParam(value = "afterCount", required = false)
            Long afterCount,

            @RequestParam(value = "afterId", required = false)
            Long afterId,

            @RequestParam("size")
            int size
    );

}
