package com.booking_service.dto;

import java.time.LocalDateTime;

import com.booking_service.entity.BookingStatus;

// Một dòng nhẹ (chỉ ngày tạo + trạng thái) dùng để đếm thống kê.
public record BookingCountRow(
        LocalDateTime createdAt,
        BookingStatus status
) {}