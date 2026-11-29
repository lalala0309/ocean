package com.provider_service.controller;

import java.time.LocalDateTime;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.PayrollEmployeeDetailResponseDTO;
import com.provider_service.service.StaffPayrollService;

import lombok.RequiredArgsConstructor;

/** API nhân viên xem hoa hồng của chính mình. */
@RestController
@RequestMapping("/api/providers/payroll")
@RequiredArgsConstructor
public class StaffPayrollController {

    private final StaffPayrollService staffPayrollService;

    @GetMapping("/me")
    public PayrollEmployeeDetailResponseDTO getMyPayroll(
            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime from,

            @RequestParam
            @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
            LocalDateTime to,

            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false)
            String authorization) {

        return staffPayrollService.getMyPayroll(from, to, authorization);
    }
}