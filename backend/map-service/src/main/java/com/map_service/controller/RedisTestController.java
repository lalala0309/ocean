package com.map_service.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;

@RestController
@RequestMapping("/api/map/test/redis")
@RequiredArgsConstructor
public class RedisTestController {

    private final StringRedisTemplate stringRedisTemplate;

    @PostMapping("/set")
    public String setValue() {
        stringRedisTemplate.opsForValue().set(
                "tracking:test",
                "Redis connected from map-service",
                Duration.ofMinutes(5)
        );

        return "OK";
    }

    @GetMapping("/get")
    public String getValue() {
        return stringRedisTemplate.opsForValue().get("tracking:test");
    }

    @DeleteMapping("/delete")
    public String deleteValue() {
        stringRedisTemplate.delete("tracking:test");
        return "DELETED";
    }
}