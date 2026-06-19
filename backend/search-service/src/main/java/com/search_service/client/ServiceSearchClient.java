package com.search_service.client;

import java.util.List;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;

import com.search_service.dto.PublicCategorySearchDTO;
import com.search_service.dto.PublicPackageSearchDTO;

@FeignClient(name = "SERVICE-SERVICE", contextId = "serviceSearchClient")
public interface ServiceSearchClient {

    @GetMapping("/api/services/public-search/categories")
    List<PublicCategorySearchDTO> getActiveCategories();

    @GetMapping("/api/services/public-search/packages")
    List<PublicPackageSearchDTO> getActivePackages();
}