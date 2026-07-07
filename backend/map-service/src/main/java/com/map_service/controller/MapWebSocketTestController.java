// package com.map_service.controller;

// import org.springframework.messaging.handler.annotation.MessageMapping;
// import org.springframework.stereotype.Controller;

// import com.map_service.dto.GpsLocationRequestDTO;
// import com.map_service.dto.TrackingLocationDTO;
// import com.map_service.service.MapTrackingTestService;

// import lombok.RequiredArgsConstructor;

// @Controller
// @RequiredArgsConstructor
// public class MapWebSocketTestController {//WebSocket Controller nhận GPS

//     private final MapTrackingTestService mapTrackingTestService;

//     // Client gửi tới:
//     // /app/tracking/location
//     @MessageMapping("/tracking/location")
//     public TrackingLocationDTO receiveLocation(GpsLocationRequestDTO request) {
//         return mapTrackingTestService.receiveGps(request);
//     }
// }