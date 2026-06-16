package com.service_service.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.service_service.dto.PublicCategorySearchDTO;
import com.service_service.dto.PublicPackageSearchDTO;
import com.service_service.service.ServicePublicSearchService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/services/public-search")
@RequiredArgsConstructor
public class ServicePublicSearchController {

    private final ServicePublicSearchService servicePublicSearchService;

    @GetMapping("/categories")
    public List<PublicCategorySearchDTO> getActiveCategories() {
        return servicePublicSearchService.getActiveCategories();
    }

    @GetMapping("/packages")
    public List<PublicPackageSearchDTO> searchPackages(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long categoryId
    ) {
        return servicePublicSearchService.searchPackages(keyword, categoryId);
    }
}