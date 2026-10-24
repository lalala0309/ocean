package com.notification_service.controller;

import java.util.Map;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Value;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.notification_service.dto.request.NotificationActionUpdateRequestDTO;
import com.notification_service.dto.request.NotificationEventRequestDTO;

import com.notification_service.dto.response.NotificationResponseDTO;

import com.notification_service.service.NotificationService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;


@RestController
@RequestMapping("/internal/notifications")
@RequiredArgsConstructor
public class InternalNotificationController {

    private final NotificationService
            notificationService;


    @Value("${internal.service-key}")
    private String internalServiceKey;


    // =========================================================
    // RECEIVE NOTIFICATION EVENT
    // =========================================================

    @PostMapping("/events")
    public ResponseEntity<?> receiveEvent(

            @RequestHeader(
                    value = "X-Internal-Service-Key",
                    required = false
            )
            String serviceKey,

            @Valid
            @RequestBody
            NotificationEventRequestDTO request

    ) {

        if (
                !Objects.equals(
                        internalServiceKey,
                        serviceKey
                )
        ) {

            return unauthorizedResponse();
        }


        try {

            NotificationResponseDTO response =
                    notificationService
                            .receiveEvent(
                                    request
                            );


            if (
                    Boolean.TRUE.equals(
                            response.getDuplicate()
                    )
            ) {

                return ResponseEntity
                        .ok(
                                response
                        );
            }


            return ResponseEntity
                    .status(
                            HttpStatus.CREATED
                    )
                    .body(
                            response
                    );


        } catch (IllegalArgumentException exception) {

            return ResponseEntity
                    .badRequest()
                    .body(
                            Map.of(
                                    "message",
                                    exception.getMessage()
                            )
                    );
        }
    }


    // =========================================================
    // COMPLETE ACTION
    // =========================================================

    @PostMapping("/actions/complete")
    public ResponseEntity<?> completeAction(

            @RequestHeader(
                    value = "X-Internal-Service-Key",
                    required = false
            )
            String serviceKey,

            @Valid
            @RequestBody
            NotificationActionUpdateRequestDTO request

    ) {

        if (
                !Objects.equals(
                        internalServiceKey,
                        serviceKey
                )
        ) {

            return unauthorizedResponse();
        }


        NotificationResponseDTO response =
                notificationService
                        .completeAction(
                                request
                        );


        /*
         * Action update là command idempotent.
         *
         * changed hoặc duplicate đều trả 200.
         */
        return ResponseEntity
                .ok(
                        response
                );
    }


    // =========================================================
    // UNAUTHORIZED
    // =========================================================

    private ResponseEntity<Map<String, String>>
    unauthorizedResponse() {

        return ResponseEntity
                .status(
                        HttpStatus.UNAUTHORIZED
                )
                .body(
                        Map.of(
                                "message",
                                "Internal service key không hợp lệ."
                        )
                );
    }
}