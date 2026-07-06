package com.map_service.controller;

import com.common_security.jwt.JwtUser;
import com.map_service.dto.GpsLocationRequestDTO;
import com.map_service.dto.TrackingLocationDTO;
import com.map_service.service.MapTrackingTestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/map/test/tracking")
@RequiredArgsConstructor
public class MapTrackingTestController {

    private final MapTrackingTestService mapTrackingTestService;

    @PostMapping("/location")
    public ResponseEntity<TrackingLocationDTO> sendLocationByRest(
            @RequestBody GpsLocationRequestDTO request,
            @AuthenticationPrincipal JwtUser currentUser
    ) {
        if (currentUser == null) {
            throw new RuntimeException("Bạn chưa đăng nhập");
        }

        return ResponseEntity.ok(
                mapTrackingTestService.receiveGps(
                        request,
                        currentUser.authId()
                )
        );
    }

    @GetMapping("/{bookingId}/latest")
    public ResponseEntity<String> getLatestLocation(
            @PathVariable Long bookingId
    ) {
        return ResponseEntity.ok(
                mapTrackingTestService.getLatestLocation(bookingId)
        );
    }
}