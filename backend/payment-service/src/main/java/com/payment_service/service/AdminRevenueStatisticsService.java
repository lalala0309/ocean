package com.payment_service.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.dto.AdminRevenueStatisticsDTO;
import com.payment_service.dto.PayoutRevenueRow;
import com.payment_service.enums.ProviderPayoutStatus;
import com.payment_service.repository.ProviderPayoutRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminRevenueStatisticsService {

    private final ProviderPayoutRepository payoutRepository;

    @Transactional(readOnly = true)
    public AdminRevenueStatisticsDTO getRevenue(String period) {

        AdminPeriod adminPeriod = AdminPeriod.from(period);

        LocalDate today = LocalDate.now();
        LocalDateTime start = adminPeriod.start(today);
        LocalDateTime end = adminPeriod.end(today);
        LocalDateTime previousStart = adminPeriod.previousStart(today);

        boolean byMonth = adminPeriod == AdminPeriod.YEAR;

        // Số cột: năm = 12 tháng; tuần/tháng = số ngày trong kỳ.
        int bucketCount = byMonth
                ? 12
                : (int) ChronoUnit.DAYS.between(
                        start.toLocalDate(), end.toLocalDate());

        BigDecimal[] gross = new BigDecimal[bucketCount];
        BigDecimal[] fee = new BigDecimal[bucketCount];
        Arrays.fill(gross, BigDecimal.ZERO);
        Arrays.fill(fee, BigDecimal.ZERO);

        BigDecimal previousGross = BigDecimal.ZERO;
        BigDecimal previousFee = BigDecimal.ZERO;
        BigDecimal todayFee = BigDecimal.ZERO;
        BigDecimal yesterdayFee = BigDecimal.ZERO;

        LocalDateTime todayStart = today.atStartOfDay();
        LocalDateTime yesterdayStart = today.minusDays(1).atStartOfDay();

        // Lấy một lần từ đầu kỳ trước đến cuối kỳ này.
        List<PayoutRevenueRow> rows = payoutRepository.findRevenueRows(
                ProviderPayoutStatus.COMPLETED, previousStart, end);

        for (PayoutRevenueRow row : rows) {
            LocalDateTime time = row.completedAt();
            BigDecimal rowGross = row.grossAmount();
            BigDecimal rowFee = row.platformFee();

            if (time.isBefore(start)) {
                // Thuộc kỳ trước.
                previousGross = previousGross.add(rowGross);
                previousFee = previousFee.add(rowFee);
            } else {
                int index = byMonth
                        ? time.getMonthValue() - 1
                        : (int) ChronoUnit.DAYS.between(
                                start.toLocalDate(), time.toLocalDate());

                if (index >= 0 && index < bucketCount) {
                    gross[index] = gross[index].add(rowGross);
                    fee[index] = fee[index].add(rowFee);
                }
            }

            if (!time.isBefore(todayStart)
                    && time.isBefore(todayStart.plusDays(1))) {
                todayFee = todayFee.add(rowFee);
            } else if (!time.isBefore(yesterdayStart)
                    && time.isBefore(todayStart)) {
                yesterdayFee = yesterdayFee.add(rowFee);
            }
        }

        List<AdminRevenueStatisticsDTO.Point> points = new ArrayList<>();
        BigDecimal totalGross = BigDecimal.ZERO;
        BigDecimal totalFee = BigDecimal.ZERO;

        for (int i = 0; i < bucketCount; i++) {
            points.add(new AdminRevenueStatisticsDTO.Point(
                    label(adminPeriod, start, i), gross[i], fee[i]));

            totalGross = totalGross.add(gross[i]);
            totalFee = totalFee.add(fee[i]);
        }

        return new AdminRevenueStatisticsDTO(
                adminPeriod.name(),
                start.toLocalDate(),
                end.toLocalDate().minusDays(1),
                totalGross,
                totalFee,
                previousGross,
                previousFee,
                todayFee,
                yesterdayFee,
                points);
    }

    // Nhãn dưới mỗi cột: tuần = T2..CN, tháng = 1..31, năm = T1..T12.
    private String label(AdminPeriod period, LocalDateTime start, int index) {
        return switch (period) {
            case WEEK -> {
                java.time.DayOfWeek day =
                        start.toLocalDate().plusDays(index).getDayOfWeek();
                yield day == java.time.DayOfWeek.SUNDAY
                        ? "CN"
                        : "T" + (day.getValue() + 1);
            }
            case MONTH -> String.valueOf(index + 1);
            case YEAR -> "T" + (index + 1);
        };
    }
}