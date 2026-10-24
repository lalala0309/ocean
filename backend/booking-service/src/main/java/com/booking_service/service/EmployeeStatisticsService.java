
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
import com.booking_service.dto.EmployeeStatisticsDTO;
import com.booking_service.dto.ProviderProfileResponseDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingStatus;
import com.booking_service.repository.BookingAssignmentRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class EmployeeStatisticsService {

    private final BookingAssignmentRepository assignmentRepository;
    private final ProviderClient providerClient;

    // =====================================================
    // THỐNG KÊ HIỆU SUẤT NHÂN VIÊN
    // =====================================================

    @Transactional(readOnly = true)
    public List<EmployeeStatisticsDTO> getEmployeeStatistics(
            Long providerId,
            Long currentUserId,
            LocalDateTime from,
            LocalDateTime to) {

        // 1. Kiểm tra tham số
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

        // 2. Kiểm tra quyền sở hữu Provider
        validateProviderAccess(
                providerId,
                currentUserId);

        Map<Long, EmployeeStatisticsDTO> result = new HashMap<>();

        // =================================================
        // 3. ĐƠN ĐƯỢC PHÂN CÔNG TRONG KỲ
        // =================================================

        List<BookingAssignment> assigned =
                assignmentRepository.findAssignmentsForStatistics(
                        providerId,
                        from,
                        to);

        for (BookingAssignment assignment : assigned) {

            Long employeeId = assignment.getEmployeeId();

            EmployeeStatisticsDTO dto = result.computeIfAbsent(
                    employeeId,
                    this::newStatistics);

            dto.setAssignedBookings(
                    dto.getAssignedBookings() + 1L);
        }

        // =================================================
        // 4. ĐƠN HOÀN THÀNH TRONG KỲ
        // =================================================

        List<BookingAssignment> completed =
                assignmentRepository.findCompletedAssignmentsForStatistics(
                        providerId,
                        BookingStatus.COMPLETED,
                        from,
                        to);

        for (BookingAssignment assignment : completed) {

            Long employeeId = assignment.getEmployeeId();
            Booking booking = assignment.getBooking();

            EmployeeStatisticsDTO dto = result.computeIfAbsent(
                    employeeId,
                    this::newStatistics);

            dto.setCompletedBookings(
                    dto.getCompletedBookings() + 1L);

            BigDecimal value =
                    booking.getTotalPrice() != null
                            ? booking.getTotalPrice()
                            : BigDecimal.ZERO;

            dto.setCompletedBookingValue(
                    dto.getCompletedBookingValue().add(value));
        }

        // =================================================
        // 5. SẮP XẾP THEO SỐ ĐƠN HOÀN THÀNH
        // =================================================

        return result.values()
                .stream()
                .sorted((a, b) -> {

                    int compare = Long.compare(
                            b.getCompletedBookings(),
                            a.getCompletedBookings());

                    if (compare != 0) {
                        return compare;
                    }

                    return a.getEmployeeId()
                            .compareTo(b.getEmployeeId());
                })
                .toList();
    }

    // =====================================================
    // KIỂM TRA QUYỀN PROVIDER TẬP THỂ
    // =====================================================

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
        } catch (feign.FeignException.NotFound exception) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Không tìm thấy nhà cung cấp");
        } catch (feign.FeignException exception) {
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

    // =====================================================
    // KHỞI TẠO THỐNG KÊ MẶC ĐỊNH
    // =====================================================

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
