package com.service_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.service_service.dto.SearchKeywordRequestDTO;
import com.service_service.dto.ServiceRequestDTO;
import com.service_service.dto.ServiceResponseDTO;
import com.service_service.service.ServiceManagementService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/services")
@RequiredArgsConstructor
public class ServiceManagementController {

    private final ServiceManagementService serviceManagementService;

    // Lấy danh sách DV theo categoryId
    @GetMapping("/category/{categoryId}")
    public ResponseEntity<List<ServiceResponseDTO>> getByCategory(
            @PathVariable Long categoryId) {
        return ResponseEntity.ok(
                serviceManagementService.getServicesByCategory(categoryId));
    }

    // Lấy danh sách DV theo nhiều categoryIds (dùng cho provider load all)
    // VD: GET /api/services/by-categories?ids=7,8,9
    @GetMapping("/by-categories")
    public ResponseEntity<List<ServiceResponseDTO>> getByCategoryIds(
            @RequestParam List<Long> ids) {
        return ResponseEntity.ok(
                serviceManagementService.getServicesByCategoryIds(ids));
    }

    // Lấy chi tiết một DV
    @GetMapping("/{serviceId}")
    public ResponseEntity<ServiceResponseDTO> getById(
            @PathVariable Long serviceId) {
        return ResponseEntity.ok(
                serviceManagementService.getById(serviceId));
    }

    // Tạo DV mới
    @PostMapping
    public ResponseEntity<ServiceResponseDTO> create(
            @RequestBody ServiceRequestDTO request) {
        return ResponseEntity.ok(
                serviceManagementService.create(request));
    }

    // Cập nhật DV
    @PutMapping("/{serviceId}")
    public ResponseEntity<ServiceResponseDTO> update(
            @PathVariable Long serviceId,
            @RequestBody ServiceRequestDTO request) {
        return ResponseEntity.ok(
                serviceManagementService.update(serviceId, request));
    }

    // Xóa DV
    @DeleteMapping("/{serviceId}")
    public ResponseEntity<Void> delete(@PathVariable Long serviceId) {
        serviceManagementService.delete(serviceId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{serviceId}/images/{imageId}")
    public ResponseEntity<Void> deleteImage(
            @PathVariable Long serviceId,
            @PathVariable Long imageId) {
        serviceManagementService.deleteImage(serviceId, imageId);
        return ResponseEntity.noContent().build();
    }

    // Sửa uploadImages để nhận authId từ header
    @PostMapping("/{serviceId}/images")
    public ResponseEntity<?> uploadImages(
            @PathVariable Long serviceId,
            @RequestParam("images") List<MultipartFile> files,
            @RequestHeader("X-Auth-Id") String authId) {
        return ResponseEntity.ok(
                serviceManagementService.uploadImages(serviceId, files, authId));
    }

    @PostMapping("/{serviceId}/thumbnail")
    public ResponseEntity<?> uploadThumbnail(
            @PathVariable Long serviceId,
            @RequestParam("image") MultipartFile file,
            @RequestHeader("X-Auth-Id") String authId) {
        return ResponseEntity.ok(
                serviceManagementService.uploadThumbnail(serviceId, file, authId));
    }

    @PostMapping("/search")
    public ResponseEntity<List<ServiceResponseDTO>> searchServices(
            @RequestBody SearchKeywordRequestDTO request) {

        return ResponseEntity.ok(
                serviceManagementService.searchServices(
                        request.getKeyword(),
                        request.getCategoryIds()));
    }

    @PostMapping("/by-category-ids")
    public ResponseEntity<List<ServiceResponseDTO>> getByCategoryIdsPost(
            @RequestBody List<Long> ids) {

        return ResponseEntity.ok(
                serviceManagementService.getServicesByCategoryIds(ids));
    }

    @PostMapping("/by-ids")
    public ResponseEntity<List<ServiceResponseDTO>> getByIds(
            @RequestBody List<Long> ids) {

        return ResponseEntity.ok(
                serviceManagementService.getServicesByIds(ids));
    }

    @GetMapping("/provider/{providerId}")
    public ResponseEntity<List<ServiceResponseDTO>> getByProvider(
            @PathVariable Long providerId) {

        return ResponseEntity.ok(
                serviceManagementService.getServicesByProvider(providerId));
    }
}
