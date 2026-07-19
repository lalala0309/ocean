package com.provider_service.dto.internal;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class InternalReviewCreatedRequestDTO {

    private Long reviewId;

    private Long providerId;

    private Long employeeId;

    private Integer rating;
}
