package com.service_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.service_service.dto.ServiceMinPriceDTO;
import com.service_service.dto.ServicePackageRequestDTO;
import com.service_service.dto.ServicePackageResponseDTO;
import com.service_service.service.ServicePackageService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/service-packages")
@RequiredArgsConstructor
public class ServicePackageController {

    private final ServicePackageService packageService;

    // Lấy tất cả gói theo serviceId
    @GetMapping("/service/{serviceId}")
    public ResponseEntity<List<ServicePackageResponseDTO>> getByService(
            @PathVariable Long serviceId) {
        System.out.println("Controller reached");
        return ResponseEntity.ok(packageService.getByServiceId(serviceId));
    }

    // Lấy chi tiết một gói
    @GetMapping("/{packageId}")
    public ResponseEntity<ServicePackageResponseDTO> getById(
            @PathVariable Long packageId) {
        return ResponseEntity.ok(packageService.getById(packageId));
    }

    // Tạo gói mới
    @PostMapping
    public ResponseEntity<ServicePackageResponseDTO> create(
            @RequestBody ServicePackageRequestDTO request) {
        return ResponseEntity.ok(packageService.create(request));
    }

    // Cập nhật gói
    @PutMapping("/{packageId}")
    public ResponseEntity<ServicePackageResponseDTO> update(
            @PathVariable Long packageId,
            @RequestBody ServicePackageRequestDTO request) {
        return ResponseEntity.ok(packageService.update(packageId, request));
    }

    // Xóa gói
    @DeleteMapping("/{packageId}")
    public ResponseEntity<Void> delete(@PathVariable Long packageId) {
        packageService.delete(packageId);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/min-price/by-service-ids")
    public List<ServiceMinPriceDTO> getMinPriceByServiceIds(
            @RequestBody List<Long> serviceIds) {
        return packageService.getMinPriceByServiceIds(serviceIds);
    }

    
}
