package com.provider_service.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.provider_service.dto.DefaultCommissionRateDTO;
import com.provider_service.client.AuthClient;
import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.PayrollEmployeeDetailResponseDTO;
import com.provider_service.dto.PayrollOverviewResponseDTO;
import com.provider_service.dto.PayrollPayResultDTO;
import com.provider_service.entity.EmployeeCommission;
import com.provider_service.entity.ProviderEmployee;
import com.provider_service.entity.ProviderProfile;
import com.provider_service.enums.CommissionPayStatus;
import com.provider_service.repository.EmployeeCommissionRepository;
import com.provider_service.repository.ProviderEmployeeRepository;
import com.provider_service.repository.ProviderProfileRepository;

import lombok.RequiredArgsConstructor;

/**
 * Bảng lương hoa hồng của nhân viên.
 * Mọi hàm đều kiểm tra token là chủ shop (providerId = mã hồ sơ shop).
 * Khoảng thời gian: from (bao gồm) đến to (không bao gồm).
 */
@Service
@RequiredArgsConstructor
public class EmployeePayrollService {

    private final ProviderRevenueAccessService accessService;
    private final ProviderProfileRepository providerProfileRepository;
    private final ProviderEmployeeRepository providerEmployeeRepository;
    private final EmployeeCommissionRepository commissionRepository;
    private final AuthClient authClient;
    private final PayrollNotificationService payrollNotificationService;

    // Ảnh riêng của nhân viên; nếu chưa có thì lấy ảnh tài khoản (giống trang danh sách nhân viên)
    private String resolveAvatarUrl(ProviderEmployee employee) {
        String avatarUrl = employee.getAvatarUrl();

        if (avatarUrl != null && !avatarUrl.isBlank()) {
            return avatarUrl;
        }

        try {
            AuthUserInfoDTO user = authClient.getUserInfoById(employee.getUserId());
            return user != null ? user.getAvatarUrl() : null;
        } catch (Exception ex) {
            // Không lấy được ảnh thì bỏ qua, không làm hỏng bảng lương
            return null;
        }
    }

    // =========================================================
    // BẢNG LƯƠNG TỔNG QUAN
    // =========================================================

    @Transactional(readOnly = true)
    public PayrollOverviewResponseDTO getOverview(
            Long providerId,
            LocalDateTime from,
            LocalDateTime to,
            String authorization) {

        accessService.verifyOwnership(providerId, authorization);
        validateRange(from, to);

        List<EmployeeCommission> commissions = commissionRepository
                .findByProviderIdAndCompletedAtGreaterThanEqualAndCompletedAtLessThanOrderByCompletedAtDesc(
                        providerId, from, to);

        Map<Long, List<EmployeeCommission>> byEmployee = commissions.stream()
                .collect(Collectors.groupingBy(
                        EmployeeCommission::getEmployeeId));

        List<PayrollOverviewResponseDTO.Row> rows = new ArrayList<>();

        for (ProviderEmployee employee : providerEmployeeRepository
                .findByProvider_ProfileId(providerId)) {

            List<EmployeeCommission> list = byEmployee.getOrDefault(
                    employee.getEmployeeId(), List.of());

            boolean deleted = "DELETED".equals(employee.getWorkStatus());

            // Nhân viên đã xóa chỉ hiện nếu trong kỳ vẫn có hoa hồng
            if (deleted && list.isEmpty()) {
                continue;
            }

            rows.add(PayrollOverviewResponseDTO.Row.builder()
                    .employeeId(employee.getEmployeeId())
                    .employeeName(employee.getDisplayName())
                    .avatarUrl(resolveAvatarUrl(employee))                    .commissionRate(employee.getCommissionRate())
                    .orderCount((long) list.size())
                    .totalBase(sum(list, EmployeeCommission::getBaseAmount))
                    .totalCommission(sum(list, EmployeeCommission::getCommissionAmount))
                    .unpaidAmount(sumByStatus(list, CommissionPayStatus.UNPAID))
                    .paidAmount(sumByStatus(list, CommissionPayStatus.PAID))
                    .build());
        }

        rows.sort(Comparator
                .comparing(PayrollOverviewResponseDTO.Row::getTotalCommission)
                .reversed());

        return PayrollOverviewResponseDTO.builder()
                .from(from)
                .to(to)
                .totalOrders((long) commissions.size())
                .totalCommission(sum(commissions, EmployeeCommission::getCommissionAmount))
                .totalUnpaid(sumByStatus(commissions, CommissionPayStatus.UNPAID))
                .totalPaid(sumByStatus(commissions, CommissionPayStatus.PAID))
                .rows(rows)
                .build();
    }

    // =========================================================
    // CHI TIẾT MỘT NHÂN VIÊN
    // =========================================================

    @Transactional(readOnly = true)
    public PayrollEmployeeDetailResponseDTO getEmployeeDetail(
            Long providerId,
            Long employeeId,
            LocalDateTime from,
            LocalDateTime to,
            String authorization) {

        accessService.verifyOwnership(providerId, authorization);
        validateRange(from, to);

        ProviderEmployee employee = findEmployeeOfProvider(providerId, employeeId);

        List<EmployeeCommission> list = commissionRepository
                .findByProviderIdAndEmployeeIdAndCompletedAtGreaterThanEqualAndCompletedAtLessThanOrderByCompletedAtDesc(
                        providerId, employeeId, from, to);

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

    // =========================================================
    // ĐÁNH DẤU ĐÃ TRẢ LƯƠNG
    // =========================================================

    @Transactional
    public PayrollPayResultDTO markPaid(
            Long providerId,
            Long employeeId,
            LocalDateTime from,
            LocalDateTime to,
            String authorization) {

        accessService.verifyOwnership(providerId, authorization);
        validateRange(from, to);

        ProviderEmployee employee = findEmployeeOfProvider(providerId, employeeId);
        
        List<EmployeeCommission> unpaid = commissionRepository
                .findByProviderIdAndEmployeeIdAndCompletedAtGreaterThanEqualAndCompletedAtLessThanOrderByCompletedAtDesc(
                        providerId, employeeId, from, to)
                .stream()
                .filter(c -> c.getPayStatus() == CommissionPayStatus.UNPAID)
                .toList();

        LocalDateTime now = LocalDateTime.now();

        for (EmployeeCommission commission : unpaid) {
            commission.setPayStatus(CommissionPayStatus.PAID);
            commission.setPaidAt(now);
        }

        commissionRepository.saveAll(unpaid);

        BigDecimal paidTotal = sum(unpaid, EmployeeCommission::getCommissionAmount);

        payrollNotificationService.notifyEmployeePaid(
                employee, unpaid.size(), paidTotal, from, to);

        return PayrollPayResultDTO.builder()
                .employeeId(employeeId)
                .paidCount(unpaid.size())
                .paidAmount(paidTotal)
                .build();
    }

    // =========================================================
    // TỶ LỆ MẶC ĐỊNH CỦA SHOP (dùng cho nhân viên mới)
    // =========================================================

    @Transactional(readOnly = true)
    public DefaultCommissionRateDTO getDefaultRate(
            Long providerId,
            String authorization) {

        ProviderProfile provider = accessService.verifyOwnership(
                providerId, authorization);

        return new DefaultCommissionRateDTO(
                provider.getDefaultCommissionRate() != null
                        ? provider.getDefaultCommissionRate()
                        : new BigDecimal("10.00"));
    }

    @Transactional
    public DefaultCommissionRateDTO updateDefaultRate(
            Long providerId,
            BigDecimal rate,
            String authorization) {

        ProviderProfile provider = accessService.verifyOwnership(
                providerId, authorization);

        if (rate == null
                || rate.compareTo(BigDecimal.ZERO) < 0
                || rate.compareTo(new BigDecimal("100")) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tỷ lệ hoa hồng phải từ 0 đến 100");
        }

        provider.setDefaultCommissionRate(
                rate.setScale(2, RoundingMode.HALF_UP));

        providerProfileRepository.save(provider);

        return new DefaultCommissionRateDTO(
                provider.getDefaultCommissionRate());
    }

    // =========================================================
    // HÀM PHỤ
    // =========================================================

    private void validateRange(LocalDateTime from, LocalDateTime to) {
        if (from == null || to == null || !from.isBefore(to)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Khoảng thời gian không hợp lệ");
        }
    }

    private ProviderEmployee findEmployeeOfProvider(
            Long providerId,
            Long employeeId) {

        ProviderEmployee employee = providerEmployeeRepository
                .findById(employeeId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Không tìm thấy nhân viên"));

        if (employee.getProvider() == null
                || !providerId.equals(
                        employee.getProvider().getProfileId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Nhân viên không thuộc nhà cung cấp này");
        }

        return employee;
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