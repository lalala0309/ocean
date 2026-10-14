package com.provider_service.controller;

import java.util.Map;

import java.time.LocalDateTime;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.RequestParam;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.CreateEmployeeRequestDTO;
import com.provider_service.dto.ProviderEmployeeResponseDTO;
import com.provider_service.dto.UpdateProviderEmployeeRequestDTO;
import com.provider_service.service.ProviderEmployeeService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/providers")
@RequiredArgsConstructor
public class ProviderEmployeeController {

    private final ProviderEmployeeService providerEmployeeService;

    @GetMapping("/{providerUserId}/employees")
    public ResponseEntity<?> getEmployees(
            @PathVariable Long providerUserId) {

        return ResponseEntity.ok(
                providerEmployeeService.getEmployeesByProviderUserId(providerUserId));
    }

    @PostMapping("/{providerUserId}/employees")
    public ResponseEntity<?> createEmployee(
            @PathVariable Long providerUserId,
            @RequestBody CreateEmployeeRequestDTO request) {
        try {
            return ResponseEntity.ok(
                    providerEmployeeService.createEmployee(providerUserId, request));
        } catch (RuntimeException e) {
            return ResponseEntity
                    .badRequest()
                    .body(java.util.Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/employees/{employeeId}/toggle-active")
    public ResponseEntity<?> toggleEmployeeActive(
            @PathVariable Long employeeId) {

        return ResponseEntity.ok(
                providerEmployeeService.toggleEmployeeActive(employeeId));
    }

    @PutMapping("/employees/{employeeId}")
    public ResponseEntity<?> updateEmployee(
            @PathVariable Long employeeId,
            @RequestBody UpdateProviderEmployeeRequestDTO request) {
        try {
            return ResponseEntity.ok(
                    providerEmployeeService.updateEmployee(employeeId, request));
        } catch (RuntimeException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/employees/{employeeId}/toggle-status")
    public ResponseEntity<ProviderEmployeeResponseDTO> toggleStatus(
            @PathVariable Long employeeId) {
        return ResponseEntity.ok(
                providerEmployeeService.toggleEmployeeStatus(employeeId));
    }

    @DeleteMapping("/employees/{employeeId}")
    public ResponseEntity<Void> deleteEmployee(@PathVariable Long employeeId) {
        providerEmployeeService.deleteEmployee(employeeId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/employees/me/{userId}")
    public ResponseEntity<?> getMyEmployeeProfile(
            @PathVariable Long userId) {
        return ResponseEntity.ok(
                providerEmployeeService.getMyEmployeeProfile(userId));
    }

    @GetMapping("/internal/{providerId}/employees/{employeeId}/assignment-status")
    public ResponseEntity<?> getEmployeeAssignmentStatus(
            @PathVariable Long providerId,
            @PathVariable Long employeeId) {

        try {
            return ResponseEntity.ok(
                    providerEmployeeService.getEmployeeAssignmentStatus(
                            providerId,
                            employeeId));
        } catch (RuntimeException e) {
            return ResponseEntity
                    .badRequest()
                    .body(Map.of(
                            "message",
                            e.getMessage()));
        }
    }

    @GetMapping("/internal/{providerId}/employees/{employeeId}/scheduled-availability")
    public ResponseEntity<?> getEmployeeScheduledAvailability(
            @PathVariable Long providerId,
            @PathVariable Long employeeId,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime scheduledTime,

            @RequestParam Integer durationMinutes
    ) {
        return ResponseEntity.ok(
                providerEmployeeService.getEmployeeScheduledAvailability(
                        providerId,
                        employeeId,
                        scheduledTime,
                        durationMinutes
                )
        );
    }
}
