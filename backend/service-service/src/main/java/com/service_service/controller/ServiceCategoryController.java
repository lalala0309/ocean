package com.service_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.service_service.dto.CreateCategoryRequest;
import com.service_service.dto.ServiceCategoryProviderDTO; // ← thêm
import com.service_service.dto.ServiceCategoryProviderResponseDTO;
import com.service_service.dto.ServiceCategoryRequestDTO;
import com.service_service.dto.ServiceCategoryResponseDTO;
import com.service_service.dto.UpdateCategoryRequest;
import com.service_service.service.ServiceCategoryService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/service-categories")
@RequiredArgsConstructor
public class ServiceCategoryController {

    private final ServiceCategoryService serviceCategoryService;

    // ================================================
    // ====== ADMIN quản lý loại dịch vụ ===========
    // ================================================

    @GetMapping
    public ResponseEntity<List<ServiceCategoryResponseDTO>> getAll() {
        return ResponseEntity.ok(serviceCategoryService.getAll());
    }

    // =====================================================
    // HOME - DANH MỤC DỊCH VỤ
    // =====================================================

    @GetMapping("/home")
    public ResponseEntity<List<ServiceCategoryResponseDTO>>
            getHomeCategories() {

        return ResponseEntity.ok(

                serviceCategoryService.getHomeCategories()
        );
    }

    @GetMapping("/registration/categories")
    public ResponseEntity<List<ServiceCategoryResponseDTO>> getRegistrationCategories() {

        return ResponseEntity.ok(
                serviceCategoryService.getRegistrationCategories()
        );
    }

    @GetMapping("/{id:\\d+}")
    public ResponseEntity<ServiceCategoryResponseDTO> getById(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(
                serviceCategoryService.getById(id)
        );
    }

    @PostMapping("/admin")
    public ResponseEntity<?> create(@RequestBody ServiceCategoryRequestDTO request) {
        return ResponseEntity.ok(serviceCategoryService.create(request));
    }

    @PutMapping("/admin/{id}")
    public ResponseEntity<?> update(
            @PathVariable Long id,
            @RequestBody ServiceCategoryRequestDTO request) {
        return ResponseEntity.ok(serviceCategoryService.update(id, request));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<?> changeStatus(@PathVariable Long id) {
        return ResponseEntity.ok(serviceCategoryService.changeStatus(id));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        return ResponseEntity.ok(serviceCategoryService.delete(id));
    }

    // ================================================
    // ====== PROVIDER quản lý loại dịch vụ ===========
    // ================================================

    @GetMapping("/provider/{providerId}")
    public ResponseEntity<List<ServiceCategoryProviderResponseDTO>> getCategoriesByProvider(
            @PathVariable Long providerId) {
        return ResponseEntity.ok(serviceCategoryService.getCategoriesByProvider(providerId));
    }

    @PostMapping("/provider")
    public ResponseEntity<ServiceCategoryProviderResponseDTO> createCategory(
            @RequestBody CreateCategoryRequest request) {
        return ResponseEntity.ok(serviceCategoryService.createCategory(request));
    }

    @PutMapping("/provider/{categoryId}")
    public ResponseEntity<ServiceCategoryProviderResponseDTO> updateCategory(
            @PathVariable Long categoryId,
            @RequestBody UpdateCategoryRequest request) {
        return ResponseEntity.ok(serviceCategoryService.updateCategory(categoryId, request));
    }

    @DeleteMapping("/provider/{categoryId}")
    public ResponseEntity<Void> deleteCategory(@PathVariable Long categoryId) {
        serviceCategoryService.deleteCategory(categoryId);
        return ResponseEntity.noContent().build();
    }

    // ================================================
    // ====== INTERNAL — Feign từ search_service =======
    // ================================================

    /**
     * POST /api/service-categories/by-provider-ids
     * Trả về danh sách category theo nhiều providerId.
     */
    @PostMapping("/by-provider-ids")
    public ResponseEntity<List<ServiceCategoryProviderDTO>> getCategoriesByProviderIds(
            @RequestBody List<Long> providerIds) {
        return ResponseEntity.ok(
                serviceCategoryService.getCategoriesByProviderIds(providerIds));
    }
}
