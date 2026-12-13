
package com.booking_service.service;

import java.math.BigDecimal;
import java.time.Duration;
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

import com.booking_service.config.BusinessTime;
import com.booking_service.dto.BookingChartRowDTO;
import com.booking_service.dto.BookingValueSummaryDTO;
import com.booking_service.dto.StaffBookingHistoryRowDTO;
import com.booking_service.dto.StaffStatisticsChartPointDTO;
import com.booking_service.dto.StaffStatisticsChartResponseDTO;
import com.booking_service.dto.StaffStatisticsHistoryDTO;
import com.booking_service.dto.StaffStatisticsResponseDTO;
import com.booking_service.entity.BookingStatus;
import com.booking_service.repository.BookingAssignmentRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class StaffStatisticsService {

    private final BookingAssignmentRepository assignmentRepository;
    private final BusinessTime businessTime;

    // ============================================================
    // THỐNG KÊ TỔNG QUAN NHÂN VIÊN
    // ============================================================

    // Thống kê số đơn được phân công và số đơn đã hoàn thành.
    @Transactional(readOnly = true)
    public StaffStatisticsResponseDTO getStatistics(
            Long staffUserId,
            LocalDateTime from,
            LocalDateTime to) {

        validateRequest(staffUserId, from, to);

        // Chuyển khoảng thời gian nghiệp vụ sang giờ lưu trữ.
        LocalDateTime storageFrom = businessTime.toStorageTime(from);

        LocalDateTime storageTo = businessTime.toStorageTime(to);

        long assignedBookings = assignmentRepository.countStaffAssignedBookings(
                staffUserId,
                storageFrom,
                storageTo);

        BookingValueSummaryDTO completed = assignmentRepository.summarizeStaffCompletedBookings(
                staffUserId,
                BookingStatus.COMPLETED,
                storageFrom,
                storageTo);

        return StaffStatisticsResponseDTO.builder()
                .assignedBookings(assignedBookings)
                .completedBookings(
                        completed.bookingCount() != null
                                ? completed.bookingCount()
                                : 0L)
                .completedServiceValue(
                        completed.bookingValue() != null
                                ? completed.bookingValue()
                                : BigDecimal.ZERO)
                .build();
    }

    // ============================================================
    // BIỂU ĐỒ THỐNG KÊ NHÂN VIÊN
    // ============================================================

    // Thống kê đơn hoàn thành theo ngày hoặc tháng nghiệp vụ.
    @Transactional(readOnly = true)
    public StaffStatisticsChartResponseDTO getChart(
            Long staffUserId,
            LocalDateTime from,
            LocalDateTime to,
            String groupBy) {

        validateRequest(staffUserId, from, to);

        String grouping = normalizeGroupBy(groupBy);

        if (from.plusYears(5).isBefore(to)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Khoảng thời gian biểu đồ không được vượt quá 5 năm");
        }

        // Xác định khoảng thời gian truy vấn theo giờ lưu trữ.
        LocalDateTime storageFrom = businessTime.toStorageTime(from);

        LocalDateTime storageTo = businessTime.toStorageTime(to);

        // Độ lệch dùng để phân nhóm dữ liệu theo giờ nghiệp vụ.
        long offsetSeconds = Duration.between(
                storageFrom,
                from).getSeconds();

        List<BookingChartRowDTO> completed = "DAY".equals(grouping)
                ? assignmentRepository.findStaffDailyChart(
                        staffUserId,
                        storageFrom,
                        storageTo,
                        offsetSeconds)
                : assignmentRepository.findStaffMonthlyChart(
                        staffUserId,
                        storageFrom,
                        storageTo,
                        offsetSeconds);

        // Khởi tạo các mốc biểu đồ theo ngày nghiệp vụ.
        Map<String, StaffStatisticsChartPointDTO> points = "DAY".equals(grouping)
                ? createDailyPoints(from, to)
                : createMonthlyPoints(from, to);

        // Cập nhật số đơn và giá trị dịch vụ hoàn thành.
        for (BookingChartRowDTO row : completed) {

            StaffStatisticsChartPointDTO point = points.get(row.getPeriod());

            if (point == null) {
                continue;
            }

            point.setCompletedBookings(
                    row.getBookingCount());

            point.setCompletedServiceValue(
                    row.getBookingValue() != null
                            ? row.getBookingValue()
                            : BigDecimal.ZERO);
        }

        return StaffStatisticsChartResponseDTO.builder()
                .groupBy(grouping)
                .points(new ArrayList<>(points.values()))
                .build();
    }

    // ============================================================
    // LỊCH SỬ ĐƠN DỊCH VỤ HOÀN THÀNH
    // ============================================================

    // Lấy lịch sử đơn hoàn thành trong khoảng thời gian nghiệp vụ.
    @Transactional(readOnly = true)
    public List<StaffStatisticsHistoryDTO> getHistory(
            Long staffUserId,
            LocalDateTime from,
            LocalDateTime to) {

        validateRequest(staffUserId, from, to);

        LocalDateTime storageFrom = businessTime.toStorageTime(from);

        LocalDateTime storageTo = businessTime.toStorageTime(to);

        List<StaffBookingHistoryRowDTO> completed = assignmentRepository.findStaffHistoryRows(
                staffUserId,
                BookingStatus.COMPLETED,
                storageFrom,
                storageTo);

        // Giữ timestamp hệ thống theo quy ước lưu trữ khi trả API.
        return completed.stream()
                .map(row -> StaffStatisticsHistoryDTO.builder()
                        .bookingId(row.bookingId())
                        .serviceName(row.serviceName())
                        .packageName(row.packageName())
                        .customerName(row.customerName())
                        .completedAt(row.completedAt())
                        .completedServiceValue(
                                row.finalPrice() != null
                                        ? row.finalPrice()
                                        : BigDecimal.ZERO)
                        .bookingStatus(
                                row.status().name())
                        .build())
                .toList();
    }

    // ============================================================
    // KHỞI TẠO DỮ LIỆU BIỂU ĐỒ
    // ============================================================

    // Khởi tạo các ngày trong khoảng thống kê.
    private Map<String, StaffStatisticsChartPointDTO> createDailyPoints(
            LocalDateTime from,
            LocalDateTime to) {

        Map<String, StaffStatisticsChartPointDTO> points = new LinkedHashMap<>();

        LocalDate current = from.toLocalDate();

        LocalDate end = to.minusNanos(1).toLocalDate();

        while (!current.isAfter(end)) {

            String period = current.toString();

            points.put(period, newPoint(period));

            current = current.plusDays(1);
        }

        return points;
    }

    // Khởi tạo các tháng trong khoảng thống kê.
    private Map<String, StaffStatisticsChartPointDTO> createMonthlyPoints(
            LocalDateTime from,
            LocalDateTime to) {

        Map<String, StaffStatisticsChartPointDTO> points = new LinkedHashMap<>();

        YearMonth current = YearMonth.from(from);

        YearMonth end = YearMonth.from(to.minusNanos(1));

        while (!current.isAfter(end)) {

            String period = current.toString();

            points.put(period, newPoint(period));

            current = current.plusMonths(1);
        }

        return points;
    }

    // Khởi tạo điểm biểu đồ mặc định.
    private StaffStatisticsChartPointDTO newPoint(
            String period) {

        return StaffStatisticsChartPointDTO.builder()
                .period(period)
                .completedBookings(0L)
                .completedServiceValue(BigDecimal.ZERO)
                .build();
    }

    // ============================================================
    // KIỂM TRA THAM SỐ
    // ============================================================

    // Kiểm tra tài khoản nhân viên và khoảng thời gian thống kê.
    private void validateRequest(
            Long staffUserId,
            LocalDateTime from,
            LocalDateTime to) {

        if (staffUserId == null || staffUserId <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED,
                    "Vui lòng đăng nhập để xem thống kê");
        }

        if (from == null
                || to == null
                || !from.isBefore(to)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Khoảng thời gian thống kê không hợp lệ");
        }
    }

    // Chuẩn hóa phương thức phân nhóm biểu đồ.
    private String normalizeGroupBy(String groupBy) {

        String grouping = groupBy == null
                ? "DAY"
                : groupBy.trim().toUpperCase(Locale.ROOT);

        if (!"DAY".equals(grouping)
                && !"MONTH".equals(grouping)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "groupBy chỉ hỗ trợ DAY hoặc MONTH");
        }

        return grouping;
    }
}
