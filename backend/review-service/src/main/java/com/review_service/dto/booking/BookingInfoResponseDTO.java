package com.review_service.dto.booking;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingInfoResponseDTO {
    private Long bookingId;
    private Long customerId;
    private Long providerId;
    private Long serviceId;
    private Long packageId;
    private String packageName;
    private String status;
    private Long employeeId;
    private LocalDateTime completedAt;
}
