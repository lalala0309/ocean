package com.search_service.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.search_service.dto.GuestSearchResultDTO;
import com.search_service.service.GuestSearchService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class GuestSearchController {

    private final GuestSearchService guestSearchService;

    @GetMapping("/guest")
    public List<GuestSearchResultDTO> search(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long serviceCategoryId) {
        return guestSearchService.search(keyword, serviceCategoryId);
    }
}