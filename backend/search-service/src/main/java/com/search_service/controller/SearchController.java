package com.search_service.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

import com.search_service.dto.SearchHistoryResponseDTO;
import com.search_service.dto.SearchRequestDTO;
import com.search_service.dto.SearchResultDTO;
import com.search_service.dto.SearchRecommendationDTO;

import com.search_service.service.SearchService;

import lombok.RequiredArgsConstructor;

import java.util.List;


@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class SearchController {

    private final SearchService searchService;

    @PostMapping("/full")
    public ResponseEntity<Page<SearchResultDTO>> searchFull(
            @RequestBody SearchRequestDTO request,
            @RequestHeader(value = "X-Auth-Id", required = false) Long userId) {

        System.out.println("=== SEARCH API CALLED ===");
        System.out.println("SEARCH USER ID = " + userId);
        System.out.println("SEARCH KEYWORD = " + request.getKeyword());

        return ResponseEntity.ok(
                searchService.searchFull(request, userId));
    }

    @GetMapping("/history")
    public ResponseEntity<Page<SearchHistoryResponseDTO>> getMyHistory(
            @RequestHeader(value = "X-Auth-Id", required = false) Long authId,

            @RequestHeader(value = "X-User-Id", required = false) Long userIdHeader,

            @RequestParam(defaultValue = "0") int page,

            @RequestParam(defaultValue = "10") int size) {

        Long userId = resolveUserId(
                authId,
                userIdHeader);

        return ResponseEntity.ok(
                searchService.getSearchHistory(
                        userId,
                        page,
                        size));
    }

    @DeleteMapping("/history/{historyId}")
    public ResponseEntity<Void> deleteHistory(
            @PathVariable Long historyId,

            @RequestHeader(value = "X-Auth-Id", required = false) Long authId,

            @RequestHeader(value = "X-User-Id", required = false) Long userIdHeader) {

        Long userId = resolveUserId(
                authId,
                userIdHeader);

        searchService.deleteSearchHistory(
                historyId,
                userId);

        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/history")
    public ResponseEntity<Void> clearHistory(
            @RequestHeader(value = "X-Auth-Id", required = false) Long authId,

            @RequestHeader(value = "X-User-Id", required = false) Long userIdHeader) {

        Long userId = resolveUserId(
                authId,
                userIdHeader);

        searchService.clearSearchHistory(userId);

        return ResponseEntity.noContent().build();
    }

    private Long resolveUserId(
            Long authId,
            Long userIdHeader) {

        Long resolvedUserId = authId != null
                ? authId
                : userIdHeader;

        if (resolvedUserId == null) {
            throw new RuntimeException(
                    "Không xác định được người dùng đăng nhập");
        }

        return resolvedUserId;
    }

    /**
     * API nội bộ cung cấp lịch sử tìm kiếm
     * cho Recommendation Service.
     */
    @GetMapping("/internal/recommendation/{userId}")
    public ResponseEntity<List<SearchRecommendationDTO>>
            getSearchHistoryForRecommendation(
                    @PathVariable Long userId) {

        return ResponseEntity.ok(
                searchService
                        .getSearchHistoryForRecommendation(userId)
        );
    }
}
