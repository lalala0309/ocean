package com.search_service.config;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Múi giờ nghiệp vụ thống kê tìm kiếm theo ngày. */
@Component
public class BusinessTime {

    private final ZoneId zoneId;
    private final Clock clock;

    // Cấu hình múi giờ nghiệp vụ từ môi trường.
    @Autowired
    public BusinessTime(
            @Value("${OCEAN_BUSINESS_TIME_ZONE:Asia/Ho_Chi_Minh}") String zoneId) {
        this(zoneId, Clock.systemUTC());
    }

    // Nguồn thời gian phục vụ kiểm thử.
    BusinessTime(String zoneId, Clock clock) {
        this.zoneId = ZoneId.of(zoneId);
        this.clock = Objects.requireNonNull(clock);
    }

    // Thời điểm hiện tại theo múi giờ nghiệp vụ.
    public ZonedDateTime zonedNow() {
        return ZonedDateTime.now(clock.withZone(zoneId));
    }

    // Ngày giờ nghiệp vụ hiện tại.
    public LocalDateTime now() {
        return zonedNow().toLocalDateTime();
    }

    // Ngày nghiệp vụ hiện tại.
    public LocalDate today() {
        return zonedNow().toLocalDate();
    }
}
