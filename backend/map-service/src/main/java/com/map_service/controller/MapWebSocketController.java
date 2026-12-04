package com.map_service.controller;

import com.map_service.dto.GpsLocationRequestDTO;
import com.map_service.service.MapTrackingService;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
@RequiredArgsConstructor
public class MapWebSocketController {

    private final MapTrackingService mapTrackingService;

    /**
     * Frontend gửi tới:
     * /app/tracking/location
     */
    @MessageMapping("/tracking/location")
    public void receiveLocation(
            GpsLocationRequestDTO request,
            Principal principal
    ) {
        if (principal == null) {
            throw new RuntimeException("WebSocket chưa xác thực");
        }

        Long currentUserId = Long.valueOf(principal.getName());

        mapTrackingService.receiveGps(
                request,
                currentUserId
        );
    }
}