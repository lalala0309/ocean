
package com.booking_service.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.dto.StaffStatisticsResponseDTO;
import com.booking_service.dto.StaffStatisticsChartPointDTO;
import com.booking_service.dto.StaffStatisticsChartResponseDTO;
import com.booking_service.dto.StaffStatisticsHistoryDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingAssignment;
import com.booking_service.entity.BookingStatus;
import com.booking_service.repository.BookingAssignmentRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StaffStatisticsService {

    private final BookingAssignmentRepository assignmentRepository;

    // =====================================================
    // 1. THONG KE TONG QUAN STAFF
    // =====================================================

    @Transactional(readOnly = true)
    public StaffStatisticsResponseDTO getStatistics(
            Long staffUserId,
            LocalDateTime from,
            LocalDateTime to) {

        validateRequest(staffUserId, from, to);

        List<BookingAssignment> assigned =
                assignmentRepository.findStaffAssignmentsForStatistics(
                        staffUserId,
                        from,
                        to
                );

        List<BookingAssignment> completed =
                assignmentRepository.findStaffCompletedAssignmentsForStatistics(
                        staffUserId,
                        BookingStatus.COMPLETED,
                        from,
                        to
                );

        BigDecimal completedServiceValue = BigDecimal.ZERO;

        for (BookingAssignment assignment : completed) {

            Booking booking = assignment.getBooking();

            BigDecimal value = booking.getFinalPrice() != null
                    ? booking.getFinalPrice()
                    : BigDecimal.ZERO;

            completedServiceValue =
                    completedServiceValue.add(value);
        }

        return StaffStatisticsResponseDTO.builder()
                .assignedBookings((long) assigned.size())
                .completedBookings((long) completed.size())
                .completedServiceValue(completedServiceValue)
                .build();
    }

    // =====================================================
    // 2. BIEU DO THONG KE STAFF
    // =====================================================

    /**
     * DAY: Nhom theo ngay.
     * MONTH: Nhom theo thang.
     *
     * Khoang thoi gian [from, to).
     */
    @Transactional(readOnly = true)
    public StaffStatisticsChartResponseDTO getChart(
            Long staffUserId,
            LocalDateTime from,
            LocalDateTime to,
            String groupBy) {

        validateRequest(staffUserId, from, to);

        String grouping = groupBy == null
                ? "DAY"
                : groupBy.trim().toUpperCase(Locale.ROOT);

        if (!grouping.equals("DAY")
                && !grouping.equals("MONTH")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "groupBy chỉ hỗ trợ DAY hoặc MONTH"
            );
        }

        if (from.plusYears(5).isBefore(to)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Khoảng thời gian biểu đồ không được vượt quá 5 năm"
            );
        }

        List<BookingAssignment> completed =
                assignmentRepository.findStaffCompletedAssignmentsForStatistics(
                        staffUserId,
                        BookingStatus.COMPLETED,
                        from,
                        to
                );

        Map<String, StaffStatisticsChartPointDTO> points =
                new LinkedHashMap<>();

        if (grouping.equals("DAY")) {

            LocalDate current = from.toLocalDate();
            LocalDate end = to.minusNanos(1).toLocalDate();

            while (!current.isAfter(end)) {

                String period = current.toString();

                points.put(period, newPoint(period));

                current = current.plusDays(1);
            }

        } else {

            YearMonth current = YearMonth.from(from);
            YearMonth end = YearMonth.from(to.minusNanos(1));

            while (!current.isAfter(end)) {

                String period = current.toString();

                points.put(period, newPoint(period));

                current = current.plusMonths(1);
            }
        }

        for (BookingAssignment assignment : completed) {

            Booking booking = assignment.getBooking();

            if (booking.getCompletedAt() == null) {
                continue;
            }

            String period = grouping.equals("DAY")
                    ? booking.getCompletedAt()
                            .toLocalDate()
                            .toString()
                    : YearMonth.from(booking.getCompletedAt())
                            .toString();

            StaffStatisticsChartPointDTO point =
                    points.get(period);

            if (point == null) {
                continue;
            }

            point.setCompletedBookings(
                    point.getCompletedBookings() + 1L
            );

            BigDecimal value = booking.getFinalPrice() != null
                    ? booking.getFinalPrice()
                    : BigDecimal.ZERO;

            point.setCompletedServiceValue(
                    point.getCompletedServiceValue().add(value)
            );
        }

        return StaffStatisticsChartResponseDTO.builder()
                .groupBy(grouping)
                .points(new ArrayList<>(points.values()))
                .build();
    }

    // =====================================================
    // 3. LICH SU DON HOAN THANH STAFF
    // =====================================================

    @Transactional(readOnly = true)
    public List<StaffStatisticsHistoryDTO> getHistory(
            Long staffUserId,
            LocalDateTime from,
            LocalDateTime to) {

        validateRequest(staffUserId, from, to);

        List<BookingAssignment> completed =
                assignmentRepository.findStaffCompletedAssignmentsForStatistics(
                        staffUserId,
                        BookingStatus.COMPLETED,
                        from,
                        to
                );

        return completed.stream()
                .map(assignment -> {

                    Booking booking = assignment.getBooking();

                    BigDecimal value =
                            booking.getFinalPrice() != null
                                    ? booking.getFinalPrice()
                                    : BigDecimal.ZERO;

                    return StaffStatisticsHistoryDTO.builder()
                            .bookingId(booking.getBookingId())
                            .serviceName(booking.getServiceName())
                            .packageName(booking.getPackageName())
                            .customerName(booking.getCustomerName())
                            .completedAt(booking.getCompletedAt())
                            .completedServiceValue(value)
                            .bookingStatus(booking.getStatus().name())
                            .build();
                })
                .toList();
    }

    // =====================================================
    // 4. KHOI TAO DIEM BIEU DO
    // =====================================================

    private StaffStatisticsChartPointDTO newPoint(String period) {

        return StaffStatisticsChartPointDTO.builder()
                .period(period)
                .completedBookings(0L)
                .completedServiceValue(BigDecimal.ZERO)
                .build();
    }

    // =====================================================
    // 5. KIEM TRA THAM SO
    // =====================================================

    private void validateRequest(
            Long staffUserId,
            LocalDateTime from,
            LocalDateTime to) {

        if (staffUserId == null || staffUserId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập để xem thống kê"
            );
        }

        if (from == null || to == null || !from.isBefore(to)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Khoảng thời gian thống kê không hợp lệ"
            );
        }
    }
}
