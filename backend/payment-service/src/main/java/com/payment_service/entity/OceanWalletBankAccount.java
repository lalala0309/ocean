package com.payment_service.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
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
        name = "ocean_wallet_bank_account",
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_ocean_wallet_bank_account_xid",
                        columnNames = "bank_account_xid"
                )
        },
        indexes = {
                @Index(
                        name = "idx_ocean_wallet_bank_wallet_id",
                        columnList = "wallet_id"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OceanWalletBankAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "bank_account_id")
    private Long bankAccountId;

    /**
     * ID ví OceanPay sở hữu tài khoản ngân hàng.
     */
    @Column(
            name = "wallet_id",
            nullable = false
    )
    private Long walletId;

    /**
     * ID tài khoản do SePay Bank Hub cung cấp.
     */
    @Column(
            name = "bank_account_xid",
            nullable = false,
            length = 100
    )
    private String bankAccountXid;

    /**
     * Mã ngân hàng.
     *
     * Ví dụ:
     * MB
     * VCB
     * ACB
     */
    @Column(
            name = "bank_code",
            length = 50
    )
    private String bankCode;

    @Column(
            name = "bank_name",
            length = 150
    )
    private String bankName;

    @Column(
            name = "account_number",
            length = 50
    )
    private String accountNumber;

    @Column(
            name = "account_holder_name",
            length = 150
    )
    private String accountHolderName;

    /**
     * Tài khoản ngân hàng hiện còn liên kết hay không.
     */
    @Column(
            name = "active",
            nullable = false
    )
    @Builder.Default
    private Boolean active = true;

    @Column(
            name = "linked_at"
    )
    private LocalDateTime linkedAt;

    @Column(
            name = "created_at",
            nullable = false
    )
    private LocalDateTime createdAt;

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

        if (linkedAt == null) {
            linkedAt = now;
        }

        updatedAt = now;

        if (active == null) {
            active = true;
        }
    }

    @PreUpdate
    public void onUpdate() {

        updatedAt =
                LocalDateTime.now();
    }
}