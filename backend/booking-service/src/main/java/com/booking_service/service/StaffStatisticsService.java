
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
import com.booking_service.entity.BookingStatus;
import com.booking_service.repository.BookingAssignmentRepository;
import com.booking_service.dto.BookingValueSummaryDTO;
import com.booking_service.dto.BookingChartRowDTO;
import com.booking_service.dto.StaffBookingHistoryRowDTO;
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
                LocalDateTime to
        ) {

        validateRequest(
                staffUserId,
                from,
                to
        );

        long assignedBookings =
                assignmentRepository.countStaffAssignedBookings(
                        staffUserId,
                        from,
                        to
                );

        BookingValueSummaryDTO completed =
                assignmentRepository
                        .summarizeStaffCompletedBookings(
                                staffUserId,
                                BookingStatus.COMPLETED,
                                from,
                                to
                        );

        return StaffStatisticsResponseDTO.builder()
                .assignedBookings(assignedBookings)
                .completedBookings(
                        completed.bookingCount() != null
                                ? completed.bookingCount()
                                : 0L
                )
                .completedServiceValue(
                        completed.bookingValue() != null
                                ? completed.bookingValue()
                                : BigDecimal.ZERO
                )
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

        List<BookingChartRowDTO> completed =
                "DAY".equals(grouping)
                        ? assignmentRepository.findStaffDailyChart(
                                staffUserId,
                                from,
                                to
                        )
                        : assignmentRepository.findStaffMonthlyChart(
                                staffUserId,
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

        for (BookingChartRowDTO row : completed) {

                StaffStatisticsChartPointDTO point =
                        points.get(row.getPeriod());

                if (point == null) {
                        continue;
                }

                point.setCompletedBookings(
                        row.getBookingCount()
                );

                point.setCompletedServiceValue(
                        row.getBookingValue() != null
                                ? row.getBookingValue()
                                : BigDecimal.ZERO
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
                LocalDateTime to
        ) {

        validateRequest(
                staffUserId,
                from,
                to
        );

        List<StaffBookingHistoryRowDTO> completed =
                assignmentRepository.findStaffHistoryRows(
                        staffUserId,
                        BookingStatus.COMPLETED,
                        from,
                        to
                );

        return completed.stream()
                .map(row ->
                        StaffStatisticsHistoryDTO.builder()
                                .bookingId(row.bookingId())
                                .serviceName(row.serviceName())
                                .packageName(row.packageName())
                                .customerName(row.customerName())
                                .completedAt(row.completedAt())
                                .completedServiceValue(
                                        row.finalPrice() != null
                                                ? row.finalPrice()
                                                : BigDecimal.ZERO
                                )
                                .bookingStatus(
                                        row.status().name()
                                )
                                .build()
                )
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
