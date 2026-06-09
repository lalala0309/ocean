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

    /*
     * ================================================
     * ====== ADMIN quản lý loại dịch vụ ===========
     * ================================================
     */

    /*
     * Xem danh sách loại dịch vụ (admin)
     */
    @GetMapping
    public ResponseEntity<List<ServiceCategoryResponseDTO>> getAll() {
        return ResponseEntity.ok(serviceCategoryService.getAll());
    }

    /*
     * Xem chi tiết loại dịch vụ (admin)
     */
    @GetMapping("/{id}")
    public ResponseEntity<ServiceCategoryResponseDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(serviceCategoryService.getById(id));
    }

    /*
     * Thêm loại dịch vụ (admin)
     */
    @PostMapping("/admin")
    public ResponseEntity<?> create(@RequestBody ServiceCategoryRequestDTO request) {
        return ResponseEntity.ok(serviceCategoryService.create(request));
    }

    /*
     * Sửa loại dịch vụ (admin)
     */
    @PutMapping("/admin/{id}")
    public ResponseEntity<?> update(
            @PathVariable Long id,
            @RequestBody ServiceCategoryRequestDTO request) {
        return ResponseEntity.ok(serviceCategoryService.update(id, request));
    }

    /*
     * Bật / tắt trạng thái loại dịch vụ (admin)
     */
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> changeStatus(@PathVariable Long id) {
        return ResponseEntity.ok(serviceCategoryService.changeStatus(id));
    }

    /*
     * <<<<<<< HEAD
     * ================================================
     * ====== PROVIDER quản lý loại dịch vụ ===========
     * ================================================
     */

    /*
     * Lấy danh sách loại dịch vụ của provider
     */
    @GetMapping("/provider/{providerId}")
    public ResponseEntity<List<ServiceCategoryProviderResponseDTO>> getCategoriesByProvider(
            @PathVariable Long providerId) {
        return ResponseEntity.ok(serviceCategoryService.getCategoriesByProvider(providerId));
    }

    /*
     * Tạo loại dịch vụ mới (provider)
     * Body: { providerId, parentId, name, description }
     */
    @PostMapping("/provider")
    public ResponseEntity<ServiceCategoryProviderResponseDTO> createCategory(
            @RequestBody CreateCategoryRequest request) {
        return ResponseEntity.ok(serviceCategoryService.createCategory(request));
    }

    /*
     * Cập nhật loại dịch vụ (provider)
     * Body: { name, description }
     */
    @PutMapping("/provider/{categoryId}")
    public ResponseEntity<ServiceCategoryProviderResponseDTO> updateCategory(
            @PathVariable Long categoryId,
            @RequestBody UpdateCategoryRequest request) {
        return ResponseEntity.ok(serviceCategoryService.updateCategory(categoryId, request));
    }

    /*
     * Xóa loại dịch vụ (provider)
     */
    @DeleteMapping("/provider/{categoryId}")
    public ResponseEntity<Void> deleteCategory(@PathVariable Long categoryId) {
        serviceCategoryService.deleteCategory(categoryId);
        return ResponseEntity.noContent().build();
    }

    /* Xoá loai dich vụ */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        String result = serviceCategoryService.delete(id);
        return ResponseEntity.ok(result);
    }
}
