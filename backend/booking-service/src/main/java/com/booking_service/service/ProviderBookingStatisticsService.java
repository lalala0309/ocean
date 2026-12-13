
package com.booking_service.service;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.booking_service.config.BusinessTime;
import com.booking_service.dto.BookingChartRowDTO;
import com.booking_service.dto.BookingValueSummaryDTO;
import com.booking_service.dto.ProviderBookingStatisticsDTO;
import com.booking_service.dto.ProviderRevenueChartDTO;
import com.booking_service.dto.ProviderRevenueChartPointDTO;
import com.booking_service.entity.BookingStatus;
import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderBookingStatisticsService {

    private static final DateTimeFormatter DAY_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private static final DateTimeFormatter MONTH_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM");

    private final BookingRepository bookingRepository;
    private final BusinessTime businessTime;

    // ============================================================
    // THỐNG KÊ TỔNG QUAN NHÀ CUNG CẤP
    // ============================================================

    // Tổng hợp số đơn hoàn thành và giá trị dịch vụ trong kỳ.
    @Transactional(readOnly = true)
    public ProviderBookingStatisticsDTO getStatistics(
            Long providerId,
            LocalDateTime from,
            LocalDateTime to) {

        validateRequest(providerId, from, to);

        // Chuyển khoảng thời gian nghiệp vụ sang giờ lưu trữ.
        LocalDateTime storageFrom = businessTime.toStorageTime(from);

        LocalDateTime storageTo = businessTime.toStorageTime(to);

        BookingValueSummaryDTO summary = bookingRepository.findCompletedBookingSummary(
                providerId,
                BookingStatus.COMPLETED,
                storageFrom,
                storageTo);

        return ProviderBookingStatisticsDTO.builder()
                .providerId(providerId)
                .from(from)
                .to(to)
                .completedBookings(
                        summary.bookingCount() != null
                                ? summary.bookingCount()
                                : 0L)
                .completedBookingValue(
                        summary.bookingValue() != null
                                ? summary.bookingValue()
                                : BigDecimal.ZERO)
                .build();
    }

    // ============================================================
    // BIỂU ĐỒ GIÁ TRỊ ĐƠN DỊCH VỤ
    // ============================================================

    // Thống kê giá trị đơn hoàn thành theo ngày hoặc tháng.
    @Transactional(readOnly = true)
    public ProviderRevenueChartDTO getRevenueChart(
            Long providerId,
            LocalDateTime from,
            LocalDateTime to,
            String groupBy) {

        validateRequest(providerId, from, to);

        String grouping = normalizeGroupBy(groupBy);

        // Khởi tạo các mốc biểu đồ theo ngày nghiệp vụ.
        Map<String, ProviderRevenueChartPointDTO> points = "DAY".equals(grouping)
                ? createDailyPoints(from, to)
                : createMonthlyPoints(from, to);

        // Chuyển khoảng truy vấn sang múi giờ lưu trữ.
        LocalDateTime storageFrom = businessTime.toStorageTime(from);

        LocalDateTime storageTo = businessTime.toStorageTime(to);

        // Độ lệch giữa múi giờ nghiệp vụ và múi giờ lưu trữ.
        long offsetSeconds = Duration.between(
                storageFrom,
                from).getSeconds();

        // Phân nhóm dữ liệu theo múi giờ nghiệp vụ.
        List<BookingChartRowDTO> rows = "DAY".equals(grouping)
                ? bookingRepository.findProviderDailyRevenue(
                        providerId,
                        storageFrom,
                        storageTo,
                        offsetSeconds)
                : bookingRepository.findProviderMonthlyRevenue(
                        providerId,
                        storageFrom,
                        storageTo,
                        offsetSeconds);

        // Cập nhật dữ liệu thực tế vào các mốc biểu đồ.
        for (BookingChartRowDTO row : rows) {

            ProviderRevenueChartPointDTO point = points.get(row.getPeriod());

            if (point == null) {
                continue;
            }

            point.setCompletedBookings(
                    row.getBookingCount());

            point.setCompletedBookingValue(
                    row.getBookingValue() != null
                            ? row.getBookingValue()
                            : BigDecimal.ZERO);
        }

        return ProviderRevenueChartDTO.builder()
                .providerId(providerId)
                .from(from)
                .to(to)
                .groupBy(grouping)
                .points(new ArrayList<>(points.values()))
                .build();
    }

    // ============================================================
    // KHỞI TẠO DỮ LIỆU BIỂU ĐỒ
    // ============================================================

    // Khởi tạo đầy đủ các ngày, bao gồm ngày không phát sinh đơn.
    private Map<String, ProviderRevenueChartPointDTO> createDailyPoints(
            LocalDateTime from,
            LocalDateTime to) {

        LocalDate cursor = from.toLocalDate();

        LocalDate lastDate = to.minusNanos(1).toLocalDate();

        if (ChronoUnit.DAYS.between(cursor, lastDate) > 366) {

            throw new IllegalArgumentException(
                    "Thống kê theo ngày chỉ hỗ trợ tối đa 367 ngày");
        }

        Map<String, ProviderRevenueChartPointDTO> points = new LinkedHashMap<>();

        while (!cursor.isAfter(lastDate)) {

            String period = cursor.format(DAY_FORMAT);

            points.put(period, newPoint(period));

            cursor = cursor.plusDays(1);
        }

        return points;
    }

    // Khởi tạo đầy đủ các tháng trong khoảng thống kê.
    private Map<String, ProviderRevenueChartPointDTO> createMonthlyPoints(
            LocalDateTime from,
            LocalDateTime to) {

        YearMonth cursor = YearMonth.from(from);

        YearMonth lastMonth = YearMonth.from(to.minusNanos(1));

        if (ChronoUnit.MONTHS.between(cursor, lastMonth) > 60) {

            throw new IllegalArgumentException(
                    "Thống kê theo tháng chỉ hỗ trợ tối đa 61 tháng");
        }

        Map<String, ProviderRevenueChartPointDTO> points = new LinkedHashMap<>();

        while (!cursor.isAfter(lastMonth)) {

            String period = cursor.format(MONTH_FORMAT);

            points.put(period, newPoint(period));

            cursor = cursor.plusMonths(1);
        }

        return points;
    }

    // Khởi tạo điểm biểu đồ với giá trị mặc định.
    private ProviderRevenueChartPointDTO newPoint(
            String period) {

        return ProviderRevenueChartPointDTO.builder()
                .period(period)
                .completedBookings(0L)
                .completedBookingValue(BigDecimal.ZERO)
                .build();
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

            throw new IllegalArgumentException(
                    "Provider ID không hợp lệ");
        }

        if (from == null
                || to == null
                || !from.isBefore(to)) {

            throw new IllegalArgumentException(
                    "Khoảng thời gian thống kê không hợp lệ");
        }
    }

    // Chuẩn hóa phương thức phân nhóm biểu đồ.
    private String normalizeGroupBy(String groupBy) {

        if (groupBy == null
                || (!groupBy.equalsIgnoreCase("DAY")
                        && !groupBy.equalsIgnoreCase("MONTH"))) {

            throw new IllegalArgumentException(
                    "groupBy chỉ hỗ trợ DAY hoặc MONTH");
        }

        return groupBy.toUpperCase(Locale.ROOT);
    }
}
