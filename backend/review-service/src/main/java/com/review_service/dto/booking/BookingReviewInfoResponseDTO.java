package com.review_service.dto.booking;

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
public class BookingReviewInfoResponseDTO {

    private Long bookingId;

    private Long customerId;
    private String customerName;

    private Long providerId;
    private String providerName;

    private Long staaffUserId;

    private Long serviceId;
    private String serviceName;
    private String serviceImage;

    private Long packageId;
    private String packageName;

    private String status;
}
