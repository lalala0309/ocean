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
        System.out.println("========== WS GPS RECEIVED ==========");
        System.out.println("bookingId = " + request.getBookingId());
        System.out.println("lat = " + request.getLatitude());
        System.out.println("lng = " + request.getLongitude());
        System.out.println("speed = " + request.getSpeed());
        System.out.println("heading = " + request.getHeading());
        System.out.println("principal = " + principal);

        if (principal == null) {
            throw new RuntimeException("WebSocket chưa xác thực");
        }

        Long currentUserId = Long.valueOf(principal.getName());

        System.out.println("currentUserId from JWT = " + currentUserId);

        mapTrackingService.receiveGps(
                request,
                currentUserId
        );

        System.out.println("========== WS GPS SAVED TO REDIS ==========");
    }
}