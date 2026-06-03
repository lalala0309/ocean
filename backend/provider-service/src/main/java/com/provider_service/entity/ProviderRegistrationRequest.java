package com.provider_service.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "provider_registration_requests")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderRegistrationRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "request_id")
    private Long requestId;

    @Column(name = "owner_auth_id", nullable = false)
    private Long ownerAuthId;

    @Column(name = "provider_type", nullable = false)
    private String providerType;

    @Column(name = "shop_name", nullable = false)
    private String shopName;

    @Column(name = "shop_phone")
    private String shopPhone;

    @Column(name = "service_category_id")
    private Long serviceCategoryId;

    @Column(nullable = false)
    private String status;

    @Column(name = "reject_reason", columnDefinition = "TEXT")
    private String rejectReason;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;
}