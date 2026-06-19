package com.search_service.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.search_service.dto.GuestSearchResponseDTO;
import com.search_service.service.GuestSearchService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class GuestSearchController {

    private final GuestSearchService guestSearchService;
    /* Nhận request  FE
        GET /api/search/guest?keyword=triệt
        GET /api/search/guest?keyword=&categoryId=1
       Sau đó gọi guestSearchService.search(keyword, categoryId)
    */
    @GetMapping("/guest")
    public GuestSearchResponseDTO search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId) {
        return guestSearchService.search(keyword, categoryId);
    }
}
