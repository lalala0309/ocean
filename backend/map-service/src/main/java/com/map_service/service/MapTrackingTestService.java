package com.map_service.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.map_service.dto.GpsLocationRequestDTO;
import com.map_service.dto.TrackingLocationDTO;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class MapTrackingTestService {

    private final StringRedisTemplate stringRedisTemplate;
    private final SimpMessagingTemplate messagingTemplate;
    private final ObjectMapper objectMapper;
    private final TrackingValidationService trackingValidationService;

    private String redisKey(Long bookingId) {
        return "tracking:booking:" + bookingId;
    }

    public TrackingLocationDTO receiveGps(
            GpsLocationRequestDTO request,
            Long currentUserId
    ) {
        try {
            // Kiểm tra user hiện tại có đúng là người được phép gửi GPS không
            trackingValidationService.validateMover(
                    request.getBookingId(),
                    currentUserId
            );

            TrackingLocationDTO location = TrackingLocationDTO.builder()
                .bookingId(request.getBookingId())
                .moverUserId(currentUserId)

                .latitude(request.getLatitude())
                .longitude(request.getLongitude())

                .accuracy(request.getAccuracy())
                .speed(request.getSpeed())
                .heading(request.getHeading())

                .source(request.getSource())

                .updatedAt(LocalDateTime.now())
                .build();

            String json = objectMapper.writeValueAsString(location);

            stringRedisTemplate.opsForValue().set(
                    redisKey(request.getBookingId()),
                    json,
                    Duration.ofMinutes(60)
            );

            messagingTemplate.convertAndSend(
                    "/topic/tracking/" + request.getBookingId(),
                    location
            );

            return location;

        } catch (Exception e) {
            throw new RuntimeException("Lỗi khi xử lý GPS: " + e.getMessage(), e);
        }
    }

    public String getLatestLocation(Long bookingId) {
        return stringRedisTemplate.opsForValue().get(redisKey(bookingId));
    }
}