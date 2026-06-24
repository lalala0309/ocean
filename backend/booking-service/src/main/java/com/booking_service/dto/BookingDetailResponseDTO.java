package com.booking_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class BookingDetailResponseDTO {

    private Long bookingId;

    private String status;

    private String paymentStatus;

    private LocalDateTime scheduledTime;

    private String note;

    private BigDecimal basePrice;
    private BigDecimal extraFee;
    private BigDecimal totalPrice;

    // Provider
    private Long providerId;
    private String providerName;
    private String providerAvatar;
    private String providerPhone;

    // Service
    private Long serviceId;
    private String serviceName;
    private String serviceImage;

    // Package
    private Long packageId;
    private String packageName;
}
