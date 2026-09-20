package com.service_service.entity;

import java.time.LocalDateTime;

import com.service_service.enums.FavoriteAction;
import com.service_service.enums.FavoriteType;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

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
    @Column(name = "favorite_log_id")
    private Long favoriteLogId;

    @Column(name = "auth_id")
    private Long authId;

    @Column(name = "target_id")
    private Long targetId;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_type")
    private FavoriteType targetType;

    @Column(name = "provider_id")
    private Long providerId;

    @Column(name = "service_id")
    private Long serviceId;

    @Enumerated(EnumType.STRING)
    @Column(name = "action")
    private FavoriteAction action;

    @Column(name = "action_time")
    private LocalDateTime actionTime;

    @PrePersist
    public void prePersist() {
        actionTime = LocalDateTime.now();
    }
}