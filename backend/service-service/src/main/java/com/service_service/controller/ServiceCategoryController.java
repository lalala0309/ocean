package com.service_service.controller;

import com.service_service.dto.ServiceCategoryRequestDTO;
import com.service_service.dto.ServiceCategoryResponseDTO;
import com.service_service.service.ServiceCategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/service-categories")
@RequiredArgsConstructor
@CrossOrigin(origins = "*")
public class ServiceCategoryController {

    private final ServiceCategoryService serviceCategoryService;

    /*
     * 1. Xem danh sách loại dịch vụ
     */
    @GetMapping
    public ResponseEntity<List<ServiceCategoryResponseDTO>> getAll() {
        return ResponseEntity.ok(serviceCategoryService.getAll());
    }

    /*
     * 2. Thêm loại dịch vụ
     */
    @PostMapping
    public ResponseEntity<?> create(
            @RequestBody ServiceCategoryRequestDTO request) {

        String result = serviceCategoryService.create(request);

        return ResponseEntity.ok(result);
    }

    /*
     * 3. Sửa loại dịch vụ
     */
    @PutMapping("/{id}")
    public ResponseEntity<?> update(
            @PathVariable Long id,
            @RequestBody ServiceCategoryRequestDTO request) {

        String result = serviceCategoryService.update(id, request);

        return ResponseEntity.ok(result);
    }

    /*
     * 4. Bật / tắt trạng thái loại dịch vụ
     */
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> changeStatus(
            @PathVariable Long id) {

        String result = serviceCategoryService.changeStatus(id);

        return ResponseEntity.ok(result);
    }
}