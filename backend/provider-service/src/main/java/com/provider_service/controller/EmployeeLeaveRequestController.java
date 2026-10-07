package com.provider_service.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.CreateEmployeeLeaveRequestDTO;
import com.provider_service.dto.ReviewEmployeeLeaveRequestDTO;
import com.provider_service.service.EmployeeLeaveRequestService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers")
@RequiredArgsConstructor
public class EmployeeLeaveRequestController {

    private final EmployeeLeaveRequestService leaveRequestService;

    // =========================================================
    // 1. NHÂN VIÊN GỬI YÊU CẦU NGHỈ
    // =========================================================
    @PostMapping("/employees/me/{userId}/leave-requests")
    public ResponseEntity<?> createLeaveRequest(
            @PathVariable Long userId,
            @RequestBody CreateEmployeeLeaveRequestDTO request) {

        try {
            return ResponseEntity.ok(
                    leaveRequestService.createLeaveRequest(
                            userId,
                            request));
        } catch (RuntimeException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            e.getMessage()));
        }
    }

    // =========================================================
    // 2. NHÂN VIÊN XEM CÁC YÊU CẦU NGHỈ CỦA MÌNH
    // =========================================================
    @GetMapping("/employees/me/{userId}/leave-requests")
    public ResponseEntity<?> getMyLeaveRequests(
            @PathVariable Long userId) {

        try {
            return ResponseEntity.ok(
                    leaveRequestService.getMyLeaveRequests(
                            userId));
        } catch (RuntimeException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            e.getMessage()));
        }
    }

    // =========================================================
    // 3. NHÂN VIÊN HỦY YÊU CẦU NGHỈ
    // =========================================================
    @PutMapping("/employees/me/{userId}/leave-requests/{leaveRequestId}/cancel")
        public ResponseEntity<?> cancelLeaveRequest(
                @PathVariable Long userId,
                @PathVariable Long leaveRequestId) {

        try {
                return ResponseEntity.ok(
                        leaveRequestService.cancelLeaveRequest(
                                userId,
                                leaveRequestId));
        } catch (RuntimeException e) {
                return ResponseEntity
                        .badRequest()
                        .body(Map.of(
                                "message",
                                e.getMessage()));
        }
    }

    // =========================================================
    // 3. PROVIDER XEM YÊU CẦU NGHỈ CỦA NHÂN VIÊN
    // =========================================================
    @GetMapping("/{providerUserId}/employee-leave-requests")
    public ResponseEntity<?> getProviderLeaveRequests(
            @PathVariable Long providerUserId) {

        try {
            return ResponseEntity.ok(
                    leaveRequestService.getProviderLeaveRequests(
                            providerUserId));
        } catch (RuntimeException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            e.getMessage()));
        }
    }

    // =========================================================
    // 4. PROVIDER DUYỆT / TỪ CHỐI YÊU CẦU NGHỈ
    // =========================================================
    @PutMapping("/{providerUserId}/employee-leave-requests/{leaveRequestId}/review")
    public ResponseEntity<?> reviewLeaveRequest(
            @PathVariable Long providerUserId,
            @PathVariable Long leaveRequestId,
            @RequestBody ReviewEmployeeLeaveRequestDTO request) {

        try {
            return ResponseEntity.ok(
                    leaveRequestService.reviewLeaveRequest(
                            providerUserId,
                            leaveRequestId,
                            request));
        } catch (RuntimeException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            e.getMessage()));
        }
    }
}