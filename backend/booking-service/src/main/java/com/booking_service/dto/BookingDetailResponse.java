package com.booking_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.Builder;
import lombok.Data;

import com.booking_service.entity.BookingType;

@Data
@Builder
public class BookingDetailResponse {

    private Long bookingId;
    private BookingType bookingType;

    private String status;
    private String paymentStatus;
    private String paymentMethod;
    private LocalDateTime scheduledTime;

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

    // Provider
    private Long providerId;
    private String providerName;
    private String providerAvatar;
    private String providerPhone;

    // Service
    private Long serviceId;
    private String serviceName;
    private String serviceImage;
    private String serviceCategoryName;

    private String shortDescription;
    private String description;
    private String steps;
    private String notes;
    private String policy;
    private String condition;

    private List<ServiceImageDTO> serviceImages;

    // Package
    private Long packageId;
    private String packageName;
    private Integer durationMinutes;

    // Customer
    private Long customerId;
    private String customerName;
    private String customerPhone;
    private LocalDateTime createdAt;
    private LocalDateTime completedAt;

    private Long employeeId;
    private Long staffUserId;
    private String staffName;
    private String staffPhone;
    private String staffAvatar;
    private String completionImageUrl;

    private List<String> proofImageUrls;

    // Complaint
    private Boolean hasComplaint;
    private Long complaintId;

    // booking arrival
    private LocalDateTime arrivalReportedAt;
    private LocalDateTime arrivalWaitingDeadline;

    private Double arrivalLatitude;
    private Double arrivalLongitude;
    private Double arrivalDistanceMeters;
    private Double arrivalGpsAccuracyMeters;

    private Boolean customerMetConfirmed;
    private Boolean staffReportedNotMet;
    private LocalDateTime customerMetConfirmedAt;
    private LocalDateTime staffReportedNotMetAt;
    private LocalDateTime serviceStartedAt;

    private String noShowResult;
    private LocalDateTime noShowProcessedAt;

    private Boolean customerCancelReported;
    private LocalDateTime customerCancelReportedAt;
    private Long customerCancelReportedBy;

    private Boolean customerCancelConfirmed;
    private LocalDateTime customerCancelConfirmedAt;

    private Integer customerReputationScore;
    private Boolean customerCodAllowed;
    private Boolean customerBookingBlocked;
    private LocalDateTime customerBookingBlockedUntil;
}
