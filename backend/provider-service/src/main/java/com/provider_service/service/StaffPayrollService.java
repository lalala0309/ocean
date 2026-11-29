package com.provider_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.function.Function;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.provider_service.dto.PayrollEmployeeDetailResponseDTO;
import com.provider_service.entity.EmployeeCommission;
import com.provider_service.entity.ProviderEmployee;
import com.provider_service.enums.CommissionPayStatus;
import com.provider_service.repository.EmployeeCommissionRepository;
import com.provider_service.repository.ProviderEmployeeRepository;
import com.provider_service.security.jwt.JwtService;

import lombok.RequiredArgsConstructor;

/**
 * Nhân viên xem hoa hồng của chính mình.
 * Nhân viên được xác định bằng token, không nhận mã từ địa chỉ.
 * Khoảng thời gian: from (bao gồm) đến to (không bao gồm).
 */
@Service
@RequiredArgsConstructor
public class StaffPayrollService {

    private final JwtService jwtService;
    private final ProviderEmployeeRepository providerEmployeeRepository;
    private final EmployeeCommissionRepository commissionRepository;

    @Transactional(readOnly = true)
    public PayrollEmployeeDetailResponseDTO getMyPayroll(
            LocalDateTime from,
            LocalDateTime to,
            String authorization) {

        Long authId = extractAuthId(authorization);

        if (from == null || to == null || !from.isBefore(to)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Khoảng thời gian không hợp lệ");
        }

        ProviderEmployee employee = providerEmployeeRepository
                .findMyActiveEmployeeWithProvider(authId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Tài khoản không phải nhân viên đang hoạt động"));

        Long providerId = employee.getProvider().getProfileId();

        List<EmployeeCommission> list = commissionRepository
                .findByProviderIdAndEmployeeIdAndCompletedAtGreaterThanEqualAndCompletedAtLessThanOrderByCompletedAtDesc(
                        providerId,
                        employee.getEmployeeId(),
                        from,
                        to);

        List<PayrollEmployeeDetailResponseDTO.Item> items = list.stream()
                .map(c -> PayrollEmployeeDetailResponseDTO.Item.builder()
                        .commissionId(c.getCommissionId())
                        .bookingId(c.getBookingId())
                        .completedAt(c.getCompletedAt())
                        .baseAmount(c.getBaseAmount())
                        .commissionRate(c.getCommissionRate())
                        .commissionAmount(c.getCommissionAmount())
                        .payStatus(c.getPayStatus().name())
                        .paidAt(c.getPaidAt())
                        .build())
                .toList();

        return PayrollEmployeeDetailResponseDTO.builder()
                .employeeId(employee.getEmployeeId())
                .employeeName(employee.getDisplayName())
                .commissionRate(employee.getCommissionRate())
                .from(from)
                .to(to)
                .orderCount((long) list.size())
                .totalBase(sum(list, EmployeeCommission::getBaseAmount))
                .totalCommission(sum(list, EmployeeCommission::getCommissionAmount))
                .unpaidAmount(sumByStatus(list, CommissionPayStatus.UNPAID))
                .paidAmount(sumByStatus(list, CommissionPayStatus.PAID))
                .items(items)
                .build();
    }

    private Long extractAuthId(String authorization) {

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập");
        }

        Long authId;

        try {
            authId = jwtService.extractAuthId(authorization.substring(7));
        } catch (Exception exception) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Token không hợp lệ hoặc đã hết hạn");
        }

        if (authId == null) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Không xác định được tài khoản");
        }

        return authId;
    }

    private BigDecimal sum(
            List<EmployeeCommission> list,
            Function<EmployeeCommission, BigDecimal> getter) {

        return list.stream()
                .map(getter)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private BigDecimal sumByStatus(
            List<EmployeeCommission> list,
            CommissionPayStatus status) {

        return list.stream()
                .filter(c -> c.getPayStatus() == status)
                .map(EmployeeCommission::getCommissionAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}