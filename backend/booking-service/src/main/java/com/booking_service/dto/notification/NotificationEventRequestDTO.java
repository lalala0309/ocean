package com.booking_service.dto.notification;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;


@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationEventRequestDTO {

    private String eventId;

    private String sourceService;

    private Long recipientUserId;

    private String eventType;

    private String referenceType;

    private Long referenceId;

    private LocalDateTime occurredAt;

    @Builder.Default
    private Map<String, Object> data =
            new HashMap<>();
}