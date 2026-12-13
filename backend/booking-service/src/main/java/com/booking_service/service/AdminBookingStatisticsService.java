package com.booking_service.service;

import java.time.DayOfWeek;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.config.BusinessTime;
import com.booking_service.dto.AdminBookingCountRowDTO;
import com.booking_service.dto.AdminBookingStatisticsDTO;
import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminBookingStatisticsService {

    private final BookingRepository bookingRepository;
    private final BusinessTime businessTime;

    // Thống kê đơn dịch vụ theo ngày nghiệp vụ.
    @Transactional(readOnly = true)
    public AdminBookingStatisticsDTO getStatistics(
            String period) {

        AdminPeriod adminPeriod = AdminPeriod.from(period);

        if (adminPeriod == AdminPeriod.ALL) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "period chỉ nhận WEEK, MONTH hoặc YEAR");
        }

        // Xác định khoảng thống kê theo giờ Việt Nam.
        LocalDate today = businessTime.today();

        LocalDateTime start = adminPeriod.start(today);
        LocalDateTime end = adminPeriod.end(today);

        // Chuyển khoảng thống kê sang múi giờ lưu trữ.
        LocalDateTime storageStart = businessTime.toStorageTime(start);

        LocalDateTime storageEnd = businessTime.toStorageTime(end);

        // Độ lệch giữa múi giờ nghiệp vụ và múi giờ lưu trữ.
        long offsetSeconds = Duration.between(
                storageStart,
                start).getSeconds();

        boolean byMonth = adminPeriod == AdminPeriod.YEAR;

        // Xác định số cột thống kê trong kỳ.
        int bucketCount = byMonth
                ? 12
                : (int) ChronoUnit.DAYS.between(
                        start.toLocalDate(),
                        end.toLocalDate());

        long[] total = new long[bucketCount];
        long[] completed = new long[bucketCount];
        long[] cancelled = new long[bucketCount];

        // Truy vấn dữ liệu và phân nhóm theo ngày nghiệp vụ.
        List<AdminBookingCountRowDTO> rows = byMonth
                ? bookingRepository.summarizeAdminBookingsByMonth(
                        storageStart,
                        storageEnd,
                        offsetSeconds)
                : bookingRepository.summarizeAdminBookingsByDay(
                        storageStart,
                        storageEnd,
                        offsetSeconds);

        for (AdminBookingCountRowDTO row : rows) {

            int index = row.getBucketIndex();

            if (index < 0 || index >= bucketCount) {
                continue;
            }

            total[index] = row.getTotalCount();
            completed[index] = row.getCompletedCount();
            cancelled[index] = row.getCancelledCount();
        }

        // Tổng hợp dữ liệu biểu đồ.
        List<AdminBookingStatisticsDTO.Point> points = new ArrayList<>();

        long sumTotal = 0;
        long sumCompleted = 0;
        long sumCancelled = 0;

        for (int i = 0; i < bucketCount; i++) {

            points.add(
                    new AdminBookingStatisticsDTO.Point(
                            label(adminPeriod, start, i),
                            total[i],
                            completed[i],
                            cancelled[i]));

            sumTotal += total[i];
            sumCompleted += completed[i];
            sumCancelled += cancelled[i];
        }

        // Tính tỷ lệ đơn dịch vụ bị hủy.
        double cancelRate = sumTotal == 0
                ? 0
                : Math.round(
                        sumCancelled * 1000.0 / sumTotal) / 10.0;

        // Xác định các mốc đầu ngày theo múi giờ lưu trữ.
        LocalDateTime todayStart = businessTime.startOfDayStorage(today);

        LocalDateTime tomorrowStart = businessTime.startOfDayStorage(
                today.plusDays(1));

        LocalDateTime yesterdayStart = businessTime.startOfDayStorage(
                today.minusDays(1));

        // Đếm số đơn được tạo trong ngày nghiệp vụ hiện tại.
        long todayCount = bookingRepository
                .countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                        todayStart,
                        tomorrowStart);

        // Đếm số đơn được tạo trong ngày nghiệp vụ hôm qua.
        long yesterdayCount = bookingRepository
                .countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                        yesterdayStart,
                        todayStart);

        // Trả kết quả theo ngày nghiệp vụ.
        return new AdminBookingStatisticsDTO(
                adminPeriod.name(),
                start.toLocalDate(),
                end.toLocalDate().minusDays(1),
                sumTotal,
                sumCompleted,
                sumCancelled,
                cancelRate,
                todayCount,
                yesterdayCount,
                points);
    }

    // Tạo nhãn hiển thị tương ứng với kỳ thống kê.
    private String label(
            AdminPeriod period,
            LocalDateTime start,
            int index) {

        return switch (period) {

            case WEEK -> {
                DayOfWeek day = start.toLocalDate()
                        .plusDays(index)
                        .getDayOfWeek();

                yield day == DayOfWeek.SUNDAY
                        ? "CN"
                        : "T" + (day.getValue() + 1);
            }

            case MONTH -> String.valueOf(index + 1);

            case YEAR -> "T" + (index + 1);

            default -> "";
        };
    }
}
