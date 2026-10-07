package com.payment_service.entity;

import java.time.LocalDateTime;

import com.payment_service.enums.WalletBankLinkStatus;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
        name = "ocean_wallet_bank_link_session",
        indexes = {
                @Index(
                        name = "idx_wallet_bank_link_wallet_id",
                        columnList = "wallet_id"
                ),
                @Index(
                        name = "idx_wallet_bank_link_session_xid",
                        columnList = "link_session_xid"
                )
        },
        uniqueConstraints = {
                @UniqueConstraint(
                        name = "uk_wallet_bank_link_token_xid",
                        columnNames = "link_token_xid"
                )
        }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class OceanWalletBankLinkSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "link_session_id")
    private Long linkSessionId;

    @Column(
            name = "wallet_id",
            nullable = false
    )
    private Long walletId;

    @Column(
            name = "link_token_xid",
            nullable = false,
            length = 100
    )
    private String linkTokenXid;

    @Column(
            name = "link_session_xid",
            length = 100
    )
    private String linkSessionXid;

    @Column(
            name = "bank_account_xid",
            length = 100
    )
    private String bankAccountXid;

    @Enumerated(EnumType.STRING)
    @Column(
            name = "status",
            nullable = false,
            length = 30
    )
    @Builder.Default
    private WalletBankLinkStatus status =
            WalletBankLinkStatus.PENDING;

    @Column(
            name = "sepay_expires_at",
            length = 100
    )
    private String sePayExpiresAt;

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

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @PrePersist
    public void onCreate() {

        LocalDateTime now =
                LocalDateTime.now();

        if (createdAt == null) {
            createdAt = now;
        }

        if (updatedAt == null) {
            updatedAt = now;
        }

        if (status == null) {
            status =
                    WalletBankLinkStatus.PENDING;
        }
    }

    @PreUpdate
    public void onUpdate() {

        updatedAt =
                LocalDateTime.now();
    }
}