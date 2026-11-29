package com.provider_service.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import com.provider_service.dto.notification.NotificationEventRequestDTO;

@FeignClient(name = "NOTIFICATION-SERVICE")
public interface NotificationClient {

    @PostMapping("/internal/notifications/events")
    void sendEvent(
            @RequestHeader("X-Internal-Service-Key") String internalServiceKey,
            @RequestBody NotificationEventRequestDTO request
    );
}
