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
        name = "ocean_wallet_otp",
        indexes = {
                @Index(
                        name = "idx_ocean_wallet_otp_auth_id",
                        columnList = "auth_id"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OceanWalletOtp {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "otp_id")
    private Long otpId;

    @Column(
            name = "auth_id",
            nullable = false
    )
    private Long authId;

    @Column(
            name = "email",
            nullable = false,
            length = 255
    )
    private String email;

    @Column(
            name = "otp_code",
            nullable = false,
            length = 10
    )
    private String otpCode;

    @Column(
            name = "expires_at",
            nullable = false
    )
    private LocalDateTime expiresAt;

    @Column(
            name = "verified",
            nullable = false
    )
    @Builder.Default
    private Boolean verified = false;

    /*
     * Thời điểm OTP được xác minh thành công.
     *
     * Sau khi xác minh, người dùng có 15 phút
     * để hoàn thành quá trình kích hoạt OceanPay.
     */
    @Column(name = "verified_at")
    private LocalDateTime verifiedAt;

    @Column(
            name = "attempt_count",
            nullable = false
    )
    @Builder.Default
    private Integer attemptCount = 0;

    @Column(
            name = "created_at",
            nullable = false
    )
    private LocalDateTime createdAt;

    @PrePersist
    public void onCreate() {

        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }

        if (verified == null) {
            verified = false;
        }

        if (attemptCount == null) {
            attemptCount = 0;
        }
    }
}