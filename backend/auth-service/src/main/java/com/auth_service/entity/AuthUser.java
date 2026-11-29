package com.auth_service.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.locationtech.jts.geom.Point;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "auth_users")
@Getter
@Setter
public class AuthUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long authId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "role_id")
    private Role role;

    private String email;

    private String phone;

    @Column(name = "password_hash")
    private String passwordHash;

    @Column(name = "full_name")
    private String fullName;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    private String gender;

    @Column(name = "avatar_url", length = 255)
    private String avatarUrl;

    @Column(name = "cover_url", length = 255)
    private String coverUrl;

    private String status;

    @Column(name = "suspended_until")
    private LocalDateTime suspendedUntil;

    @Column(name = "ban_reason", columnDefinition = "TEXT")
    private String banReason;

    @Column(name = "email_verified")
    private Boolean emailVerified;

    @Column(name = "phone_verified")
    private Boolean phoneVerified;

    @Column(name = "last_login_at")
    private LocalDateTime lastLoginAt;

    @Column(name = "location", columnDefinition = "POINT SRID 4326")
    private Point location;

    @Column(name = "location_updated_at")
    private LocalDateTime locationUpdatedAt;

    /**
     * Mã ngân hàng dùng để nhận hoàn tiền.
     *
     * Ví dụ:
     * VCB, MB, ACB, BIDV...
     *
     * Có thể null nếu khách chưa thiết lập.
     */
    @Column(name = "refund_bank_code", length = 50)
    private String refundBankCode;

    /**
     * Số tài khoản nhận hoàn tiền.
     *
     * Có thể null nếu khách chưa thiết lập.
     */
    @Column(name = "refund_account_number", length = 50)
    private String refundAccountNumber;

    /**
     * Tên chủ tài khoản nhận hoàn tiền.
     *
     * Có thể null nếu khách chưa thiết lập.
     */
    @Column(name = "refund_account_name", length = 150)
    private String refundAccountName;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "reputation_score", nullable = false)
    private Integer reputationScore = 100;

    @Column(name = "booking_blocked_until")
    private LocalDateTime bookingBlockedUntil;

    @Column(name = "deleted_at")
    private LocalDateTime deletedAt;
}
