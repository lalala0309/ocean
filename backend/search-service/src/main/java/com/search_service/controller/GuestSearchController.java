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

    @GetMapping("/guest")
    public GuestSearchResponseDTO search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId
    ) {
        return guestSearchService.search(keyword, categoryId);
    }
}