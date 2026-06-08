package com.service_service.controller;

import com.service_service.dto.ServiceCategoryRequestDTO;
import com.service_service.dto.ServiceCategoryResponseDTO;
import com.service_service.service.ServiceCategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/service-categories")
@RequiredArgsConstructor
public class ServiceCategoryController {

    private final ServiceCategoryService serviceCategoryService;
    /*
     * Xem danh sách loại dịch vụ
     */
    @GetMapping
    public ResponseEntity<List<ServiceCategoryResponseDTO>> getAll() {
        return ResponseEntity.ok(serviceCategoryService.getAll());
    }

    /*
     * Lấy danh mục dịch vụ thật cho hồ sơ nhà cung cấp
     */

    @GetMapping("/{id}")
    public ResponseEntity<ServiceCategoryResponseDTO> getById(@PathVariable Long id) {
        return ResponseEntity.ok(serviceCategoryService.getById(id));
    }

    /*
     * Thêm loại dịch vụ
     */
    @PostMapping
    public ResponseEntity<?> create(@RequestBody ServiceCategoryRequestDTO request) {
        String result = serviceCategoryService.create(request);
        return ResponseEntity.ok(result);
    }

    /*
     * Sửa loại dịch vụ
     */
    @PutMapping("/{id}")
    public ResponseEntity<?> update(
            @PathVariable Long id,
            @RequestBody ServiceCategoryRequestDTO request) {
        String result = serviceCategoryService.update(id, request);
        return ResponseEntity.ok(result);
    }

    /*
     * Bật / tắt trạng thái loại dịch vụ
     */
    @PatchMapping("/{id}/status")
    public ResponseEntity<?> changeStatus(
            @PathVariable Long id) {
        String result = serviceCategoryService.changeStatus(id);
        return ResponseEntity.ok(result);
    }

    /*
    * Xóa loại dịch vụ
    */
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        String result = serviceCategoryService.delete(id);
        return ResponseEntity.ok(result);
    }
}