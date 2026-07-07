package com.map_service.service;

import java.time.Duration;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.map_service.dto.TrackingLocationDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class TrackingRedisService {

    private final StringRedisTemplate stringRedisTemplate;
    private final ObjectMapper objectMapper;

    private String redisKey(Long bookingId) {
        return "tracking:booking:" + bookingId;
    }

    /**
     * Lưu vị trí mới nhất vào Redis.
     */
    public void saveLatestLocation(TrackingLocationDTO location) {

        try {

            String json = objectMapper.writeValueAsString(location);

            stringRedisTemplate.opsForValue().set(
                    redisKey(location.getBookingId()),
                    json,
                    Duration.ofMinutes(60));

        } catch (Exception e) {

            throw new RuntimeException("Không thể lưu GPS vào Redis", e);
        }

    }

    /**
     * Đọc GPS mới nhất.
     */
    public String getLatestLocation(Long bookingId) {

        return stringRedisTemplate
                .opsForValue()
                .get(redisKey(bookingId));
    }

    /**
     * Xóa GPS khi booking hoàn thành.
     */
    public void deleteTracking(Long bookingId) {

        stringRedisTemplate.delete(redisKey(bookingId));

    }

}