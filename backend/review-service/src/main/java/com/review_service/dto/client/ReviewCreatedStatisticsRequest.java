package com.review_service.dto.client;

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
public class ReviewCreatedStatisticsRequest {

    private Long reviewId;

    private Long serviceId;

    private Long packageId;

    private Integer rating;
}
