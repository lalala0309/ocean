
package com.provider_service.config;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Objects;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/** Quản lý múi giờ nghiệp vụ và thời gian lưu trữ. */
@Component
public class BusinessTime {

    private final ZoneId zoneId;
    private final Clock clock;

    // Cấu hình múi giờ nghiệp vụ từ biến môi trường.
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

    // Lấy múi giờ nghiệp vụ.
    public ZoneId getZoneId() {
        return zoneId;
    }

    // Lấy múi giờ lưu trữ theo cấu hình JVM.
    public ZoneId getStorageZoneId() {
        return ZoneId.systemDefault();
    }

    // Thời điểm hiện tại theo múi giờ nghiệp vụ.
    public ZonedDateTime zonedNow() {
        return ZonedDateTime.now(
                clock.withZone(zoneId));
    }

    // Ngày giờ nghiệp vụ hiện tại.
    public LocalDateTime now() {
        return zonedNow().toLocalDateTime();
    }

    // Ngày nghiệp vụ hiện tại.
    public LocalDate today() {
        return zonedNow().toLocalDate();
    }

    // Thời điểm hiện tại theo múi giờ lưu trữ.
    public LocalDateTime storageNow() {
        return LocalDateTime.now(
                clock.withZone(getStorageZoneId()));
    }

    // Chuyển thời gian nghiệp vụ sang múi giờ lưu trữ.
    public LocalDateTime toStorageTime(
            LocalDateTime businessDateTime) {

        if (businessDateTime == null) {
            return null;
        }

        return businessDateTime.atZone(zoneId)
                .withZoneSameInstant(getStorageZoneId())
                .toLocalDateTime();
    }

    // Chuyển thời gian lưu trữ sang múi giờ nghiệp vụ.
    public LocalDateTime toBusinessTime(
            LocalDateTime storageDateTime) {

        if (storageDateTime == null) {
            return null;
        }

        return storageDateTime.atZone(getStorageZoneId())
                .withZoneSameInstant(zoneId)
                .toLocalDateTime();
    }

    // Xác định đầu ngày nghiệp vụ theo múi giờ lưu trữ.
    public LocalDateTime startOfDayStorage(
            LocalDate date) {

        return date.atStartOfDay(zoneId)
                .withZoneSameInstant(getStorageZoneId())
                .toLocalDateTime();
    }
}
