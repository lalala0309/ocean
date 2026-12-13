
package com.payment_service.service;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.payment_service.config.BusinessTime;
import com.payment_service.dto.AdminRevenueStatisticsDTO;
import com.payment_service.dto.PayoutRevenueRow;
import com.payment_service.enums.ProviderPayoutStatus;
import com.payment_service.repository.ProviderPayoutRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class AdminRevenueStatisticsService {

    private final ProviderPayoutRepository payoutRepository;
    private final BusinessTime businessTime;

    // ============================================================
    // THỐNG KÊ DOANH THU QUẢN TRỊ
    // ============================================================

    // Tổng hợp doanh thu và phí sàn theo kỳ nghiệp vụ.
    @Transactional(readOnly = true)
    public AdminRevenueStatisticsDTO getRevenue(
            String period) {

        AdminPeriod adminPeriod = AdminPeriod.from(period);

        // Xác định kỳ thống kê theo múi giờ nghiệp vụ.
        LocalDate today = businessTime.today();

        LocalDateTime start = adminPeriod.start(today);

        LocalDateTime end = adminPeriod.end(today);

        LocalDateTime previousStart = adminPeriod.previousStart(today);

        // Chuyển khoảng truy vấn sang múi giờ lưu trữ.
        LocalDateTime storagePreviousStart = businessTime.toStorageTime(previousStart);

        LocalDateTime storageEnd = businessTime.toStorageTime(end);

        boolean byMonth = adminPeriod == AdminPeriod.YEAR;

        // Xác định số cột biểu đồ trong kỳ thống kê.
        int bucketCount = byMonth
                ? 12
                : (int) ChronoUnit.DAYS.between(
                        start.toLocalDate(),
                        end.toLocalDate());

        // Khởi tạo dữ liệu doanh thu và phí sàn.
        BigDecimal[] gross = new BigDecimal[bucketCount];
        BigDecimal[] fee = new BigDecimal[bucketCount];

        Arrays.fill(gross, BigDecimal.ZERO);
        Arrays.fill(fee, BigDecimal.ZERO);

        BigDecimal previousGross = BigDecimal.ZERO;
        BigDecimal previousFee = BigDecimal.ZERO;

        BigDecimal todayFee = BigDecimal.ZERO;
        BigDecimal yesterdayFee = BigDecimal.ZERO;

        // Xác định các mốc ngày theo múi giờ nghiệp vụ.
        LocalDateTime todayStart = today.atStartOfDay();

        LocalDateTime tomorrowStart = today.plusDays(1).atStartOfDay();

        LocalDateTime yesterdayStart = today.minusDays(1).atStartOfDay();

        // Truy vấn một lần từ đầu kỳ trước đến cuối kỳ hiện tại.
        List<PayoutRevenueRow> rows = payoutRepository.findRevenueRows(
                ProviderPayoutStatus.COMPLETED,
                storagePreviousStart,
                storageEnd);

        // Tổng hợp doanh thu theo ngày hoặc tháng nghiệp vụ.
        for (PayoutRevenueRow row : rows) {

            // Chuyển thời điểm quyết toán sang giờ nghiệp vụ.
            LocalDateTime time = businessTime.toBusinessTime(
                    row.completedAt());

            BigDecimal rowGross = row.grossAmount();

            BigDecimal rowFee = row.platformFee();

            // Tổng hợp doanh thu và phí sàn của kỳ trước.
            if (time.isBefore(start)) {

                previousGross = previousGross.add(rowGross);

                previousFee = previousFee.add(rowFee);

            } else {

                // Xác định vị trí dữ liệu trên biểu đồ.
                int index = byMonth
                        ? time.getMonthValue() - 1
                        : (int) ChronoUnit.DAYS.between(
                                start.toLocalDate(),
                                time.toLocalDate());

                if (index >= 0 && index < bucketCount) {

                    gross[index] = gross[index].add(rowGross);

                    fee[index] = fee[index].add(rowFee);
                }
            }

            // Tổng hợp phí sàn trong ngày nghiệp vụ hiện tại.
            if (!time.isBefore(todayStart)
                    && time.isBefore(tomorrowStart)) {

                todayFee = todayFee.add(rowFee);

            } else if (!time.isBefore(yesterdayStart)
                    && time.isBefore(todayStart)) {

                // Tổng hợp phí sàn của ngày nghiệp vụ hôm qua.
                yesterdayFee = yesterdayFee.add(rowFee);
            }
        }

        // Khởi tạo kết quả biểu đồ.
        List<AdminRevenueStatisticsDTO.Point> points = new ArrayList<>();

        BigDecimal totalGross = BigDecimal.ZERO;
        BigDecimal totalFee = BigDecimal.ZERO;

        for (int i = 0; i < bucketCount; i++) {

            points.add(
                    new AdminRevenueStatisticsDTO.Point(
                            label(adminPeriod, start, i),
                            gross[i],
                            fee[i]));

            totalGross = totalGross.add(gross[i]);

            totalFee = totalFee.add(fee[i]);
        }

        // Trả kết quả thống kê theo kỳ nghiệp vụ ban đầu.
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

    // ============================================================
    // NHÃN BIỂU ĐỒ
    // ============================================================

    // Tạo nhãn biểu đồ tương ứng với kỳ thống kê.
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
        };
    }
}
