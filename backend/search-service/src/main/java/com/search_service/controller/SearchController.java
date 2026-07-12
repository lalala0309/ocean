package com.search_service.controller;

import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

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

    /**
     * POST /api/services/search/full
     * Header X-User-Id: <userId> (optional, từ gateway)
     */
    @PostMapping("/full")
    public ResponseEntity<Page<SearchResultDTO>> searchFull(
            @RequestBody SearchRequestDTO request,
            @RequestHeader(value = "X-User-Id", required = false) Long userId) {
        System.out.println("=== SEARCH API CALLED ===");

        Page<SearchResultDTO> result = searchService.searchFull(request, userId);
        return ResponseEntity.ok(result);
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
