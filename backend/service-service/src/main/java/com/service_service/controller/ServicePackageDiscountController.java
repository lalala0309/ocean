package com.service_service.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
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

import com.service_service.dto.ServicePackageDiscountRequestDTO;
import com.service_service.dto.ServicePackageDiscountResponseDTO;
import com.service_service.dto.UpdateDiscountStatusRequestDTO;
import com.service_service.service.ServicePackageDiscountService;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/service-package-discounts")
@RequiredArgsConstructor
public class ServicePackageDiscountController {

    private final ServicePackageDiscountService discountService;

    /**
     * Lấy toàn bộ giảm giá liên quan tới package.
     *
     * Bao gồm giảm riêng của package và giảm toàn service.
     */
    @GetMapping("/package/{packageId}")
    public ResponseEntity<List<ServicePackageDiscountResponseDTO>> getByPackageId(
            @PathVariable Long packageId) {
        return ResponseEntity.ok(
                discountService.getByPackageId(packageId));
    }

    /**
     * Lấy giảm giá đang thực sự được áp dụng.
     *
     * Ưu tiên PACKAGE trước SERVICE.
     */
    @GetMapping("/package/{packageId}/active")
    public ResponseEntity<ServicePackageDiscountResponseDTO> getActiveByPackageId(
            @PathVariable Long packageId) {
        return discountService
                .getActiveByPackageId(packageId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    /**
     * Lấy danh sách chương trình giảm giá của service.
     */
    @GetMapping("/service/{serviceId}")
    public ResponseEntity<List<ServicePackageDiscountResponseDTO>> getByServiceId(
            @PathVariable Long serviceId) {
        return ResponseEntity.ok(
                discountService.getByServiceId(serviceId));
    }

    @PostMapping
    public ResponseEntity<ServicePackageDiscountResponseDTO> create(
            @Valid @RequestBody ServicePackageDiscountRequestDTO request) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(discountService.create(request));
    }

    @PutMapping("/{packageDiscountId}")
    public ResponseEntity<ServicePackageDiscountResponseDTO> update(
            @PathVariable Long packageDiscountId,
            @Valid @RequestBody ServicePackageDiscountRequestDTO request) {
        return ResponseEntity.ok(
                discountService.update(
                        packageDiscountId,
                        request));
    }

    @PatchMapping("/{packageDiscountId}/status")
    public ResponseEntity<ServicePackageDiscountResponseDTO> updateStatus(
            @PathVariable Long packageDiscountId,
            @Valid @RequestBody UpdateDiscountStatusRequestDTO request) {
        return ResponseEntity.ok(
                discountService.updateStatus(
                        packageDiscountId,
                        request.getIsActive()));
    }

    @DeleteMapping("/{packageDiscountId}")
    public ResponseEntity<Void> delete(
            @PathVariable Long packageDiscountId) {
        discountService.delete(packageDiscountId);

        return ResponseEntity.noContent().build();
    }
}
