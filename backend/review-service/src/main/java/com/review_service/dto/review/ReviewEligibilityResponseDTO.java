package com.review_service.dto.review;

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
public class ReviewEligibilityResponseDTO {

    private Long bookingId;

    private boolean reviewed;

    private boolean canReview;

    private boolean reviewExpired;

    private LocalDateTime completedAt;

    private LocalDateTime reviewDeadline;

    private LocalDateTime checkedAt;

    private String reason;
}