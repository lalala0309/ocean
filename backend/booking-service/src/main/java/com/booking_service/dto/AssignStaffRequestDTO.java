package com.booking_service.dto;

import lombok.Data;

@Data
public class AssignStaffRequestDTO {
    private Long employeeId;
    private Long staffUserId;
    private String staffName;
    private String staffPhone;
}
