
package com.search_service.controller;

import com.common_security.jwt.JwtUser;

import com.search_service.dto.MapAddressHistoryRequestDTO;
import com.search_service.dto.MapAddressHistoryResponseDTO;
import com.search_service.dto.MapServiceHistoryRequestDTO;
import com.search_service.dto.MapServiceHistoryResponseDTO;
import com.search_service.service.MapSearchHistoryService;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/search/map/history")
@RequiredArgsConstructor
public class MapSearchHistoryController {

    private final MapSearchHistoryService historyService;

    // ================================================
    // LỊCH SỬ DỊCH VỤ
    // ================================================

    @GetMapping("/services")
    public ResponseEntity<List<MapServiceHistoryResponseDTO>>
    getServices(
            @AuthenticationPrincipal JwtUser currentUser
    ) {
        return ResponseEntity.ok(
                historyService.getRecentServices(
                        currentUser.authId()
                )
        );
    }

    @PostMapping("/services")
    public ResponseEntity<Void> saveService(
            @AuthenticationPrincipal JwtUser currentUser,
            @RequestBody MapServiceHistoryRequestDTO request
    ) {
        historyService.saveServiceHistory(
                currentUser.authId(),
                request
        );

        return ResponseEntity
                .status(HttpStatus.NO_CONTENT)
                .build();
    }

    @DeleteMapping("/services/{historyId}")
    public ResponseEntity<Void> deleteService(
            @AuthenticationPrincipal JwtUser currentUser,
            @PathVariable Long historyId
    ) {
        historyService.deleteServiceHistory(
                currentUser.authId(),
                historyId
        );

        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/services")
    public ResponseEntity<Void> clearServices(
            @AuthenticationPrincipal JwtUser currentUser
    ) {
        historyService.clearServiceHistory(
                currentUser.authId()
        );

        return ResponseEntity.noContent().build();
    }

    // ================================================
    // LỊCH SỬ ĐỊA CHỈ
    // ================================================

    @GetMapping("/addresses")
    public ResponseEntity<List<MapAddressHistoryResponseDTO>>
    getAddresses(
            @AuthenticationPrincipal JwtUser currentUser
    ) {
        return ResponseEntity.ok(
                historyService.getRecentAddresses(
                        currentUser.authId()
                )
        );
    }

    @PostMapping("/addresses")
    public ResponseEntity<Void> saveAddress(
            @AuthenticationPrincipal JwtUser currentUser,
            @RequestBody MapAddressHistoryRequestDTO request
    ) {
        historyService.saveAddressHistory(
                currentUser.authId(),
                request
        );

        return ResponseEntity
                .status(HttpStatus.NO_CONTENT)
                .build();
    }

    @DeleteMapping("/addresses/{historyId}")
    public ResponseEntity<Void> deleteAddress(
            @AuthenticationPrincipal JwtUser currentUser,
            @PathVariable Long historyId
    ) {
        historyService.deleteAddressHistory(
                currentUser.authId(),
                historyId
        );

        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/addresses")
    public ResponseEntity<Void> clearAddresses(
            @AuthenticationPrincipal JwtUser currentUser
    ) {
        historyService.clearAddressHistory(
                currentUser.authId()
        );

        return ResponseEntity.noContent().build();
    }

    // ================================================
    // VALIDATION ERROR
    // Chỉ áp dụng cho controller này
    // ================================================

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<String> handleValidationError(
            IllegalArgumentException exception
    ) {
        return ResponseEntity
                .badRequest()
                .body(exception.getMessage());
    }
}
