package com.search_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.search_service.client.ServiceClient;
import com.search_service.dto.MapProviderSearchRequestDTO;
import com.search_service.dto.MapProviderSearchResponseDTO;
import com.search_service.dto.PublicCategorySearchDTO;
import com.search_service.service.MapProviderSearchService;
import com.search_service.util.TextUtils;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class MapProviderSearchController {

    private final MapProviderSearchService mapProviderSearchService;
    private final ServiceClient serviceClient;

    // =========================================================
    // TÌM KIẾM NHÀ CUNG CẤP TRÊN BẢN ĐỒ
    // =========================================================
    @PostMapping("/map-providers")
    public ResponseEntity<List<MapProviderSearchResponseDTO>> searchProvidersForMap(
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
    public ResponseEntity<List<PublicCategorySearchDTO>> searchMapCategories(
            @RequestParam(value = "keyword", required = false) String keyword
    ) {

        // Lấy toàn bộ danh mục đang hoạt động
        List<PublicCategorySearchDTO> categories =
                serviceClient.getActiveCategories();

        if (categories == null || categories.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        // Nếu người dùng chưa nhập keyword
        if (keyword == null || keyword.isBlank()) {
            return ResponseEntity.ok(List.of());
        }

        // Chuẩn hóa keyword tìm kiếm
        String searchKeyword = TextUtils.normalize(keyword);

        if (searchKeyword == null || searchKeyword.isBlank()) {
            return ResponseEntity.ok(List.of());
        }

        // Tìm danh mục phù hợp
        List<PublicCategorySearchDTO> result =
                categories.stream()
                        .filter(category -> category != null)
                        .filter(category -> category.getName() != null)
                        .filter(category -> {

                            String categoryName =
                                    TextUtils.normalize(category.getName());

                            return categoryName != null
                                    && categoryName.contains(searchKeyword);
                        })
                        .limit(8)
                        .toList();

        return ResponseEntity.ok(result);
    }
}