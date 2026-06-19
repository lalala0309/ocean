package com.favorite_service.entity;

import java.time.LocalDateTime;

import com.favorite_service.enums.FavoriteType;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(
    name = "favorites",
    uniqueConstraints = {
        @UniqueConstraint(
            columnNames = {
                "auth_id",
                "target_id",
                "target_type"
            }
        )
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Favorite {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long favoriteId;

    private Long authId;

    private Long targetId;

    @Enumerated(EnumType.STRING)
    private FavoriteType targetType;

    private Long providerId;

    private Long serviceId;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = LocalDateTime.now();
    }
}