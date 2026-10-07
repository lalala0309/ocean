package com.payment_service.entity;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import com.payment_service.enums.WalletStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
        name = "ocean_wallet",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_ocean_wallet_auth_id",
                        columnNames = "auth_id"
                ),
                @UniqueConstraint(
                        name = "uk_ocean_wallet_identification_number",
                        columnNames = "identification_number"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OceanWallet {

    /**
     * ID nội bộ của ví OceanPay.
     */
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "wallet_id")
    private Long walletId;

    /**
     * ID người dùng nằm ở AUTH-SERVICE.
     *
     * Vì Ocean sử dụng microservice nên ở đây
     * chỉ lưu authId, không tạo ForeignKey SQL
     * trực tiếp sang database auth-service.
     */
    @Column(
            name = "auth_id",
            nullable = false
    )
    private Long authId;

    /**
     * Số dư hiện tại của ví.
     */
    @Column(
            name = "balance",
            nullable = false,
            precision = 19,
            scale = 2
    )
    @Builder.Default
    private BigDecimal balance = BigDecimal.ZERO;

    /**
     * Trạng thái ví.
     */
    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 30
    )
    @Builder.Default
    private WalletStatus status =
            WalletStatus.PENDING_ACTIVATION;

    /**
     * Thông tin định danh.
     *
     * Các trường bên dưới sẽ được cập nhật
     * khi người dùng kích hoạt OceanPay.
     */
    @Column(
            name = "full_name",
            length = 150
    )
    private String fullName;

    @Column(
            name = "identification_number",
            length = 20
    )
    private String identificationNumber;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    /**
     * Chỉ lưu đường dẫn file ảnh CCCD.
     * Không lưu trực tiếp binary ảnh vào MySQL.
     */
    @Column(
            name = "cccd_front_image",
            length = 500
    )
    private String cccdFrontImage;

    @Column(
            name = "cccd_back_image",
            length = 500
    )
    private String cccdBackImage;

    /**
     * PIN sau khi hash bằng BCrypt.
     *
     * Tuyệt đối không lưu PIN dạng thuần.
     */
    @Column(
            name = "pin_hash",
            length = 255
    )
    private String pinHash;

    /**
     * Thời điểm ví được kích hoạt.
     */
    @Column(name = "activated_at")
    private LocalDateTime activatedAt;

    /**
     * Ngày tạo bản ghi.
     */
    @Column(
            name = "created_at",
            nullable = false
    )
    private LocalDateTime createdAt;

    /**
     * Ngày cập nhật gần nhất.
     */
    @Column(
            name = "updated_at",
            nullable = false
    )
    private LocalDateTime updatedAt;

    @PrePersist
    public void onCreate() {

        LocalDateTime now =
                LocalDateTime.now();

        if (createdAt == null) {
            createdAt = now;
        }

        updatedAt = now;

        if (balance == null) {
            balance = BigDecimal.ZERO;
        }

        if (status == null) {
            status =
                    WalletStatus.PENDING_ACTIVATION;
        }
    }

    @PreUpdate
    public void onUpdate() {

        updatedAt =
                LocalDateTime.now();
    }
}