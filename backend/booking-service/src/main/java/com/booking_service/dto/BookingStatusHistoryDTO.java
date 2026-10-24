package com.booking_service.dto;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BookingStatusHistoryDTO {

    private Long id;

    private String oldStatus;

    private String newStatus;

    // Dùng để phân biệt chuyển trạng thái
    // với hành động không làm thay đổi trạng thái.
    private String eventType;

    private String description;

    private LocalDateTime changedAt;
}