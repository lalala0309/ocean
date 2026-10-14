package com.booking_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

import com.booking_service.entity.BookingType;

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

    private BookingType bookingType;

    private Double latitude;

    private Double longitude;

    private String note;

    private BigDecimal basePrice;

    private Boolean hasDiscount;

    private String discountScope;

    private String discountType;

    private BigDecimal discountValue;

    private BigDecimal discountAmount;

    private BigDecimal finalPrice;

    private BigDecimal extraFee;

    private BigDecimal totalPrice;

    private String paymentMethod;

    private String serviceCategoryName;

    private Integer durationMinutes;
}
