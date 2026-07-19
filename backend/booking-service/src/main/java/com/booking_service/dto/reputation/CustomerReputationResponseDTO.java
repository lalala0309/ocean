package com.booking_service.dto.reputation;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CustomerReputationResponseDTO {

    private Long customerId;

    private Integer reputationScore;

    private Boolean codAllowed;

    private Boolean bookingBlocked;

    private LocalDateTime bookingBlockedUntil;

    private String message;
}