package com.provider_service.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import com.provider_service.enums.CommissionPayStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Khoản hoa hồng của nhân viên cho một đơn đã hoàn thành.
 * Mỗi đơn chỉ có tối đa một khoản (khóa duy nhất theo booking_id).
 * Tỷ lệ được chốt tại thời điểm đơn hoàn thành.
 */
@Entity
@Table(name = "employee_commissions", uniqueConstraints = {
        @UniqueConstraint(name = "uk_employee_commission_booking", columnNames = "booking_id")
}, indexes = {
        @Index(name = "idx_commission_provider_completed", columnList = "provider_id, completed_at"),
        @Index(name = "idx_commission_employee_completed", columnList = "employee_id, completed_at")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmployeeCommission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "commission_id")
    private Long commissionId;

    @Column(name = "booking_id", nullable = false)
    private Long bookingId;

    @Column(name = "provider_id", nullable = false)
    private Long providerId;

    @Column(name = "employee_id", nullable = false)
    private Long employeeId;

    /** Giá trị đơn dùng để tính (giá khách thực trả). */
    @Column(name = "base_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal baseAmount;

    /** Tỷ lệ % đã chốt tại lúc đơn hoàn thành. */
    @Column(name = "commission_rate", nullable = false, precision = 5, scale = 2)
    private BigDecimal commissionRate;

    @Column(name = "commission_amount", nullable = false, precision = 15, scale = 2)
    private BigDecimal commissionAmount;

    @Enumerated(EnumType.STRING)
    @Column(name = "pay_status", nullable = false, length = 20)
    @Builder.Default
    private CommissionPayStatus payStatus = CommissionPayStatus.UNPAID;

    @Column(name = "paid_at")
    private LocalDateTime paidAt;

    @Column(name = "completed_at", nullable = false)
    private LocalDateTime completedAt;
}