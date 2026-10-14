
package com.booking_service.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import lombok.Data;

@Data
public class CreateBookingRequestDTO {

    // =========================================
    // KHÁCH HÀNG
    // =========================================

    private Long customerId;

    private String customerName;

    private String customerPhone;

    // =========================================
    // PROVIDER - SERVICE - PACKAGE
    // =========================================

    private Long providerId;

    private Long serviceId;

    private Long packageId;

    private String serviceName;

    private String packageName;

    private String serviceCategoryName;

    private Integer durationMinutes;

    // =========================================
    // THỜI GIAN THỰC HIỆN
    // =========================================

    private LocalDateTime scheduledTime;

    // =========================================
    // ĐỊA CHỈ THỰC HIỆN
    // =========================================

    // Vĩ độ khách đã xác nhận trên bản đồ
    private Double latitude;

    // Kinh độ khách đã xác nhận trên bản đồ
    private Double longitude;

    // Địa chỉ dạng chữ, ví dụ:
    // "123 Đường ABC, Phường XYZ, Cần Thơ"
    private String serviceAddress;

    // Hướng dẫn tìm nhà, ví dụ:
    // "Hẻm bên cạnh nhà thuốc, tầng 2"
    private String addressNote;

    // =========================================
    // GHI CHÚ DỊCH VỤ
    // =========================================

    private String note;

    // =========================================
    // GIÁ DỊCH VỤ
    // =========================================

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
    // THANH TOÁN
    // =========================================

    private String paymentMethod;
    // =========================================
    // XÁC NHẬN ĐIỀU KHOẢN ĐẶT DỊCH VỤ
    // =========================================

    // Khách đã tích đồng ý trên giao diện
    private Boolean termsAccepted;

    // Phiên bản điều khoản khách đã xem
    private String termsVersion;
}
