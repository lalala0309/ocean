package com.map_service.service;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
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

    @Value("${app.tracking.redis-ttl-minutes:60}")
    private long redisTtlMinutes;

    private String redisKey(Long bookingId) {
        return "tracking:booking:" + bookingId;
    }

    /**
     * Lưu kết quả GPS mới nhất đã được Map Service xử lý.
     *
     * Redis không quyết định arrivalAllowed. MapTrackingService quyết định,
     * sau đó lưu toàn bộ kết quả vào Redis để:
     * - khôi phục marker khi reload;
     * - kiểm tra lại khi bấm báo đã đến;
     * - không phụ thuộc WebSocket đang kết nối hay không.
     */
    public void saveLatestLocation(
            TrackingLocationDTO location
    ) {
        if (location == null
                || location.getBookingId() == null) {
            throw new IllegalArgumentException(
                    "Dữ liệu GPS lưu Redis không hợp lệ"
            );
        }

        try {
            String json =
                    objectMapper.writeValueAsString(
                            location
                    );

            stringRedisTemplate
                    .opsForValue()
                    .set(
                            redisKey(
                                    location.getBookingId()
                            ),
                            json,
                            Duration.ofMinutes(
                                    redisTtlMinutes
                            )
                    );
        } catch (Exception e) {
            throw new RuntimeException(
                    "Không thể lưu GPS vào Redis",
                    e
            );
        }
    }

    public String getLatestLocation(
            Long bookingId
    ) {
        return stringRedisTemplate
                .opsForValue()
                .get(redisKey(bookingId));
    }

    public TrackingLocationDTO getLatestLocationObject(
            Long bookingId
    ) {
        String json =
                getLatestLocation(bookingId);

        if (json == null || json.isBlank()) {
            return null;
        }

        try {
            return objectMapper.readValue(
                    json,
                    TrackingLocationDTO.class
            );
        } catch (Exception e) {
            throw new RuntimeException(
                    "Không thể đọc dữ liệu GPS từ Redis",
                    e
            );
        }
    }

    public void deleteTracking(
            Long bookingId
    ) {
        stringRedisTemplate.delete(
                redisKey(bookingId)
        );
    }
}