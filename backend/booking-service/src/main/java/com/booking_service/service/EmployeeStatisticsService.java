
package com.booking_service.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.client.ProviderClient;
import com.booking_service.config.BusinessTime;
import com.booking_service.dto.EmployeeStatisticsDTO;
import com.booking_service.dto.EmployeeStatisticsRowDTO;
import com.booking_service.dto.ProviderProfileResponseDTO;
import com.booking_service.entity.BookingStatus;
import com.booking_service.repository.BookingAssignmentRepository;

import feign.FeignException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmployeeStatisticsService {

    private final BookingAssignmentRepository assignmentRepository;
    private final ProviderClient providerClient;
    private final BusinessTime businessTime;

    // ============================================================
    // THỐNG KÊ HIỆU SUẤT NHÂN VIÊN
    // ============================================================

    // Tổng hợp số đơn phân công và số đơn hoàn thành của nhân viên.
    @Transactional(readOnly = true)
    public List<EmployeeStatisticsDTO> getEmployeeStatistics(
            Long providerId,
            Long currentUserId,
            LocalDateTime from,
            LocalDateTime to) {

        validateRequest(providerId, from, to);

        // Kiểm tra quyền quản lý nhà cung cấp.
        validateProviderAccess(
                providerId,
                currentUserId);

        // Chuyển khoảng thống kê nghiệp vụ sang giờ lưu trữ.
        LocalDateTime storageFrom = businessTime.toStorageTime(from);

        LocalDateTime storageTo = businessTime.toStorageTime(to);

        Map<Long, EmployeeStatisticsDTO> result = new HashMap<>();

        // Tổng hợp số đơn được phân công trong kỳ.
        List<EmployeeStatisticsRowDTO> assigned = assignmentRepository.summarizeEmployeeAssignments(
                providerId,
                storageFrom,
                storageTo);

        for (EmployeeStatisticsRowDTO row : assigned) {

            EmployeeStatisticsDTO statistics = result.computeIfAbsent(
                    row.getEmployeeId(),
                    this::newStatistics);

            statistics.setAssignedBookings(
                    row.getBookingCount());
        }

        // Tổng hợp số đơn hoàn thành trong kỳ.
        List<EmployeeStatisticsRowDTO> completed = assignmentRepository.summarizeEmployeeCompletedBookings(
                providerId,
                BookingStatus.COMPLETED,
                storageFrom,
                storageTo);

        for (EmployeeStatisticsRowDTO row : completed) {

            EmployeeStatisticsDTO statistics = result.computeIfAbsent(
                    row.getEmployeeId(),
                    this::newStatistics);

            statistics.setCompletedBookings(
                    row.getBookingCount());

            statistics.setCompletedBookingValue(
                    row.getBookingValue() != null
                            ? row.getBookingValue()
                            : BigDecimal.ZERO);
        }

        // Sắp xếp theo số đơn hoàn thành giảm dần.
        return result.values()
                .stream()
                .sorted((first, second) -> {

                    int compare = Long.compare(
                            second.getCompletedBookings(),
                            first.getCompletedBookings());

                    if (compare != 0) {
                        return compare;
                    }

                    return first.getEmployeeId()
                            .compareTo(second.getEmployeeId());
                })
                .toList();
    }

    // ============================================================
    // KIỂM TRA THAM SỐ
    // ============================================================

    // Kiểm tra nhà cung cấp và khoảng thời gian thống kê.
    private void validateRequest(
            Long providerId,
            LocalDateTime from,
            LocalDateTime to) {

        if (providerId == null || providerId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Provider ID không hợp lệ");
        }

        if (from == null
                || to == null
                || !from.isBefore(to)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Khoảng thời gian thống kê không hợp lệ");
        }
    }

    // ============================================================
    // KIỂM TRA QUYỀN NHÀ CUNG CẤP
    // ============================================================

    // Chỉ cho phép chủ nhà cung cấp tổ chức xem thống kê.
    private void validateProviderAccess(
            Long providerId,
            Long currentUserId) {

        if (currentUserId == null) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập để xem thống kê");
        }

        ProviderProfileResponseDTO provider;

        try {

            provider = providerClient.getProvider(providerId);

        } catch (FeignException.NotFound exception) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy nhà cung cấp");

        } catch (FeignException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Không thể kiểm tra thông tin nhà cung cấp");
        }

        if (provider == null
                || provider.getProfileId() == null
                || !providerId.equals(provider.getProfileId())) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy nhà cung cấp");
        }

        if (!currentUserId.equals(provider.getUserId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn không có quyền xem thống kê của nhà cung cấp này");
        }

        if (!"ORGANIZATION".equalsIgnoreCase(
                provider.getProviderType())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Chức năng chỉ dành cho nhà cung cấp tập thể");
        }
    }

    // ============================================================
    // KHỞI TẠO DỮ LIỆU THỐNG KÊ
    // ============================================================

    // Khởi tạo thống kê mặc định cho nhân viên.
    private EmployeeStatisticsDTO newStatistics(
            Long employeeId) {

        return EmployeeStatisticsDTO.builder()
                .employeeId(employeeId)
                .assignedBookings(0L)
                .completedBookings(0L)
                .completedBookingValue(BigDecimal.ZERO)
                .build();
    }
}
