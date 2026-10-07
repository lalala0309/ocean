package com.provider_service.dto;

import java.time.LocalDate;
import java.time.LocalTime;

import lombok.Data;

@Data
public class CreateEmployeeLeaveRequestDTO {

    private String leaveType;

    // NGHỈ CẢ NGÀY
    private LocalDate startDate;
    private LocalDate endDate;

    // NGHỈ THEO BUỔI (THEO GIỜ)
    private LocalDate leaveDate;
    private LocalTime startTime;
    private LocalTime endTime;

    private String reason;
}