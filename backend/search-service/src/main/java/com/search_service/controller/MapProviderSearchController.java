package com.search_service.controller;

import java.util.List;
import com.common_security.jwt.JwtUser;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import com.search_service.service.MapSearchSessionService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.search_service.client.ServiceClient;
import com.search_service.dto.MapProviderSearchRequestDTO;
import com.search_service.dto.MapProviderSearchResponseDTO;
import com.search_service.dto.PublicCategorySearchDTO;
import com.search_service.service.MapCategoryCache;
import com.search_service.service.MapProviderSearchService;
import com.search_service.util.TextUtils;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class MapProviderSearchController {

    private final MapProviderSearchService mapProviderSearchService;

    private final ServiceClient serviceClient;

    private final MapCategoryCache mapCategoryCache;
    private final MapSearchSessionService mapSearchSessionService;

    @PostMapping("/map-providers/paged")
    public MapSearchSessionService.InitialResult startPagedSearch(
            @RequestBody MapProviderSearchRequestDTO request,
            @AuthenticationPrincipal JwtUser user) {
        return mapSearchSessionService.start(request, user == null ? null : user.authId());
    }

    @GetMapping("/map-providers/paged/{searchId}")
    public MapSearchSessionService.ResultPage loadPage(
            @PathVariable String searchId,
            @RequestParam String type,
            @RequestParam(defaultValue = "0") int page,
            @AuthenticationPrincipal JwtUser user) {
        return mapSearchSessionService.page(searchId, user == null ? null : user.authId(), type, page);
    }


    @GetMapping("/map-providers/paged/{searchId}/provider/{providerId}")
    public MapProviderSearchResponseDTO loadProvider(
            @PathVariable String searchId,
            @PathVariable Long providerId,
            @AuthenticationPrincipal JwtUser user) {
        return mapSearchSessionService.provider(searchId, user == null ? null : user.authId(), providerId);
    }

    // =========================================================
    // TÌM KIẾM NHÀ CUNG CẤP TRÊN BẢN ĐỒ
    // =========================================================

    @PostMapping("/map-providers")
    public ResponseEntity<List<MapProviderSearchResponseDTO>>
    searchProvidersForMap(
            @RequestBody MapProviderSearchRequestDTO request
    ) {

        return ResponseEntity.ok(
                mapProviderSearchService.search(request)
        );
    }

    // =========================================================
    // TÌM KIẾM DANH MỤC DỊCH VỤ CHO BẢN ĐỒ
    // =========================================================

    @GetMapping("/map/categories")
    public ResponseEntity<List<PublicCategorySearchDTO>>
    searchMapCategories(
            @RequestParam(
                    value = "keyword",
                    required = false
            )
            String keyword
    ) {

        // Không gọi Feign khi chưa có từ khóa.
        if (keyword == null || keyword.isBlank()) {

            return ResponseEntity.ok(List.of());
        }

        // Chuẩn hóa từ khóa tìm kiếm.
        String searchKeyword =
                TextUtils.normalize(keyword);

        if (
                searchKeyword == null ||
                searchKeyword.isBlank()
        ) {

            return ResponseEntity.ok(List.of());
        }

        // Lấy danh mục từ cache.
        // Nếu cache hết hạn thì gọi lại SERVICE-SERVICE.
        List<PublicCategorySearchDTO> categories =
                mapCategoryCache.getCategories(
                        () -> serviceClient.getActiveCategories()
                );

        if (categories == null || categories.isEmpty()) {

            return ResponseEntity.ok(List.of());
        }

        // Giữ nguyên thuật toán tìm kiếm hiện tại.
        List<PublicCategorySearchDTO> result =
                categories.stream()

                        .filter(category ->
                                category != null
                        )

                        .filter(category ->
                                category.getName() != null
                        )

                        .filter(category -> {

                            String categoryName =
                                    TextUtils.normalize(
                                            category.getName()
                                    );

                            return categoryName != null
                                    && categoryName.contains(
                                            searchKeyword
                                    );
                        })

                        .limit(8)

                        .toList();

        return ResponseEntity.ok(result);
    }
}