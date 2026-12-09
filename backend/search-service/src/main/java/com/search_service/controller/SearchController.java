
package com.search_service.controller;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import com.common_security.jwt.JwtUser;
import com.search_service.dto.SearchHistoryResponseDTO;
import com.search_service.dto.SearchRecommendationDTO;
import com.search_service.dto.SearchRequestDTO;
import com.search_service.dto.SearchResultDTO;
import com.search_service.service.SearchService;
import lombok.extern.slf4j.Slf4j;
import lombok.RequiredArgsConstructor;

@Slf4j
@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class SearchController {

    private final SearchService searchService;

    // =====================================================
    // TÌM KIẾM ĐẦY ĐỦ
    // Cho phép cả khách chưa đăng nhập
    // =====================================================
        @PostMapping("/full")
        public ResponseEntity<Page<SearchResultDTO>> searchFull(

                @RequestBody SearchRequestDTO request,

                @AuthenticationPrincipal JwtUser currentUser

        ) {

        long startedAt = System.nanoTime();

        Long authId = currentUser != null
                ? currentUser.authId()
                : null;

        Page<SearchResultDTO> result =
                searchService.searchFull(
                        request,
                        authId
                );

        log.info(
                "Search completed: page={}, size={}, total={}, elapsedMs={}",

                request.getPage(),

                request.getSize(),

                result.getTotalElements(),

                (System.nanoTime() - startedAt) / 1_000_000
        );

        return ResponseEntity.ok(result);
        }

    // =====================================================
    // LẤY LỊCH SỬ CỦA TÀI KHOẢN ĐANG ĐĂNG NHẬP
    // =====================================================

    @GetMapping("/history")
    public ResponseEntity<Page<SearchHistoryResponseDTO>>
    getMyHistory(
            @AuthenticationPrincipal JwtUser currentUser,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {

        Long authId = currentUser.authId();

        return ResponseEntity.ok(
                searchService.getSearchHistory(
                        authId,
                        page,
                        size
                )
        );
    }

    // =====================================================
    // XÓA MỘT LỊCH SỬ CỦA CHÍNH TÀI KHOẢN
    // =====================================================

    @DeleteMapping("/history/{historyId}")
    public ResponseEntity<Void> deleteHistory(
            @PathVariable Long historyId,
            @AuthenticationPrincipal JwtUser currentUser
    ) {

        Long authId = currentUser.authId();

        searchService.deleteSearchHistory(
                historyId,
                authId
        );

        return ResponseEntity.noContent().build();
    }

    // =====================================================
    // XÓA TOÀN BỘ LỊCH SỬ CỦA CHÍNH TÀI KHOẢN
    // =====================================================

    @DeleteMapping("/history")
    public ResponseEntity<Void> clearHistory(
            @AuthenticationPrincipal JwtUser currentUser
    ) {

        Long authId = currentUser.authId();

        searchService.clearSearchHistory(authId);

        return ResponseEntity.noContent().build();
    }

    // =====================================================
    // API NỘI BỘ - RECOMMENDATION SERVICE
    // Giữ chữ ký hiện tại để chưa phá luồng tích hợp.
    // Phải bổ sung xác thực service-to-service riêng.
    // =====================================================

    @GetMapping("/internal/recommendation/{userId}")
    public ResponseEntity<List<SearchRecommendationDTO>>
    getSearchHistoryForRecommendation(
            @PathVariable Long userId
    ) {

        return ResponseEntity.ok(
                searchService
                        .getSearchHistoryForRecommendation(userId)
        );
    }

        
        @GetMapping("/suggestions")
        public ResponseEntity<List<String>> getSuggestions(
                @RequestParam(defaultValue = "") String keyword
        ) {
        return ResponseEntity.ok(
                searchService.getSearchSuggestions(keyword)
        );
        }

}
