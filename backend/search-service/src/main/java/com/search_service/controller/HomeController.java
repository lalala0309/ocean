
package com.search_service.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.search_service.dto.response.HomeServiceResponse;
import com.search_service.dto.response.HomeServicePageResponse;

import com.search_service.service.HomeService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/search/home")
@RequiredArgsConstructor
public class HomeController {

    private final HomeService homeService;

    // =====================================================
    // KHÁM PHÁ DỊCH VỤ VÀ NHÀ CUNG CẤP
    // =====================================================

    @GetMapping("/discovery")
    public HomeServiceResponse getDiscovery() {

        return homeService.getHome(false);
    }

    // =====================================================
    // DỊCH VỤ ĐANG GIẢM GIÁ
    // =====================================================

    @GetMapping("/promotions")
    public HomeServiceResponse getPromotions() {

        return homeService.getHome(true);
    }

    // =====================================================
    // XEM TẤT CẢ THEO NHÓM
    // =====================================================

    @GetMapping("/services")
    public HomeServicePageResponse getServicePage(

            @RequestParam(defaultValue = "discovery")
            String group,

            @RequestParam(required = false)
            String cursor,

            @RequestParam(defaultValue = "20")
            int size
    ) {

        return homeService.getServicePage(
                group,
                cursor,
                size
        );
    }
}
