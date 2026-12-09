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

    // =========================================
    // ĐỊA CHỈ THỰC HIỆN
    // =========================================

    private String serviceAddress;
    private String addressNote;

    private Double customerLatitude;
    private Double customerLongitude;

    // =========================================
    // GHI CHÚ VÀ GIÁ
    // =========================================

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

    // =========================================
    // PROVIDER
    // =========================================

    private Long providerId;
    private String providerName;
    private String providerAvatar;
    private String providerPhone;

    // =========================================
    // SERVICE
    // =========================================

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

    // =========================================
    // PACKAGE
    // =========================================

    private Long packageId;
    private String packageName;
    private Integer durationMinutes;

    // =========================================
    // KHÁCH HÀNG
    // =========================================

    private Long customerId;
    private String customerName;
    private String customerPhone;

    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    private LocalDateTime pendingAt;

    private LocalDateTime responseDeadline;

    private String cancellationReason;

    private LocalDateTime completedAt;

    // =========================================
    // NHÂN VIÊN
    // =========================================

    private Long employeeId;
    private Long staffUserId;

    private String staffName;
    private String staffPhone;
    private String staffAvatar;

    // =========================================
    // NGHIỆM THU
    // =========================================

    private String completionImageUrl;
    private List<String> proofImageUrls;

    // =========================================
    // KHIẾU NẠI
    // =========================================

    private Boolean hasComplaint;
    private Long complaintId;

    // =========================================
    // XÁC NHẬN ĐÃ ĐẾN
    // =========================================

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

    // =========================================
    // ĐIỂM UY TÍN
    // =========================================

    private Integer customerReputationScore;
    private Boolean customerCodAllowed;

    private Boolean customerBookingBlocked;
    private LocalDateTime customerBookingBlockedUntil;

    // =========================================
    // TIMELINE - LỊCH SỬ TRẠNG THÁI
    // =========================================

    private List<BookingStatusHistoryDTO> statusHistory;

    private String providerType;

    private Long providerUserId;
}