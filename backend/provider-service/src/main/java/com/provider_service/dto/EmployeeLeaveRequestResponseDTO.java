package com.provider_service.dto;

import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class EmployeeLeaveRequestResponseDTO {

    private Long leaveRequestId;

    private Long employeeId;
    private Long employeeUserId;
    private String employeeName;
    private String employeeAvatarUrl;

    private Long providerId;

    private String leaveType;

    private LocalDateTime startDateTime;
    private LocalDateTime endDateTime;

    private String reason;

    private String status;

    private String reviewNote;
    private LocalDateTime reviewedAt;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}