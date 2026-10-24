package com.booking_service.client;

import org.springframework.cloud.openfeign.FeignClient;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;

import com.booking_service.dto.notification.NotificationActionUpdateRequestDTO;
import com.booking_service.dto.notification.NotificationEventRequestDTO;
import com.booking_service.dto.notification.NotificationEventResponseDTO;


@FeignClient(
        name = "NOTIFICATION-SERVICE"
)
public interface NotificationClient {


    // =========================================================
    // CREATE NOTIFICATION
    // =========================================================

    @PostMapping(
            "/internal/notifications/events"
    )
    NotificationEventResponseDTO sendEvent(

            @RequestHeader(
                    "X-Internal-Service-Key"
            )
            String internalServiceKey,

            @RequestBody
            NotificationEventRequestDTO request
    );


    // =========================================================
    // COMPLETE ACTION
    // =========================================================

    @PostMapping(
            "/internal/notifications/actions/complete"
    )
    void completeAction(

            @RequestHeader(
                    "X-Internal-Service-Key"
            )
            String internalServiceKey,

            @RequestBody
            NotificationActionUpdateRequestDTO request
    );
}