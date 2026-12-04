package com.provider_service.controller;

import java.time.LocalDateTime;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.provider_service.dto.DefaultCommissionRateDTO;
import com.provider_service.dto.PayrollEmployeeDetailResponseDTO;
import com.provider_service.dto.PayrollOverviewResponseDTO;
import com.provider_service.dto.PayrollPayResultDTO;
import com.provider_service.service.EmployeePayrollService;

import lombok.RequiredArgsConstructor;

/**
 * API bảng lương hoa hồng cho chủ shop.
 * providerId = mã hồ sơ shop. Bắt buộc gửi token chủ shop.
 * from (bao gồm) đến to (không bao gồm).
 */
@RestController
@RequestMapping("/api/providers/{providerId}/payroll")
@RequiredArgsConstructor
public class EmployeePayrollController {

    private final EmployeePayrollService payrollService;

    /** Bảng lương tổng quan của cả shop trong một kỳ. */
    @GetMapping
    public PayrollOverviewResponseDTO getOverview(
            @PathVariable Long providerId,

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

        return payrollService.getOverview(
                providerId, from, to, authorization);
    }

    /** Chi tiết từng đơn của một nhân viên trong kỳ. */
    @GetMapping("/employees/{employeeId}")
    public PayrollEmployeeDetailResponseDTO getEmployeeDetail(
            @PathVariable Long providerId,
            @PathVariable Long employeeId,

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

        return payrollService.getEmployeeDetail(
                providerId, employeeId, from, to, authorization);
    }

    /** Đánh dấu đã trả toàn bộ hoa hồng chưa trả của nhân viên trong kỳ. */
    @PutMapping("/employees/{employeeId}/pay")
    public PayrollPayResultDTO markPaid(
            @PathVariable Long providerId,
            @PathVariable Long employeeId,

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

        return payrollService.markPaid(
                providerId, employeeId, from, to, authorization);
    }

    /** Xem tỷ lệ mặc định của shop (dùng cho nhân viên mới). */
    @GetMapping("/default-rate")
    public DefaultCommissionRateDTO getDefaultRate(
            @PathVariable Long providerId,

            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false)
            String authorization) {

        return payrollService.getDefaultRate(providerId, authorization);
    }

    /** Đổi tỷ lệ mặc định của shop (chỉ áp dụng cho nhân viên thêm sau). */
    @PutMapping("/default-rate")
    public DefaultCommissionRateDTO updateDefaultRate(
            @PathVariable Long providerId,

            @RequestBody DefaultCommissionRateDTO request,

            @RequestHeader(
                    value = HttpHeaders.AUTHORIZATION,
                    required = false)
            String authorization) {

        return payrollService.updateDefaultRate(
                providerId,
                request.getDefaultCommissionRate(),
                authorization);
    }
}