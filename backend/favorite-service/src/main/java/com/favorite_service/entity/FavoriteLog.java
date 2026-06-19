package com.favorite_service.entity;

import java.time.LocalDateTime;

import com.favorite_service.enums.FavoriteAction;
import com.favorite_service.enums.FavoriteType;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "favorite_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FavoriteLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long favoriteLogId;

    private Long authId;

    private Long targetId;

    @Enumerated(EnumType.STRING)
    private FavoriteType targetType;

    private Long providerId;

    private Long serviceId;

    @Enumerated(EnumType.STRING)
    private FavoriteAction action;

    private LocalDateTime actionTime;

    @PrePersist
    public void prePersist() {
        actionTime = LocalDateTime.now();
    }
}