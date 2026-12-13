
package com.provider_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.function.Function;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.provider_service.config.BusinessTime;
import com.provider_service.dto.PayrollEmployeeDetailResponseDTO;
import com.provider_service.entity.EmployeeCommission;
import com.provider_service.entity.ProviderEmployee;
import com.provider_service.enums.CommissionPayStatus;
import com.provider_service.repository.EmployeeCommissionRepository;
import com.provider_service.repository.ProviderEmployeeRepository;
import com.provider_service.security.jwt.JwtService;

import lombok.RequiredArgsConstructor;

/**
 * Cho phép nhân viên xem hoa hồng của chính mình.
 * Nhân viên được xác định thông qua token đăng nhập.
 * Khoảng thời gian đầu vào sử dụng múi giờ nghiệp vụ [from, to).
 */
@Service
@RequiredArgsConstructor
public class StaffPayrollService {

    private final JwtService jwtService;
    private final ProviderEmployeeRepository providerEmployeeRepository;
    private final EmployeeCommissionRepository commissionRepository;
    private final BusinessTime businessTime;

    // ============================================================
    // BẢNG LƯƠNG CỦA NHÂN VIÊN
    // ============================================================

    // Lấy thông tin hoa hồng của nhân viên đang đăng nhập.
    @Transactional(readOnly = true)
    public PayrollEmployeeDetailResponseDTO getMyPayroll(
            LocalDateTime from,
            LocalDateTime to,
            String authorization) {

        Long authId = extractAuthId(authorization);

        validateRange(from, to);

        // Xác định nhân viên đang hoạt động từ tài khoản đăng nhập.
        ProviderEmployee employee = providerEmployeeRepository
                .findMyActiveEmployeeWithProvider(authId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Tài khoản không phải nhân viên đang hoạt động"));

        Long providerId = employee.getProvider().getProfileId();

        // Chuyển kỳ lương nghiệp vụ sang múi giờ lưu trữ.
        LocalDateTime storageFrom = businessTime.toStorageTime(from);

        LocalDateTime storageTo = businessTime.toStorageTime(to);

        // Truy vấn cùng quy ước thời gian với bảng lương nhà cung cấp.
        List<EmployeeCommission> list = commissionRepository
                .findByProviderIdAndEmployeeIdAndCompletedAtGreaterThanEqualAndCompletedAtLessThanOrderByCompletedAtDesc(
                        providerId,
                        employee.getEmployeeId(),
                        storageFrom,
                        storageTo);

        // Giữ timestamp hệ thống để frontend chuyển đổi khi hiển thị.
        List<PayrollEmployeeDetailResponseDTO.Item> items = list.stream()
                .map(commission -> PayrollEmployeeDetailResponseDTO.Item.builder()
                        .commissionId(
                                commission.getCommissionId())
                        .bookingId(
                                commission.getBookingId())
                        .completedAt(
                                commission.getCompletedAt())
                        .baseAmount(
                                commission.getBaseAmount())
                        .commissionRate(
                                commission.getCommissionRate())
                        .commissionAmount(
                                commission.getCommissionAmount())
                        .payStatus(
                                commission.getPayStatus().name())
                        .paidAt(
                                commission.getPaidAt())
                        .build())
                .toList();

        return PayrollEmployeeDetailResponseDTO.builder()
                .employeeId(employee.getEmployeeId())
                .employeeName(employee.getDisplayName())
                .commissionRate(employee.getCommissionRate())
                .from(from)
                .to(to)
                .orderCount((long) list.size())
                .totalBase(
                        sum(
                                list,
                                EmployeeCommission::getBaseAmount))
                .totalCommission(
                        sum(
                                list,
                                EmployeeCommission::getCommissionAmount))
                .unpaidAmount(
                        sumByStatus(
                                list,
                                CommissionPayStatus.UNPAID))
                .paidAmount(
                        sumByStatus(
                                list,
                                CommissionPayStatus.PAID))
                .items(items)
                .build();
    }

    // ============================================================
    // XÁC THỰC TÀI KHOẢN
    // ============================================================

    // Xác định mã tài khoản nhân viên từ Bearer Token.
    private Long extractAuthId(
            String authorization) {

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập");
        }

        Long authId;

        try {

            authId = jwtService.extractAuthId(
                    authorization.substring(7));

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

    // ============================================================
    // KIỂM TRA VÀ TỔNG HỢP DỮ LIỆU
    // ============================================================

    // Kiểm tra khoảng thời gian của kỳ lương.
    private void validateRange(
            LocalDateTime from,
            LocalDateTime to) {

        if (from == null
                || to == null
                || !from.isBefore(to)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Khoảng thời gian không hợp lệ");
        }
    }

    // Tính tổng giá trị theo thuộc tính hoa hồng.
    private BigDecimal sum(
            List<EmployeeCommission> list,
            Function<EmployeeCommission, BigDecimal> getter) {

        return list.stream()
                .map(getter)
                .reduce(
                        BigDecimal.ZERO,
                        BigDecimal::add);
    }

    // Tính tổng hoa hồng theo trạng thái thanh toán.
    private BigDecimal sumByStatus(
            List<EmployeeCommission> list,
            CommissionPayStatus status) {

        return list.stream()
                .filter(commission -> commission.getPayStatus() == status)
                .map(EmployeeCommission::getCommissionAmount)
                .reduce(
                        BigDecimal.ZERO,
                        BigDecimal::add);
    }
}
