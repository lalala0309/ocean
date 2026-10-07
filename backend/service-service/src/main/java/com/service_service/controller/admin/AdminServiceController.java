package com.service_service.controller.admin;

import java.math.BigDecimal;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.service_service.dto.admin.service.AdminServiceResponseDTO;
import com.service_service.service.admin.service.AdminServiceService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/services/admin")
@RequiredArgsConstructor
public class AdminServiceController {

    private final AdminServiceService adminServiceService;

    @GetMapping("/search")
    public Page<AdminServiceResponseDTO> search(

            @RequestParam(required = false) String keyword,

            @RequestParam(required = false) Long parentCategoryId,

            @RequestParam(required = false) BigDecimal minRating,

            @RequestParam(required = false) BigDecimal minPrice,

            @RequestParam(required = false) BigDecimal maxPrice,

            @RequestParam(required = false) String provinceCode,

            @RequestParam(required = false) String communeCode,

            Pageable pageable) {

        return adminServiceService.search(
                keyword,
                parentCategoryId,
                minRating,
                minPrice,
                maxPrice,
                provinceCode,
                communeCode,
                pageable);
    }
}
