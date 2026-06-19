package com.auth_service.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.auth_service.dto.AuthLocationDTO;
import com.auth_service.repository.AuthUserRepository;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/auth/internal")
@RequiredArgsConstructor
public class AuthInternalController {

    private final AuthUserRepository authUserRepository;

    @GetMapping("/locations")
    public ResponseEntity<List<AuthLocationDTO>> getLocationsByAuthIds(
            @RequestParam List<Long> authIds
    ) {
        if (authIds == null || authIds.isEmpty()) {
            return ResponseEntity.ok(List.of());
        }

        List<Object[]> rows = authUserRepository.findLocationsByAuthIds(authIds);

        List<AuthLocationDTO> result = rows.stream()
                .map(row -> new AuthLocationDTO(
                        ((Number) row[0]).longValue(),
                        row[1] == null ? null : ((Number) row[1]).doubleValue(),
                        row[2] == null ? null : ((Number) row[2]).doubleValue()
                ))
                .toList();

        return ResponseEntity.ok(result);
    }
}