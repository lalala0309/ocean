package com.search_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;

import com.search_service.dto.ProviderMapInfoDTO;
import com.search_service.dto.ProviderSearchItemDTO;
import com.search_service.dto.external.ProviderProfileResponseDTO;
import com.search_service.dto.external.ProviderSearchSuggestionDTO;
import com.search_service.dto.response.HomeProviderResponse;
@FeignClient(name = "PROVIDER-SERVICE")
public interface ProviderClient {

    @GetMapping("/api/providers/profile/by-service-category/{categoryId}")
    List<ProviderProfileResponseDTO> getProvidersByCategory(
            @PathVariable("categoryId") Long categoryId);

    @PostMapping("/api/providers/profile/search/by-ids")
    List<ProviderProfileResponseDTO> getProvidersByIds(
            @RequestBody List<Long> ids);

    @GetMapping("/api/providers/internal/search")
    List<ProviderSearchItemDTO> searchProviders(
            @RequestParam(value = "keyword", required = false) String keyword);

    @GetMapping("/api/providers/internal/by-ids")
    List<ProviderSearchItemDTO> getProviderSearchItemsByIds(
            @RequestParam("ids") List<Long> ids);

    @GetMapping("/api/providers/internal/map-info")
    List<ProviderMapInfoDTO> getProviderMapInfo(
            @RequestParam("profileIds") List<Long> profileIds);

    @GetMapping("/api/providers/internal/search/by-location")
    List<ProviderSearchItemDTO> searchProvidersByLocation(
            @RequestParam(value = "provinceCode", required = false) String provinceCode,
            @RequestParam(value = "communeCode", required = false) String communeCode);


        /**
         * Tìm provider theo khu vực phục vụ đã đăng ký.
         *
         * Dữ liệu lấy từ provider_service_area.
         * Không sử dụng địa chỉ cơ sở hoặc vị trí GPS.
         *
         * Trả về danh sách profileId.
         */
        @GetMapping("/api/providers/service-areas/search")
        List<Long> getProviderIdsByServiceArea(
                @RequestParam("provinceCode")
                String provinceCode,

                @RequestParam(
                        value = "communeCode",
                        required = false)
                String communeCode
        );

        // =========================================================
        // API NHẸ PHỤC VỤ GỢI Ý TÌM KIẾM
        // =========================================================

        @PostMapping(
                "/api/providers/profile/search-read/suggestion-sources"
        )
        List<ProviderSearchSuggestionDTO> getSearchSuggestionSources(

                @RequestBody List<Long> providerIds

        );

        // =====================================================
        // HOME - LẤY THÔNG TIN NHÀ CUNG CẤP
        // =====================================================

        @PostMapping("/api/providers/internal/home-profiles")
        List<HomeProviderResponse> getHomeProfiles(

                @RequestBody List<Long> ids
        );

}
