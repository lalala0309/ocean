package com.booking_service.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.booking_service.dto.AdminBookingStatisticsDTO;
import com.booking_service.repository.BookingRepository;
import com.booking_service.dto.AdminBookingCountRowDTO;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminBookingStatisticsService {

    private final BookingRepository bookingRepository;

    @Transactional(readOnly = true)
    public AdminBookingStatisticsDTO getStatistics(String period) {

        AdminPeriod adminPeriod = AdminPeriod.from(period);

        if (adminPeriod == AdminPeriod.ALL) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "period chỉ nhận WEEK, MONTH hoặc YEAR");
        }

        LocalDate today = LocalDate.now();
        LocalDateTime start = adminPeriod.start(today);
        LocalDateTime end = adminPeriod.end(today);

        boolean byMonth = adminPeriod == AdminPeriod.YEAR;

        // Số cột: năm = 12 tháng; tuần/tháng = số ngày trong kỳ.
        int bucketCount = byMonth
                ? 12
                : (int) ChronoUnit.DAYS.between(
                        start.toLocalDate(), end.toLocalDate());

        long[] total = new long[bucketCount];
        long[] completed = new long[bucketCount];
        long[] cancelled = new long[bucketCount];

        List<AdminBookingCountRowDTO> rows =
                byMonth
                        ? bookingRepository.summarizeAdminBookingsByMonth(
                                start,
                                end
                        )
                        : bookingRepository.summarizeAdminBookingsByDay(
                                start,
                                end
                        );

        for (AdminBookingCountRowDTO row : rows) {

            int index = row.getBucketIndex();

            if (index < 0 || index >= bucketCount) {
                continue;
            }

            total[index] = row.getTotalCount();

            completed[index] = row.getCompletedCount();

            cancelled[index] = row.getCancelledCount();
        }

        List<AdminBookingStatisticsDTO.Point> points = new ArrayList<>();
        long sumTotal = 0;
        long sumCompleted = 0;
        long sumCancelled = 0;

        for (int i = 0; i < bucketCount; i++) {
            points.add(new AdminBookingStatisticsDTO.Point(
                    label(adminPeriod, start, i),
                    total[i], completed[i], cancelled[i]));

            sumTotal += total[i];
            sumCompleted += completed[i];
            sumCancelled += cancelled[i];
        }

        double cancelRate = sumTotal == 0
                ? 0
                : Math.round(sumCancelled * 1000.0 / sumTotal) / 10.0;

        long todayCount = bookingRepository
                .countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                        today.atStartOfDay(),
                        today.plusDays(1).atStartOfDay());

        long yesterdayCount = bookingRepository
                .countByCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                        today.minusDays(1).atStartOfDay(),
                        today.atStartOfDay());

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

    // Nhãn dưới mỗi cột: tuần = T2..CN, tháng = 1..31, năm = T1..T12.
    private String label(AdminPeriod period, LocalDateTime start, int index) {
        return switch (period) {
            case WEEK -> {
                DayOfWeek day = start.toLocalDate().plusDays(index).getDayOfWeek();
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