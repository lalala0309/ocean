
package com.recommendation_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.recommendation_service.dto.SearchRecommendationDTO;
import com.recommendation_service.dto.HomeDiscoveryDTO;

@FeignClient(name = "SEARCH-SERVICE")
public interface SearchServiceClient {

    // =====================================================
    // LẤY LỊCH SỬ TÌM KIẾM CỦA KHÁCH HÀNG
    // =====================================================

    @GetMapping("/api/search/internal/recommendation/{userId}")
    List<SearchRecommendationDTO> getSearchHistoryForRecommendation(
            @PathVariable("userId") Long userId
    );


    // =====================================================
    // LẤY DỊCH VỤ GỢI Ý CHO COLD START VÀ FALLBACK
    // =====================================================

    @GetMapping("/api/search/home/discovery")
    HomeDiscoveryDTO getHomeDiscovery();
}
