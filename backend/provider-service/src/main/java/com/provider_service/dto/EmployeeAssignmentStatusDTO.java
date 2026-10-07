package com.provider_service.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class EmployeeAssignmentStatusDTO {

    private Long employeeId;
    private Long providerId;
    private Long userId;

    private String workStatus;

    private Boolean active;
    private Boolean assignable;
}