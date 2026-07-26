package com.recommendation_service.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(
    name = "service_views",
    indexes = {
        @Index(
            name = "idx_service_views_user_service_time",
            columnList = "user_id, service_id, viewed_at"
        )
    }
)
@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ServiceView {

    @Id
    @GeneratedValue(
        strategy = GenerationType.IDENTITY
    )
    private Long id;

    @Column(
        name = "user_id",
        nullable = false
    )
    private Long userId;

    @Column(
        name = "service_id",
        nullable = false
    )
    private Long serviceId;

    @Column(
        name = "viewed_at",
        nullable = false
    )
    private LocalDateTime viewedAt;
}