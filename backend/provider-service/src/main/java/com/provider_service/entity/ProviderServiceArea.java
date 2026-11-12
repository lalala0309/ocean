package com.provider_service.entity;

import java.time.LocalDateTime;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
    name = "provider_service_area",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_provider_service_area",
            columnNames = {
                "provider_id",
                "province_code",
                "commune_code"
            }
        )
    },
    indexes = {
        @Index(
            name = "idx_provider_service_area_location",
            columnList = "province_code, commune_code, is_active"
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProviderServiceArea {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private ProviderProfile provider;

    @Column(name = "province_code", nullable = false, length = 10)
    private String provinceCode;

    @Column(name = "commune_code", nullable = false, length = 10)
    private String communeCode;

    @Builder.Default
    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;
}