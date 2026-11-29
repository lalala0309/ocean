
package com.map_service.controller;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.map_service.dto.RouteDistanceRequestDTO;
import com.map_service.dto.RouteDistanceResponseDTO;
import com.map_service.service.RouteDistanceService;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/map/internal/routes")
@RequiredArgsConstructor
public class RouteDistanceController {

    private final RouteDistanceService routeDistanceService;

    @Value("${internal.service-key}")
    private String internalServiceKey;

    @PostMapping("/distances")
    public List<RouteDistanceResponseDTO> calculateDistances(
            @RequestHeader(
                    value = "X-Internal-Service-Key",
                    required = false
            )
            String receivedKey,

            @RequestBody
            RouteDistanceRequestDTO request
    ) {
        if (receivedKey == null ||
                internalServiceKey == null ||
                internalServiceKey.isBlank() ||
                !MessageDigest.isEqual(
                        receivedKey.getBytes(StandardCharsets.UTF_8),
                        internalServiceKey.getBytes(StandardCharsets.UTF_8)
                )) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Không có quyền gọi API nội bộ"
            );
        }

        return routeDistanceService.calculate(request);
    }
}
