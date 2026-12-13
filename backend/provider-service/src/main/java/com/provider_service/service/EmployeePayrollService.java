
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

import com.provider_service.client.AuthClient;
import com.provider_service.config.BusinessTime;
import com.provider_service.dto.AuthUserInfoDTO;
import com.provider_service.dto.DefaultCommissionRateDTO;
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
 * Quản lý bảng lương hoa hồng của nhân viên.
 * Chỉ chủ nhà cung cấp được phép quản lý bảng lương.
 * Khoảng thời gian đầu vào sử dụng múi giờ nghiệp vụ [from, to).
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
    private final BusinessTime businessTime;

    // ============================================================
    // BẢNG LƯƠNG TỔNG QUAN
    // ============================================================

    // Tổng hợp bảng lương của nhà cung cấp theo kỳ nghiệp vụ.
    @Transactional(readOnly = true)
    public PayrollOverviewResponseDTO getOverview(
            Long providerId,
            LocalDateTime from,
            LocalDateTime to,
            String authorization) {

        accessService.verifyOwnership(
                providerId,
                authorization);

        validateRange(from, to);

        // Chuyển khoảng thời gian nghiệp vụ sang giờ lưu trữ.
        LocalDateTime storageFrom = businessTime.toStorageTime(from);

        LocalDateTime storageTo = businessTime.toStorageTime(to);

        List<EmployeeCommission> commissions = commissionRepository
                .findByProviderIdAndCompletedAtGreaterThanEqualAndCompletedAtLessThanOrderByCompletedAtDesc(
                        providerId,
                        storageFrom,
                        storageTo);

        // Phân nhóm hoa hồng theo từng nhân viên.
        Map<Long, List<EmployeeCommission>> byEmployee = commissions.stream()
                .collect(
                        Collectors.groupingBy(
                                EmployeeCommission::getEmployeeId));

        List<PayrollOverviewResponseDTO.Row> rows = new ArrayList<>();

        for (ProviderEmployee employee : providerEmployeeRepository
                .findByProvider_ProfileId(providerId)) {

            List<EmployeeCommission> list = byEmployee.getOrDefault(
                    employee.getEmployeeId(),
                    List.of());

            boolean deleted = "DELETED".equals(employee.getWorkStatus());

            // Nhân viên đã xóa chỉ hiển thị nếu còn hoa hồng trong kỳ.
            if (deleted && list.isEmpty()) {
                continue;
            }

            rows.add(
                    PayrollOverviewResponseDTO.Row.builder()
                            .employeeId(employee.getEmployeeId())
                            .employeeName(employee.getDisplayName())
                            .avatarUrl(resolveAvatarUrl(employee))
                            .commissionRate(employee.getCommissionRate())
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
                            .build());
        }

        // Sắp xếp nhân viên theo tổng hoa hồng giảm dần.
        rows.sort(
                Comparator.comparing(
                        PayrollOverviewResponseDTO.Row::getTotalCommission).reversed());

        // Trả khoảng thời gian theo kỳ nghiệp vụ ban đầu.
        return PayrollOverviewResponseDTO.builder()
                .from(from)
                .to(to)
                .totalOrders((long) commissions.size())
                .totalCommission(
                        sum(
                                commissions,
                                EmployeeCommission::getCommissionAmount))
                .totalUnpaid(
                        sumByStatus(
                                commissions,
                                CommissionPayStatus.UNPAID))
                .totalPaid(
                        sumByStatus(
                                commissions,
                                CommissionPayStatus.PAID))
                .rows(rows)
                .build();
    }

    // ============================================================
    // CHI TIẾT BẢNG LƯƠNG NHÂN VIÊN
    // ============================================================

    // Lấy chi tiết hoa hồng của một nhân viên trong kỳ.
    @Transactional(readOnly = true)
    public PayrollEmployeeDetailResponseDTO getEmployeeDetail(
            Long providerId,
            Long employeeId,
            LocalDateTime from,
            LocalDateTime to,
            String authorization) {

        accessService.verifyOwnership(
                providerId,
                authorization);

        validateRange(from, to);

        ProviderEmployee employee = findEmployeeOfProvider(
                providerId,
                employeeId);

        // Chuyển khoảng thời gian sang múi giờ lưu trữ.
        LocalDateTime storageFrom = businessTime.toStorageTime(from);

        LocalDateTime storageTo = businessTime.toStorageTime(to);

        List<EmployeeCommission> list = commissionRepository
                .findByProviderIdAndEmployeeIdAndCompletedAtGreaterThanEqualAndCompletedAtLessThanOrderByCompletedAtDesc(
                        providerId,
                        employeeId,
                        storageFrom,
                        storageTo);

        // Giữ timestamp hệ thống khi trả dữ liệu cho frontend.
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
    // ĐÁNH DẤU ĐÃ TRẢ LƯƠNG
    // ============================================================

    // Đánh dấu các khoản hoa hồng chưa trả trong kỳ đã được thanh toán.
    @Transactional
    public PayrollPayResultDTO markPaid(
            Long providerId,
            Long employeeId,
            LocalDateTime from,
            LocalDateTime to,
            String authorization) {

        accessService.verifyOwnership(
                providerId,
                authorization);

        validateRange(from, to);

        ProviderEmployee employee = findEmployeeOfProvider(
                providerId,
                employeeId);

        // Sử dụng cùng khoảng truy vấn với bảng lương và chi tiết.
        LocalDateTime storageFrom = businessTime.toStorageTime(from);

        LocalDateTime storageTo = businessTime.toStorageTime(to);

        // Chỉ lấy các khoản hoa hồng chưa thanh toán trong kỳ.
        List<EmployeeCommission> unpaid = commissionRepository
                .findByProviderIdAndEmployeeIdAndCompletedAtGreaterThanEqualAndCompletedAtLessThanOrderByCompletedAtDesc(
                        providerId,
                        employeeId,
                        storageFrom,
                        storageTo)
                .stream()
                .filter(commission -> commission.getPayStatus() == CommissionPayStatus.UNPAID)
                .toList();

        // Ghi nhận thời điểm trả lương theo múi giờ lưu trữ.
        LocalDateTime now = businessTime.storageNow();

        for (EmployeeCommission commission : unpaid) {

            commission.setPayStatus(
                    CommissionPayStatus.PAID);

            commission.setPaidAt(now);
        }

        commissionRepository.saveAll(unpaid);

        BigDecimal paidTotal = sum(
                unpaid,
                EmployeeCommission::getCommissionAmount);

        // Thông báo kỳ trả lương theo thời gian nghiệp vụ.
        payrollNotificationService.notifyEmployeePaid(
                employee,
                unpaid.size(),
                paidTotal,
                from,
                to);

        return PayrollPayResultDTO.builder()
                .employeeId(employeeId)
                .paidCount(unpaid.size())
                .paidAmount(paidTotal)
                .build();
    }

    // ============================================================
    // TỶ LỆ HOA HỒNG MẶC ĐỊNH
    // ============================================================

    // Lấy tỷ lệ hoa hồng mặc định của nhà cung cấp.
    @Transactional(readOnly = true)
    public DefaultCommissionRateDTO getDefaultRate(
            Long providerId,
            String authorization) {

        ProviderProfile provider = accessService.verifyOwnership(
                providerId,
                authorization);

        return new DefaultCommissionRateDTO(
                provider.getDefaultCommissionRate() != null
                        ? provider.getDefaultCommissionRate()
                        : new BigDecimal("10.00"));
    }

    // Cập nhật tỷ lệ hoa hồng mặc định dành cho nhân viên mới.
    @Transactional
    public DefaultCommissionRateDTO updateDefaultRate(
            Long providerId,
            BigDecimal rate,
            String authorization) {

        ProviderProfile provider = accessService.verifyOwnership(
                providerId,
                authorization);

        if (rate == null
                || rate.compareTo(BigDecimal.ZERO) < 0
                || rate.compareTo(new BigDecimal("100")) > 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Tỷ lệ hoa hồng phải từ 0 đến 100");
        }

        provider.setDefaultCommissionRate(
                rate.setScale(
                        2,
                        RoundingMode.HALF_UP));

        providerProfileRepository.save(provider);

        return new DefaultCommissionRateDTO(
                provider.getDefaultCommissionRate());
    }

    // ============================================================
    // THÔNG TIN NHÂN VIÊN
    // ============================================================

    // Lấy ảnh riêng của nhân viên hoặc ảnh tài khoản thay thế.
    private String resolveAvatarUrl(
            ProviderEmployee employee) {

        String avatarUrl = employee.getAvatarUrl();

        if (avatarUrl != null && !avatarUrl.isBlank()) {
            return avatarUrl;
        }

        try {

            AuthUserInfoDTO user = authClient.getUserInfoById(
                    employee.getUserId());

            return user != null
                    ? user.getAvatarUrl()
                    : null;

        } catch (Exception exception) {

            // Không lấy được ảnh không làm gián đoạn bảng lương.
            return null;
        }
    }

    // Kiểm tra nhân viên có thuộc nhà cung cấp hay không.
    private ProviderEmployee findEmployeeOfProvider(
            Long providerId,
            Long employeeId) {

        ProviderEmployee employee = providerEmployeeRepository.findById(employeeId)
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
