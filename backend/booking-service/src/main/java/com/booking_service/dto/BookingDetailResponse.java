package com.booking_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class BookingDetailResponse {

    private Long bookingId;

    private String status;
    private String paymentStatus;
    private String paymentMethod;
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
}
