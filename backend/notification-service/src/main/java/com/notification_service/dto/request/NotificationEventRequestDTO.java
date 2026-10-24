package com.notification_service.dto.request;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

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

    @NotBlank
    private String eventId;

    @NotBlank
    private String sourceService;

    @NotNull
    private Long recipientUserId;

    @NotBlank
    private String eventType;

    private String referenceType;

    private Long referenceId;

    @NotNull
    private LocalDateTime occurredAt;

    @Builder.Default
    private Map<String, Object> data =
            new HashMap<>();
}