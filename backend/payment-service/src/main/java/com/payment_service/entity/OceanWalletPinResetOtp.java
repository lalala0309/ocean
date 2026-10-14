package com.payment_service.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "ocean_wallet_pin_reset_otp",
        indexes = {
                @Index(
                        name = "idx_wallet_pin_reset_auth",
                        columnList = "auth_id"
                ),
                @Index(
                        name = "idx_wallet_pin_reset_email",
                        columnList = "email"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OceanWalletPinResetOtp {

    @Id
    @GeneratedValue(
            strategy = GenerationType.IDENTITY
    )
    @Column(
            name = "otp_id"
    )
    private Long otpId;

    /*
     * =========================================================
     * USER
     * =========================================================
     */
    @Column(
            name = "auth_id",
            nullable = false
    )
    private Long authId;

    @Column(
            name = "email",
            nullable = false,
            length = 150
    )
    private String email;

    /*
     * =========================================================
     * OTP
     * =========================================================
     */
    @Column(
            name = "otp_code",
            nullable = false,
            length = 6
    )
    private String otpCode;

    /*
     * =========================================================
     * HẾT HẠN
     * =========================================================
     */
    @Column(
            name = "expires_at",
            nullable = false
    )
    private LocalDateTime expiresAt;

    /*
     * =========================================================
     * SỐ LẦN NHẬP SAI
     * =========================================================
     */
    @Column(
            name = "attempt_count",
            nullable = false
    )
    @Builder.Default
    private Integer attemptCount = 0;

    /*
     * =========================================================
     * ĐÃ SỬ DỤNG
     * =========================================================
     */
    @Column(
            name = "used",
            nullable = false
    )
    @Builder.Default
    private Boolean used = false;

    /*
     * =========================================================
     * CREATED AT
     * =========================================================
     */
    @Column(
            name = "created_at",
            nullable = false
    )
    private LocalDateTime createdAt;

    @PrePersist
    public void onCreate() {

        if (createdAt == null) {
            createdAt =
                    LocalDateTime.now();
        }

        if (attemptCount == null) {
            attemptCount = 0;
        }

        if (used == null) {
            used = false;
        }
    }
}