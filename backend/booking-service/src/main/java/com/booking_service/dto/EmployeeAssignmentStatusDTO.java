package com.booking_service.dto;

import lombok.Data;

@Data
public class EmployeeAssignmentStatusDTO {

    private Long employeeId;
    private Long providerId;
    private Long userId;

    private String workStatus;

    private Boolean active;
    private Boolean assignable;
}