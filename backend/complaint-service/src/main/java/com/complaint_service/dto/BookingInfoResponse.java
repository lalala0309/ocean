package com.complaint_service.dto;

import lombok.*;

import java.util.List;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingInfoResponse {

    private Long bookingId;

    private Long customerId;
    private Long providerId;
    private Long employeeId;
    private Long staffUserId;

    private Long serviceId;
    private Long packageId;

    private String serviceName;
    private String packageName;

    private String status;
    private String paymentStatus;
    private String paymentMethod;

    private LocalDateTime scheduledTime;

    private LocalDateTime completedAt;

    private String note;

    private BigDecimal totalPrice;

    private String customerName;
    private String customerPhone;

    private String providerName;
    private String providerPhone;

    private String staffName;
    private String staffPhone;

    private String serviceAddress;

    private String completionImageUrl;

    private List<String> proofImageUrls;
}