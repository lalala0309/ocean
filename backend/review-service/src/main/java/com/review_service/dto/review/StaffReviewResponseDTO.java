package com.review_service.dto.review;

import java.time.LocalDateTime;
import java.util.List;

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
public class StaffReviewResponseDTO {

    private Long reviewId;
    private Long bookingId;

    private Long customerId;
    private String customerName;

    private Long serviceId;
    private String serviceName;
    private String serviceImage;

    private Long packageId;
    private String packageName;

    private Integer rating;
    private String comment;
    private List<String> reviewImages;

    private String reply;
    private LocalDateTime replyAt;

    private LocalDateTime createdAt;
}
