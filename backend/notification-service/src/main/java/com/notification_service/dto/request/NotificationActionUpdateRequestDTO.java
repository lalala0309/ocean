package com.notification_service.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;


@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationActionUpdateRequestDTO {

    @NotNull
    private Long recipientUserId;

    @NotBlank
    private String notificationType;

    @NotBlank
    private String referenceType;

    @NotNull
    private Long referenceId;

    @NotBlank
    private String actionType;
}