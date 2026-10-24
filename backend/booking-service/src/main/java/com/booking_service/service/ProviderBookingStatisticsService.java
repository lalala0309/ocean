
package com.booking_service.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.booking_service.dto.ProviderBookingStatisticsDTO;
import com.booking_service.dto.ProviderRevenueChartDTO;
import com.booking_service.dto.ProviderRevenueChartPointDTO;
import com.booking_service.entity.Booking;
import com.booking_service.entity.BookingStatus;
import com.booking_service.repository.BookingRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProviderBookingStatisticsService {

    private static final DateTimeFormatter DAY_FORMAT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd");

    private static final DateTimeFormatter MONTH_FORMAT =
            DateTimeFormatter.ofPattern("yyyy-MM");

    private final BookingRepository bookingRepository;

    @Transactional(readOnly = true)
    public ProviderBookingStatisticsDTO getStatistics(
            Long providerId,
            LocalDateTime from,
            LocalDateTime to
    ) {

        if (providerId == null || providerId <= 0) {
            throw new IllegalArgumentException(
                    "Provider ID không hợp lệ"
            );
        }

        if (from == null || to == null || !from.isBefore(to)) {
            throw new IllegalArgumentException(
                    "Khoảng thời gian thống kê không hợp lệ"
            );
        }

        Long completedBookings =
                bookingRepository.countCompletedBookingsForStatistics(
                        providerId,
                        BookingStatus.COMPLETED,
                        from,
                        to
                );

        BigDecimal completedBookingValue =
                bookingRepository.sumCompletedBookingValueForStatistics(
                        providerId,
                        BookingStatus.COMPLETED,
                        from,
                        to
                );

        return ProviderBookingStatisticsDTO.builder()
                .providerId(providerId)
                .from(from)
                .to(to)
                .completedBookings(
                        completedBookings != null
                                ? completedBookings
                                : 0L
                )
                .completedBookingValue(
                        completedBookingValue != null
                                ? completedBookingValue
                                : BigDecimal.ZERO
                )
                .build();
    }

    @Transactional(readOnly = true)
    public ProviderRevenueChartDTO getRevenueChart(
            Long providerId,
            LocalDateTime from,
            LocalDateTime to,
            String groupBy
    ) {

        if (providerId == null || providerId <= 0) {
            throw new IllegalArgumentException(
                    "Provider ID không hợp lệ"
            );
        }

        if (from == null || to == null || !from.isBefore(to)) {
            throw new IllegalArgumentException(
                    "Khoảng thời gian thống kê không hợp lệ"
            );
        }

        if (groupBy == null ||
                (!groupBy.equalsIgnoreCase("DAY")
                        && !groupBy.equalsIgnoreCase("MONTH"))) {
            throw new IllegalArgumentException(
                    "groupBy chỉ hỗ trợ DAY hoặc MONTH"
            );
        }

        String normalizedGroupBy = groupBy.toUpperCase(
                java.util.Locale.ROOT
        );

        // Khoi tao cac moc thoi gian, ke ca ngay/thang khong co don
        Map<String, ProviderRevenueChartPointDTO> pointsMap =
                new LinkedHashMap<>();

        if ("DAY".equals(normalizedGroupBy)) {

            LocalDate cursor = from.toLocalDate();
            LocalDate lastDate = to.minusNanos(1).toLocalDate();

            if (java.time.temporal.ChronoUnit.DAYS.between(
                    cursor, lastDate
            ) > 366) {
                throw new IllegalArgumentException(
                        "Thống kê theo ngày chỉ hỗ trợ tối đa 367 ngày"
                );
            }

            while (!cursor.isAfter(lastDate)) {
                String period = cursor.format(DAY_FORMAT);

                pointsMap.put(
                        period,
                        ProviderRevenueChartPointDTO.builder()
                                .period(period)
                                .completedBookings(0L)
                                .completedBookingValue(BigDecimal.ZERO)
                                .build()
                );

                cursor = cursor.plusDays(1);
            }

        } else {

            YearMonth cursor = YearMonth.from(from);
            YearMonth lastMonth = YearMonth.from(to.minusNanos(1));

            if (java.time.temporal.ChronoUnit.MONTHS.between(
                    cursor, lastMonth
            ) > 60) {
                throw new IllegalArgumentException(
                        "Thống kê theo tháng chỉ hỗ trợ tối đa 61 tháng"
                );
            }

            while (!cursor.isAfter(lastMonth)) {
                String period = cursor.format(MONTH_FORMAT);

                pointsMap.put(
                        period,
                        ProviderRevenueChartPointDTO.builder()
                                .period(period)
                                .completedBookings(0L)
                                .completedBookingValue(BigDecimal.ZERO)
                                .build()
                );

                cursor = cursor.plusMonths(1);
            }
        }

        // Lay cac don hang da hoan thanh trong khoang thoi gian
        List<Booking> bookings =
                bookingRepository.findCompletedBookingsForStatistics(
                        providerId,
                        BookingStatus.COMPLETED,
                        from,
                        to
                );

        // Gom don hang theo ngay hoac thang hoan thanh
        for (Booking booking : bookings) {

            if (booking.getCompletedAt() == null) {
                continue;
            }

            String period = "DAY".equals(normalizedGroupBy)
                    ? booking.getCompletedAt().format(DAY_FORMAT)
                    : booking.getCompletedAt().format(MONTH_FORMAT);

            ProviderRevenueChartPointDTO point =
                    pointsMap.get(period);

            if (point == null) {
                continue;
            }

            point.setCompletedBookings(
                    point.getCompletedBookings() + 1
            );

            BigDecimal bookingValue =
                    booking.getTotalPrice() != null
                            ? booking.getTotalPrice()
                            : BigDecimal.ZERO;

            point.setCompletedBookingValue(
                    point.getCompletedBookingValue().add(bookingValue)
            );
        }

        return ProviderRevenueChartDTO.builder()
                .providerId(providerId)
                .from(from)
                .to(to)
                .groupBy(normalizedGroupBy)
                .points(new ArrayList<>(pointsMap.values()))
                .build();
    }
}
