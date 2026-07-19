package com.map_service.controller;

import com.common_security.jwt.JwtUser;
import com.map_service.dto.GpsLocationRequestDTO;
import com.map_service.dto.TrackingInitResponseDTO;
import com.map_service.dto.TrackingLocationDTO;
import com.map_service.service.MapTrackingService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import com.map_service.dto.ArrivalCheckResponseDTO;

@RestController
@RequestMapping("/api/map/tracking")
@RequiredArgsConstructor
public class MapTrackingController {

    private final MapTrackingService mapTrackingService;

    @GetMapping("/{bookingId}/init")
    public ResponseEntity<TrackingInitResponseDTO> getTrackingInit(
            @PathVariable Long bookingId
    ) {
        return ResponseEntity.ok(
                mapTrackingService.getTrackingInit(bookingId)
        );
    }

    @PostMapping("/location")
    public ResponseEntity<TrackingLocationDTO> receiveLocation(
            @RequestBody GpsLocationRequestDTO request,
            @AuthenticationPrincipal JwtUser currentUser
    ) {
        if (currentUser == null) {
            throw new RuntimeException("Bạn chưa đăng nhập");
        }

        return ResponseEntity.ok(
                mapTrackingService.receiveGps(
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
                mapTrackingService.getLatestLocation(bookingId)
        );
    }

    

    @DeleteMapping("/{bookingId}")
        public ResponseEntity<Void> stopTracking(
                @PathVariable Long bookingId
        ) {
                mapTrackingService.stopTracking(bookingId);
                return ResponseEntity.noContent().build();
        }

        @GetMapping("/{bookingId}/arrival-check")
        public ResponseEntity<ArrivalCheckResponseDTO>
        checkArrivalEligibility(
                @PathVariable Long bookingId,
                @AuthenticationPrincipal JwtUser currentUser
        ) {
        if (currentUser == null) {
                throw new SecurityException(
                        "Bạn chưa đăng nhập"
                );
        }

        return ResponseEntity.ok(
                mapTrackingService
                        .checkArrivalEligibility(
                                bookingId,
                                currentUser.authId()
                        )
        );
        }
}