package com.map_service.service;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import lombok.RequiredArgsConstructor;


@Service
@RequiredArgsConstructor
public class NearbyNotificationRedisService {

    private static final String KEY_PREFIX =
            "tracking:nearby-notified:";


    private final StringRedisTemplate
            redisTemplate;


    @Value(
            "${app.tracking.nearby.event-ttl-seconds:86400}"
    )
    private long eventTtlSeconds;


    // =========================================================
    // ACQUIRE
    // =========================================================

    /**
     * Redis SETNX.
     *
     * Một booking chỉ cho phép một GPS update
     * phát command STAFF_NEARBY.
     *
     * Nếu sau này Map Service chạy nhiều pod
     * thì Redis vẫn chống gửi lặp giữa các pod.
     */
    public boolean tryAcquire(
            Long bookingId
    ) {

        if (
                bookingId == null
        ) {

            return false;
        }


        long ttlSeconds =
                Math.max(
                        eventTtlSeconds,
                        60
                );


        Boolean acquired =
                redisTemplate
                        .opsForValue()
                        .setIfAbsent(

                                buildKey(
                                        bookingId
                                ),

                                "1",

                                Duration.ofSeconds(
                                        ttlSeconds
                                )
                        );


        return Boolean.TRUE.equals(
                acquired
        );
    }


    // =========================================================
    // RELEASE
    // =========================================================

    /**
     * Chỉ release khi command Map -> Booking
     * thực sự không gửi được.
     *
     * Khi đó GPS update tiếp theo có thể retry.
     */
    public void release(
            Long bookingId
    ) {

        if (
                bookingId == null
        ) {

            return;
        }


        redisTemplate.delete(
                buildKey(
                        bookingId
                )
        );
    }


    // =========================================================
    // KEY
    // =========================================================

    private String buildKey(
            Long bookingId
    ) {

        return KEY_PREFIX
                + bookingId;
    }
}