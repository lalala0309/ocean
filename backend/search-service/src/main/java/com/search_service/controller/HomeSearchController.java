package com.search_service.controller;

import java.util.Collections;
import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.search_service.dto.HomeDiscountedServiceDTO;
import com.search_service.service.HomeDiscountService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/search/home")
@RequiredArgsConstructor
public class HomeSearchController {

    private final HomeDiscountService homeDiscountService;

    /**
     * Ví dụ:
     * GET /api/search/home/discounted-services?limit=6
     *
     * Có thể loại trừ:
     * GET /api/search/home/discounted-services
     * ?limit=6
     * &excludedServiceIds=1,2,3
     */
    @GetMapping("/discounted-services")
    public List<HomeDiscountedServiceDTO> getDiscountedServices(
            @RequestParam(value = "limit", defaultValue = "6") Integer limit,
            @RequestParam(value = "excludedServiceIds", required = false) List<Long> excludedServiceIds) {

        return homeDiscountService.getDiscountedServices(
                limit,
                excludedServiceIds != null
                        ? excludedServiceIds
                        : Collections.emptyList());
    }
}
