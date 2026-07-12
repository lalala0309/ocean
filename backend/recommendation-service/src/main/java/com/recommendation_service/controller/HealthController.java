package com.recommendation_service.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HealthController {

    @GetMapping("/api/recommendations/health")
    public String health() {
        return "Recommendation Service is running";
    }
}