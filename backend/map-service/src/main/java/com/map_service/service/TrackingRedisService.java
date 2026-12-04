package com.map_service.service;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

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

    private String employeeRedisKey(Long moverUserId) {
        return "tracking:employee:" + moverUserId;
    }

    public void saveLatestLocation(TrackingLocationDTO location) {
        if (location == null || location.getBookingId() == null) {
            throw new IllegalArgumentException("Dữ liệu GPS lưu Redis không hợp lệ");
        }

        try {
            String json = objectMapper.writeValueAsString(location);

            stringRedisTemplate.opsForValue().set(
                    redisKey(location.getBookingId()),
                    json,
                    Duration.ofMinutes(redisTtlMinutes)
            );
        } catch (Exception e) {
            throw new RuntimeException("Không thể lưu GPS vào Redis", e);
        }
    }

    public void saveLatestEmployeeLocation(TrackingLocationDTO location) {
        if (location == null || location.getMoverUserId() == null) {
            throw new IllegalArgumentException("Dữ liệu vị trí nhân viên không hợp lệ");
        }

        try {
            String json = objectMapper.writeValueAsString(location);

            stringRedisTemplate.opsForValue().set(
                    employeeRedisKey(location.getMoverUserId()),
                    json,
                    Duration.ofMinutes(redisTtlMinutes)
            );
        } catch (Exception e) {
            throw new RuntimeException("Không thể lưu vị trí nhân viên vào Redis", e);
        }
    }

    public String getLatestLocation(Long bookingId) {
        return stringRedisTemplate.opsForValue().get(redisKey(bookingId));
    }

    public TrackingLocationDTO getLatestLocationObject(Long bookingId) {
        String json = getLatestLocation(bookingId);

        if (json == null || json.isBlank()) {
            return null;
        }

        try {
            return objectMapper.readValue(json, TrackingLocationDTO.class);
        } catch (Exception e) {
            throw new RuntimeException("Không thể đọc dữ liệu GPS từ Redis", e);
        }
    }

    public TrackingLocationDTO getLatestEmployeeLocation(Long moverUserId) {
        String json = stringRedisTemplate.opsForValue().get(
                employeeRedisKey(moverUserId)
        );

        if (json == null || json.isBlank()) {
            return null;
        }

        try {
            return objectMapper.readValue(json, TrackingLocationDTO.class);
        } catch (Exception e) {
            throw new RuntimeException("Không thể đọc vị trí nhân viên từ Redis", e);
        }
    }

    public Map<Long, TrackingLocationDTO> getLatestEmployeeLocations(
            List<Long> moverUserIds
    ) {
        Map<Long, TrackingLocationDTO> result = new HashMap<>();

        if (moverUserIds == null || moverUserIds.isEmpty()) {
            return result;
        }

        List<String> keys = moverUserIds.stream()
                .map(this::employeeRedisKey)
                .toList();

        List<String> values =
                stringRedisTemplate.opsForValue().multiGet(keys);

        if (values == null) {
            return result;
        }

        for (int i = 0; i < moverUserIds.size(); i++) {
            String json = values.get(i);

            if (json == null || json.isBlank()) {
                continue;
            }

            try {
                result.put(
                        moverUserIds.get(i),
                        objectMapper.readValue(
                                json,
                                TrackingLocationDTO.class
                        )
                );
            } catch (Exception e) {
                throw new RuntimeException(
                        "Không thể đọc vị trí nhân viên từ Redis", e);
            }
        }

        return result;
    }

    public void deleteEmployeeLocationIfBookingMatches(
            Long moverUserId,
            Long bookingId
    ) {
        if (moverUserId == null || bookingId == null) {
            return;
        }

        TrackingLocationDTO current = getLatestEmployeeLocation(moverUserId);

        if (current != null && bookingId.equals(current.getBookingId())) {
            stringRedisTemplate.delete(employeeRedisKey(moverUserId));
        }
    }

    public void deleteTracking(Long bookingId) {
        stringRedisTemplate.delete(redisKey(bookingId));
    }
}