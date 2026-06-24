package com.booking_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class CreateBookingRequestDTO {

    private Long customerId;

    private String customerName;

    private String customerPhone;

    private Long providerId;

    private Long serviceId;

    private Long packageId;

    private String serviceName;

    private String packageName;

    private LocalDateTime scheduledTime;

    private Double latitude;

    private Double longitude;

    private String note;

    private BigDecimal basePrice;

    private BigDecimal extraFee;

    private BigDecimal totalPrice;

    private String paymentMethod;

    private String serviceCategoryName;

    private Integer durationMinutes;
}
