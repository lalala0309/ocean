package com.review_service.client;

import java.util.Map;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

@FeignClient(name = "NOTIFICATION-SERVICE")
public interface NotificationClient {

    // Gửi sự kiện đến Notification Service.
    @PostMapping("/internal/notifications/events")
    void sendEvent(
            @RequestHeader("X-Internal-Service-Key")
            String internalServiceKey,

            @RequestBody
            Map<String, Object> request
    );
}
