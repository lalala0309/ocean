package com.review_service.dto.client;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProviderReviewCreatedRequest {

    private Long reviewId;
    private Long providerId;
    private Long employeeId;
    private Integer rating;
}
