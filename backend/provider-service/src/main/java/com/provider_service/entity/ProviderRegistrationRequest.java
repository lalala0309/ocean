package com.provider_service.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;
import com.fasterxml.jackson.annotation.JsonProperty;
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

    @Column(name = "owner_auth_id")
    private Long ownerAuthId;

    @Column(name = "full_name", nullable = false)
    private String fullName;

    @Column(nullable = false)
    private String email;

    @Column(nullable = false)
    private String phone;

    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    @Column(nullable = false)
    private String password;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    private String gender;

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

    @Column(name = "identity_number")
    private String identityNumber;

    @Column(name = "identity_front_url")
    private String identityFrontUrl;

    @Column(name = "identity_back_url")
    private String identityBackUrl;

    @Column(name = "experience_years")
    private Integer experienceYears;

    @Column(name = "experience_description", columnDefinition = "TEXT")
    private String experienceDescription;

    @Column(name = "certificate_url")
    private String certificateUrl;

    @Column(name = "business_license_url")
    private String businessLicenseUrl;

    @Column(name = "tax_code")
    private String taxCode;
}